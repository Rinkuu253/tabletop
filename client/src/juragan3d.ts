// Papan Monopoly 3D: petak bergambar, bangunan yang jatuh ke lahannya, pion berhuruf, dan dua dadu.
import { BoxGeometry, ConeGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Material, Object3D, ShadowMaterial, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LANDMARK, SIZE, TAX, type Theme } from "../../server/src/juragan-data";
import { CELLS, SIDE, spot } from "./juraganspot";
import { canvasTexture, FONT, kit, loop, paper } from "./kit3d";
import { COLORS, die3d, textIn, troop } from "./pieces3d";
import { MOST, PILE, piles } from "./uang";
import type { Fits } from "./useStage";

export interface JuraganScene {
  own: { tile: number; level: number; /** Tulisan sewanya */ rent: string; color: number; name: string }[];
  pot: number;
  pawns: { key: string; color: number; tile: number; letter: string; lit: boolean }[];
  dice: [number, number]; rolling: boolean;
  /** Uang tiap pemain, mulai dari kamu lalu searah jarum jam */
  money: { name: string; cash: number; color: number; lit: boolean; out: boolean }[];
  /** Petak yang sedang ditawarkan */
  offer: number | null;
  /** Petak di tengah kamera, dan lebar petak yang diinginkan di layar (0 = seluruh papan) */
  look: number; want: number;
}
export interface JuraganStage extends Fits { draw(s: JuraganScene): void; /** Petak di titik itu */ pick(x: number, y: number): number | null; /** Titik layar tumpukan uang pemain ke-i di `money`, null = tengah papan; null kalau tidak sedang terlihat */ purse(i: number | null): { x: number; y: number } | null }
/** Lebar petak di layar kalau seluruh papan terlihat, dan letak tulisan tengah papan */
export interface JuraganFit { cell: number; x: number; y: number }

const FELT: Record<Theme["id"], string> = { normal: "#1f6b57", wni: "#8c3a2b", it: "#1f4272", corporate: "#4a4560" };
const GROUPS = ["#8a5a34", "#2f9fb8", "#c2408f", "#e07b1a", "#d9381e", "#d9a514", "#2b8449", "#2f6fc4"];
/** Lebar petak dalam satuan three.js; papannya selalu 14 satuan */
const S = 14 / CELLS;
/** Pion berdiri di pinggir petak supaya nama petak dan pemiliknya tetap terbaca */
const OFF: [number, number][] = [[0.84, 0.62], [0.16, 0.62], [0.84, 0.3], [0.16, 0.3], [0.5, 0.5], [0.5, 0.24]];

