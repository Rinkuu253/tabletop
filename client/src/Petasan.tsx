// Layar Perang Petasan. Pionmu digerakkan langsung di HP ini supaya tidak terasa lambat; server memeriksa tiap langkah.
// Tidak ada kilatan, guncangan, atau latar yang bergerak: gerakan seperti itu pernah bikin pemain mual.
import { useEffect, useRef, useState, type PointerEvent as Press } from "react";
import {
  at,
  COUNT_MS,
  CRATE,
  FLAME_MS,
  FUSE_MS,
  GRACE_MS,
  H,
  MAPS,
  near,
  SPIRAL,
  STARTS,
  STEP_MS,
  W,
  WALL,
  CLOSE_MS,
  type Board,
  type Item,
  type Kid,
  type PetasanPacket,
} from "../../server/src/petasan-map";
import type { PetasanView, RoomView } from "../../server/src/protocol";
import { live, onLive, send } from "./net";
import { away, Frame, lastLine, TopBar, useViewport } from "./parts";
import { play } from "./sound";
import "./petasan.css";

/** Warna baju menurut urutan kursi */
export const SHIRTS = ["#d9381e", "#2f6fc4", "#2f8f4e", "#8a4bb5"];
const INK = "#1b1512";
/** Tanpa kabar selama ini berarti sambungan tersendat: berhenti dulu, jangan lari sambil buta */
const STALL_MS = 1400;

type Ctx = CanvasRenderingContext2D;
const disc = (
  g: Ctx,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke = INK,
  w = 0.05,
) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  if (w) {
    g.lineWidth = w;
    g.strokeStyle = stroke;
    g.stroke();
  }
};
const box = (
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  line = 0.05,
) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  if (line) {
    g.lineWidth = line;
    g.strokeStyle = INK;
    g.stroke();
  }
};
const poly = (g: Ctx, pts: number[], fill: string, line = 0.05) => {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (line) {
    g.lineWidth = line;
    g.strokeStyle = INK;
    g.stroke();
  }
};

