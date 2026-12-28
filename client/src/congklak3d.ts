// Papan congklak 3D: kayu berlubang, 98 biji yang benar-benar dipindahkan satu per satu, dan genggaman yang melayang di atas lubang.
import {
  Color,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  DoubleSide,
  Euler,
} from "three";
import { canvasTexture, kit, loop, paper } from "./kit3d";
import type { Fits } from "./useStage";

/** Letak satu lubang di layar, dalam piksel: tengah, setengah lebar dan tinggi, dan tempat angkanya */
export interface Spot {
  x: number;
  y: number;
  rx: number;
  ry: number;
  tx: number;
  ty: number;
}
export interface CgStage extends Fits {
  /** Menyamakan semua lubang tanpa urutan (awal ronde, tab lama di belakang layar) */
  sync(pits: number[]): void;
  /** Isi lubang i menjadi n: berkurang = diambil ke genggaman, bertambah = dijatuhkan dari genggaman */
  step(i: number, n: number, ms: number): void;
  mark(can: number[], hot: number | null): void;
}

const TOTAL = 98,
  DEPTH = 1.05;
/** Ukuran papan. [x, z] = setengah lebar lubang ke samping dan ke arahmu. */
const WIDE = {
  hole: [1.02, 1.02],
  barn: [1.62, 1.62],
  gap: 2.42,
  row: 1.36,
  store: 10.35,
  tip: 1.08,
  cloth: [0.9, 1],
  tilt: 1.02,
};
/** HP tegak: tetap mendatar, tapi lubangnya lonjong dan lumbungnya ramping supaya muat dan tetap besar */
const NARROW: typeof WIDE = {
  hole: [1.1, 2.4],
  barn: [1.15, 4.2],
  gap: 2.36,
  row: 2.7,
  store: 9.6,
  tip: 0.4,
  cloth: [0.12, 1.4],
  tilt: 1.12,
};

