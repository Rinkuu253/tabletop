// Papan ludo 3D: papan kayu, pion berdiri yang melompat dari petak ke petak, dan dadu yang benar-benar berguling.
import { Euler, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RingGeometry, SphereGeometry, Vector2, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvasTexture, kit, loop, paper } from "./kit3d";
import { FPS } from "./pace";
import type { Fits } from "./useStage";

export interface LudoScene {
  /** x dan y = titik tengah petak di papan 15x15 */
  pawns: { key: string; color: number; x: number; y: number; can: boolean; small: boolean }[];
  die: number; rolling: boolean;
}
export interface LudoStage extends Fits { draw(s: LudoScene): void; /** Pion yang boleh jalan di dekat titik itu */ pick(x: number, y: number): string | null }
export const INKS = ["#dc3d24", "#2f6fc4", "#2f9350", "#c97a1c"];

/** `paint` menggambar papan 15x15 satuan; dipanggil sekali */
export function ludo3d(canvas: HTMLCanvasElement, paint: (g: CanvasRenderingContext2D) => void, calm: boolean, giveUp: () => void): LudoStage {
  let last: LudoScene | null = null;
  const k = kit(canvas, 12, () => { if (last) self.draw(last); }, giveUp), { own, world } = k;
  const board = new Group(); board.position.set(-7.5, 0, -7.5); world.add(board);

  const [c, g] = paper(1500, 1500);
  g.scale(100, 100); paint(g);
  const wood = own(new MeshStandardMaterial({ color: "#7a4a22", roughness: 0.45 }));
  const slab = new Mesh(own(new RoundedBoxGeometry(16.4, 0.9, 16.4, 4, 0.22)), wood); slab.position.y = -0.47; slab.castShadow = slab.receiveShadow = true; world.add(slab);
  const top = new Mesh(own(new PlaneGeometry(15, 15)), own(new MeshStandardMaterial({ map: own(canvasTexture(c)), roughness: 0.55 }))); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; world.add(top);

  const shape = own(new LatheGeometry([[0, 0], [0.36, 0], [0.38, 0.07], [0.33, 0.16], [0.2, 0.3], [0.13, 0.55], [0.12, 0.72], [0.2, 0.78], [0.2, 0.84], [0.1, 0.88]].map(([x, y]) => new Vector2(x, y)), 32));
  const head = own(new SphereGeometry(0.235, 24, 18)), halo = own(new RingGeometry(0.42, 0.56, 36));
  const skin = INKS.map((color) => own(new MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.05 })));
  const gold = own(new MeshBasicMaterial({ color: "#ffd75e" }));
  interface Pawn { g: Group; ring: Mesh; from: Vector3; to: Vector3; t0: number; size: number }
  const pawns = new Map<string, Pawn>();

  // Dadu: tiap sisi satu gambar, urutan bahan three.js +x -x +y -y +z -z
  const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const side = (n: number) => {
    const [dc, d] = paper(128, 128); d.fillStyle = "#fffdf7"; d.fillRect(0, 0, 128, 128);
    for (const i of pips[n]) { d.fillStyle = n === 1 ? "#d9381e" : "#10141c"; d.beginPath(); d.arc(32 + (i % 3) * 32, 32 + Math.floor(i / 3) * 32, n === 1 ? 17 : 11.5, 0, 7); d.fill(); }
    return own(new MeshStandardMaterial({ map: own(canvasTexture(dc)), roughness: 0.3 }));
  };
  const cube = new Group();
  const skinDie = own(new MeshStandardMaterial({ color: "#fffdf7", roughness: 0.3 }));
  const core = new Mesh(own(new RoundedBoxGeometry(1.5, 1.5, 1.5, 4, 0.24)), skinDie); core.castShadow = true; cube.add(core);
  const faces: [number, [number, number, number], [number, number, number]][] = [[1, [0, 1, 0], [-Math.PI / 2, 0, 0]], [6, [0, -1, 0], [Math.PI / 2, 0, 0]], [2, [0, 0, 1], [0, 0, 0]], [5, [0, 0, -1], [0, Math.PI, 0]], [3, [1, 0, 0], [0, Math.PI / 2, 0]], [4, [-1, 0, 0], [0, -Math.PI / 2, 0]]];
  const flat = own(new PlaneGeometry(1.08, 1.08));
  for (const [n, d, r] of faces) { const m = new Mesh(flat, side(n)); m.position.set(...d).multiplyScalar(0.752); m.rotation.set(...r); cube.add(m); }
  world.add(cube);
  const REST = new Vector3(0, 0.76, 0);
  /** Putaran yang membuat sisi n menghadap ke atas */
  const up = (n: number) => { const f = faces.find((x) => x[0] === n)!; return new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.35).multiply(new Quaternion().setFromUnitVectors(new Vector3(...f[1]), new Vector3(0, 1, 0))); };
  cube.position.copy(REST); cube.quaternion.copy(up(1));
  let toss: { t0: number; settle: number; q: Quaternion } | null = null;
  const spin = new Euler(), mix = new Quaternion();

  const HOP = calm ? 0 : 130, SETTLE = 170;
  const frame = (now: number) => {
    let moving = false;
    for (const p of pawns.values()) {
      const u = HOP ? Math.min(1, (now - p.t0) / HOP) : 1;
      p.g.position.lerpVectors(p.from, p.to, u);
      if (u < 1) { moving = true; p.g.position.y = Math.sin(u * Math.PI) * Math.min(1.6, 0.25 + p.from.distanceTo(p.to) * 0.25); }
    }
    if (toss) {
      moving = true;
      if (!toss.settle) {
        const t = (now - toss.t0) / 1000;
        cube.quaternion.setFromEuler(spin.set(t * 17, t * 9, t * 13));
        cube.position.set(Math.sin(t * 7) * 0.5, 1.3 + Math.abs(Math.sin(t * 11)) * 2.1, Math.cos(t * 6) * 0.4 - 0.4);
      } else {
        const u = Math.min(1, (now - toss.settle) / SETTLE), e = 1 - (1 - u) ** 2;
        cube.quaternion.slerp(mix.copy(toss.q), e); cube.position.lerp(REST, e);
        if (u === 1) toss = null;
      }
    }
    k.render();
    return moving;
  };
  const run = loop(FPS.ludo, frame);
  const self: LudoStage = {
    resize(width, height, portrait) {
      const e = 8.2;
      k.fit([-e, e].flatMap((x) => [-e, e].flatMap((z) => [-0.9, z < 0 ? 0.9 : 0].map((y) => new Vector3(x, y, z)))), portrait ? 1.02 : 0.92, width, height);
      frame(performance.now()); run.wake();
    },
    pick(x, y) {
      const p = k.pick(x, y, 0.4, board);
      if (!p || !last) return null;
      const near = last.pawns.filter((q) => q.can).map((q) => ({ q, d: Math.hypot(q.x - p.x, q.y - p.z) })).sort((a, b) => a.d - b.d)[0];
      return near && near.d < 1.1 ? near.q.key : null;
    },
    draw(s) {
      const now = performance.now();
      for (const q of s.pawns) {
        let p = pawns.get(q.key);
        const to = new Vector3(q.x, 0.01, q.y), size = q.small ? 0.8 : 1.05;
        if (!p) {
          const g = new Group(), b = new Mesh(shape, skin[q.color]), h = new Mesh(head, skin[q.color]), ring = new Mesh(halo, gold);
          h.position.y = 1.02; b.castShadow = h.castShadow = true; b.receiveShadow = true; ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
          g.add(b, h, ring); board.add(g);
          p = { g, ring, from: to.clone(), to, t0: 0, size };
          pawns.set(q.key, p);
        } else if (p.to.distanceTo(to) > 0.01) { p.from = p.g.position.clone(); p.to = to; p.t0 = now; }
        p.g.scale.setScalar(size); p.ring.visible = q.can;
      }
      if (s.rolling && !toss) toss = { t0: now, settle: 0, q: up(s.die) };
      else if (!s.rolling && toss && !toss.settle) { toss.settle = now; toss.q = up(s.die); }
      else if (!s.rolling && !toss) { cube.quaternion.copy(up(s.die)); cube.position.copy(REST); }
      else if (toss?.settle) toss.q = up(s.die);
      last = s;
      run.wake();
    },
    dispose() { run.stop(); k.dispose(); },
  };
  return self;
}
