// Pion, dadu, dan teks yang dipakai bersama oleh Ludo, Juragan, dan Ular Tangga.
import { Euler, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RingGeometry, SphereGeometry, Sprite, SpriteMaterial, Vector2, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvasTexture, FONT, paper } from "./kit3d";

type Own = <T extends { dispose(): void }>(x: T) => T;
/** Warna pemain p0-p5, sama dengan titik warna di daftar pemain */
export const COLORS = ["#dc3d24", "#2f6fc4", "#2f9350", "#b86a1c", "#8a4bb0", "#0f8793"];

/** Dadu yang berguling lalu berhenti di `rest` dengan angka yang benar */
export function die3d(own: Own, size = 1.5, phase = 0) {
  const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const side = (n: number) => {
    const [c, d] = paper(128, 128); d.fillStyle = "#fffdf7"; d.fillRect(0, 0, 128, 128);
    for (const i of pips[n]) { d.fillStyle = n === 1 ? "#d9381e" : "#10141c"; d.beginPath(); d.arc(32 + (i % 3) * 32, 32 + Math.floor(i / 3) * 32, n === 1 ? 17 : 11.5, 0, 7); d.fill(); }
    return own(new MeshStandardMaterial({ map: own(canvasTexture(c)), roughness: 0.3 }));
  };
  const g = new Group(), k = size / 1.5;
  const core = new Mesh(own(new RoundedBoxGeometry(1.5, 1.5, 1.5, 4, 0.24)), own(new MeshStandardMaterial({ color: "#fffdf7", roughness: 0.3 }))); core.castShadow = true; g.add(core);
  const faces: [number, [number, number, number], [number, number, number]][] = [[1, [0, 1, 0], [-Math.PI / 2, 0, 0]], [6, [0, -1, 0], [Math.PI / 2, 0, 0]], [2, [0, 0, 1], [0, 0, 0]], [5, [0, 0, -1], [0, Math.PI, 0]], [3, [1, 0, 0], [0, Math.PI / 2, 0]], [4, [-1, 0, 0], [0, -Math.PI / 2, 0]]];
  const flat = own(new PlaneGeometry(1.08, 1.08));
  for (const [n, d, r] of faces) { const m = new Mesh(flat, side(n)); m.position.set(...d).multiplyScalar(0.752); m.rotation.set(...r); g.add(m); }
  g.scale.setScalar(k);
  const rest = new Vector3(0, 0.76 * k, 0), SETTLE = 170, spin = new Euler(), mix = new Quaternion();
  /** Putaran yang membuat sisi n menghadap ke atas */
  const up = (n: number) => { const f = faces.find((x) => x[0] === n)!; return new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.35 - phase * 0.5).multiply(new Quaternion().setFromUnitVectors(new Vector3(...f[1]), new Vector3(0, 1, 0))); };
  let toss: { t0: number; settle: number; q: Quaternion } | null = null;
  return {
    g, rest,
    show(n: number, rolling: boolean, now: number) {
      if (rolling && !toss) toss = { t0: now, settle: 0, q: up(n) };
      else if (!rolling && toss && !toss.settle) { toss.settle = now; toss.q = up(n); }
      else if (!rolling && !toss) { g.quaternion.copy(up(n)); g.position.copy(rest); }
      else if (toss?.settle) toss.q = up(n);
    },
    frame(now: number) {
      if (!toss) return false;
      if (!toss.settle) {
        const t = (now - toss.t0) / 1000 + phase;
        g.quaternion.setFromEuler(spin.set(t * 17, t * 9, t * 13));
        g.position.set(rest.x + Math.sin(t * 7) * 0.5 * k, (1.3 + Math.abs(Math.sin(t * 11)) * 2.1) * k, rest.z + (Math.cos(t * 6) * 0.4 - 0.4) * k);
      } else {
        const u = Math.min(1, (now - toss.settle) / SETTLE), e = 1 - (1 - u) ** 2;
        g.quaternion.slerp(mix.copy(toss.q), e); g.position.lerp(rest, e);
        if (u === 1) toss = null;
      }
      return true;
    },
  };
}