/** Semua gambar dalam satuan petak: (0, 0) sampai (1, 1) */
export function drawCrate(g: Ctx) {
  box(g, 0.06, 0.06, 0.88, 0.88, 0.1, "#c2803e");
  g.strokeStyle = "#7a4a1e";
  g.lineWidth = 0.07;
  g.beginPath();
  g.moveTo(0.1, 0.34);
  g.lineTo(0.9, 0.34);
  g.moveTo(0.1, 0.66);
  g.lineTo(0.9, 0.66);
  g.moveTo(0.26, 0.1);
  g.lineTo(0.26, 0.9);
  g.moveTo(0.74, 0.1);
  g.lineTo(0.74, 0.9);
  g.stroke();
}
function drawWall(g: Ctx, map: number) {
  if (map === 2) {
    // pematang: gundukan berumput
    box(g, 0.03, 0.03, 0.94, 0.94, 0.3, "#7c5a33");
    box(g, 0.1, 0.08, 0.8, 0.6, 0.25, "#5f9a3f", 0);
    return;
  }
  const top = map === 1 ? "#4f7f8a" : "#8d8a86";
  box(g, 0.02, 0.02, 0.96, 0.96, 0.1, map === 1 ? "#2f5660" : "#5f5b57");
  box(g, 0.09, 0.07, 0.82, 0.66, 0.08, top, 0);
}
export function drawBomb(g: Ctx, lit: number) {
  // Tiga batang petasan diikat; sumbunya memendek sampai meledak
  for (const [x, y] of [
    [0.22, 0.34],
    [0.42, 0.26],
    [0.62, 0.34],
  ])
    box(g, x, y, 0.17, 0.56, 0.05, "#d9381e");
  box(g, 0.18, 0.54, 0.66, 0.13, 0.03, "#ffd34d", 0.04);
  const tip = 0.28 - 0.22 * lit;
  g.strokeStyle = INK;
  g.lineWidth = 0.05;
  g.beginPath();
  g.moveTo(0.5, 0.27);
  g.quadraticCurveTo(0.5, tip + 0.02, 0.5 + 0.22 * lit, tip);
  g.stroke();
  disc(g, 0.5 + 0.22 * lit, tip, 0.09, "#ffd34d", "#e5661a", 0.05);
}
export function drawItem(g: Ctx, item: Item) {
  box(g, 0.12, 0.12, 0.76, 0.76, 0.18, "#fff7e0");
  if (item === "petasan") {
    g.save();
    g.translate(0.1, 0.16);
    g.scale(0.6, 0.6);
    drawBomb(g, 0.6);
    g.restore();
    // Tanda tambah, supaya tidak dikira petasan yang siap meledak
    disc(g, 0.7, 0.68, 0.17, "#2f8f4e");
    g.strokeStyle = "#fff";
    g.lineWidth = 0.07;
    g.beginPath();
    g.moveTo(0.61, 0.68);
    g.lineTo(0.79, 0.68);
    g.moveTo(0.7, 0.59);
    g.lineTo(0.7, 0.77);
    g.stroke();
  } else if (item === "mesiu")
    poly(
      g,
      [
        0.5, 0.2, 0.59, 0.4, 0.8, 0.36, 0.66, 0.53, 0.78, 0.73, 0.55, 0.66,
        0.45, 0.82, 0.4, 0.63, 0.2, 0.64, 0.35, 0.49, 0.24, 0.29, 0.43, 0.38,
      ],
      "#ff9526",
    );
  else if (item === "sandal") {
    for (const x of [0.24, 0.54]) {
      box(g, x, 0.22, 0.22, 0.56, 0.11, "#2f9fd0", 0.04);
      g.strokeStyle = INK;
      g.lineWidth = 0.05;
      g.beginPath();
      g.moveTo(x + 0.02, 0.48);
      g.lineTo(x + 0.11, 0.33);
      g.lineTo(x + 0.2, 0.48);
      g.stroke();
    }
  } else {
    poly(g, [0.28, 0.22, 0.72, 0.22, 0.8, 0.78, 0.2, 0.78], "#2f8f4e");
    g.strokeStyle = "#ffd34d";
    g.lineWidth = 0.05;
    g.beginPath();
    g.moveTo(0.4, 0.23);
    g.lineTo(0.36, 0.77);
    g.moveTo(0.6, 0.23);
    g.lineTo(0.64, 0.77);
    g.moveTo(0.25, 0.5);
    g.lineTo(0.75, 0.5);
    g.stroke();
  }
}
export function drawKid(
  g: Ctx,
  p: number,
  face: number,
  step: number,
  shield: boolean,
) {
  const bob = Math.abs(Math.sin(step * Math.PI)) * 0.05;
  disc(g, 0.5, 0.86, 0.26, "rgb(0 0 0 / .22)", INK, 0);
  box(g, 0.3, 0.5 - bob, 0.4, 0.36, 0.14, SHIRTS[p]);
  disc(g, 0.5, 0.36 - bob, 0.23, "#f1c08f");
  // Penutup kepala beda-beda supaya tetap bisa dibedakan tanpa warna
  const y = 0.24 - bob;
  if (p === 0)
    poly(g, [0.2, y + 0.02, 0.5, y - 0.22, 0.8, y + 0.02], "#e0b04a"); // caping
  else if (p === 1)
    box(g, 0.29, y - 0.16, 0.42, 0.19, 0.04, "#22262e"); // peci
  else if (p === 2) {
    box(g, 0.28, y - 0.12, 0.44, 0.16, 0.08, SHIRTS[p]);
    box(g, face === 3 ? 0.14 : 0.62, y - 0.02, 0.24, 0.07, 0.03, SHIRTS[p]);
  } // topi
  else {
    box(g, 0.27, y - 0.06, 0.46, 0.11, 0.05, "#ffd34d");
    poly(g, [0.7, y - 0.02, 0.9, y - 0.12, 0.86, y + 0.1], "#ffd34d");
  } // ikat kepala
  if (face !== 0) {
    const dx = face === 1 ? 0.07 : face === 3 ? -0.07 : 0;
    disc(g, 0.42 + dx, 0.37 - bob, 0.032, INK, INK, 0);
    disc(g, 0.58 + dx, 0.37 - bob, 0.032, INK, INK, 0);
  }
  if (shield) {
    g.beginPath();
    g.arc(0.5, 0.5, 0.46, 0, Math.PI * 2);
    g.lineWidth = 0.08;
    g.strokeStyle = "#7dff9c";
    g.stroke();
  }
}

