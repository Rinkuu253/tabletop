// Meja billiard 3D dilihat dari atas: bola bernomor yang benar-benar menggelinding, stik, bantalan, dan lubang.
import { cueOf } from "./kosmetikgame";
import {
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { MAGIC } from "../../server/src/pool-modes";
import type { MagicId } from "../../server/src/protocol";
import {
  BALLS,
  isOut,
  KITCHEN,
  LONG,
  POCKETS,
  R,
  WIDE,
} from "../../server/src/table8";
import { canvasTexture, FONT, kit, paper } from "./kit3d";
import {
  BADGE,
  CUSHIONS,
  FRAME,
  HOLES,
  ICON,
  inkOf,
  type PoolScene,
  type PoolStage,
} from "./pooltable";

function badge(id: MagicId) {
  const [c, g] = paper(128, 128);
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(64, 64, 63, 0, 7);
  g.fill();
  g.fillStyle = MAGIC[id].color;
  g.beginPath();
  g.arc(64, 64, 54, 0, 7);
  g.fill();
  g.fillStyle = "#15171c";
  g.translate(64, 64);
  g.scale(3.3, 3.3);
  g.translate(-12, -12);
  g.fill(new Path2D(ICON[id]), "evenodd");
  return c;
}

/** 10 satuan meja = 1 satuan three.js */
const K = 0.1,
  r = R * K;

function skin(i: number) {
  const [c, g] = paper(512, 256),
    cream = "#f6f1e3";
  g.fillStyle = i > 8 || !i ? cream : inkOf(i);
  g.fillRect(0, 0, 512, 256);
  if (i > 8) {
    g.fillStyle = inkOf(i);
    g.fillRect(0, 70, 512, 116);
  }
  if (!i) {
    g.fillStyle = "#d6281f";
    for (const [x, y] of [
      [0, 128],
      [128, 128],
      [256, 128],
      [384, 128],
      [512, 128],
    ]) {
      g.beginPath();
      g.arc(x, y, 9, 0, 7);
      g.fill();
    }
    for (const y of [0, 256]) g.fillRect(0, y ? 246 : 0, 512, 10);
  } else
    for (const x of [128, 384]) {
      g.fillStyle = cream;
      g.beginPath();
      g.arc(x, 128, 43, 0, 7);
      g.fill();
      g.fillStyle = "#15171c";
      g.font = `800 ${i > 9 ? 50 : 60}px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(i), x, 132);
      if (i === 6 || i === 9) g.fillRect(x - 15, 158, 30, 5);
    }
  return c;
}

export function pool3d(
  canvas: HTMLCanvasElement,
  giveUp: () => void,
): PoolStage {
  let last: PoolScene | null = null;
  const k = kit(
      canvas,
      13,
      () => {
        if (last) self.draw(last);
      },
      giveUp,
    ),
    { own, world } = k;
  // `spin` diputar 90 derajat di HP tegak; `table` memakai koordinat meja (x, tinggi, y)
  const spin = new Group(),
    table = new Group();
  spin.add(table);
  world.add(spin);
  table.scale.setScalar(K);
  table.position.set((-LONG / 2) * K, 0, (-WIDE / 2) * K);
  const mat = (color: string, roughness: number) =>
    own(new MeshStandardMaterial({ color, roughness }));
  const put = (m: Mesh, cast = false) => {
    m.castShadow = cast;
    m.receiveShadow = true;
    table.add(m);
    return m;
  };

  // Kain dengan serat halus, garis dapur, dan titik segitiga
  const [c, g] = paper(2048, 1024);
  g.fillStyle = "#1c8262";
  g.fillRect(0, 0, 2048, 1024);
  const glow = g.createRadialGradient(1024, 512, 60, 1024, 512, 1150);
  glow.addColorStop(0, "rgb(255 255 255 / .13)");
  glow.addColorStop(1, "rgb(0 25 15 / .28)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 40000; i++) {
    g.fillStyle = i % 2 ? "rgb(255 255 255 / .035)" : "rgb(0 20 10 / .06)";
    g.fillRect(Math.random() * 2048, Math.random() * 1024, 3, 2);
  }
  const u = 2048 / (LONG + 12);
  g.scale(u, u);
  g.translate(6, 6);
  g.strokeStyle = g.fillStyle = "rgb(255 255 255 / .4)";
  g.lineWidth = 0.4;
  g.beginPath();
  g.moveTo(KITCHEN, 0);
  g.lineTo(KITCHEN, WIDE);
  g.stroke();
  g.beginPath();
  g.arc(LONG * 0.73, WIDE / 2, 0.8, 0, 7);
  g.fill();
  const cloth = put(
    new Mesh(
      own(new PlaneGeometry(LONG + 12, (LONG + 12) / 2)),
      own(
        new MeshStandardMaterial({
          map: own(canvasTexture(c)),
          roughness: 0.95,
        }),
      ),
    ),
  );
  cloth.rotation.x = -Math.PI / 2;
  cloth.position.set(LONG / 2, 0, WIDE / 2);

  // Bingkai kayu: empat sisi dengan titik berlian
  const wood = mat("#6f3d1c", 0.32),
    W = FRAME - 4.6,
    H = 4.2;
  for (const [w, d, x, z] of [
    [LONG + FRAME * 2, W, LONG / 2, -4.6 - W / 2],
    [LONG + FRAME * 2, W, LONG / 2, WIDE + 4.6 + W / 2],
    [W, WIDE + 9.6, -4.6 - W / 2, WIDE / 2],
    [W, WIDE + 9.6, LONG + 4.6 + W / 2, WIDE / 2],
  ]) {
    const m = put(
      new Mesh(own(new RoundedBoxGeometry(w, H + 5, d, 3, 1.3)), wood),
      true,
    );
    m.position.set(x, H / 2 - 2.5, z);
  }
  const pearl = mat("#f3ead2", 0.3),
    dot = own(new CircleGeometry(0.75, 4));
  const stud = (x: number, z: number) => {
    const m = put(new Mesh(dot, pearl));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, H + 0.06, z);
  };
  for (const q of [1, 2, 3, 5, 6, 7])
    for (const z of [-4.6 - W / 2, WIDE + 4.6 + W / 2]) stud((LONG * q) / 8, z);
  for (const q of [1, 2, 3])
    for (const x of [-4.6 - W / 2, LONG + 4.6 + W / 2]) stud(x, (WIDE * q) / 4);
  const rubber = mat("#17694f", 0.9);
  for (const p of CUSHIONS) {
    const s = new Shape();
    p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const m = put(
      new Mesh(
        own(
          new ExtrudeGeometry(s, {
            depth: H - 0.9,
            bevelEnabled: true,
            bevelThickness: 0.5,
            bevelSize: 0.35,
            bevelOffset: -0.35,
            bevelSegments: 2,
          }),
        ),
        rubber,
      ),
      true,
    );
    m.rotation.x = Math.PI / 2;
    m.position.y = H - 0.5; // bidang x-y jadi x-z, tebalnya ke bawah
  }
  const hole = own(new MeshBasicMaterial({ color: "#07090b" })),
    brass = mat("#c99a3f", 0.35),
    pit = own(new CircleGeometry(1, 40)),
    rim = own(new RingGeometry(0.98, 1.2, 48));
  for (const { x, y: z, r: size } of HOLES) {
    for (const [geo, m, y] of [
      [pit, hole, 0.12],
      [pit, hole, H + 0.09],
      [rim, brass, H + 0.1],
    ] as const) {
      // Lingkaran atas hanya menutup kayu, bukan mulut lubangnya
      const o = put(new Mesh(geo, m));
      o.rotation.x = -Math.PI / 2;
      o.position.set(x, y, z);
      o.scale.setScalar(size);
      if (y > 1) {
        o.receiveShadow = false;
      }
    }
  }

  const ballGeo = own(new SphereGeometry(R, 40, 28)),
    faceUp = new Quaternion().setFromAxisAngle(
      new Vector3(1, 0, 0),
      -Math.PI / 2,
    );
  const ring = own(new RingGeometry(R + 0.4, R + 0.95, 40)),
    ringMat = own(
      new MeshBasicMaterial({
        color: "#ffe9a8",
        transparent: true,
        opacity: 0.85,
      }),
    );
  const balls = Array.from({ length: BALLS }, (_, i) => {
    const m = put(
      new Mesh(
        ballGeo,
        own(
          new MeshStandardMaterial({
            map: own(canvasTexture(skin(i))),
            roughness: 0.12,
            metalness: 0.02,
          }),
        ),
      ),
      true,
    );
    const halo = put(new Mesh(ring, ringMat));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.15;
    return { m, halo, x: NaN, y: NaN };
  });
  // Bola kacau: lingkaran berwarna di kain dan lencana di pojok bolanya. Dibuat hanya kalau modenya dipakai
  let marks: Record<MagicId, { aura: Mesh; tag: Mesh }> | null = null;
  const makeMarks = () => {
    const disc = own(new CircleGeometry(R + 1, 40)),
      face = own(new CircleGeometry(BADGE.r + 0.25, 32));
    return Object.fromEntries(
      (Object.keys(MAGIC) as MagicId[]).map((id) => {
        const aura = put(
          new Mesh(
            disc,
            own(
              new MeshBasicMaterial({
                color: MAGIC[id].color,
                transparent: true,
                opacity: 0.8,
              }),
            ),
          ),
        );
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = 0.13;
        const tag = put(
          new Mesh(
            face,
            own(
              new MeshBasicMaterial({
                map: own(canvasTexture(badge(id))),
                transparent: true,
              }),
            ),
          ),
        );
        tag.rotation.order = "YXZ";
        tag.rotation.x = -Math.PI / 2;
        return [id, { aura, tag }];
      }),
    ) as Record<MagicId, { aura: Mesh; tag: Mesh }>;
  };
  const blast = [
    ["#ff7a2e", 40],
    ["#ffe08a", 24],
  ].map(([color, size]) => {
    const m = put(
      new Mesh(
        own(new CircleGeometry(size as number, 48)),
        own(
          new MeshBasicMaterial({
            color,
            transparent: true,
            depthWrite: false,
          }),
        ),
      ),
    );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    return m;
  });

  const white = own(
      new MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.85,
      }),
    ),
    bad = own(
      new MeshBasicMaterial({
        color: "#ff5a3c",
        transparent: true,
        opacity: 0.95,
      }),
    ),
    gold = own(new MeshBasicMaterial({ color: "#ffd75e" }));
  const strip = own(new PlaneGeometry(1, 1));
  const lineOf = (m: typeof white | typeof gold, w: number) => {
    const o = put(new Mesh(strip, m));
    o.rotation.order = "YXZ";
    return (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      skinOf?: typeof white,
    ) => {
      const d = Math.hypot(x1 - x0, y1 - y0);
      o.visible = d > 0.1;
      if (skinOf) o.material = skinOf;
      o.position.set((x0 + x1) / 2, 0.2, (y0 + y1) / 2);
      o.rotation.set(-Math.PI / 2, -Math.atan2(y1 - y0, x1 - x0), 0);
      o.scale.set(Math.max(d, 0.01), w, 1);
    };
  };
  const aimLine = lineOf(white, 0.55),
    goLine = lineOf(gold, 0.9),
    offLine = lineOf(white, 0.45);
  const ghost = put(new Mesh(own(new RingGeometry(R - 0.4, R, 40)), white));
  ghost.rotation.x = -Math.PI / 2;
  ghost.position.y = 0.22;
  const zone = put(
    new Mesh(
      own(new PlaneGeometry(KITCHEN, WIDE)),
      own(
        new MeshBasicMaterial({
          color: "#ffffff",
          transparent: true,
          opacity: 0.13,
          side: DoubleSide,
        }),
      ),
    ),
  );
  zone.rotation.x = -Math.PI / 2;
  zone.position.set(KITCHEN / 2, 0.1, WIDE / 2);

  // Stik: ujung biru, batang terang, gagang gelap
  const cue = new Group(),
    cueParts: Mesh[] = [];
  for (const [a, b, len, at, color] of [
    [0.62, 0.62, 1, 0.5, "#3b78c9"],
    [0.64, 0.66, 3, 2.5, "#f3ead2"],
    [0.66, 1.15, 70, 39, "#e3b873"],
    [1.17, 1.6, 44, 96, "#4a2413"],
  ] as const) {
    const m = new Mesh(
      own(new CylinderGeometry(a, b, len, 20)),
      mat(color, 0.3),
    );
    m.position.y = -at;
    m.castShadow = true;
    cue.add(m);
    cueParts.push(m);
  }
  // Cincin hias untuk stik koleksi: di batang dan di gagang
  const bandPaint = mat("#ffffff", 0.3),
    bands = [
      [0.92, 40],
      [1.02, 56],
      [1.3, 84],
      [1.5, 108],
    ].map(([r, at]) => {
      const m = new Mesh(
        own(new CylinderGeometry(r, r + 0.02, 2.4, 20)),
        bandPaint,
      );
      m.position.y = -at;
      cue.add(m);
      return m;
    });
  let dressed: string | undefined | null = null;
  const dress = (skin: string | undefined) => {
    if (skin === dressed) return;
    dressed = skin;
    const { colors, band } = cueOf(skin);
    cueParts.forEach((m, i) =>
      (m.material as MeshStandardMaterial).color.set(colors[i]),
    );
    if (band) bandPaint.color.set(band);
    bands.forEach((m) => (m.visible = !!band));
  };
  const stick = new Group();
  stick.add(cue);
  table.add(stick);
  cue.rotation.z = -Math.PI / 2; // batang memanjang ke -x, ujungnya di titik nol

  const axis = new Vector3(),
    turn = new Quaternion();
  const self: PoolStage = {
    resize(width, height, portrait) {
      spin.rotation.y = portrait ? Math.PI / 2 : 0;
      const a = (LONG / 2 + FRAME) * K,
        b = (WIDE / 2 + FRAME) * K,
        [x, z] = portrait ? [b, a] : [a, b];
      k.fit(
        [-x, x].flatMap((p) => [-z, z].map((q) => new Vector3(p, 0.42, q))),
        portrait ? 1.5 : 1.42,
        width,
        height,
      );
      if (last) k.render(); // sebelum draw() pertama bolanya belum punya tempat
    },
    ground(x, y) {
      const p = k.pick(x, y, r, table);
      return p && [p.x, p.z];
    },
    draw(s) {
      last = s;
      balls.forEach((b, i) => {
        const fall = s.falling.find((f) => f.ball === i);
        b.m.visible = !!fall || !isOut(s.balls, i);
        b.halo.visible = !fall && b.m.visible && s.targets.includes(i);
        if (!b.m.visible) {
          b.x = NaN;
          return;
        }
        let x = s.balls[i * 2],
          y = s.balls[i * 2 + 1],
          h = R;
        if (fall) {
          const p = POCKETS[fall.pocket],
            e = Math.min(1, fall.u * 1.6);
          x = fall.x + (p.x - fall.x) * e;
          y = fall.y + (p.y - fall.y) * e;
          h = R - fall.u * fall.u * 11;
        }
        const dx = x - b.x,
          dy = y - b.y,
          d = Math.hypot(dx, dy);
        // Menggelinding sejauh jalan yang ditempuh; bola yang baru muncul atau dipindah nomornya menghadap ke atas
        if (!(d < 30))
          b.m.quaternion
            .setFromAxisAngle(
              axis.set(0, 1, 0),
              spin.rotation.y ? -Math.PI / 2 : 0,
            )
            .multiply(
              turn.setFromAxisAngle(
                axis.set(Math.sin(i * 7), 0, Math.cos(i * 7)),
                i ? 0.3 : 0,
              ),
            )
            .multiply(faceUp);
        else if (d > 0.001)
          b.m.quaternion.premultiply(
            turn.setFromAxisAngle(axis.set(dy / d, 0, -dx / d), d / R),
          );
        b.x = x;
        b.y = y;
        b.m.scale.setScalar(
          s.haunt?.ball === i ? Math.max(0.001, s.haunt.k) : 1,
        );
        b.m.position.set(x, h, y);
        b.halo.position.x = x;
        b.halo.position.z = y;
      });
      const kinds = Object.entries(s.magic) as [string, MagicId][];
      if (kinds.length) marks ??= makeMarks();
      if (marks)
        for (const id of Object.keys(marks) as MagicId[]) {
          const { aura, tag } = marks[id],
            n = Number(kinds.find(([, x]) => x === id)?.[0] ?? 0),
            on =
              n > 0 &&
              balls[n].m.visible &&
              !s.falling.some((f) => f.ball === n);
          aura.visible = tag.visible = on;
          if (!on) continue;
          const { x, y } = balls[n],
            k = s.haunt?.ball === n ? Math.max(0.001, s.haunt.k) : 1,
            tall = spin.rotation.y !== 0,
            o = BADGE.off * k;
          aura.position.x = x;
          aura.position.z = y;
          aura.scale.setScalar(k);
          tag.position.set(x + o, R * 2 + 0.6, y + (tall ? o : -o));
          tag.rotation.y = tall ? -Math.PI / 2 : 0;
          tag.scale.setScalar(k);
        }
      blast.forEach((m, i) => {
        m.visible = !!s.boom;
        if (s.boom) {
          m.position.set(s.boom.x, R * 2 + 1 + i * 0.2, s.boom.y);
          m.scale.setScalar(0.15 + 0.85 * Math.sqrt(s.boom.u));
          (m.material as MeshBasicMaterial).opacity = (1 - s.boom.u) * 0.9;
        }
      });
      zone.visible = s.hand === "dapur";
      stick.visible = !!s.cue;
      const l = s.cue?.look ?? null;
      ghost.visible = !!l;
      if (s.cue) {
        dress(s.cue.skin);
        const {
            x,
            y,
            dx,
            dy,
            back,
            spin: [side, roll],
          } = s.cue,
          off = side * R * 0.6;
        stick.position.set(
          x - dx * back - dy * off,
          R + 2.2 + roll * R * 0.5,
          y - dy * back + dx * off,
        );
        stick.rotation.order = "YXZ";
        stick.rotation.set(0, -Math.atan2(dy, dx), -0.07);
      }
      if (s.cue && l) {
        const m = s.cue.wrong ? bad : white,
          { x, y, dx, dy } = s.cue;
        ghost.material = m;
        ghost.position.x = l.x;
        ghost.position.z = l.y;
        aimLine(x + dx * R, y + dy * R, l.x - dx * R, l.y - dy * R, m);
        if (l.ball !== null) {
          const bx = s.balls[l.ball * 2],
            by = s.balls[l.ball * 2 + 1];
          goLine(bx + l.ox * R, by + l.oy * R, bx + l.ox * 26, by + l.oy * 26);
        } else goLine(0, 0, 0, 0);
        offLine(l.x, l.y, l.x + l.cx * 16, l.y + l.cy * 16, m);
      } else {
        aimLine(0, 0, 0, 0);
        goLine(0, 0, 0, 0);
        offLine(0, 0, 0, 0);
      }
      k.render();
    },
    dispose() {
      k.dispose();
    },
  };
  return self;
}
