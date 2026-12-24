// Papan ular di canvas. Badannya digambar sebagai satu garis tebal yang meluncur di antara dua langkah.
import { H, LAMA, W, type Bonus, type Run } from "./rules";

const FRUIT = ["#e23b2e", "#f08a24", "#8b3fae", "#d62f6b", "#c6b51d"];
type C = CanvasRenderingContext2D;
const dot = (c: C, x: number, y: number, r: number, fill: string) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); };

export function fruit(c: C, kind: number, r = .36) {
  dot(c, .03, .08, r, "rgb(0 0 0 / .2)"); dot(c, 0, 0, r, FRUIT[kind]); dot(c, -r * .35, -r * .38, r * .2, "rgb(255 255 255 / .65)");
  c.strokeStyle = "#1f6e3b"; c.lineWidth = .08; c.lineCap = "round"; c.beginPath(); c.moveTo(0, -r * .85); c.lineTo(.02, -r * 1.3); c.stroke();
  c.fillStyle = "#2f9a52"; c.beginPath(); c.ellipse(.15, -r * 1.25, .15, .07, -.5, 0, 7); c.fill();
}
export function bonus(c: C, kind: Bonus) {
  dot(c, .03, .07, .45, "rgb(0 0 0 / .22)"); dot(c, 0, 0, .45, { emas: "#7a4a00", gunting: "#1d5a8f", bintang: "#5b2b91", cabai: "#8d1d0a" }[kind]);
  c.lineCap = "round"; c.lineJoin = "round";
  if (kind === "emas") { dot(c, 0, 0, .3, "#ffd23f"); dot(c, 0, 0, .2, "#f2a91e"); }
  if (kind === "gunting") {
    c.strokeStyle = "#fff"; c.lineWidth = .075; c.beginPath(); c.moveTo(-.14, .12); c.lineTo(.13, -.3); c.moveTo(.14, .12); c.lineTo(-.13, -.3); c.stroke();
    for (const x of [-.17, .17]) { c.beginPath(); c.arc(x, .2, .09, 0, 7); c.stroke(); }
  }
  if (kind === "bintang") { c.fillStyle = "#ffd23f"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? .14 : .33; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); }
  if (kind === "cabai") {
    c.fillStyle = "#ff5a36"; c.beginPath(); c.moveTo(-.18, -.17); c.quadraticCurveTo(.12, -.28, .13, -.02); c.quadraticCurveTo(.13, .22, -.17, .3); c.quadraticCurveTo(-.02, .08, -.18, -.17); c.fill();
    c.strokeStyle = "#7fd06a"; c.lineWidth = .08; c.beginPath(); c.moveTo(-.03, -.2); c.quadraticCurveTo(0, -.33, .12, -.33); c.stroke();
  }
}
export function rock(c: C) {
  c.fillStyle = "rgb(0 0 0 / .22)"; c.beginPath(); c.ellipse(.03, .3, .46, .18, 0, 0, 7); c.fill();
  c.fillStyle = "#6d7686"; c.beginPath(); c.moveTo(-.45, .32); c.lineTo(-.4, -.12); c.lineTo(-.12, -.42); c.lineTo(.25, -.36); c.lineTo(.45, .02); c.lineTo(.42, .33); c.closePath(); c.fill();
  c.fillStyle = "#99a3b3"; c.beginPath(); c.moveTo(-.4, -.12); c.lineTo(-.12, -.42); c.lineTo(.25, -.36); c.lineTo(.05, -.08); c.closePath(); c.fill();
}

/** Titik-titik badan yang dibuka dari tepi tembus, jadi satu garis yang tidak putus. Kepala dulu */
function unroll(body: number[]) {
  const p = [[body[0] % W, Math.floor(body[0] / W)]];
  for (let i = 1; i < body.length; i++) {
    let dx = (body[i] % W) - (body[i - 1] % W), dy = Math.floor(body[i] / W) - Math.floor(body[i - 1] / W);
    if (dx > 1) dx -= W; if (dx < -1) dx += W; if (dy > 1) dy -= H; if (dy < -1) dy += H;
    p.push([p[i - 1][0] + dx, p[i - 1][1] + dy]);
  }
  return p;
}

