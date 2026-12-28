// Kanvas Tebak Gambar. Semua layar mengulang goresan yang sama, jadi hasilnya sama persis di tiap orang.
import {
  addOp,
  ART_H,
  ART_W,
  INKS,
  NIBS,
  type ArtOp,
} from "../../server/src/gambar-data";

/** Kanvas aslinya 1200x900, supaya tetap tajam di layar rapat */
export const SCALE = 1.5;
const rgb = INKS.map((c) =>
  [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)),
);

export class Board {
  private g: CanvasRenderingContext2D;
  readonly list: ArtOp[] = [];
  constructor(readonly canvas: HTMLCanvasElement) {
    canvas.width = ART_W * SCALE;
    canvas.height = ART_H * SCALE;
    this.g = canvas.getContext("2d", { willReadFrequently: true })!;
    this.wipe();
  }
  private wipe() {
    this.g.fillStyle = "#fff";
    this.g.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }
  reset(ops: ArtOp[] = []) {
    this.list.length = 0;
    for (const o of ops) this.list.push([...o] as ArtOp);
    this.redraw();
  }
  private redraw() {
    this.wipe();
    // Yang sebelum "bersihkan" terakhir tidak akan kelihatan
    for (const o of this.list.slice(
      this.list.findLastIndex((x) => x[0] === "c") + 1,
    ))
      this.paint(o);
  }
  add(o: ArtOp) {
    if (o[0] === "u") {
      addOp(this.list, o);
      return this.redraw();
    }
    if (o[0] === "m") {
      const last = this.list.at(-1);
      if (last?.[0] !== "s") return;
      const xy = last.slice(-2) as number[];
      addOp(this.list, o);
      return this.stroke(last[1], last[2], [
        ...xy,
        ...(o.slice(1) as number[]),
      ]);
    }
    addOp(this.list, o);
    this.paint(o);
  }
  private paint(o: ArtOp) {
    if (o[0] === "s") this.stroke(o[1], o[2], o.slice(3) as number[]);
    else if (o[0] === "f") this.fill(o[1], o[2], o[3]);
    else if (o[0] === "c") this.wipe();
  }
  private stroke(ink: number, nib: number, xy: number[]) {
    const g = this.g;
    g.strokeStyle = INKS[ink];
    g.lineWidth = NIBS[nib] * SCALE;
    g.lineCap = g.lineJoin = "round";
    g.beginPath();
    g.moveTo(xy[0] * SCALE, xy[1] * SCALE);
    if (xy.length === 2) g.lineTo(xy[0] * SCALE + 0.01, xy[1] * SCALE);
    for (let i = 2; i < xy.length; i += 2)
      g.lineTo(xy[i] * SCALE, xy[i + 1] * SCALE);
    g.stroke();
  }
  /** Isi warna sampai ke garis di sekelilingnya, dilebihkan sedikit supaya tidak ada celah putih di tepi garis */
  private fill(ink: number, fx: number, fy: number) {
    const { width: w, height: h } = this.canvas,
      img = this.g.getImageData(0, 0, w, h),
      d = img.data;
    const x0 = Math.min(w - 1, Math.round(fx * SCALE)),
      y0 = Math.min(h - 1, Math.round(fy * SCALE)),
      k = (y0 * w + x0) * 4,
      [r, g, b] = [d[k], d[k + 1], d[k + 2]],
      [R, G, B] = rgb[ink];
    if (r === R && g === G && b === B) return;
    const same = (i: number) => {
      const p = i * 4;
      return (
        Math.abs(d[p] - r) + Math.abs(d[p + 1] - g) + Math.abs(d[p + 2] - b) <
        90
      );
    };
    const seen = new Uint8Array(w * h),
      stack = [y0 * w + x0];
    while (stack.length) {
      const i = stack.pop()!,
        y = Math.floor(i / w) * w;
      if (seen[i] || !same(i)) continue;
      let a = i,
        z = i;
      while (a > y && !seen[a - 1] && same(a - 1)) a--;
      while (z < y + w - 1 && !seen[z + 1] && same(z + 1)) z++;
      for (let x = a, up = false, down = false; x <= z; x++) {
        seen[x] = 1;
        const u = y > 0 && !seen[x - w] && same(x - w),
          v = y < (h - 1) * w && !seen[x + w] && same(x + w);
        if (u && !up) stack.push(x - w);
        if (v && !down) stack.push(x + w);
        up = u;
        down = v;
      }
    }
    const put = (i: number) => {
      const p = i * 4;
      d[p] = R;
      d[p + 1] = G;
      d[p + 2] = B;
    };
    for (let i = 0; i < seen.length; i++)
      if (seen[i]) {
        put(i);
        if (i % w && !seen[i - 1]) put(i - 1);
        if ((i + 1) % w && !seen[i + 1]) put(i + 1);
        if (i >= w && !seen[i - w]) put(i - w);
        if (i < w * (h - 1) && !seen[i + w]) put(i + w);
      }
    this.g.putImageData(img, 0, 0);
  }
  /** Salinan kecil untuk galeri di halaman hasil */
  shot() {
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 360;
    c.getContext("2d")!.drawImage(this.canvas, 0, 0, 480, 360);
    return c.toDataURL("image/jpeg", 0.85);
  }
}