function paint(g: CanvasRenderingContext2D, theme: Theme, s: JuraganScene) {
  g.fillStyle = FELT[theme.id]; g.fillRect(0, 0, CELLS, CELLS);
  // Tengah papan: kain warna temanya dengan bingkai emas dan nama temanya
  g.strokeStyle = "#e9bd55"; g.lineWidth = 0.05; g.strokeRect(1.25, 1.25, CELLS - 2.5, CELLS - 2.5);
  g.save(); g.translate(CELLS / 2, CELLS / 2); g.fillStyle = "rgb(255 255 255 / .07)";
  for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.ellipse(0, -2.2, 0.62, 1.6, 0, 0, 7); g.fill(); }
  g.restore();
  g.fillStyle = "#ffe9b0"; textIn(g, "MONOPOLY", CELLS / 2, 2.1, 7, 1, 1.05);
  g.fillStyle = "#d5efe4"; textIn(g, theme.name, CELLS / 2, 3.25, 7, 1, 0.42, 700);
  theme.board.forEach((t, i) => {
    const [r, c] = spot(i), own = s.own.find((o) => o.tile === i), x = c + 0.5;
    g.save(); g.beginPath(); g.rect(c, r, 1, 1); g.clip();
    const bg = { start: "#c9efc6", jail: "#f7d2c6", gotojail: "#f7d2c6", card: "#e6d8f5", tax: "#f3e3c0", free: "#cfe4f7", station: "#dfe6ee", util: "#e3eef0", prop: "#fffaf0" }[t.t];
    g.fillStyle = "#6d5b41"; g.fillRect(c, r, 1, 1);
    g.fillStyle = bg; g.fillRect(c + 0.012, r + 0.012, 0.976, 0.976);
    if (t.t === "prop") { g.fillStyle = GROUPS[t.group]; g.fillRect(c + 0.012, r + 0.012, 0.976, 0.21); }
    // Pita pemilik: warna dan namanya, supaya tidak tertukar dengan warna kelompok di atas petak
    if (own) {
      g.fillStyle = COLORS[own.color]; g.fillRect(c + 0.012, r + 0.63, 0.976, 0.358);
      g.fillStyle = "#fff"; textIn(g, own.name, x, r + 0.65, 0.92, 1, 0.19); textIn(g, own.rent, x, r + 0.845, 0.92, 1, 0.125, 700);
    }
    g.fillStyle = "#172033";
    const end = textIn(g, theme.tiles[i], x, r + (t.t === "prop" ? 0.245 : 0.07), 0.93, 2, 0.18);
    const price = "price" in t ? t.price : 0;
    const note = own ? "" : price ? String(price) : t.t === "tax" ? `bayar ${TAX}` : t.t === "free" && s.pot > 0 ? `kas ${s.pot}` : "";
    if (note) { g.fillStyle = "#5a6478"; textIn(g, note, x, r + 0.79, 0.9, 1, 0.17, 700); }
    const icon = { start: "\u2191", jail: "", gotojail: "!", card: "?", tax: "%", free: "P", station: "", util: "", prop: "" }[t.t], mid = (end + r + (own ? 0.65 : note ? 0.79 : 0.95)) / 2;
    if (icon) {
      g.fillStyle = { start: "#2b8449", gotojail: "#c8321e", card: "#7a45a8", tax: "#a8721a", free: "#2359a3" }[t.t as "start"];
      g.beginPath(); g.arc(x, mid, 0.17, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = `800 0.24px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(icon, x, mid + 0.012);
    }
    if (t.t === "util") { g.fillStyle = "#e0a100"; g.beginPath(); for (const [px, py] of [[0.03, -0.15], [-0.1, 0.03], [-0.01, 0.03], [-0.04, 0.15], [0.1, -0.03], [0.01, -0.03]]) g.lineTo(x + px, mid + py); g.fill(); }
    if (t.t === "station") { g.fillStyle = "#33415c"; g.beginPath(); g.roundRect(x - 0.2, mid - 0.12, 0.4, 0.2, 0.05); g.fill(); g.fillStyle = "#ffd75e"; for (const k of [-0.13, 0, 0.13]) g.fillRect(x + k - 0.04, mid - 0.08, 0.08, 0.08); g.fillStyle = "#111"; for (const k of [-0.11, 0.11]) { g.beginPath(); g.arc(x + k, mid + 0.1, 0.04, 0, 7); g.fill(); } }
    if (t.t === "jail") { g.strokeStyle = "#7a2b1c"; g.lineWidth = 0.035; g.strokeRect(x - 0.18, mid - 0.15, 0.36, 0.3); for (const k of [-0.09, 0, 0.09]) { g.beginPath(); g.moveTo(x + k, mid - 0.15); g.lineTo(x + k, mid + 0.15); g.stroke(); } }
    g.restore();
  });
}

export function juragan3d(canvas: HTMLCanvasElement, theme: Theme, calm: boolean, onFit: (f: JuraganFit) => void, giveUp: () => void): JuraganStage {
  let last: JuraganScene | null = null, painted = "", cell = 100;
  const k = kit(canvas, 14, () => { if (last) { painted = counted = ""; self.draw(last); } }, giveUp), { own, world } = k;
  const board = new Group(); board.position.set(-7, 0, -7); world.add(board);
  const slab = new Mesh(own(new RoundedBoxGeometry(14.8, 0.9, 14.8, 4, 0.22)), own(new MeshStandardMaterial({ color: "#6b3f1d", roughness: 0.45 })));
  slab.position.y = -0.47; slab.castShadow = slab.receiveShadow = true; world.add(slab);
  const [c, g] = paper(2420, 2420), map = own(canvasTexture(c));
  g.scale(220, 220);
  const top = new Mesh(own(new PlaneGeometry(14, 14)), own(new MeshStandardMaterial({ map, roughness: 0.6 })));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; world.add(top);
  // Tumpukan kartu nasib di tengah papan
  const deck = new Mesh(own(new RoundedBoxGeometry(1.5, 0.3, 2.05, 3, 0.08)), own(new MeshStandardMaterial({ color: "#7a45a8", roughness: 0.4 })));
  deck.position.set(-3.2, 0.15, 0); deck.rotation.y = 0.4; deck.castShadow = true; world.add(deck);

  const flat = (color: string, roughness = 0.6) => own(new MeshStandardMaterial({ color, roughness }));
  const wall = flat("#fff3dc"), glass = flat("#7fc4e8", 0.2), door = flat("#6b3f1d"), white = flat("#ffffff");
  const roofs = COLORS.map((x) => flat(x, 0.45));
  const cube = own(new BoxGeometry(1, 1, 1)), cone = own(new ConeGeometry(0.72, 0.42, 4).rotateY(Math.PI / 4));
  const goldM = own(new MeshStandardMaterial({ color: "#f0b429", roughness: 0.25, metalness: 0.35 }));
  /** Tingkat 1-3 = sebanyak itu rumah berjajar; tingkat 4 = landmark bermenara emas. Atapnya warna pemilik. */
  const building = (level: number, color: number) => {
    const b = new Group(), roof = roofs[color];
    const add = (m: Material, w: number, h: number, d: number, x: number, y: number, z: number) => { const o = new Mesh(cube, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; b.add(o); };
    const peak = (m: Material, w: number, h: number, d: number, x: number, y: number) => { const o = new Mesh(cone, m); o.scale.set(w, h, d); o.position.set(x, y, 0); o.castShadow = true; b.add(o); };
    if (level < LANDMARK) for (let k = 0; k < level; k++) {
      const x = (k - (level - 1) / 2) * 0.63;
      add(wall, 0.48, 0.34, 0.42, x, 0.17, 0); add(door, 0.11, 0.2, 0.02, x + 0.08, 0.1, 0.215); add(glass, 0.12, 0.11, 0.02, x - 0.12, 0.2, 0.215);
      peak(roof, 0.56, 0.95, 0.56, x, 0.52);
    } else {
      add(roof, 1.7, 0.16, 0.56, 0, 0.08, 0); add(white, 0.42, 0.62, 0.4, -0.58, 0.45, 0); add(white, 0.42, 0.62, 0.4, 0.58, 0.45, 0); add(white, 0.58, 1.05, 0.46, 0, 0.66, 0);
      add(roof, 0.48, 0.07, 0.45, -0.58, 0.79, 0); add(roof, 0.48, 0.07, 0.45, 0.58, 0.79, 0); peak(goldM, 0.66, 1.7, 0.66, 0, 1.5);
      for (const y of [0.36, 0.62, 0.88]) for (const x of [-0.14, 0.14]) add(glass, 0.13, 0.14, 0.02, x, y, 0.235);
      for (const x of [-0.58, 0.58]) for (const y of [0.32, 0.56]) add(glass, 0.22, 0.12, 0.02, x, y, 0.205);
    }
    b.scale.set(S / 2, S / 2.5, S / 2);
    return b;
  };
  const built = new Map<number, { key: string; g: Group; t0: number }>();
  const DROP = calm ? 0 : 420;

  const gold = own(new MeshBasicMaterial({ color: "#ffd75e" })), frameG = new Group();
  for (const [w, d, x, z] of [[S, 0.1, 0, -S / 2], [S, 0.1, 0, S / 2], [0.1, S, -S / 2, 0], [0.1, S, S / 2, 0]]) { const m = new Mesh(cube, gold); m.scale.set(w, 0.06, d); m.position.set(x, 0.03, z); frameG.add(m); }
  frameG.visible = false; board.add(frameG);

  // Uang: satu InstancedMesh untuk semua lembar, dan papan nama tiap pemain
  const [nc, ng] = paper(256, 128);
  ng.fillStyle = "#d8f0d2"; ng.fillRect(0, 0, 256, 128); ng.strokeStyle = "#2f7d4a"; ng.lineWidth = 8; ng.strokeRect(9, 9, 238, 110); ng.lineWidth = 3; ng.strokeRect(20, 20, 216, 88);
  ng.fillStyle = "#2f7d4a"; ng.beginPath(); ng.ellipse(128, 64, 40, 34, 0, 0, 7); ng.fill(); ng.fillStyle = "#fff"; ng.font = `800 40px ${FONT}`; ng.textAlign = "center"; ng.textBaseline = "middle"; ng.fillText("50", 128, 67);
  const face = own(new MeshStandardMaterial({ map: own(canvasTexture(nc)), roughness: 0.8 })), edge = flat("#b9d9b2", 0.9);
  const NW = 0.86, NH = 0.05, ND = 0.44;
  const notes = own(new InstancedMesh(own(new BoxGeometry(NW, NH * 0.86, ND)), [edge, edge, face, edge, edge, edge], 4 * MOST * PILE));
  notes.castShadow = notes.receiveShadow = true; notes.frustumCulled = false; notes.count = 0; world.add(notes);
  const plates = Array.from({ length: 4 }, () => {
    const [pc, pg] = paper(512, 96), tex = own(canvasTexture(pc)), m = new Mesh(own(new PlaneGeometry(3.5, 0.656)), own(new MeshBasicMaterial({ map: tex, transparent: true })));
    m.rotation.x = -Math.PI / 2; m.visible = false; world.add(m); return { m, pg, tex };
  });
  // Lantai tak terlihat yang hanya menangkap bayangan uang di luar papan
  const FLOOR = -0.9, ground = new Mesh(own(new PlaneGeometry(40, 40)), own(new ShadowMaterial({ opacity: 0.28 })));
  ground.rotation.x = -Math.PI / 2; ground.position.y = FLOOR; ground.receiveShadow = true; world.add(ground);
  /** Letak di luar papan: kamu di bawah, lalu kiri, atas, kanan. `flat` = tumpukannya di samping nama, bukan di belakangnya */
  interface Side { x: number; z: number; flat: boolean }
  const B: Side = { x: -1.9, z: 8.35, flat: true }, T: Side = { x: -1.9, z: -8.65, flat: true }, L: Side = { x: -8.75, z: 1, flat: false }, R: Side = { x: 8.75, z: 1, flat: false };
  const sidesFor = (n: number) => (n <= 2 ? [B, T] : n === 3 ? [B, L, R] : [B, L, T, R]);
  let counted = "";
  const lay = new Object3D();
  const showMoney = (list: JuraganScene["money"]) => {
    const key = JSON.stringify(list);
    if (key === counted) return;
    counted = key;
    const at = sidesFor(list.length);
    let n = 0;
    plates.forEach(({ m, pg, tex }, i) => {
      const q = list[i];
      m.visible = !!q;
      if (!q) return;
      const { x, z, flat: side } = at[i];
      m.position.set(x, FLOOR + 0.03, side ? z : z + 0.62); m.scale.set(side ? 1 : 0.68, side ? 1 : 0.86, 1);
      pg.clearRect(0, 0, 512, 96); pg.globalAlpha = q.out ? 0.45 : 1;
      pg.fillStyle = q.lit ? "#ffd75e" : "rgb(6 30 24 / .55)"; pg.beginPath(); pg.roundRect(2, 2, 508, 92, 30); pg.fill();
      pg.fillStyle = COLORS[q.color]; pg.beginPath(); pg.roundRect(9, 9, 494, 78, 24); pg.fill();
      pg.fillStyle = "#fff"; pg.textBaseline = "middle"; pg.textAlign = "right"; pg.font = `800 50px ${FONT}`;
      const sum = q.out ? "bangkrut" : String(q.cash), room = 460 - pg.measureText(sum).width - 24; pg.fillText(sum, 484, 51);
      let size = 44; pg.textAlign = "left"; do { pg.font = `700 ${size}px ${FONT}`; size -= 2; } while (size > 22 && pg.measureText(q.name).width > room);
      pg.fillText(q.name, 28, 51); tex.needsUpdate = true;
      if (q.out) return;
      const all = piles(q.cash), cols = side ? 8 : 2, wide = Math.min(cols, all.length);
      all.forEach((count, k) => {
        const col = k % cols, row = Math.floor(k / cols);
        for (let j = 0; j < count; j++) {
          // Tidak rapi sempurna, tapi selalu sama untuk lembar yang sama
          lay.position.set((side ? x + 2.3 + col * 0.92 : x + (col - (wide - 1) / 2) * 0.92) + (((j * 37 + k * 11) % 7) - 3) * 0.008, FLOOR + NH * (j + 0.5), z - row * 0.5 + (((j * 23 + k * 5) % 5) - 2) * 0.008);
          lay.rotation.y = (((j * 53 + k * 17) % 9) - 4) * 0.012; lay.updateMatrix(); notes.setMatrixAt(n++, lay.matrix);
        }
      });
    });
    notes.count = n; notes.instanceMatrix.needsUpdate = true;
  };

  const pawns = troop(own, board, calm ? 0 : 120), dice = [die3d(own, 0.95), die3d(own, 0.95, 2)];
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
    goal.set((col - SIDE / 2) * S, 0, (r - SIDE / 2) * S);
    zoom = s.want ? Math.max(1, s.want / cell) : 1;
    const near = (n: number) => Math.max(2.3, Math.min(SIDE - 2.3, n));
    // Seluruh papan: dadu di tengah. Kamera dekat: dadu di samping pion yang jalan.
    const x = s.want ? (near(col) - SIDE / 2) * S : 0.5, z = s.want ? (near(r) - SIDE / 2) * S : -0.3;
    dice[0].rest.x = x - 0.75; dice[1].rest.x = x + 0.75; dice[0].rest.z = z; dice[1].rest.z = z + 0.25;
    deck.visible = !s.want;
  };
  const self: JuraganStage = {
    resize(width, height, portrait) {
      box = [width, height, portrait];
      // Seluruh papan: sisakan tempat untuk uang di sekelilingnya. Dari dekat: papannya saja.
      const many = last?.want ? 0 : last?.money.length ?? 4, ex = many > 2 ? 9.95 : 7.4, ez = many === 2 || many === 4 ? 9.1 : 7.4;
      k.fit([-ex, ex].flatMap((x) => [-ez, many ? 8.8 : 7.4].flatMap((z) => [-0.9, z < 0 ? 0.9 : 0].map((y) => new Vector3(x, y, z)))), portrait ? 1.15 : 1.05, width, height);
      const px = (x: number, z: number) => { const p = new Vector3(x, 0, z).project(k.camera); return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height]; };
      cell = px(S / 2, 0)[0] - px(-S / 2, 0)[0];
      const [x, y] = px(0, 2.4);
      if (last) focus(last);
      placed = false;
      onFit({ cell, x, y });
      frame(performance.now()); run.wake();
    },
    purse(i) {
      if (!last || last.want) return null;
      const at = i === null ? new Vector3(0, 0, 0) : (({ x, z, flat: side }: Side) => new Vector3(side ? x + 3 : x, 0, z))(sidesFor(last.money.length)[i]), p = at.project(k.camera), r = canvas.getBoundingClientRect();
      return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
    },
    pick(clientX, clientY) {
      const p = k.pick(clientX, clientY, 0, board);
      if (!p) return null;
      // Sentuhan di bingkai papan dihitung ke petak terdekat
      const cellOf = (n: number) => { const q = n / S; return q < -0.4 || q > CELLS + 0.4 ? -1 : Math.max(0, Math.min(SIDE, Math.floor(q))); }, x = cellOf(p.x), z = cellOf(p.z);
      const i = Array.from({ length: SIZE }, (_, n) => spot(n)).findIndex(([r, col]) => x === col && z === r);
      return i < 0 ? null : i;
    },
    draw(s) {
      const now = performance.now(), key = JSON.stringify([s.own, s.pot]), wide = !!last?.want !== !!s.want || last?.money.length !== s.money.length;
      if (key !== painted) { painted = key; paint(g, theme, s); map.needsUpdate = true; }
      for (const [tile, b] of built) if (!s.own.some((o) => o.tile === tile && o.level && `${o.level}/${o.color}` === b.key)) { board.remove(b.g); built.delete(tile); }
      for (const o of s.own) if (o.level && !built.has(o.tile)) {
        const b = building(o.level, o.color), [r, col] = spot(o.tile);
        b.position.set((col + 0.5) * S, 0, (r + 0.13) * S); board.add(b);
        built.set(o.tile, { key: `${o.level}/${o.color}`, g: b, t0: last ? now : 0 });
      }
      frameG.visible = s.offer !== null;
      if (s.offer !== null) { const [r, col] = spot(s.offer); frameG.position.set((col + 0.5) * S, 0, (r + 0.5) * S); }
      pawns.put(s.pawns.map((q) => {
        const here = s.pawns.filter((x) => x.tile === q.tile), [r, col] = spot(q.tile), [ox, oz] = OFF[here.indexOf(q)];
        return { key: q.key, color: q.color, x: (col + ox) * S, z: (r + oz) * S, size: 0.56, lit: q.lit, letter: q.letter };
      }), now);
      focus(s);
      notes.visible = !s.want;
      showMoney(s.want ? [] : s.money);
      dice.forEach((d, i) => d.show(s.dice[i], s.rolling, now));
      last = s;
      if (wide && box) self.resize(...box);
      run.wake();
    },
    dispose() { run.stop(); k.dispose(); },
  };
  return self;
}