export interface PawnAt { key: string; color: number; x: number; z: number; size: number; lit: boolean; letter?: string; /** Tinggi dari papan; diisi kalau pion sedang meluncur, bukan melompat */ glide?: number }

/** Barisan pion yang melompat dari titik ke titik */
export function troop(own: Own, parent: Group, hop: number) {
  const shape = own(new LatheGeometry([[0, 0], [0.36, 0], [0.38, 0.07], [0.33, 0.16], [0.2, 0.3], [0.13, 0.55], [0.12, 0.72], [0.2, 0.78], [0.2, 0.84], [0.1, 0.88]].map(([x, y]) => new Vector2(x, y)), 32));
  const head = own(new SphereGeometry(0.235, 24, 18)), halo = own(new RingGeometry(0.42, 0.56, 36));
  const skin = COLORS.map((color) => own(new MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.05 })));
  const gold = own(new MeshBasicMaterial({ color: "#ffd75e" }));
  const badge = (letter: string, color: number) => {
    const [c, g] = paper(96, 96);
    g.fillStyle = "#fff"; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill();
    g.fillStyle = COLORS[color]; g.beginPath(); g.arc(48, 48, 39, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.font = `800 54px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letter, 48, 51);
    const s = new Sprite(own(new SpriteMaterial({ map: own(canvasTexture(c)) }))); s.scale.setScalar(0.62); s.position.y = 1.06; return s;
  };
  interface Pawn { g: Group; ring: Mesh; from: Vector3; to: Vector3; t0: number }
  const all = new Map<string, Pawn>();
  return {
    put(list: PawnAt[], now: number) {
      for (const [key, p] of all) if (!list.some((q) => q.key === key)) { parent.remove(p.g); all.delete(key); }
      for (const q of list) {
        const to = new Vector3(q.x, 0.01 + (q.glide ?? 0), q.z);
        let p = all.get(q.key);
        if (!p) {
          const g = new Group(), b = new Mesh(shape, skin[q.color]), ring = new Mesh(halo, gold);
          b.castShadow = b.receiveShadow = true; ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
          g.add(b, ring);
          if (q.letter) g.add(badge(q.letter, q.color));
          else { const h = new Mesh(head, skin[q.color]); h.position.y = 1.02; h.castShadow = true; g.add(h); }
          parent.add(g);
          p = { g, ring, from: to.clone(), to, t0: 0 };
          all.set(q.key, p);
        } else if (q.glide !== undefined) { p.from = to; p.to = to; p.t0 = 0; }
        else if (p.to.distanceTo(to) > 0.01) { p.from = p.g.position.clone(); p.to = to; p.t0 = now; }
        p.g.scale.setScalar(q.size); p.ring.visible = q.lit;
      }
    },
    frame(now: number) {
      let moving = false;
      for (const p of all.values()) {
        const u = hop ? Math.min(1, (now - p.t0) / hop) : 1;
        p.g.position.lerpVectors(p.from, p.to, u);
        if (u < 1) { moving = true; p.g.position.y += Math.sin(u * Math.PI) * Math.min(1.6, 0.25 + p.from.distanceTo(p.to) * 0.25); }
      }
      return moving;
    },
  };
}

/** Teks rata tengah yang dipecah per kata dan mengecil sampai muat */
export function textIn(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lines: number, size: number, weight = 800) {
  let rows: string[] = [];
  for (let s = size; ; s *= 0.92) {
    g.font = `${weight} ${s}px ${FONT}`;
    rows = [];
    for (const word of text.split(" ")) {
      const last = rows.at(-1);
      if (last !== undefined && g.measureText(`${last} ${word}`).width <= width) rows[rows.length - 1] = `${last} ${word}`;
      else rows.push(word);
    }
    if (s < size * 0.5 || (rows.length <= lines && rows.every((r) => g.measureText(r).width <= width))) { size = s; break; }
  }
  g.textAlign = "center"; g.textBaseline = "top";
  rows.forEach((r, i) => g.fillText(r, x, y + i * size * 1.08));
  return y + rows.length * size * 1.08;
}
