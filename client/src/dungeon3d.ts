// Hiasan 3D papan Dungeon: naga di tengah, pintu batu di petak tertutup, benda di petak khusus, obor, dan adegannya.
import {
  AdditiveBlending,
  BufferAttribute,
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  BoxGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { SCENE_MS } from "../../server/src/juragan-naga";
import type { Tile } from "../../server/src/juragan-data";
import type { GameEvent } from "../../server/src/protocol";
import { CELLS, spot } from "./juraganspot";
import { canvasTexture, FONT, paper } from "./kit3d";

export type Act = Extract<GameEvent, { t: "scene" }> & {
  /** Berganti = adegan baru */ id: number;
};
type Own = <T extends { dispose(): void }>(x: T) => T;
const S = 14 / CELLS,
  OPEN_MS = 650;
const ease = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;

/** Warnai seluruh bentuk, supaya beberapa bentuk bisa digabung jadi satu mesh */
function tint(
  geo: BufferGeometry,
  color: string,
  move: [number, number, number] = [0, 0, 0],
) {
  const g = geo.index ? geo.toNonIndexed() : geo,
    c = new Color(color),
    n = g.getAttribute("position").count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new BufferAttribute(a, 3));
  g.deleteAttribute("uv");
  g.translate(...move);
  return g;
}
/** Badan yang menebal dan menipis di sepanjang lengkungnya; perutnya lebih terang, punggungnya belang */
function body(
  points: [number, number, number][],
  thick: (u: number) => number,
  seg: number,
) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    sides = 9,
    geo = new TubeGeometry(curve, seg, 1, sides),
    pos = geo.getAttribute("position"),
    nor = geo.getAttribute("normal"),
    col = new Float32Array(pos.count * 3);
  const p = new Vector3(),
    back = new Color("#a81f26"),
    dark = new Color("#741019"),
    belly = new Color("#e8a552"),
    c = new Color();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, p);
    const r = thick(i / seg);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      pos.setXYZ(
        k,
        p.x + (pos.getX(k) - p.x) * r,
        p.y + (pos.getY(k) - p.y) * r,
        p.z + (pos.getZ(k) - p.z) * r,
      );
      c.copy(i % 3 ? back : dark);
      if (nor.getY(k) < -0.25) c.copy(belly);
      c.toArray(col, k * 3);
    }
  }
  geo.setAttribute("color", new BufferAttribute(col, 3));
  return { geo, curve };
}

