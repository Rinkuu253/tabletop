// Papan ular tangga 3D: tangga melengkung di atas papan, ular bulat, dan pion yang melompat atau meluncur.
import { CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TubeGeometry, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvasTexture, FONT, kit, loop, paper } from "./kit3d";
import { die3d, troop } from "./pieces3d";
import { along, height, mid, type Jump } from "./ularpath";
import type { Fits } from "./useStage";

export interface UlarScene {
  /** x dan y dalam satuan petak; lift diisi selama meluncur */
  pawns: { key: string; color: number; x: number; y: number; small: boolean; lit: boolean; letter: string; lift?: number }[];
  die: number; rolling: boolean;
}
export interface UlarStage extends Fits { draw(s: UlarScene): void }

/** Satu petak = S satuan three.js, supaya pion dan dadu seukuran dengan game lain */
const S = 1.5;
const SKINS = [["#4f9a3a", "#c9e27a"], ["#c2412b", "#f6c15c"], ["#7a4bb0", "#d9b8f2"], ["#1f7f93", "#9fe0dc"]];

function paint(g: CanvasRenderingContext2D, jumps: Jump[]) {
  g.fillStyle = "#e9dcbd"; g.fillRect(0, 0, 10, 10);
  for (let n = 1; n <= 100; n++) {
    const [x, y] = mid(n), j = jumps.find((q) => q.from === n);
    g.fillStyle = n === 100 ? "#ffc93c" : j ? (j.to > j.from ? "#a9dba0" : "#f4b3a0") : (Math.floor(x) + Math.floor(y)) % 2 ? "#cfe0f3" : "#fffaf0";
    g.beginPath(); g.roundRect(x - 0.475, y - 0.475, 0.95, 0.95, 0.1); g.fill();
    g.fillStyle = n === 100 ? "#5c3a00" : "#1b2a44"; g.font = `800 ${n === 100 ? 0.36 : 0.29}px ${FONT}`; g.textAlign = "left"; g.textBaseline = "top"; g.fillText(String(n), x - 0.41, y - 0.4);
  }
}

