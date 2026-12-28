// Meja mahjong 3D: buangan, set terbuka, dan tangan lawan yang berdiri. Tanganmu sendiri tetap kartu biasa di bawah layar.
import {
  BoxGeometry,
  ConeGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvasTexture, FONT, kit, loop, paper } from "./kit3d";
import {
  discardSpots,
  HALF,
  handSpots,
  meldSpots,
  TD,
  TH,
  TW,
} from "./mjspots";
import { paintTile } from "./tileart";
import type { Fits } from "./useStage";

/** Urut: kamu, kanan, seberang, kiri */
export interface MjSide {
  name: string;
  wind: string;
  turn: boolean;
  riichi: boolean;
  discards: { id: string; kind: number; side: boolean }[];
  /** kind -1 = tertutup */
  melds: { id: string; kind: number }[][];
  /** Ubin berdiri; 0 untuk sisimu */
  hand: number;
}
export interface MjScene {
  sides: MjSide[];
  last: string | null;
  wall: number;
}
export interface MjStage extends Fits {
  draw(s: MjScene): void;
}

const MAX = 190;
const Y = new Vector3(0, 1, 0),
  X = new Vector3(1, 0, 0);
interface Pose {
  p: Vector3;
  q: Quaternion;
}
interface Tile {
  key: string;
  kind: number;
  to: Pose;
  from: Pose | null;
  snap: boolean;
}