export function congklak3d(
  canvas: HTMLCanvasElement,
  me: 0 | 1,
  narrow: boolean,
  calm: boolean,
  onFit: (spots: Spot[]) => void,
  giveUp: () => void,
): CgStage {
  const G = narrow ? NARROW : WIDE,
    size2 = (i: number) => (i % 8 === 7 ? G.barn : G.hole);
  const k = kit(canvas, 15, () => run.wake(), giveUp),
    { own, world, camera } = k;
  const table = new Group();
  world.add(table);
  const put = (m: Mesh, x: number, y: number, z: number, cast = true) => {
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    table.add(m);
    return m;
  };
  /** Lumbungmu di kiri; biji berjalan searah jarum jam */
  const at = (i: number): [number, number] => {
    const mine = (i >= 8 ? 1 : 0) === me,
      h = i % 8,
      s = mine ? 1 : -1;
    return h === 7 ? [-G.store * s, 0] : [(3 - h) * G.gap * s, G.row * s];
  };

  // Papan kayu berbentuk perahu dengan 16 lubang
  const STORE = G.store,
    wide = STORE + G.barn[0] + G.tip,
    half = Math.max(G.row + G.hole[1], G.barn[1]) + (narrow ? 1.15 : 0.6),
    bend = narrow ? 1.6 : 3.4,
    body = new Shape();
  const ctl = STORE - (narrow ? -0.9 : 0.6),
    flat = STORE - bend;
  body.moveTo(-wide, 0);
  body.bezierCurveTo(-wide, half * 0.95, -ctl, half, -flat, half);
  body.lineTo(flat, half);
  body.bezierCurveTo(ctl, half, wide, half * 0.95, wide, 0);
  body.bezierCurveTo(wide, -half * 0.95, ctl, -half, flat, -half);
  body.lineTo(-flat, -half);
  body.bezierCurveTo(-ctl, -half, -wide, -half * 0.95, -wide, 0);
  for (let i = 0; i < 16; i++) {
    const [x, z] = at(i),
      p = new Path();
    p.absellipse(x, -z, size2(i)[0], size2(i)[1], 0, Math.PI * 2, true, 0);
    body.holes.push(p);
  }
  const [gc, gg] = paper(512, 512);
  gg.fillStyle = "#96562a";
  gg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 512;
    gg.strokeStyle =
      i % 3
        ? `rgb(60 28 8 / ${0.05 + Math.random() * 0.16})`
        : "rgb(255 205 140 / .1)";
    gg.lineWidth = 0.6 + Math.random() * 2.4;
    gg.beginPath();
    gg.moveTo(0, y);
    gg.bezierCurveTo(
      170,
      y + Math.random() * 14 - 7,
      340,
      y + Math.random() * 14 - 7,
      512,
      y,
    );
    gg.stroke();
  }
  const grain = own(canvasTexture(gc));
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.repeat.set(0.09, 0.16);
  const geo = own(
    new ExtrudeGeometry(body, {
      depth: 1.5,
      bevelEnabled: true,
      bevelSize: 0.14,
      bevelThickness: 0.14,
      bevelSegments: 3,
      curveSegments: 40,
    }),
  );
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -1.64, 0);
  put(
    new Mesh(
      geo,
      own(new MeshStandardMaterial({ map: grain, roughness: 0.42 })),
    ),
    0,
    0,
    0,
  );
  const inner = own(
      new MeshStandardMaterial({
        color: "#5d3013",
        roughness: 0.62,
        side: DoubleSide,
      }),
    ),
    brass = own(
      new MeshStandardMaterial({
        color: "#d3a148",
        roughness: 0.35,
        metalness: 0.45,
      }),
    );
  const bowl = (r: number) =>
    own(
      new LatheGeometry(
        Array.from({ length: 15 }, (_, n) => {
          const a = (n / 14) * (Math.PI / 2);
          return new Vector2(
            Math.sin(a) * (r + 0.03),
            -0.05 - Math.cos(a) * DEPTH,
          );
        }),
        44,
      ),
    );
  const both = [G.hole[0], G.barn[0]],
    bowls = both.map(bowl);
  const hoops = both.map((r) => own(new RingGeometry(r + 0.02, r + 0.13, 56))),
    halos = both.map((r) => own(new RingGeometry(r + 0.03, r + 0.22, 56)));
  const gold = own(new MeshBasicMaterial({ color: "#ffc93c" })),
    snow = own(new MeshBasicMaterial({ color: "#ffffff" }));
  const rings = Array.from({ length: 16 }, (_, i) => {
    const [x, z] = at(i),
      big = i % 8 === 7 ? 1 : 0,
      long = size2(i)[1] / size2(i)[0];
    put(new Mesh(bowls[big], inner), x, 0, z, false).scale.z = long;
    const hoop = put(new Mesh(hoops[big], brass), x, 0.012, z, false);
    hoop.rotation.x = -Math.PI / 2;
    hoop.scale.y = long;
    const ring = put(new Mesh(halos[big], gold), x, 0.03, z, false);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.y = long;
    ring.receiveShadow = false;
    ring.visible = false;
    return ring;
  });

  // Alas kain bermotif kawung
  const CX = wide + G.cloth[0],
    CZ = half + G.cloth[1];
  const [cc, cg] = paper(256, 256);
  cg.fillStyle = "#4f2a63";
  cg.fillRect(0, 0, 256, 256);
  cg.fillStyle = "#8d5fa6";
  for (const [x, y] of [
    [64, 64],
    [192, 192],
  ])
    for (const a of [0.785, 2.356])
      for (const s of [-1, 1]) {
        cg.beginPath();
        cg.ellipse(
          x + Math.cos(a) * 40 * s,
          y + Math.sin(a) * 40 * s,
          38,
          17,
          a,
          0,
          7,
        );
        cg.fill();
      }
  cg.fillStyle = "#e8c273";
  for (const [x, y] of [
    [64, 64],
    [192, 192],
    [192, 64],
    [64, 192],
  ]) {
    cg.beginPath();
    cg.arc(x, y, 6, 0, 7);
    cg.fill();
  }
  const batik = own(canvasTexture(cc));
  batik.wrapS = batik.wrapT = RepeatWrapping;
  batik.repeat.set((CX * 2) / 2.4, (CZ * 2) / 2.4);
  put(
    new Mesh(
      own(new PlaneGeometry(CX * 2 + 0.5, CZ * 2 + 0.5)),
      own(new MeshStandardMaterial({ color: "#d9a94e", roughness: 0.9 })),
    ),
    0,
    -1.7,
    0,
    false,
  ).rotation.x = -Math.PI / 2;
  put(
    new Mesh(
      own(new PlaneGeometry(CX * 2, CZ * 2)),
      own(new MeshStandardMaterial({ map: batik, roughness: 0.95 })),
    ),
    0,
    -1.68,
    0,
    false,
  ).rotation.x = -Math.PI / 2;

  // Biji: kerang kecil, tiap biji punya warna dan putaran sendiri
  const shells = new InstancedMesh(
    own(new SphereGeometry(0.25, 14, 10)),
    own(new MeshStandardMaterial({ roughness: 0.3 })),
    TOTAL,
  );
  shells.castShadow = shells.receiveShadow = true;
  shells.frustumCulled = false;
  table.add(shells);
  const tones = ["#fff6e0", "#f6dfae", "#eec59b", "#fffaf0", "#e2b184"].map(
    (c) => new Color(c),
  );
  const turnOf = Array.from({ length: TOTAL }, (_, i) => {
    shells.setColorAt(i, tones[(i * 7) % 5]);
    return new Quaternion().setFromEuler(
      new Euler(Math.sin(i * 3.1) * 0.35, i * 2.4, Math.cos(i * 1.7) * 0.35),
    );
  });
  interface Seed {
    from: Vector3;
    to: Vector3;
    t0: number;
    ms: number;
  }
  const seeds: Seed[] = Array.from({ length: TOTAL }, () => ({
    from: new Vector3(),
    to: new Vector3(),
    t0: 0,
    ms: 0,
  }));
  const inPit: number[][] = Array.from({ length: 16 }, () => []);
  let hand: number[] = [];
  /** Lubang yang sedang di bawah genggaman */
  let over = me * 8 + 7;
  /** Tempat biji ke-n di tumpukan: spiral per lapis, lapis berikutnya lebih tinggi */
  const heap = (n: number, r: number, per: number) => {
    const layer = Math.floor(n / per),
      j = n % per,
      d = Math.sqrt((j + 0.35) / per) * (r - layer * 0.07),
      a = j * 2.4 + layer * 0.9;
    return new Vector3(
      Math.cos(a) * d,
      layer * 0.33 + (d / r) ** 2 * 0.22,
      Math.sin(a) * d,
    );
  };
  const seat = (i: number, n: number) => {
    const [x, z] = at(i),
      big = i % 8 === 7,
      [rx, rz] = size2(i),
      v = heap(
        n,
        rx * (big ? 0.69 : 0.59),
        narrow ? (big ? 24 : 10) : big ? 20 : 8,
      );
    v.z *= rz / rx;
    return v.add(new Vector3(x, -DEPTH + 0.2, z));
  };
  const hold = (i: number, n: number) => {
    const [x, z] = at(i);
    return heap(n, 0.62, 9).add(new Vector3(x, 1.7, z));
  };
  const now3 = new Vector3();
  const where = (s: Seed, now: number, out: Vector3) => {
    const u = s.ms ? Math.min(1, (now - s.t0) / s.ms) : 1,
      e = u * u * (3 - 2 * u);
    out.lerpVectors(s.from, s.to, e);
    if (u < 1) out.y += Math.sin(u * Math.PI) * 0.35;
    return u < 1;
  };
  const send = (id: number, to: Vector3, ms: number) => {
    const s = seeds[id],
      now = performance.now();
    if (s.to.distanceToSquared(to) < 1e-6) return;
    where(s, now, now3);
    s.from.copy(now3);
    s.to.copy(to);
    s.t0 = now;
    s.ms = calm ? 0 : ms;
  };

  const m4 = new Matrix4(),
    size = new Vector3(1.1, 0.72, 0.86),
    p = new Vector3();
  const frame = (now: number) => {
    let moving = false;
    seeds.forEach((s, i) => {
      if (where(s, now, p)) moving = true;
      shells.setMatrixAt(i, m4.compose(p, turnOf[i], size));
    });
    shells.instanceMatrix.needsUpdate = true;
    k.render();
    return moving;
  };
  const run = loop("congklak", frame);

  return {
    resize(width, height) {
      const a = CX,
        b = CZ;
      k.fit(
        [-a, a].flatMap((x) =>
          [-b, b].flatMap((z) =>
            [-1.7, z < 0 ? 1.2 : 0].map((y) => new Vector3(x, y, z)),
          ),
        ),
        G.tilt,
        width,
        height,
      );
      const px = (x: number, z: number, y = 0) => {
        const v = table.localToWorld(new Vector3(x, y, z)).project(camera);
        return [((v.x + 1) / 2) * width, ((1 - v.y) / 2) * height];
      };
      onFit(
        Array.from({ length: 16 }, (_, i) => {
          const [x, z] = at(i),
            [rx, rz] = size2(i),
            store = i % 8 === 7,
            [cx, cy] = px(x, z),
            [ex] = px(x + rx, z),
            [, ey] = px(x, z + rz);
          // Angka di tepi luar papan supaya tidak menutupi biji
          const [tx, ty] = store
            ? narrow
              ? px(x, rz + 0.55)
              : px(x + Math.sign(x) * (rx + 0.42), z)
            : px(x, z + Math.sign(z) * (rz + (narrow ? 0.62 : 0.42)));
          return {
            x: cx,
            y: cy,
            rx: Math.abs(ex - cx),
            ry: Math.abs(ey - cy),
            tx,
            ty,
          };
        }),
      );
      frame(performance.now());
      run.wake();
    },
    sync(pits) {
      const first = inPit.every((l) => !l.length);
      inPit.forEach((list, i) => {
        list.length = Math.min(list.length, pits[i]);
      });
      const placed = new Set(inPit.flat());
      const pool = seeds.map((_, id) => id).filter((id) => !placed.has(id));
      pits.forEach((n, i) => {
        while (inPit[i].length < n && pool.length) inPit[i].push(pool.pop()!);
        inPit[i].forEach((id, j) => send(id, seat(i, j), first ? 0 : 260));
      });
      // Disamakan saat biji masih berjalan: sisanya memang sedang di genggaman
      hand = pool;
      hand.forEach((id, j) => send(id, hold(over, j), first ? 0 : 260));
      run.wake();
    },
    step(i, n, ms) {
      over = i;
      const list = inPit[i],
        fly = Math.min(280, ms * 0.85);
      while (list.length > n) hand.push(list.pop()!);
      while (list.length < n && hand.length) {
        const id = hand.pop()!;
        list.push(id);
        send(id, seat(i, list.length - 1), fly);
      }
      hand.forEach((id, j) => send(id, hold(i, j), fly));
      run.wake();
    },
    mark(can, hot) {
      rings.forEach((r, i) => {
        r.visible = i === hot || can.includes(i);
        r.material = i === hot ? snow : gold;
      });
      run.wake();
    },
    dispose() {
      run.stop();
      shells.dispose();
      k.dispose();
    },
  };
}