export function ular3d(canvas: HTMLCanvasElement, jumps: Jump[], calm: boolean, giveUp: () => void): UlarStage {
  let last: UlarScene | null = null;
  const k = kit(canvas, 12, () => { if (last) self.draw(last); }, giveUp), { own, world } = k;
  // Papan 10x10 dengan talam tunggu dan tempat dadu di bawahnya
  const board = new Group(); board.position.set(-5 * S, 0, -5.6 * S); world.add(board);
  const at = (x: number, y: number, h: number) => new Vector3(x * S, h * S, y * S);
  const box = (w: number, d: number, z: number, h: number, color: string) => {
    const m = new Mesh(own(new RoundedBoxGeometry(w * S, 0.9, d * S, 4, 0.2)), own(new MeshStandardMaterial({ color, roughness: 0.5 })));
    m.position.set(5 * S, h - 0.45, z * S); m.castShadow = m.receiveShadow = true; board.add(m);
  };
  box(10.5, 10.5, 5, -0.02, "#7a4a22");
  box(10.5, 1.15, 10.85, -0.12, "#935c2c");
  const [c, g] = paper(1800, 1800);
  g.scale(180, 180); paint(g, jumps);
  const top = new Mesh(own(new PlaneGeometry(10 * S, 10 * S)), own(new MeshStandardMaterial({ map: own(canvasTexture(c)), roughness: 0.6 })));
  top.rotation.x = -Math.PI / 2; top.position.set(5 * S, 0, 5 * S); top.receiveShadow = true; board.add(top);

  const wood = own(new MeshStandardMaterial({ color: "#d9942f", roughness: 0.4 })), rungs = own(new MeshStandardMaterial({ color: "#f3c066", roughness: 0.45 }));
  const eye = own(new MeshStandardMaterial({ color: "#ffffff", roughness: 0.2 })), pupil = own(new MeshStandardMaterial({ color: "#111", roughness: 0.2 })), tongue = own(new MeshStandardMaterial({ color: "#e0245e" }));
  const ball = own(new SphereGeometry(1, 20, 16));
  const shade = (m: Mesh) => { m.castShadow = m.receiveShadow = true; board.add(m); return m; };

  const ladder = (j: Jump) => {
    const a = at(...along(j, 0), 0), b = at(...along(j, 1), 0), side = b.clone().sub(a).normalize().cross(new Vector3(0, 1, 0)).multiplyScalar(0.21 * S), len = a.distanceTo(b) / S;
    const point = (t: number, way: number) => at(...along(j, -0.02 + t * 1.04), height(j, t)).addScaledVector(side, way);
    for (const way of [-1, 1]) shade(new Mesh(own(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => point(i / 12, way))), 32, 0.055 * S, 8)), wood));
    const n = Math.max(3, Math.round(len / 0.36)), bar = own(new CylinderGeometry(0.036 * S, 0.036 * S, 0.42 * S, 8));
    for (let i = 0; i < n; i++) {
      const m = shade(new Mesh(bar, rungs)), t = (i + 0.5) / n;
      m.position.copy(point(t, 0)); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), side.clone().normalize());
    }
  };
  const snake = (j: Jump, tone: number) => {
    const [skin, spot] = SKINS[tone % 4], R = 0.17 * S, len = along(j, 0).reduce((a, v, i) => a + (v - along(j, 1)[i]) ** 2, 0) ** 0.5;
    const curve = new CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => at(...along(j, i / 40), 0.17))), RINGS = 72, AROUND = 12;
    const tube = own(new TubeGeometry(curve, RINGS, R, AROUND)), p = tube.attributes.position, mid3 = new Vector3(), v = new Vector3();
    // Leher sedikit ramping, badan penuh, ekor meruncing
    for (let i = 0; i <= RINGS; i++) {
      const t = i / RINGS, f = Math.min(0.72 + t * 3, 1, 0.12 + (1 - t) * 2.4);
      curve.getPointAt(t, mid3);
      for (let q = 0; q <= AROUND; q++) { const n = i * (AROUND + 1) + q; v.fromBufferAttribute(p, n).sub(mid3).multiplyScalar(f).add(mid3); v.y -= (1 - f) * R * 0.9; p.setXYZ(n, v.x, v.y, v.z); }
    }
    tube.computeVertexNormals();
    // Belang di sepanjang badan
    const [sc, sg] = paper(512, 64);
    sg.fillStyle = skin; sg.fillRect(0, 0, 512, 64); sg.fillStyle = spot;
    const marks = Math.max(4, Math.round(len * 2.2));
    for (let i = 0; i < marks; i++) for (let y = 0; y <= 64; y += 32) { const x = ((i + 0.5) / marks) * 512, w = 512 / marks / 3.6; sg.beginPath(); sg.moveTo(x - w, y); sg.lineTo(x, y - 13); sg.lineTo(x + w, y); sg.lineTo(x, y + 13); sg.fill(); }
    const mat = own(new MeshStandardMaterial({ map: own(canvasTexture(sc)), roughness: 0.35 }));
    shade(new Mesh(tube, mat));
    // Kepala menghadap menjauh dari badan
    const head = new Group(), skinM = own(new MeshStandardMaterial({ color: skin, roughness: 0.35 })), a = curve.getPointAt(0), b = curve.getPointAt(0.04);
    const part = (m: typeof eye, s: [number, number, number], at3: [number, number, number]) => { const o = new Mesh(ball, m); o.scale.set(...s); o.position.set(...at3); o.castShadow = true; head.add(o); };
    part(skinM, [0.3, 0.2, 0.25], [0.06, 0.02, 0]);
    for (const z of [-0.12, 0.12]) { part(eye, [0.085, 0.085, 0.085], [0.12, 0.18, z]); part(pupil, [0.045, 0.045, 0.045], [0.165, 0.235, z]); }
    for (const z of [-0.035, 0.035]) part(tongue, [0.13, 0.015, 0.02], [0.42, -0.02, z]);
    head.scale.setScalar(S); head.position.copy(a); head.position.y = 0.2 * S; head.rotation.y = Math.atan2(-(a.z - b.z), a.x - b.x);
    board.add(head);
  };
  jumps.filter((j) => j.to > j.from).forEach(ladder);
  jumps.filter((j) => j.to < j.from).forEach(snake);

  const pawns = troop(own, board, calm ? 0 : 150), die = die3d(own, 1.35);
  die.rest.set(9.2 * S, die.rest.y - 0.12, 10.85 * S); board.add(die.g);
  const frame = (now: number) => {
    const walking = pawns.frame(now), tossing = die.frame(now);
    k.render();
    return walking || tossing;
  };
  const run = loop("ular", frame);
  const self: UlarStage = {
    resize(width, height, portrait) {
      const x = 5.3 * S, z0 = -5.9 * S, z1 = 5.9 * S;
      k.fit([-x, x].flatMap((q) => [new Vector3(q, 0.7, z0), new Vector3(q, -0.9, z1), new Vector3(q, 0, z1)]), portrait ? 1.12 : 1.0, width, height);
      frame(performance.now()); run.wake();
    },
    draw(s) {
      const now = performance.now();
      pawns.put(s.pawns.map((q) => ({ key: q.key, color: q.color, x: q.x * S, z: q.y * S, size: q.small ? 0.78 : 1, lit: q.lit, letter: q.letter, glide: q.lift === undefined ? undefined : q.lift * S })), now);
      die.show(s.die, s.rolling, now);
      last = s;
      run.wake();
    },
    dispose() { run.stop(); k.dispose(); },
  };
  return self;
}