export function mahjong3d(
  canvas: HTMLCanvasElement,
  calm: boolean,
  giveUp: () => void,
): MjStage {
  let last: MjScene | null = null;
  const k = kit(
      canvas,
      15,
      () => {
        if (last) self.draw(last);
      },
      giveUp,
    ),
    { own, world } = k;
  const put = (m: Mesh, x: number, y: number, z: number, cast = true) => {
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    world.add(m);
    return m;
  };

  // Meja: felt bertekstur, bingkai kayu
  const [fc, fg] = paper(1024, 1024);
  const glow = fg.createRadialGradient(512, 512, 60, 512, 512, 760);
  glow.addColorStop(0, "#23669a");
  glow.addColorStop(1, "#143a63");
  fg.fillStyle = glow;
  fg.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 30000; i++) {
    fg.fillStyle = i % 2 ? "rgb(255 255 255 / .035)" : "rgb(0 0 0 / .06)";
    fg.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }
  fg.strokeStyle = "rgb(255 255 255 / .16)";
  fg.lineWidth = 3;
  fg.strokeRect(150, 150, 724, 724);
  const S = HALF * 2;
  put(
    new Mesh(
      own(new PlaneGeometry(S, S)),
      own(
        new MeshStandardMaterial({
          map: own(canvasTexture(fc)),
          roughness: 0.95,
        }),
      ),
    ),
    0,
    0,
    0,
    false,
  ).rotation.x = -Math.PI / 2;
  const wood = own(
    new MeshStandardMaterial({ color: "#6d3f1d", roughness: 0.45 }),
  );
  const rim = 0.7;
  for (const s of [-1, 1]) {
    put(
      new Mesh(
        own(new RoundedBoxGeometry(S + rim * 2, 1.5, rim, 3, 0.16)),
        wood,
      ),
      0,
      -0.2,
      s * (HALF + rim / 2),
    );
    put(
      new Mesh(own(new RoundedBoxGeometry(rim, 1.5, S, 3, 0.16)), wood),
      s * (HALF + rim / 2),
      -0.2,
      0,
    );
  }

  // Tengah: kotak penunjuk giliran dan sisa ubin
  const [cc, cg] = paper(640, 640),
    dial = own(canvasTexture(cc));
  const dark = own(
    new MeshStandardMaterial({ color: "#141a28", roughness: 0.4 }),
  );
  const box = new Mesh(own(new BoxGeometry(6, 0.55, 6)), [
    dark,
    dark,
    own(
      new MeshStandardMaterial({
        map: dial,
        roughness: 0.5,
        emissive: "#ffffff",
        emissiveMap: dial,
        emissiveIntensity: 0.35,
      }),
    ),
    dark,
    dark,
    dark,
  ]);
  put(box, 0, 0.27, 0);
  const paintDial = (s: MjScene) => {
    cg.setTransform(1, 0, 0, 1, 0, 0);
    cg.fillStyle = "#101727";
    cg.fillRect(0, 0, 640, 640);
    cg.textAlign = "center";
    cg.textBaseline = "middle";
    cg.fillStyle = "#fff";
    cg.font = `800 150px ${FONT}`;
    cg.fillText(String(s.wall), 320, 305);
    cg.font = `700 40px ${FONT}`;
    cg.fillStyle = "#aebbd0";
    cg.fillText("sisa ubin", 320, 398);
    s.sides.forEach((x, i) => {
      cg.setTransform(1, 0, 0, 1, 320, 320);
      cg.rotate((-i * Math.PI) / 2);
      // Sisi seberang dibalik supaya tetap terbaca olehmu. Pinggir luarnya dikosongkan untuk tongkat riichi, pojoknya untuk nama di sebelah.
      const way = i === 2 ? -1 : 1;
      if (i === 2) cg.rotate(Math.PI);
      if (x.turn) {
        cg.fillStyle = "#f2b01e";
        cg.beginPath();
        cg.roundRect(-185, way * 226 - 38, 370, 76, 16);
        cg.fill();
      }
      cg.fillStyle = x.turn ? "#1b1726" : "#fff";
      cg.font = `800 44px ${FONT}`;
      let label = `${x.wind}  ${x.name}`;
      if (cg.measureText(label).width > 345) {
        while (cg.measureText(`${label}…`).width > 345)
          label = label.slice(0, -1);
        label = `${label.trimEnd()}…`;
      }
      cg.fillText(label, 0, way * 226 + 3);
      if (x.riichi) {
        cg.fillStyle = "#d9381e";
        cg.beginPath();
        cg.roundRect(-62, way * 158 - 25, 124, 50, 10);
        cg.fill();
        cg.fillStyle = "#fff";
        cg.font = `800 34px ${FONT}`;
        cg.fillText("Riichi", 0, way * 158 + 3);
      }
    });
    dial.needsUpdate = true;
  };

  // Ubin: badan gading, punggung berwarna, dan muka dari satu lembar gambar. Tiga kali gambar untuk semua ubin.
  const [ac, ag] = paper(8 * 128, 5 * 172);
  for (let i = 0; i < 34; i++) {
    ag.save();
    ag.translate((i % 8) * 128, Math.floor(i / 8) * 172);
    ag.beginPath();
    ag.rect(0, 0, 128, 172);
    ag.clip();
    paintTile(ag, i, 128, 172);
    ag.restore();
  }
  const face = own(
    new MeshStandardMaterial({ map: own(canvasTexture(ac)), roughness: 0.35 }),
  );
  face.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec2 cell;\n${s.vertexShader}`.replace(
      "#include <uv_vertex>",
      "#include <uv_vertex>\nvMapUv = vec2((uv.x + cell.x) / 8.0, (uv.y + 4.0 - cell.y) / 5.0);",
    );
  };
  const ivory = new RoundedBoxGeometry(TW * 0.97, TD * 0.68, TH * 0.98, 3, 0.1);
  ivory.translate(0, TD * 0.66, 0);
  const shell = new RoundedBoxGeometry(TW * 0.97, TD * 0.42, TH * 0.98, 3, 0.1);
  shell.translate(0, TD * 0.21, 0);
  const plate = new PlaneGeometry(TW * 0.8, TH * 0.84);
  plate.rotateX(-Math.PI / 2);
  plate.translate(0, TD + 0.004, 0);
  const cell = new InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
  plate.setAttribute("cell", cell);
  const inst = (
    g: BoxGeometry | PlaneGeometry | RoundedBoxGeometry,
    m: MeshStandardMaterial,
    cast: boolean,
  ) => {
    const x = new InstancedMesh(own(g), m, MAX);
    x.castShadow = cast;
    x.receiveShadow = true;
    x.frustumCulled = false;
    world.add(x);
    return x;
  };
  const bodies = inst(
    ivory,
    own(new MeshStandardMaterial({ color: "#fbf7ea", roughness: 0.32 })),
    true,
  );
  const backs = inst(
    shell,
    own(new MeshStandardMaterial({ color: "#7b4a99", roughness: 0.35 })),
    true,
  );
  const faces = inst(plate, face, false);

  // Penanda buangan terakhir dan tongkat riichi
  const gold = own(new MeshBasicMaterial({ color: "#ffc93c" }));
  const mark = new Mesh(own(new PlaneGeometry(TW + 0.28, TH + 0.28)), gold);
  mark.rotation.x = -Math.PI / 2;
  const pin = new Mesh(own(new ConeGeometry(0.22, 0.5, 20)), gold);
  pin.rotation.x = Math.PI;
  const marker = new Group();
  marker.add(mark, pin);
  mark.position.y = 0.015;
  pin.position.y = TD + 0.75;
  world.add(marker);
  const sticks = [0, 1, 2, 3].map((i) => {
    const m = put(
      new Mesh(
        own(new RoundedBoxGeometry(3.2, 0.14, 0.24, 2, 0.05)),
        own(new MeshStandardMaterial({ color: "#ffffff", roughness: 0.4 })),
      ),
      0,
      0.62,
      0,
    );
    m.position.set(0, 0.62, 2.72).applyAxisAngle(Y, (i * Math.PI) / 2);
    m.rotation.y = (i * Math.PI) / 2;
    const dot = new Mesh(
      own(new PlaneGeometry(0.16, 0.16)),
      own(new MeshBasicMaterial({ color: "#d9381e" })),
    );
    dot.rotation.x = -Math.PI / 2;
    dot.position.y = 0.075;
    m.add(dot);
    return m;
  });

  const turnQ = [0, 1, 2, 3].map((i) =>
    new Quaternion().setFromAxisAngle(Y, (i * Math.PI) / 2),
  );
  /** Posisi di depan pemain ke-i: x ke kanannya, z ke arahnya */
  const pose = (
    i: number,
    x: number,
    y: number,
    z: number,
    spin = 0,
    tip = 0,
  ): Pose => ({
    p: new Vector3(x, y, z).applyQuaternion(turnQ[i]),
    q: turnQ[i]
      .clone()
      .multiply(new Quaternion().setFromAxisAngle(Y, spin))
      .multiply(new Quaternion().setFromAxisAngle(X, tip)),
  });
  const layout = (s: MjScene): Tile[] =>
    s.sides.flatMap((x, i) => {
      const out: Tile[] = [],
        upright = i === 2 ? Math.PI : 0;
      discardSpots(x.discards).forEach((q, n) => {
        const t = x.discards[n];
        out.push({
          key: t.id,
          kind: t.kind,
          snap: false,
          from: pose(i, 0, 1.6, HALF + 1),
          to: pose(i, q.x, q.y, q.z, upright + (q.side ? Math.PI / 2 : 0)),
        });
      });
      const { spots, left } = meldSpots(x.melds.map((m) => m.length));
      x.melds.forEach((m, j) =>
        m.forEach((t, n) => {
          const q = spots[j][n];
          out.push({
            key: t.id,
            kind: t.kind,
            snap: false,
            from: pose(i, q.x, 1.6, HALF + 1),
            to:
              t.kind < 0
                ? pose(i, q.x, q.y + TD, q.z, 0, Math.PI)
                : pose(i, q.x, q.y, q.z, upright),
          });
        }),
      );
      // Berdiri menghadap pemiliknya, jadi kamu melihat punggungnya
      handSpots(x.hand, left).forEach((q, n) =>
        out.push({
          key: `h${i}-${n}`,
          kind: -1,
          snap: true,
          from: null,
          to: pose(i, q.x, q.y, q.z, 0, Math.PI / 2),
        }),
      );
      return out;
    });

  let tiles: (Tile & { now: Pose; t0: number })[] = [];
  const m4 = new Matrix4(),
    one = new Vector3(1, 1, 1),
    p = new Vector3(),
    MS = calm ? 0 : 300;
  const frame = (now: number) => {
    let moving = false,
      f = 0;
    tiles.forEach((t, i) => {
      const u = t.from && MS ? Math.min(1, Math.max(0, (now - t.t0) / MS)) : 1,
        e = 1 - (1 - u) ** 3;
      if (u < 1) moving = true;
      if (t.from && u < 1) {
        t.now.p.lerpVectors(t.from.p, t.to.p, e);
        t.now.p.y += Math.sin(u * Math.PI) * 1.1;
        t.now.q.slerpQuaternions(t.from.q, t.to.q, e);
      } else {
        t.now.p.copy(t.to.p);
        t.now.q.copy(t.to.q);
        t.from = null;
      }
      m4.compose(p.copy(t.now.p), t.now.q, one);
      bodies.setMatrixAt(i, m4);
      backs.setMatrixAt(i, m4);
      if (t.kind >= 0) {
        faces.setMatrixAt(f, m4);
        cell.setXY(f++, t.kind % 8, Math.floor(t.kind / 8));
      }
    });
    bodies.count = backs.count = tiles.length;
    faces.count = f;
    bodies.instanceMatrix.needsUpdate =
      backs.instanceMatrix.needsUpdate =
      faces.instanceMatrix.needsUpdate =
      cell.needsUpdate =
        true;
    const hot = tiles.find((t) => t.key === last?.last);
    marker.visible = !!hot && !hot.from;
    if (hot) {
      marker.position.set(hot.to.p.x, 0, hot.to.p.z);
      marker.quaternion.copy(hot.to.q);
    }
    k.render();
    return moving;
  };
  const run = loop("mahjong", frame);
  const self: MjStage = {
    resize(width, height, portrait) {
      const e = HALF + rim,
        c = [-e, e].flatMap((x) =>
          [-e, e].flatMap((z) =>
            [-0.9, z < 0 ? 1.4 : 0.4].map((y) => new Vector3(x, y, z)),
          ),
        );
      k.fit(c, portrait ? 1.16 : 0.88, width, height);
      frame(performance.now());
      run.wake();
    },
    draw(s) {
      const first = !last,
        old = new Map(tiles.map((t) => [t.key, t])),
        now = performance.now();
      last = s;
      paintDial(s);
      s.sides.forEach((x, i) => (sticks[i].visible = x.riichi));
      tiles = layout(s)
        .slice(0, MAX)
        .map((t) => {
          const o = old.get(t.key);
          const same = o && o.to.p.distanceTo(t.to.p) < 0.01;
          // Ubin yang sudah di meja bergeser dari tempatnya (misalnya dari buangan ke set); yang baru datang dari pemiliknya
          const from =
            first || t.snap
              ? null
              : o
                ? same
                  ? o.from
                  : { p: o.now.p.clone(), q: o.now.q.clone() }
                : t.from;
          return {
            ...t,
            from,
            t0: same ? o.t0 : now,
            now: o?.now ?? { p: t.to.p.clone(), q: t.to.q.clone() },
          };
        });
      run.wake();
    },
    dispose() {
      run.stop();
      for (const x of [bodies, backs, faces]) x.dispose();
      k.dispose();
    },
  };
  return self;
}