/** f: 0 sampai 1, sejauh mana langkah terakhir sudah berjalan. t: detik, untuk denyut */
export function paint(c: C, px: number, r: Run, before: number[], f: number, t: number, dark: boolean) {
  c.setTransform(px, 0, 0, px, 0, 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { c.fillStyle = dark ? ((x + y) % 2 ? "#26402f" : "#2b4835") : (x + y) % 2 ? "#cfe59a" : "#d9edaa"; c.fillRect(x, y, 1.02, 1.02); }
  const at = (k: number, draw: () => void, s = 1) => { c.save(); c.translate((k % W) + .5, Math.floor(k / W) + .5); c.scale(s, s); draw(); c.restore(); };
  if (r.soon) at(r.soon.at, () => { c.globalAlpha = .45 + .35 * Math.sin(t * 9); c.strokeStyle = "#d9381e"; c.lineWidth = .09; c.setLineDash([.16, .13]); c.strokeRect(-.4, -.4, .8, .8); c.beginPath(); c.moveTo(-.18, -.18); c.lineTo(.18, .18); c.moveTo(.18, -.18); c.lineTo(-.18, .18); c.stroke(); });
  r.rocks.forEach((k) => at(k, () => rock(c)));
  if (r.food >= 0) at(r.food, () => fruit(c, r.kind), 1 + .07 * Math.sin(t * 5));
  if (r.bonus) { const b = r.bonus; at(b.at, () => { bonus(c, b.kind); c.strokeStyle = "#fff"; c.lineWidth = .08; c.beginPath(); c.arc(0, 0, .5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (b.left / LAMA[b.kind])); c.stroke(); }, b.left < 14 ? 1 + .1 * Math.sin(t * 16) : 1.08); }

  // Badan: dari kepala yang sedang masuk petak baru sampai ekor yang sedang keluar dari petak lama
  const full = unroll(before.length > r.body.length || before.at(-1) === r.body.at(-1) || r.body[0] === before[0] ? r.body : [...r.body, before.at(-1)!]);
  const pts = full.map(([x, y]) => [x, y]);
  if (r.body[0] !== before[0] && pts.length > 1) {
    pts[0] = [full[1][0] + (full[0][0] - full[1][0]) * f, full[1][1] + (full[0][1] - full[1][1]) * f];
    if (full.length > r.body.length) { const n = full.length; pts[n - 1] = [full[n - 1][0] + (full[n - 2][0] - full[n - 1][0]) * f, full[n - 1][1] + (full[n - 2][1] - full[n - 1][1]) * f]; }
  }
  const [hx, hy] = pts[0], [vx, vy] = [Math.sign(full[0][0] - full[1][0]), Math.sign(full[0][1] - full[1][1])];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const skin = r.dead ? "#8b93a1" : r.star ? `hsl(${(t * 260) % 360} 70% 45%)` : r.hot ? "#c8401f" : "#1f7a52", belly = r.dead ? "#c3c9d3" : r.star ? "#fff" : r.hot ? "#ffc14d" : "#8fd16a";
  c.lineJoin = "round"; c.lineCap = "round";
  for (let ox = Math.floor((Math.min(...xs) - 1) / W); ox <= Math.floor((Math.max(...xs) + 1) / W); ox++) for (let oy = Math.floor((Math.min(...ys) - 1) / H); oy <= Math.floor((Math.max(...ys) + 1) / H); oy++) {
    c.save(); c.translate(.5 - ox * W, .5 - oy * H);
    const line = (w: number, col: string, dx = 0, dy = 0) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy))); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
    c.globalAlpha = r.star ? .8 : 1;
    line(.74, "rgb(0 0 0 / .18)", .05, .12); line(.74, skin);
    c.setLineDash([.02, .48]); line(.24, belly); c.setLineDash([]);
    c.translate(hx, hy); c.rotate(Math.atan2(vy, vx));
    if (!r.dead && t % 2.4 < .3) { c.strokeStyle = "#d9381e"; c.lineWidth = .07; c.beginPath(); c.moveTo(.4, 0); c.lineTo(.66, 0); c.lineTo(.78, -.09); c.moveTo(.66, 0); c.lineTo(.78, .09); c.stroke(); }
    c.fillStyle = skin; c.beginPath(); c.ellipse(.04, 0, .5, .45, 0, 0, 7); c.fill();
    for (const s of [-1, 1]) {
      if (r.dead) { c.strokeStyle = "#10141c"; c.lineWidth = .07; c.beginPath(); c.moveTo(.06, s * .22 - .09); c.lineTo(.24, s * .22 + .09); c.moveTo(.24, s * .22 - .09); c.lineTo(.06, s * .22 + .09); c.stroke(); }
      else { dot(c, .13, s * .22, .15, "#fff"); dot(c, .19, s * .22, .08, "#10141c"); }
    }
    c.restore();
  }
}
