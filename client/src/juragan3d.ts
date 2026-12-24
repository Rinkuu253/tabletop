// Papan Monopoly 3D: petak bergambar, bangunan yang jatuh ke lahannya, pion berhuruf, dan dua dadu.
import { BoxGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Material, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { BOARD, TAX, type Theme } from "../../server/src/juragan-data";
import { spot } from "./juraganspot";
import { canvasTexture, FONT, kit, loop, paper } from "./kit3d";
import { COLORS, die3d, textIn, troop } from "./pieces3d";
import type { Fits } from "./useStage";

export interface JuraganScene {
  own: { tile: number; level: number; rent: number; color: number }[];
  pot: number;
  pawns: { key: string; color: number; tile: number; letter: string; lit: boolean }[];
  dice: [number, number]; rolling: boolean;
  /** Petak yang sedang ditawarkan */
  offer: number | null;
  /** Petak di tengah kamera, dan lebar petak yang diinginkan di layar (0 = seluruh papan) */
  look: number; want: number;
}
export interface JuraganStage extends Fits { draw(s: JuraganScene): void; /** Petak di titik itu */ pick(x: number, y: number): number | null }
/** Lebar petak di layar kalau seluruh papan terlihat, dan letak tulisan tengah papan */
export interface JuraganFit { cell: number; x: number; y: number }

const GROUPS = ["#8a5a34", "#2f9fb8", "#c2408f", "#e07b1a", "#d9381e", "#2b8449", "#2f6fc4"];
/** Satu petak = 2 satuan three.js */
const S = 2;
const OFF: [number, number][] = [[0.3, 0.72], [0.7, 0.72], [0.3, 0.46], [0.7, 0.46], [0.5, 0.6], [0.5, 0.86]];

function paint(g: CanvasRenderingContext2D, theme: Theme, s: JuraganScene) {
  g.fillStyle = "#1f6b57"; g.fillRect(0, 0, 7, 7);
  // Tengah papan: kain hijau dengan bingkai emas dan nama temanya
  g.strokeStyle = "#e9bd55"; g.lineWidth = 0.03; g.strokeRect(1.18, 1.18, 4.64, 4.64);
  g.save(); g.translate(3.5, 3.5); g.fillStyle = "rgb(255 255 255 / .07)";
  for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.ellipse(0, -1.15, 0.34, 0.85, 0, 0, 7); g.fill(); }
  g.restore();
  g.fillStyle = "#ffe9b0"; textIn(g, "MONOPOLY", 3.5, 1.42, 4, 1, 0.62);
  g.fillStyle = "#d5efe4"; textIn(g, theme.name, 3.5, 2.08, 4, 1, 0.24, 700);
  BOARD.forEach((t, i) => {
    const [r, c] = spot(i), own = s.own.find((o) => o.tile === i), x = c + 0.5;
    g.save(); g.beginPath(); g.rect(c, r, 1, 1); g.clip();
    const bg = { start: "#c9efc6", jail: "#f7d2c6", gotojail: "#f7d2c6", card: "#e6d8f5", tax: "#f3e3c0", free: "#cfe4f7", station: "#dfe6ee", prop: "#fffaf0" }[t.t];
    g.fillStyle = "#6d5b41"; g.fillRect(c, r, 1, 1);
    g.fillStyle = bg; g.fillRect(c + 0.012, r + 0.012, 0.976, 0.976);
    if (t.t === "prop") { g.fillStyle = GROUPS[t.group]; g.fillRect(c + 0.012, r + 0.012, 0.976, 0.24); }
    if (own) { g.strokeStyle = COLORS[own.color]; g.lineWidth = 0.075; g.strokeRect(c + 0.05, r + 0.05, 0.9, 0.9); }
    g.fillStyle = "#172033";
    const end = textIn(g, theme.tiles[i], x, r + (t.t === "prop" ? 0.3 : 0.12), own ? 0.78 : 0.86, 2, 0.165);
    const price = "price" in t ? t.price : 0;
    const note = price ? (own ? `sewa ${own.rent}` : String(price)) : t.t === "tax" ? `bayar ${TAX}` : t.t === "free" && s.pot > 0 ? `kas ${s.pot}` : "";
    if (note) { g.fillStyle = own ? COLORS[own.color] : "#5a6478"; textIn(g, note, x, r + 0.78, 0.84, 1, 0.14, 700); }
    const icon = { start: "\u2191", jail: "", gotojail: "!", card: "?", tax: "%", free: "P", station: "", prop: "" }[t.t], mid = (end + r + (note ? 0.78 : 0.94)) / 2;
    if (icon) {
      g.fillStyle = { start: "#2b8449", gotojail: "#c8321e", card: "#7a45a8", tax: "#a8721a", free: "#2359a3" }[t.t as "start"];
      g.beginPath(); g.arc(x, mid, 0.17, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = `800 0.24px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(icon, x, mid + 0.012);
    }
    if (t.t === "station") { g.fillStyle = "#33415c"; g.beginPath(); g.roundRect(x - 0.2, mid - 0.12, 0.4, 0.2, 0.05); g.fill(); g.fillStyle = "#ffd75e"; for (const k of [-0.13, 0, 0.13]) g.fillRect(x + k - 0.04, mid - 0.08, 0.08, 0.08); g.fillStyle = "#111"; for (const k of [-0.11, 0.11]) { g.beginPath(); g.arc(x + k, mid + 0.1, 0.04, 0, 7); g.fill(); } }
    if (t.t === "jail") { g.strokeStyle = "#7a2b1c"; g.lineWidth = 0.035; g.strokeRect(x - 0.18, mid - 0.15, 0.36, 0.3); for (const k of [-0.09, 0, 0.09]) { g.beginPath(); g.moveTo(x + k, mid - 0.15); g.lineTo(x + k, mid + 0.15); g.stroke(); } }
    g.restore();
  });
}

export function juragan3d(canvas: HTMLCanvasElement, theme: Theme, calm: boolean, onFit: (f: JuraganFit) => void, giveUp: () => void): JuraganStage {
  let last: JuraganScene | null = null, painted = "", cell = 100;
  const k = kit(canvas, 12, () => { if (last) { painted = ""; self.draw(last); } }, giveUp), { own, world } = k;
  const board = new Group(); board.position.set(-3.5 * S, 0, -3.5 * S); world.add(board);
  const slab = new Mesh(own(new RoundedBoxGeometry(7.4 * S, 0.9, 7.4 * S, 4, 0.22)), own(new MeshStandardMaterial({ color: "#6b3f1d", roughness: 0.45 })));
  slab.position.y = -0.47; slab.castShadow = slab.receiveShadow = true; world.add(slab);
  const [c, g] = paper(2016, 2016), map = own(canvasTexture(c));
  g.scale(288, 288);
  const top = new Mesh(own(new PlaneGeometry(7 * S, 7 * S)), own(new MeshStandardMaterial({ map, roughness: 0.6 })));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; world.add(top);
  // Tumpukan kartu nasib di tengah papan
  const deck = new Mesh(own(new RoundedBoxGeometry(1.5, 0.3, 2.05, 3, 0.08)), own(new MeshStandardMaterial({ color: "#7a45a8", roughness: 0.4 })));
  deck.position.set(-3.1, 0.15, -0.1); deck.rotation.y = 0.4; deck.castShadow = true; world.add(deck);

  const flat = (color: string, roughness = 0.6) => own(new MeshStandardMaterial({ color, roughness }));
  const wall = flat("#fff3dc"), brick = flat("#e8c9a0"), glass = flat("#7fc4e8", 0.2), door = flat("#6b3f1d"), white = flat("#ffffff");
  const roofs = COLORS.map((x) => flat(x, 0.45));
  const cube = own(new BoxGeometry(1, 1, 1)), cone = own(new ConeGeometry(0.72, 0.42, 4).rotateY(Math.PI / 4));
  /** 1 rumah, 2 ruko bertenda, 3 gedung tinggi; atapnya warna pemilik */
  const building = (level: number, color: number) => {
    const b = new Group(), roof = roofs[color];
    const add = (m: Material, w: number, h: number, d: number, x: number, y: number, z: number) => { const o = new Mesh(cube, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; b.add(o); };
    if (level === 1) {
      add(wall, 0.72, 0.36, 0.44, 0, 0.18, 0); add(door, 0.14, 0.24, 0.02, 0.05, 0.12, 0.225); add(glass, 0.14, 0.13, 0.02, -0.2, 0.2, 0.225);
      const o = new Mesh(cone, roof); o.scale.set(0.86, 0.9, 0.6); o.position.y = 0.52; o.castShadow = true; b.add(o);
    } else if (level === 2) {
      add(brick, 1.05, 0.66, 0.46, 0, 0.33, 0); add(roof, 1.13, 0.08, 0.52, 0, 0.7, 0); add(roof, 1.08, 0.05, 0.2, 0, 0.31, 0.3);
      for (const x of [-0.33, 0, 0.33]) { add(glass, 0.2, 0.16, 0.02, x, 0.5, 0.235); add(x ? glass : door, 0.24, 0.24, 0.02, x, 0.13, 0.235); }
    } else {
      add(white, 0.84, 1.1, 0.46, 0, 0.55, 0); add(roof, 0.92, 0.09, 0.52, 0, 1.13, 0); add(roof, 0.34, 0.14, 0.26, 0.1, 1.24, 0); add(roof, 1.2, 0.2, 0.5, 0, 0.1, 0);
      for (const y of [0.36, 0.6, 0.84]) for (const x of [-0.26, 0, 0.26]) add(glass, 0.16, 0.14, 0.02, x, y, 0.235);
    }
    return b;
  };
  const built = new Map<number, { key: string; g: Group; t0: number }>();
  const DROP = calm ? 0 : 420;

  const gold = own(new MeshBasicMaterial({ color: "#ffd75e" })), frameG = new Group();
  for (const [w, d, x, z] of [[2, 0.12, 0, -0.97], [2, 0.12, 0, 0.97], [0.12, 2, -0.97, 0], [0.12, 2, 0.97, 0]]) { const m = new Mesh(cube, gold); m.scale.set(w, 0.06, d); m.position.set(x, 0.03, z); frameG.add(m); }
  frameG.visible = false; board.add(frameG);

  const pawns = troop(own, board, calm ? 0 : 120), dice = [die3d(own, 1.05), die3d(own, 1.05, 2)];
  for (const d of dice) world.add(d.g);
  // Kamera: titik yang dituju bergeser halus
  const goal = new Vector3(), eye = new Vector3();
  let zoom = 1, prev = 0, placed = false;
  const frame = (now: number) => {
    const walking = pawns.frame(now), a = dice[0].frame(now), b = dice[1].frame(now);
    let moving = walking || a || b;
    for (const x of built.values()) {
      const u = DROP ? Math.min(1, (now - x.t0) / DROP) : 1;
      // Jatuh lalu memantul sedikit
      x.g.position.y = u < 0.6 ? (1 - (u / 0.6) ** 2) * 4 : Math.sin(((u - 0.6) / 0.4) * Math.PI) * 0.25;
      if (u < 1) moving = true;
    }
    if (zoom > 1) {
      const dt = Math.min(100, now - prev);
      if (eye.distanceTo(goal) > 0.02) { eye.lerp(goal, calm || !placed ? 1 : 1 - Math.exp(-dt / 130)); moving = true; }
      k.look(eye, zoom);
    }
    placed = true; prev = now;
    k.render();
    return moving;
  };
  const run = loop("juragan", frame);
  let box: [number, number, boolean] | null = null;
  const focus = (s: JuraganScene) => {
    const [r, col] = spot(s.look);
    goal.set((col - 3) * S, 0, (r - 3) * S);
    zoom = s.want ? Math.max(1, s.want / cell) : 1;
    const near = (n: number) => Math.max(1.85, Math.min(4.15, n));
    // Seluruh papan: dadu di tengah. Kamera dekat: dadu di samping pion yang jalan.
    const x = s.want ? (near(col) - 3) * S : 0.5, z = s.want ? (near(r) - 3) * S : -0.15;
    dice[0].rest.x = x - 0.75; dice[1].rest.x = x + 0.75; dice[0].rest.z = z; dice[1].rest.z = z + 0.25;
    deck.visible = !s.want;
  };
  const self: JuraganStage = {
    resize(width, height, portrait) {
      box = [width, height, portrait];
      const e = 3.7 * S;
      k.fit([-e, e].flatMap((x) => [-e, e].flatMap((z) => [-0.9, z < 0 ? 1.1 : 0].map((y) => new Vector3(x, y, z)))), portrait ? 1.15 : 1.05, width, height);
      const px = (x: number, z: number) => { const p = new Vector3(x, 0, z).project(k.camera); return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height]; };
      cell = px(S / 2, 0)[0] - px(-S / 2, 0)[0];
      const [x, y] = px(0, 2.6);
      if (last) focus(last);
      placed = false;
      onFit({ cell, x, y });
      frame(performance.now()); run.wake();
    },
    pick(clientX, clientY) {
      const p = k.pick(clientX, clientY, 0, board);
      if (!p) return null;
      // Sentuhan di bingkai papan dihitung ke petak terdekat
      const cellOf = (n: number) => { const q = n / S; return q < -0.4 || q > 7.4 ? -1 : Math.max(0, Math.min(6, Math.floor(q))); }, x = cellOf(p.x), z = cellOf(p.z);
      const i = BOARD.findIndex((_, n) => { const [r, col] = spot(n); return x === col && z === r; });
      return i < 0 ? null : i;
    },
    draw(s) {
      const now = performance.now(), key = JSON.stringify([s.own, s.pot]), wide = !!last?.want !== !!s.want;
      if (key !== painted) { painted = key; paint(g, theme, s); map.needsUpdate = true; }
      for (const [tile, b] of built) if (!s.own.some((o) => o.tile === tile && o.level && `${o.level}/${o.color}` === b.key)) { board.remove(b.g); built.delete(tile); }
      for (const o of s.own) if (o.level && !built.has(o.tile)) {
        const b = building(o.level, o.color), [r, col] = spot(o.tile);
        b.position.set((col + 0.5) * S, 0, (r + 0.15) * S); board.add(b);
        built.set(o.tile, { key: `${o.level}/${o.color}`, g: b, t0: last ? now : 0 });
      }
      frameG.visible = s.offer !== null;
      if (s.offer !== null) { const [r, col] = spot(s.offer); frameG.position.set((col + 0.5) * S, 0, (r + 0.5) * S); }
      pawns.put(s.pawns.map((q) => {
        const here = s.pawns.filter((x) => x.tile === q.tile), [r, col] = spot(q.tile), [ox, oz] = OFF[here.length === 1 ? 4 : here.indexOf(q)];
        return { key: q.key, color: q.color, x: (col + ox) * S, z: (r + oz) * S, size: here.length > 1 ? 0.78 : 0.92, lit: q.lit, letter: q.letter };
      }), now);
      focus(s);
      dice.forEach((d, i) => d.show(s.dice[i], s.rolling, now));
      last = s;
      if (wide && box) self.resize(...box);
      run.wake();
    },
    dispose() { run.stop(); k.dispose(); },
  };
  return self;
}