/** Gerak satu pemain di layar: dari petak mana ke petak mana, mulai kapan */
interface Walk {
  from: number;
  to: number;
  start: number;
  ms: number;
  face: number;
}
const where = (w: Walk, now: number): [number, number, number] => {
  const t = Math.min(1, (now - w.start) / w.ms);
  return [
    (w.from % W) * (1 - t) + (w.to % W) * t,
    Math.floor(w.from / W) * (1 - t) + Math.floor(w.to / W) * t,
    t < 1 ? t : 0,
  ];
};
const dirOf = (a: number, b: number) =>
  b === a - W ? 0 : b === a + 1 ? 1 : b === a + W ? 2 : b === a - 1 ? 3 : -1;
const walk = (c: number): Walk => ({
  from: c,
  to: c,
  start: 0,
  ms: 1,
  face: 2,
});

const KEYS: Record<string, number> = {
  ArrowUp: 0,
  ArrowRight: 1,
  ArrowDown: 2,
  ArrowLeft: 3,
  w: 0,
  d: 1,
  s: 2,
  a: 3,
  W: 0,
  D: 1,
  S: 2,
  A: 3,
};

export function Petasan({ view, game }: { view: RoomView; game: PetasanView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const me = game.ids.indexOf(view.you);
  const canvas = useRef<HTMLCanvasElement>(null);
  const room = useRef<HTMLDivElement>(null);
  /** Papan terbaru dan kapan diterima */
  const board = useRef<{ s: Board; at: number }>({
    s: game.s,
    at: performance.now(),
  });
  const walks = useRef<Walk[]>(game.s.kids.map((k) => walk(k.c)));
  /** Pionmu: petak dan nomor pindahan paksa yang diikuti */
  const mine = useRef({ c: game.s.kids[me]?.c ?? 0, n: -1 });
  /** Tombol arah yang sedang ditahan, dan satu ketukan yang belum sempat dijalankan */
  const held = useRef<number[]>([]);
  const tapped = useRef(-1);
  /** Petasan yang sudah diminta tapi belum dibenarkan server */
  const ghost = useRef<{ c: number; at: number } | null>(null);
  const [hud, setHud] = useState(() => read(game.s));

  const take = useRef((s: Board) => {});
  take.current = (s: Board) => {
    const now = performance.now(),
      old = board.current.s;
    // Kabar yang lebih lama dari yang sudah ada dilewati
    if (s.v < old.v && s.round === old.round && now - board.current.at < 2000)
      return;
    if (s.bombs.length > old.bombs.length) play("card");
    if (
      s.flames.length &&
      s.flames.some(([c]) => !old.flames.some(([d]) => d === c))
    )
      play("boom");
    if (me >= 0) {
      const a = old.kids[me],
        b = s.kids[me];
      if (
        b.alive &&
        (b.max > a.max ||
          b.range > a.range ||
          b.speed > a.speed ||
          (b.shield && !a.shield))
      )
        play("coin");
      if (a.alive && !b.alive) play("bad");
    }
    board.current = { s, at: now };
    s.kids.forEach((k, p) => {
      if (p === me && !k.drive) {
        // Kalau diam cukup lama tapi letaknya beda dengan server (kabar langkahnya hilang di jalan), ikut server
        if (
          mine.current.n !== k.n ||
          (mine.current.c !== k.c && now - walks.current[p].start > 1200)
        ) {
          mine.current = { c: k.c, n: k.n };
          walks.current[p] = walk(k.c);
        }
        return;
      }
      if (p === me) mine.current = { c: k.c, n: k.n };
      const w0 = walks.current[p];
      if (w0.to === k.c) return;
      const face = dirOf(w0.to, k.c);
      walks.current[p] =
        face < 0
          ? walk(k.c)
          : { from: w0.to, to: k.c, start: now, ms: STEP_MS[k.speed], face };
    });
    if (
      ghost.current &&
      (s.bombs.some((b) => b.c === ghost.current!.c) ||
        now - ghost.current.at > 800)
    )
      ghost.current = null;
    setHud(read(s));
  };
  useEffect(
    () =>
      onLive((x) => {
        const p = x as PetasanPacket;
        if (p?.k === "petasan") take.current(p.s);
      }),
    [],
  );
  useEffect(() => {
    take.current(game.s);
  }, [game]);

  /** Sisa isi papan menurut waktu sekarang */
  const clock = () =>
    board.current.s.t +
    Math.min(performance.now() - board.current.at, STALL_MS);
  const can = () => {
    const s = board.current.s,
      k = s.kids[me];
    return (
      me >= 0 &&
      !!k?.alive &&
      !k.drive &&
      s.over === null &&
      !game.winner &&
      !view.paused &&
      !view.resuming &&
      clock() >= 0 &&
      performance.now() - board.current.at < STALL_MS
    );
  };
  const blocked = (c: number) => {
    const s = board.current.s;
    return (
      c < 0 ||
      s.grid[c] !== "0" ||
      s.bombs.some((b) => b.c === c) ||
      ghost.current?.c === c
    );
  };
  const step = (now: number) => {
    const k = board.current.s.kids[me],
      w0 = walks.current[me];
    if (!can() || now - w0.start < w0.ms) return;
    const wish = [
      ...(tapped.current >= 0 ? [tapped.current] : []),
      ...[...held.current].reverse(),
    ];
    if (!wish.length) return;
    const d = wish.find((x) => !blocked(near(mine.current.c, x)));
    tapped.current = -1;
    if (d === undefined) {
      walks.current[me] = { ...w0, face: wish[0] };
      return;
    }
    const c = near(mine.current.c, d);
    if (!live({ t: "go", c, n: mine.current.n })) return;
    // Sambung tepat dari langkah sebelumnya, supaya lari terus tidak tersendat tiap petak
    const start = now - w0.start - w0.ms < 40 ? w0.start + w0.ms : now;
    walks.current[me] = {
      from: mine.current.c,
      to: c,
      start,
      ms: STEP_MS[k.speed],
      face: d,
    };
    mine.current.c = c;
  };
  const bomb = () => {
    const s = board.current.s,
      c = mine.current.c;
    if (
      !can() ||
      s.bombs.some((b) => b.c === c) ||
      ghost.current ||
      s.bombs.filter((b) => b.who === me).length >= s.kids[me].max
    )
      return;
    if (live({ t: "bomb", c, n: mine.current.n }))
      ghost.current = { c, at: performance.now() };
  };
  const press = (d: number) => {
    if (!held.current.includes(d)) {
      held.current.push(d);
      tapped.current = d;
      step(performance.now());
    }
  };
  const lift = (d: number) => {
    held.current = held.current.filter((x) => x !== d);
  };

  const act = useRef({ press, lift, bomb });
  act.current = { press, lift, bomb };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement).closest(
          "input, textarea, dialog, [role=dialog]",
        )
      )
        return;
      const d = KEYS[e.key];
      if (d !== undefined) {
        e.preventDefault();
        act.current.press(d);
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!e.repeat) act.current.bomb();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (KEYS[e.key] !== undefined) act.current.lift(KEYS[e.key]);
    };
    const drop = () => {
      held.current = [];
    };
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", drop);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", drop);
    };
  }, []);

  // ---------- gambar ----------
  const size = useRef(32);
  const draw = useRef((now: number) => {});
  draw.current = (now: number) => {
    const g = canvas.current?.getContext("2d");
    if (!g) return;
    const s = board.current.s,
      t = clock(),
      u = size.current * devicePixelRatio;
    const cell = (c: number, f: () => void) => {
      g.save();
      g.translate((c % W) * u, Math.floor(c / W) * u);
      g.scale(u, u);
      f();
      g.restore();
    };
    const floor = [
      ["#d9b98a", "#d2b07e"],
      ["#cfc6b4", "#c6bca8"],
      ["#9fc36a", "#96ba61"],
    ][s.map];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        g.fillStyle = floor[(x + y) % 2];
        g.fillRect(x * u, y * u, u + 1, u + 1);
      }
    // Petak yang sebentar lagi ditutup pagar
    if (s.over === null)
      for (let i = 0; i < 6; i++) {
        const c =
          SPIRAL[i + Math.max(0, Math.floor((t - s.fence) / CLOSE_MS) + 1)];
        if (t > s.fence - 3000 && c !== undefined && s.grid[c] !== "1")
          cell(c, () =>
            box(g, 0.1, 0.1, 0.8, 0.8, 0.1, "rgb(196 47 23 / .4)", 0),
          );
      }
    // Sebelum mulai: tunjukkan tempatmu
    if (me >= 0 && t < 0 && s.over === null)
      cell(STARTS[me], () =>
        box(g, 0.02, 0.02, 0.96, 0.96, 0.2, "rgb(255 255 255 / .65)", 0.08),
      );
    for (const [c, item] of s.items) cell(c, () => drawItem(g, item));
    for (let c = 0; c < W * H; c++) {
      const v = Number(s.grid[c]);
      if (v === WALL) cell(c, () => drawWall(g, s.map));
      else if (v === CRATE) cell(c, () => drawCrate(g));
    }
    const bombs =
      ghost.current && !s.bombs.some((b) => b.c === ghost.current!.c)
        ? [...s.bombs, { c: ghost.current.c, at: t + FUSE_MS }]
        : s.bombs;
    for (const b of bombs)
      cell(b.c, () =>
        drawBomb(g, Math.max(0, Math.min(1, (b.at - t) / FUSE_MS))),
      );
    // Api muncul lalu memudar di tempatnya, tanpa kedip
    for (const [c, from, to] of s.flames) {
      if (t >= to) continue;
      const fade = Math.min(1, (to - t) / (FLAME_MS - GRACE_MS));
      cell(c, () => {
        g.globalAlpha = t < from ? 0.45 : 0.35 + 0.65 * fade;
        box(g, 0.02, 0.02, 0.96, 0.96, 0.3, "#f07a1c", 0);
        disc(g, 0.5, 0.5, 0.3, "#ffd34d", INK, 0);
        disc(g, 0.5, 0.5, 0.14, "#fff3c4", INK, 0);
      });
    }
    // Yang lebih bawah digambar belakangan
    const order = s.kids
      .map((k, p) => ({ k, p, at: where(walks.current[p], now) }))
      .sort((a, b) => a.at[1] - b.at[1]);
    for (const {
      k,
      p,
      at: [x, y, mid],
    } of order) {
      if (!k.alive) continue;
      g.save();
      g.translate(x * u, y * u);
      g.scale(u, u);
      if (p === me) {
        g.beginPath();
        g.ellipse(0.5, 0.86, 0.36, 0.14, 0, 0, Math.PI * 2);
        g.lineWidth = 0.07;
        g.strokeStyle = "#fff";
        g.stroke();
      }
      if (k.safe > t) g.globalAlpha = 0.6;
      drawKid(g, p, walks.current[p].face, mid, k.shield);
      g.restore();
      if (p === me && (t < 0 || t < 2500)) {
        g.save();
        g.translate(x * u, y * u);
        g.scale(u, u);
        poly(g, [0.34, -0.28, 0.66, -0.28, 0.5, -0.04], "#fff");
        g.restore();
      }
    }
  };
  useEffect(() => {
    let id = 0,
      last = 0;
    const frame = (now: number) => {
      id = requestAnimationFrame(frame);
      if (me >= 0) step(now);
      // 40 gambar per detik sudah mulus, dan HP tidak cepat panas
      if (now - last < 1000 / 40 - 3) return;
      last = now;
      draw.current(now);
      setHud(read(board.current.s, clock(), now - board.current.at > STALL_MS));
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    const el = room.current!,
      fit = () => {
        const u = Math.max(
            12,
            Math.floor(Math.min(el.clientWidth / W, el.clientHeight / H)),
          ),
          c = canvas.current!;
        size.current = u;
        c.width = u * W * devicePixelRatio;
        c.height = u * H * devicePixelRatio;
        c.style.width = `${u * W}px`;
        c.style.height = `${u * H}px`;
        draw.current(performance.now());
      };
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    fit();
    return () => watch.disconnect();
  }, [portrait]);

  // ---------- tombol arah: satu bantalan, jempol boleh digeser tanpa diangkat ----------
  const pad = useRef(-1);
  const aim = (e: Press<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    if (Math.hypot(x, y) < r.width * 0.09) return;
    const d = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0;
    if (d === pad.current) return;
    if (pad.current >= 0) lift(pad.current);
    pad.current = d;
    e.currentTarget.dataset.d = String(d);
    press(d);
  };
  const release = (e: Press<HTMLDivElement>) => {
    if (pad.current >= 0) lift(pad.current);
    pad.current = -1;
    delete e.currentTarget.dataset.d;
  };

  const seat = (id: string) => view.seats.find((s) => s.id === id);
  const kid: Kid | undefined = hud.kids[me];
  const winner =
    hud.over !== null && hud.over >= 0
      ? hud.over === me
        ? "Kamu"
        : seat(game.ids[hud.over])?.name
      : "";
  const say = game.winner
    ? "Permainan selesai"
    : hud.over !== null
      ? hud.over < 0
        ? "Seri, tidak ada yang selamat"
        : `${winner} menang ronde ${hud.round}`
      : hud.stalled && !view.paused
        ? "Sambungan tersendat…"
        : hud.count > 0
          ? `Ronde ${hud.round} mulai dalam ${hud.count}`
          : kid && !kid.alive
            ? "Kamu kena. Tunggu ronde berikutnya"
            : kid?.drive
              ? "Bot sedang memainkan pionmu"
              : hud.left <= 0
                ? "Pagar menutup, lari ke tengah!"
                : "";
  return (
    <Frame portrait={portrait} short={h < 480} cardW={60}>
      <div className="petasan">
        <TopBar view={view} />
        <ul
          className="pe-score"
          style={{ "--n": game.ids.length } as React.CSSProperties}
        >
          {game.ids.map((id, p) => (
            <li
              key={id}
              data-seat={id}
              className={hud.kids[p]?.alive ? "" : "out"}
              style={{ borderColor: SHIRTS[p] }}
            >
              <span>
                {seat(id)?.name}
                {away(seat(id))}
              </span>
              <b aria-label={`${hud.wins[p]} dari ${game.target} ronde`}>
                {Array.from({ length: game.target }, (_, i) => (
                  <i key={i} className={i < hud.wins[p] ? "won" : ""} />
                ))}
              </b>
            </li>
          ))}
        </ul>
        <p className="pe-say" aria-live="polite">
          {say || `${MAPS[hud.map].name} · ${Math.ceil(hud.left / 1000)} dtk`}
          <span className="sr">{lastLine(view)}</span>
        </p>
        <div className="pe-main">
          <div className="pe-room" ref={room}>
            <canvas
              ref={canvas}
              role="img"
              aria-label="Arena Perang Petasan. Tombol panah atau WASD untuk bergerak, spasi untuk memasang petasan."
            />
          </div>
          {me >= 0 && (
            <div className="pe-controls">
              <div
                className="pe-pad"
                role="group"
                aria-label="Arah"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  aim(e);
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) aim(e);
                }}
                onPointerUp={release}
                onPointerCancel={release}
                onContextMenu={(e) => e.preventDefault()}
              >
                <i className="u">▲</i>
                <i className="r">▶</i>
                <i className="d">▼</i>
                <i className="l">◀</i>
              </div>
              {kid && (
                <p className="pe-bag" aria-label="Bekalmu">
                  <span>Petasan {kid.max}</span>
                  <span>Ledakan {kid.range}</span>
                  <span>Sandal {kid.speed}</span>
                  {kid.shield && <span className="on">Sarung</span>}
                </p>
              )}
              <button
                type="button"
                className="pe-bomb"
                disabled={!kid?.alive}
                onPointerDown={(e) => {
                  e.preventDefault();
                  bomb();
                }}
                onContextMenu={(e) => e.preventDefault()}
              >
                Pasang
              </button>
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/** Bagian papan yang ditampilkan sebagai tulisan; objek lama dipakai lagi oleh React kalau tidak berubah */
let seen = "",
  kept: ReturnType<typeof make>;
const make = (s: Board, t: number, stalled: boolean) => ({
  round: s.round,
  map: s.map,
  over: s.over,
  wins: s.wins,
  kids: s.kids,
  stalled,
  count:
    t < 0 && s.over === null ? Math.ceil(Math.min(-t, COUNT_MS) / 1000) : 0,
  left: s.fence - Math.max(0, t),
});
function read(s: Board, t = s.t, stalled = false) {
  const x = make(s, t, stalled),
    key = JSON.stringify({ ...x, left: Math.ceil(x.left / 1000) });
  if (key !== seen) {
    seen = key;
    kept = x;
  }
  return kept;
}