export function dungeon3d(
  own: Own,
  world: Group | Object3D,
  board: Group,
  calm: boolean,
  wake: () => void,
) {
  const std = (color: string, more: object = {}) =>
    own(new MeshStandardMaterial({ color, roughness: 0.6, ...more }));
  const painted = own(
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }),
    ),
    scales = own(
      new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.42,
        emissive: "#ff3b10",
        emissiveIntensity: 0,
      }),
    );
  const mesh = (geo: BufferGeometry, m: Material, shadow = true) => {
    const o = new Mesh(own(geo), m);
    o.castShadow = shadow;
    return o;
  };

  // ---------- naga ----------
  const lair = new Group();
  world.add(lair);
  const hoard = mesh(
    new SphereGeometry(2.9, 28, 10, 0, 7, 0, Math.PI / 2),
    std("#d99a1c", { metalness: 0.45, roughness: 0.35 }),
  );
  hoard.scale.y = 0.2;
  hoard.receiveShadow = true;
  lair.add(hoard);
  const coins = new InstancedMesh(
      own(new CylinderGeometry(0.13, 0.13, 0.04, 10)),
      std("#ffd257", { metalness: 0.5, roughness: 0.25 }),
      90,
    ),
    put = new Object3D();
  own(coins);
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4,
      r = 0.7 + Math.sqrt(i / 90) * 2.5;
    put.position.set(
      Math.cos(a) * r,
      Math.max(0.03, 0.6 * Math.sqrt(Math.max(0, 1 - (r / 2.9) ** 2))),
      Math.sin(a) * r,
    );
    put.rotation.set(Math.sin(i) * 0.5, i, Math.cos(i * 1.7) * 0.5);
    put.updateMatrix();
    coins.setMatrixAt(i, put.matrix);
  }
  lair.add(coins);
  const dragon = new Group();
  lair.add(dragon);
  const coil: [number, number, number][] = Array.from(
    { length: 15 },
    (_, i) => {
      const u = i / 14,
        a = -0.5 + u * Math.PI * 2.7,
        r = 2.75 - u * 1.95;
      return [Math.cos(a) * r, 0.3 + u * u * 0.95, Math.sin(a) * r * 0.92];
    },
  );
  const trunk = body(
    coil,
    (u) => 0.06 + 0.62 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.52),
    90,
  );
  dragon.add(mesh(trunk.geo, scales));
  // Leher dan kepala bergerak sendiri dari pangkalnya
  const neck = new Group();
  neck.position.set(-0.35, 1.1, -0.35);
  dragon.add(neck);
  const throat = body(
    [
      [0, -0.2, 0],
      [0.1, 0.6, -0.55],
      [0.3, 1.4, -0.45],
      [0.4, 1.9, 0.25],
      [0.4, 1.85, 0.95],
    ],
    (u) => 0.56 - u * 0.27,
    30,
  );
  neck.add(mesh(throat.geo, scales));
  const spikes = new InstancedMesh(
    own(new ConeGeometry(0.11, 0.42, 5)),
    std("#f3d9a4"),
    24,
  );
  own(spikes);
  spikes.castShadow = true;
  const neckSpikes = new InstancedMesh(
    own(new ConeGeometry(0.1, 0.36, 5)),
    std("#f3d9a4"),
    8,
  );
  own(neckSpikes);
  for (let i = 0; i < 24; i++) {
    const u = 0.12 + (i / 24) * 0.86,
      p = trunk.curve.getPointAt(u);
    put.position.set(
      p.x,
      p.y + 0.06 + 0.62 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.52),
      p.z,
    );
    put.rotation.set(0, 0, 0);
    put.scale.setScalar(0.6 + u * 0.6);
    put.updateMatrix();
    spikes.setMatrixAt(i, put.matrix);
  }
  for (let i = 0; i < 8; i++) {
    const u = 0.2 + i * 0.1,
      p = throat.curve.getPointAt(u),
      t = throat.curve.getTangentAt(u);
    put.position.set(p.x, p.y + t.z * 0.45, p.z - t.y * 0.45);
    put.rotation.set(-Math.atan2(t.y, Math.max(0.01, t.z)), 0, 0);
    put.scale.setScalar(1);
    put.updateMatrix();
    neckSpikes.setMatrixAt(i, put.matrix);
  }
  put.scale.setScalar(1);
  dragon.add(spikes);
  neck.add(neckSpikes);
  const head = new Group();
  head.position.set(0.4, 1.85, 1);
  head.rotation.x = 0.35;
  neck.add(head);
  const horn = (x: number) => {
    const g = new ConeGeometry(0.13, 0.95, 7);
    g.rotateX(-1.95);
    return tint(g, "#f3d9a4", [x, 0.32, -0.55]);
  };
  head.add(
    mesh(
      mergeGeometries([
        tint(
          new RoundedBoxGeometry(0.86, 0.56, 0.85, 3, 0.2),
          "#a81f26",
          [0, 0.08, 0.05],
        ),
        tint(
          new RoundedBoxGeometry(0.58, 0.32, 0.85, 3, 0.13),
          "#bb2a2c",
          [0, 0.05, 0.75],
        ),
        tint(new ConeGeometry(0.08, 0.2, 5), "#f3d9a4", [0.17, 0.27, 1.02]),
        tint(new ConeGeometry(0.08, 0.2, 5), "#f3d9a4", [-0.17, 0.27, 1.02]),
        horn(0.3),
        horn(-0.3),
        tint(
          new RoundedBoxGeometry(0.24, 0.1, 0.4, 2, 0.04),
          "#741019",
          [0.28, 0.37, 0.25],
        ),
        tint(
          new RoundedBoxGeometry(0.24, 0.1, 0.4, 2, 0.04),
          "#741019",
          [-0.28, 0.37, 0.25],
        ),
      ])!,
      scales,
    ),
  );
  const jaw = new Group();
  jaw.position.set(0, -0.16, 0.1);
  head.add(jaw);
  jaw.add(
    mesh(
      mergeGeometries([
        tint(
          new RoundedBoxGeometry(0.5, 0.16, 1, 2, 0.07),
          "#e8a552",
          [0, -0.03, 0.55],
        ),
        ...[-0.19, 0.19].flatMap((x) =>
          [0.75, 0.95].map((z) =>
            tint(new ConeGeometry(0.045, 0.16, 5), "#fff6e0", [x, 0.1, z]),
          ),
        ),
      ])!,
      scales,
    ),
  );
  const glow = own(new MeshBasicMaterial({ color: "#ffd23b" }));
  for (const x of [-0.34, 0.34]) {
    const e = mesh(new SphereGeometry(0.1, 10, 8), glow, false);
    e.position.set(x, 0.24, 0.36);
    head.add(e);
  }
  // Sayap: selaput di antara jari-jari
  const skin = own(
    new MeshStandardMaterial({
      color: "#d1502f",
      roughness: 0.7,
      side: DoubleSide,
      emissive: "#5a0d05",
      emissiveIntensity: 0.4,
    }),
  );
  const web = new Shape();
  web.moveTo(0, 0);
  web.lineTo(1.3, 0.95);
  web.lineTo(3.5, 0.75);
  web.quadraticCurveTo(2.75, 0.25, 2.9, -0.55);
  web.quadraticCurveTo(2.1, -0.35, 1.95, -1.25);
  web.quadraticCurveTo(1.2, -0.75, 0.7, -1.35);
  web.quadraticCurveTo(0.5, -0.6, 0, -0.55);
  web.closePath();
  const wings = [1, -1].map((side) => {
    const w = new Group(),
      sheet = new ShapeGeometry(web, 6);
    sheet.rotateX(-Math.PI / 2);
    w.add(mesh(sheet, skin));
    for (const [x, z] of [
      [1.3, -0.95],
      [3.5, -0.75],
      [2.9, 0.55],
      [1.95, 1.25],
    ]) {
      const from: [number, number] = x === 1.3 ? [0, 0] : [1.3, -0.95],
        long = Math.hypot(x - from[0], z - from[1]),
        b = new ConeGeometry(0.07, long, 5);
      b.rotateZ(-Math.PI / 2);
      b.translate(long / 2, 0.03, 0);
      const o = mesh(b, std("#741019"));
      o.position.set(from[0], 0, from[1]);
      o.rotation.y = -Math.atan2(z - from[1], x - from[0]);
      w.add(o);
    }
    w.position.set(side * 0.5, 1.45, -0.55);
    w.scale.x = side;
    dragon.add(w);
    return { g: w, side };
  });

  // ---------- percikan, angka, dan obor ----------
  interface Bit {
    p: Vector3;
    v: Vector3;
    t0: number;
    life: number;
    size: number;
    fall: number;
    color: Color;
  }
  const MOST = 220,
    sparks = own(
      new InstancedMesh(
        own(new IcosahedronGeometry(0.1, 0)),
        own(new MeshBasicMaterial({ transparent: true, opacity: 0.92 })),
        MOST,
      ),
    );
  sparks.frustumCulled = false;
  sparks.count = 0;
  world.add(sparks);
  sparks.setColorAt(0, new Color());
  let bits: Bit[] = [];
  const spray = (
    n: number,
    p: Vector3,
    v: (i: number) => Vector3,
    colors: string[],
    o: {
      life?: number;
      size?: number;
      fall?: number;
      wait?: (i: number) => number;
    } = {},
  ) => {
    const now = performance.now();
    for (let i = 0; i < n && bits.length < MOST; i++)
      bits.push({
        p: p.clone(),
        v: v(i),
        t0: now + (o.wait?.(i) ?? 0),
        life: o.life ?? 700,
        size: (o.size ?? 1) * (0.7 + Math.random() * 0.7),
        fall: o.fall ?? 6,
        color: new Color(colors[i % colors.length]),
      });
  };
  const any = (k: number, up = 0) =>
    new Vector3(
      (Math.random() - 0.5) * k,
      up + Math.random() * k * 0.5,
      (Math.random() - 0.5) * k,
    );
  const FIRE = ["#fff0a0", "#ffb52e", "#ff6a14", "#e0321a"],
    GOLD = ["#ffd75e", "#fff0a0", "#f0b429"];
  const [nc, ng] = paper(512, 160),
    label = own(canvasTexture(nc)),
    number = new Sprite(
      own(
        new SpriteMaterial({ map: label, transparent: true, depthTest: false }),
      ),
    );
  number.visible = false;
  number.renderOrder = 5;
  number.scale.set(4.2, 1.31, 1);
  world.add(number);
  const write = (text: string, color: string) => {
    ng.clearRect(0, 0, 512, 160);
    ng.font = `800 104px ${FONT}`;
    ng.textAlign = "center";
    ng.textBaseline = "middle";
    ng.lineWidth = 20;
    ng.lineJoin = "round";
    ng.strokeStyle = "#2a0508";
    ng.strokeText(text, 256, 84);
    ng.fillStyle = color;
    ng.fillText(text, 256, 84);
    label.needsUpdate = true;
  };
  const [hc, hg] = paper(128, 128),
    haze = hg.createRadialGradient(64, 64, 4, 64, 64, 64);
  haze.addColorStop(0, "rgb(255 170 60 / .75)");
  haze.addColorStop(1, "rgb(255 120 20 / 0)");
  hg.fillStyle = haze;
  hg.fillRect(0, 0, 128, 128);
  const light = own(canvasTexture(hc)),
    flame = own(new MeshBasicMaterial({ color: "#ffb02e" })),
    core = own(new MeshBasicMaterial({ color: "#fff2b0" }));
  const pole = own(
      mergeGeometries([
        tint(new CylinderGeometry(0.09, 0.13, 0.9, 8), "#4a3423", [0, 0.45, 0]),
        tint(new CylinderGeometry(0.2, 0.12, 0.2, 8), "#6d7383", [0, 0.95, 0]),
      ])!,
    ),
    fireGeo = own(new ConeGeometry(0.16, 0.5, 7)),
    coreGeo = own(new ConeGeometry(0.08, 0.28, 6)),
    pool = own(new PlaneGeometry(3.4, 3.4));
  const torches = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, z], i) => {
    const g = new Group(),
      stick = new Mesh(pole, painted),
      f = new Mesh(fireGeo, flame),
      c = new Mesh(coreGeo, core),
      shine = new Mesh(
        pool,
        own(
          new MeshBasicMaterial({
            map: light,
            transparent: true,
            blending: AdditiveBlending,
            depthWrite: false,
          }),
        ),
      );
    stick.castShadow = true;
    f.position.y = 1.28;
    c.position.y = 1.2;
    shine.rotation.x = -Math.PI / 2;
    shine.position.y = 0.02 + i * 0.002;
    g.add(stick, f, c, shine);
    g.position.set(x * 5.15, 0, z * 5.15);
    world.add(g);
    return { f, c, shine, i };
  });

  // ---------- pintu batu ----------
  const slab = (w: number, x: number) => [
    tint(new RoundedBoxGeometry(w, 0.16, S * 0.93, 1, 0.04), "#5b6076", [
      x,
      0.08,
      0,
    ]),
    tint(new BoxGeometry(w * 0.98, 0.03, 0.09), "#33363f", [
      x,
      0.17,
      -S * 0.27,
    ]),
    tint(new BoxGeometry(w * 0.98, 0.03, 0.09), "#33363f", [x, 0.17, S * 0.27]),
  ];
  const ring = (x: number) =>
    tint(new CylinderGeometry(0.075, 0.075, 0.05, 8), "#d8a640", [x, 0.18, 0]);
  const leaf = own(mergeGeometries([...slab(S * 0.455, 0), ring(-S * 0.15)])!),
    whole = own(
      mergeGeometries([
        ...slab(S * 0.455, -S * 0.235),
        ...slab(S * 0.455, S * 0.235),
        ring(-S * 0.09),
        ring(S * 0.09),
      ])!,
    );
  const doors = own(new InstancedMesh(whole, painted, 40));
  doors.receiveShadow = true;
  doors.frustumCulled = false;
  doors.count = 0;
  board.add(doors);
  const at = (i: number) => {
    const [r, c] = spot(i);
    return new Vector3((c + 0.5) * S, 0, (r + 0.5) * S);
  };
  let fog: number[] | null = null;
  const moving: {
    pair: Mesh[];
    t0: number;
    shut: boolean;
    p: Vector3;
    tile: number;
  }[] = [];
  const showDoors = () => {
    const still = (fog ?? []).filter(
      (i) => !moving.some((m) => m.shut && m.tile === i),
    );
    still.forEach((i, k) => {
      put.position.copy(at(i));
      put.rotation.set(0, 0, 0);
      put.updateMatrix();
      doors.setMatrixAt(k, put.matrix);
    });
    doors.count = still.length;
    doors.instanceMatrix.needsUpdate = true;
  };
  const swing = (tile: number, shut: boolean) => {
    if (calm) return;
    const p = at(tile),
      pair = [-1, 1].map((d) => {
        const m = new Mesh(leaf, painted);
        m.scale.x = -d;
        m.position.copy(p);
        board.add(m);
        return m;
      });
    moving.push({ pair, t0: performance.now(), shut, p, tile });
    if (!shut)
      spray(
        10,
        p.clone().add(board.position).setY(0.15),
        () => any(2.6, 0.6),
        ["#8d93a8", "#c9cee0"],
        { life: 600, size: 0.7 },
      );
  };

  // ---------- benda di petak khusus ----------
  const gem = (color: string) =>
    own(
      new MeshStandardMaterial({
        color,
        roughness: 0.15,
        emissive: color,
        emissiveIntensity: 0.55,
      }),
    );
  const crystal = own(new IcosahedronGeometry(0.2, 0)),
    eye = own(new SphereGeometry(0.05, 8, 6)),
    white = own(new MeshBasicMaterial({ color: "#fff7c8" }));
  const blue = gem("#45b8ff"),
    ruby = gem("#ff3d5a"),
    wood = std("#7a4a22"),
    slime = [
      std("#6a4bb8", { roughness: 0.25 }),
      std("#4f9a3c", { roughness: 0.25 }),
    ];
  const parts = {
    chest: own(
      mergeGeometries([
        tint(
          new RoundedBoxGeometry(0.62, 0.3, 0.42, 1, 0.04),
          "#8a4f20",
          [0, 0.15, 0],
        ),
        tint(new BoxGeometry(0.1, 0.32, 0.45), "#e0ab38", [0.2, 0.15, 0]),
        tint(new BoxGeometry(0.1, 0.32, 0.45), "#e0ab38", [-0.2, 0.15, 0]),
      ])!,
    ),
    lid: own(
      mergeGeometries([
        tint(
          new RoundedBoxGeometry(0.64, 0.17, 0.44, 1, 0.07),
          "#a05f28",
          [0, 0.06, 0.21],
        ),
        tint(new BoxGeometry(0.12, 0.13, 0.05), "#ffd75e", [0, 0.02, 0.44]),
      ])!,
    ),
    spikes: own(
      mergeGeometries(
        [-0.2, 0, 0.2].flatMap((x) =>
          [-0.12, 0.12].map((z) =>
            tint(new ConeGeometry(0.07, 0.4, 5), "#c3cad8", [x, 0.2, z]),
          ),
        ),
      )!,
    ),
    forge: own(
      mergeGeometries([
        tint(
          new RoundedBoxGeometry(0.52, 0.14, 0.24, 1, 0.04),
          "#4c5364",
          [0, 0.36, 0],
        ),
        tint(
          new ConeGeometry(0.13, 0.24, 6).rotateZ(-Math.PI / 2),
          "#4c5364",
          [0.34, 0.37, 0],
        ),
        tint(new BoxGeometry(0.2, 0.3, 0.18), "#3a404e", [0, 0.15, 0]),
        tint(new BoxGeometry(0.38, 0.08, 0.3), "#3a404e", [0, 0.04, 0]),
      ])!,
    ),
    ballista: own(
      mergeGeometries([
        tint(new BoxGeometry(0.12, 0.1, 0.72), "#8a4f20", [0, 0.3, 0]),
        tint(new BoxGeometry(0.74, 0.07, 0.09), "#a05f28", [0, 0.34, -0.2]),
        tint(new BoxGeometry(0.34, 0.24, 0.3), "#5d3617", [0, 0.12, 0.05]),
        tint(
          new ConeGeometry(0.07, 0.24, 5).rotateX(-Math.PI / 2),
          "#dfe5ef",
          [0, 0.37, -0.46],
        ),
      ])!,
    ),
    altar: own(
      mergeGeometries([
        tint(new CylinderGeometry(0.3, 0.36, 0.14, 8), "#7d6aa8", [0, 0.07, 0]),
        tint(new CylinderGeometry(0.17, 0.22, 0.2, 8), "#9582c2", [0, 0.23, 0]),
      ])!,
    ),
    cliff: own(
      mergeGeometries([
        tint(new ConeGeometry(0.3, 0.62, 5), "#8d93a8", [-0.1, 0.31, 0]),
        tint(new ConeGeometry(0.2, 0.4, 5), "#737a90", [0.2, 0.2, 0.08]),
        tint(new ConeGeometry(0.16, 0.26, 5), "#a6acc0", [-0.3, 0.13, 0.12]),
      ])!,
    ),
    ringed: own(
      mergeGeometries([
        tint(
          new CylinderGeometry(0.36, 0.36, 0.05, 20),
          "#d9d2c4",
          [0, 0.025, 0],
        ),
        tint(
          new CylinderGeometry(0.24, 0.24, 0.06, 18),
          "#c8321e",
          [0, 0.035, 0],
        ),
        tint(
          new CylinderGeometry(0.11, 0.11, 0.07, 12),
          "#fff6e0",
          [0, 0.045, 0],
        ),
      ])!,
    ),
    blob: own(new SphereGeometry(0.27, 14, 10)),
  };
  interface Thing {
    key: string;
    g: Group;
    kind: Tile["t"];
    move?: Object3D;
    t0: number;
    act?: { t0: number; good: boolean };
  }
  const things = new Map<number, Thing>();
  const beast = (power: number) => {
    const g = new Group(),
      b = new Mesh(parts.blob, slime[power % 2]);
    b.castShadow = true;
    b.position.y = 0.24;
    g.add(b);
    for (const x of [-0.1, 0.1]) {
      const e = new Mesh(eye, white);
      e.position.set(x, 0.32, 0.23);
      g.add(e);
      const h = new Mesh(fireGeo, wood);
      h.scale.set(0.35, 0.4, 0.35);
      h.position.set(x * 1.4, 0.52, 0);
      g.add(h);
    }
    return g;
  };
  const build = (t: Tile): { g: Group; move?: Object3D } | null => {
    const g = new Group(),
      solid = (geo: BufferGeometry, m: Material = painted) => {
        const o = new Mesh(geo, m);
        o.castShadow = true;
        g.add(o);
        return o;
      };
    if (t.t === "monster") {
      const m = beast(t.power);
      g.add(m);
      return { g, move: m };
    }
    if (t.t === "chest") {
      solid(parts.chest);
      const lid = solid(parts.lid);
      lid.position.set(0, 0.3, -0.21);
      return { g, move: lid };
    }
    if (t.t === "trap") {
      const m = solid(parts.spikes);
      m.position.y = -0.28;
      return { g, move: m };
    }
    if (t.t === "shop") {
      solid(parts.forge);
      const f = solid(fireGeo, flame);
      f.position.set(-0.36, 0.2, 0.05);
      f.castShadow = false;
      return { g, move: f };
    }
    if (t.t !== "boss") return null;
    if (t.kind === 1) {
      solid(parts.altar);
      const c = solid(crystal, blue);
      c.position.y = 0.62;
      return { g, move: c };
    }
    if (t.kind === 2) {
      solid(parts.cliff);
      return { g };
    }
    if (t.kind === 3) {
      solid(parts.ringed);
      const c = solid(crystal, ruby);
      c.position.y = 0.4;
      c.scale.setScalar(0.75);
      return { g, move: c };
    }
    solid(parts.ballista);
    return { g };
  };

  let fury = false,
    act: (Act & { t0: number; from: Vector3; done: Set<string> }) | null = null,
    far = false,
    dead = false,
    visitor: { g: Group; t0: number; good: boolean } | null = null,
    prev = 0;
  const mouth = () => head.localToWorld(new Vector3(0, -0.05, 1.3)),
    chest = () => dragon.localToWorld(new Vector3(0, 1.3, 0.3));
  const once = (k: string, ready: boolean, f: () => void) => {
    if (ready && act && !act.done.has(k)) {
      act.done.add(k);
      f();
    }
  };

  return {
    /** Letak dan besar naganya; di HP ia lebih besar supaya tetap kelihatan */
    place(z: number, scale: number) {
      lair.position.z = z;
      lair.scale.setScalar(scale);
    },
    draw(s: {
      board: Tile[];
      far: boolean;
      act: Act | null;
      hp: number;
      max: number;
    }) {
      const now = performance.now(),
        hidden = s.board.flatMap((t, i) => (t.t === "fog" ? [i] : [])),
        was = fog;
      if (was) {
        for (const i of was) if (!hidden.includes(i)) swing(i, false);
        for (const i of hidden) if (!was.includes(i)) swing(i, true);
      }
      fog = hidden;
      far = s.far;
      fury = s.hp * 2 <= s.max;
      dead = s.hp <= 0;
      showDoors();
      s.board.forEach((t, i) => {
        const key = JSON.stringify(t),
          old = things.get(i);
        if (old?.key === key) {
          old.g.scale.setScalar(far ? 1.55 : 1);
          return;
        }
        if (old) {
          board.remove(old.g);
          things.delete(i);
        }
        const x = build(t);
        if (!x) return;
        x.g.position.copy(at(i)).add(new Vector3(0, 0, far ? 0.15 : S * 0.2));
        x.g.scale.setScalar(far ? 1.55 : 1);
        board.add(x.g);
        things.set(i, { key, ...x, kind: t.t, t0: was ? now : -9999 });
      });
      if (s.act && s.act.id !== act?.id) {
        act = {
          ...s.act,
          t0: now,
          from: at(s.act.tile).add(board.position).setY(0.5),
          done: new Set(),
        };
        const it = things.get(s.act.tile);
        if (it && s.act.what !== "serang")
          it.act = { t0: now, good: s.act.good };
        else if (s.act.what === "monster" && !calm) {
          const g = beast(3);
          g.position.copy(at(s.act.tile));
          g.scale.setScalar(far ? 1.7 : 1.2);
          board.add(g);
          if (visitor) board.remove(visitor.g);
          visitor = { g, t0: now, good: s.act.good };
        }
      } else if (!s.act && act && act.what !== "serang") act = null;
      wake();
    },
    /** true = masih ada adegan yang harus diputar mulus; api obor dan napas naga cukup lewat frame santai */
    frame(now: number): boolean {
      const t = calm ? 0 : now / 1000,
        dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      let busy = false;
      // Napas naga, kepala menoleh pelan, sayap naik turun
      dragon.scale.set(1, 1 + Math.sin(t * 1.6) * 0.025, 1);
      dragon.position.set(0, 0, 0);
      dragon.rotation.set(0, 0, 0);
      neck.rotation.set(Math.sin(t * 0.9) * 0.05, Math.sin(t * 0.55) * 0.32, 0);
      jaw.rotation.x = 0.12 + Math.max(0, Math.sin(t * 0.7)) * 0.1;
      let flap = 0.2 + Math.sin(t * 1.6) * 0.09,
        hot = fury ? 0.28 + Math.sin(t * 4) * 0.1 : 0;
      for (const { f, c, shine, i } of torches) {
        const k =
          1 + Math.sin(t * 9 + i * 2) * 0.13 + Math.sin(t * 23 + i) * 0.07;
        f.scale.set(1, k, 1);
        c.scale.set(1, 2 - k, 1);
        f.rotation.z = Math.sin(t * 7 + i) * 0.1;
        (shine.material as MeshBasicMaterial).opacity = 0.55 * k;
      }
      for (const x of things.values()) {
        const u = calm ? 1 : Math.min(1, (now - x.t0 - OPEN_MS * 0.5) / 350),
          a = x.act && !calm ? (now - x.act.t0) / SCENE_MS : 2,
          m = x.move;
        x.g.visible = u > 0;
        if (u < 1) {
          busy = true;
          x.g.scale.setScalar(Math.max(0.01, ease(u)) * (far ? 1.55 : 1));
        }
        if (a < 1) busy = true;
        else x.act = undefined;
        if (!m) continue;
        const pulse = a < 1 ? Math.sin(a * Math.PI) : 0;
        if (x.kind === "monster") {
          m.position.y =
            Math.abs(Math.sin(t * 2.4 + x.g.position.x)) * 0.08 + pulse * 0.5;
          m.rotation.y = Math.sin(t * 1.1) * 0.35;
          m.scale.setScalar(
            a < 1 && x.act?.good
              ? Math.max(0.05, 1 - Math.max(0, a - 0.5) * 2)
              : 1 + pulse * 0.5,
          );
        } else if (x.kind === "chest") m.rotation.x = -pulse * 1.9;
        else if (x.kind === "trap")
          m.position.y =
            -0.28 + (a < 1 ? Math.min(1, Math.sin(a * Math.PI) * 2) * 0.32 : 0);
        else if (x.kind === "shop") m.scale.y = 0.8 + Math.sin(t * 11) * 0.2;
        else {
          m.rotation.y = t * 1.3;
          m.position.y = (m.scale.x < 1 ? 0.42 : 0.62) + Math.sin(t * 2) * 0.05;
        }
      }
      if (visitor) {
        const a = (now - visitor.t0) / SCENE_MS;
        if (a >= 1) {
          board.remove(visitor.g);
          visitor = null;
        } else {
          busy = true;
          visitor.g.position.y = Math.abs(Math.sin(a * Math.PI * 3)) * 0.5;
          const k =
            (far ? 1.7 : 1.2) *
            (a > 0.7 ? Math.max(0.01, 1 - (a - 0.7) / 0.3) : ease(a * 5));
          visitor.g.scale.setScalar(Math.max(0.01, k));
        }
      }
      for (let i = moving.length - 1; i >= 0; i--) {
        const d = moving[i],
          u = Math.min(1, (now - d.t0) / OPEN_MS),
          v = d.shut ? 1 - ease(u) : ease(u);
        busy = true;
        d.pair.forEach((m, k) => {
          const side = k ? 1 : -1;
          m.position.set(
            d.p.x + side * S * (0.235 + v * 0.2),
            -v * 0.2 + 0.001,
            d.p.z,
          );
          m.rotation.z = -side * v * 0.9;
          m.visible = v < 0.98;
        });
        if (u === 1) {
          for (const m of d.pair) board.remove(m);
          moving.splice(i, 1);
          showDoors();
        }
      }
      if (act && !calm) {
        const ms = now - act.t0,
          u = ms / SCENE_MS;
        if (act.what === "serang") {
          const reach = 380,
            hit = (ms - reach) / 420;
          once("lempar", true, () => {
            const to = chest();
            spray(
              16,
              act!.from,
              () =>
                to
                  .clone()
                  .sub(act!.from)
                  .multiplyScalar(1000 / reach)
                  .add(any(1.2)),
              act!.crit
                ? ["#8fe3ff", "#ffffff", "#ffe066"]
                : ["#dfe9ff", "#ffd75e", "#ffffff"],
              { life: reach, size: 1.7, fall: 0, wait: (i) => i * 9 },
            );
          });
          once("kena", ms > reach, () => {
            spray(
              act!.crit ? 46 : 26,
              chest(),
              () => any(9, 1),
              ["#ffffff", "#ffd75e", "#ff6a14"],
              { life: 650, size: 1.2 },
            );
            write(`-${act!.n}`, act!.crit ? "#8fe3ff" : "#ffe066");
            number.visible = true;
          });
          if (hit > 0 && hit < 1) {
            const k = Math.sin(hit * Math.PI);
            dragon.position.set(
              Math.sin(ms / 18) * 0.12 * (1 - hit),
              0,
              -0.4 * k,
            );
            neck.rotation.x = -0.45 * k;
            jaw.rotation.x = 0.7 * k;
            hot = Math.max(hot, k * 0.7);
            flap += k * 0.7;
          }
          if (act.hurt)
            once("balas", ms > 850, () => {
              const from = mouth(),
                to = act!.from;
              spray(
                26,
                from,
                () => to.clone().sub(from).multiplyScalar(2.4).add(any(1)),
                FIRE,
                { life: 420, size: 1.8, fall: 0, wait: (i) => i * 6 },
              );
            });
          if (act.hurt && ms > 850 && ms < 1300) {
            jaw.rotation.x = 0.75;
            neck.rotation.y =
              Math.atan2(
                act.from.x - lair.position.x,
                act.from.z - lair.position.z,
              ) * 0.6;
          }
          if (number.visible) {
            const k = Math.min(1, Math.max(0, (ms - reach) / 1000));
            number.position.set(
              lair.position.x,
              4.2 + ease(k) * 1.3,
              lair.position.z + 1,
            );
            number.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
          }
        } else if (act.what === "sembur") {
          neck.rotation.y = -2.2 + Math.min(1, u) * 4.4;
          neck.rotation.x = 0.15;
          jaw.rotation.x = 0.85;
          flap += 0.35 + Math.sin(ms / 60) * 0.3;
          hot = 0.3;
          if (u < 0.85 && bits.length < MOST - 6) {
            const from = mouth(),
              way = from
                .clone()
                .sub(neck.getWorldPosition(new Vector3()))
                .setY(0)
                .normalize();
            spray(
              Math.ceil(dt * 170),
              from,
              () =>
                way
                  .clone()
                  .multiplyScalar(8 + Math.random() * 3)
                  .add(any(1.6))
                  .setY(-3.2 + Math.random()),
              FIRE,
              { life: 560, size: 2.3, fall: 0 },
            );
          }
        } else if (act.what === "peti")
          once("koin", ms > 250, () =>
            spray(22, act!.from, () => any(3.4, 3), GOLD, {
              life: 850,
              size: 1,
              fall: 9,
            }),
          );
        else if (act.what === "jebakan")
          once("debu", ms > 60, () =>
            spray(
              16,
              act!.from,
              () => any(4, 1),
              act!.good ? ["#7fd0ff", "#ffffff"] : ["#c3cad8", "#ff6a14"],
              { life: 500 },
            ),
          );
        else if (act.what === "monster")
          once("pukul", ms > 700, () =>
            spray(
              20,
              act!.from,
              () => any(4, 1.5),
              act!.good ? GOLD : ["#ff5a3c", "#7a2fb0"],
              { life: 600 },
            ),
          );
        if (u < 1) busy = true;
        else {
          number.visible = false;
          act = { ...act, what: "pintu" };
        }
      }
      if (dead) {
        const k =
          act?.what === "serang" && !calm
            ? ease((now - act.t0 - 700) / 600)
            : 1;
        dragon.scale.y = 1 - 0.55 * k;
        dragon.rotation.z = 0.14 * k;
        neck.rotation.set(1.05 * k, 0.5 * k, 0);
        jaw.rotation.x = 0.1;
        flap = -0.28 * k;
        hot = 0;
        glow.color.set("#5a5148");
      } else glow.color.set(fury ? "#ff5a1c" : "#ffd23b");
      for (const w of wings) w.g.rotation.z = w.side * flap;
      scales.emissiveIntensity = hot;
      bits = bits.filter((b) => now - b.t0 < b.life);
      let n = 0;
      for (const b of bits) {
        if (now < b.t0) {
          busy = true;
          continue;
        }
        b.v.y -= b.fall * dt;
        b.p.addScaledVector(b.v, dt);
        put.position.copy(b.p);
        put.position.y = Math.max(0.05, put.position.y);
        put.rotation.set(t * 5, t * 3, 0);
        put.scale.setScalar(b.size * (1 - (now - b.t0) / b.life) ** 0.6);
        put.updateMatrix();
        sparks.setMatrixAt(n, put.matrix);
        sparks.setColorAt(n++, b.color);
        busy = true;
      }
      put.scale.setScalar(1);
      put.rotation.set(0, 0, 0);
      sparks.count = n;
      if (n) {
        sparks.instanceMatrix.needsUpdate = true;
        sparks.instanceColor!.needsUpdate = true;
      }
      return busy;
    },
  };
}
