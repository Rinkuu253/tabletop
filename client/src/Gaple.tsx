import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Domino, GapleView, RoomView } from "../../server/src/protocol";
import { act, oops } from "./net";
import {
  around,
  clamp,
  Frame,
  Hand,
  lastLine,
  Me,
  Opponent,
  SPOTS,
  TopBar,
  useViewport,
} from "./parts";
import "./gaple.css";

const DOTS = [
  [],
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
/** a di atas (atau kiri kalau rebah), b di bawah (atau kanan) */
function Stone({
  a,
  b,
  flat = false,
}: {
  a: number;
  b: number;
  flat?: boolean;
}) {
  return (
    <svg
      className="stone"
      viewBox={flat ? "0 0 60 30" : "0 0 30 60"}
      aria-hidden="true"
    >
      <rect
        x=".7"
        y=".7"
        width={flat ? 58.6 : 28.6}
        height={flat ? 28.6 : 58.6}
        rx="5"
      />
      <path d={flat ? "M30 5v20" : "M5 30h20"} />
      {[a, b].map((n, half) =>
        DOTS[n].map((k) => {
          const u = 7.5 + (k % 3) * 7.5,
            v = 7.5 + Math.floor(k / 3) * 7.5;
          // Rebah: pola ikut diputar, seperti batu sungguhan
          return (
            <circle
              key={`${half}${k}`}
              cx={flat ? v + half * 30 : u}
              cy={flat ? u : v + half * 30}
              r="2.900"
            />
          );
        }),
      )}
    </svg>
  );
}

interface Spot {
  d: Domino;
  x: number;
  y: number;
  w: number;
  h: number;
  a: number;
  b: number;
}
/** Menyusun rantai berkelok mengikuti lebar meja, satuan = sisi pendek batu. */
function snake(
  chain: Domino[],
  width: number,
): { spots: Spot[]; rows: number } {
  const spots: Spot[] = [];
  let x = 0,
    row = 0,
    dir = 1;
  for (const d of chain) {
    const w = d.a === d.b ? 1 : 2,
      h = 3 - w;
    if (x + w > width) {
      row++;
      dir = -dir;
      x = 0;
    }
    const left = dir > 0 ? x : width - x - w;
    spots.push({
      d,
      w,
      h,
      x: left,
      y: row * 2.3 + (2 - h) / 2,
      a: dir > 0 ? d.a : d.b,
      b: dir > 0 ? d.b : d.a,
    });
    x += w + 0.06;
  }
  return { spots, rows: row + 1 };
}

function Chain({ chain }: { chain: Domino[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 300, h: 200 });
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  let u = 44,
    lay = snake(chain, size.w / u);
  while (u > 13 && lay.rows * 2.3 * u > size.h) {
    u--;
    lay = snake(chain, size.w / u);
  }
  // Satu baris: rapat ke tengah
  const last = lay.spots.at(-1);
  const dx = lay.rows === 1 && last ? (size.w / u - last.x - last.w) / 2 : 0;
  const dy = (size.h / u - (lay.rows * 2.3 - 0.3)) / 2;
  return (
    <div
      className="chain"
      ref={box}
      role="img"
      aria-label={
        chain.length
          ? `Rantai dari ${chain[0].a} sampai ${chain.at(-1)!.b}`
          : "Meja kosong"
      }
    >
      {lay.spots.map((s, i) => (
        <span
          key={s.d.id}
          className={`${i === 0 ? "end l" : ""}${i === lay.spots.length - 1 ? " end r" : ""}`}
          style={{
            width: s.w * u,
            height: s.h * u,
            transform: `translate(${(s.x + dx) * u}px, ${(s.y + dy) * u}px)`,
          }}
        >
          <Stone a={s.a} b={s.b} flat={s.w === 2} />
        </span>
      ))}
    </div>
  );
}

export function Gaple({ view, game }: { view: RoomView; game: GapleView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(36, Math.min((w - 34) / 7 / 1.12, h * 0.07), 70)
    : clamp(32, h * 0.095, 74);
  const { me, others } = around(view);
  const [picked, setPicked] = useState<string | null>(null);
  const mine = game.turn === view.you && !game.winner;
  useEffect(() => setPicked(null), [mine, game.chain.length]);

  const play = (d: Domino, side?: "l" | "r") => {
    if (!mine) return oops("Belum giliran kamu");
    const s = game.sides[d.id] ?? [];
    if (!s.length)
      return oops(
        game.chain.length
          ? "Batu itu tidak cocok"
          : "Mulai dengan batu tertinggi",
      );
    if (s.length > 1 && !side) return setPicked(d.id);
    act({ t: "play", id: d.id, side: side ?? s[0] });
  };
  const choice =
    mine && picked && game.sides[picked]?.length > 1
      ? game.hand.find((d) => d.id === picked)!
      : null;
  const status = game.winner
    ? game.blocked
      ? "Buntu!"
      : "Ronde selesai"
    : choice
      ? "Taruh di ujung mana?"
      : mine
        ? game.chain.length
          ? "Giliran kamu"
          : "Kamu jalan duluan"
        : `Giliran ${view.seats.find((s) => s.id === game.turn)?.name}`;
  const note = (id: string) => (game.skipped.includes(id) ? "lewat" : "");
  const opps = others.map((s, i) => (
    <Opponent
      key={s.id}
      seat={s}
      game={game}
      spot={portrait ? "" : SPOTS[others.length][i]}
      status={note(s.id)}
    />
  ));
  const hand = (
    <Hand
      cards={game.hand}
      cardW={cardW}
      owner={view.you}
      fan={false}
      spread={1.12}
      up={(d) => picked === d.id}
      dim={(d) => mine && !game.sides[d.id]?.length}
      label={(d) => `${d.a}-${d.b}`}
      face={(d) => <Stone a={d.a} b={d.b} />}
      onFling={(d) => play(d)}
      onTap={(d, touch) => {
        if (touch && picked !== d.id && (game.sides[d.id]?.length ?? 0) < 2)
          return setPicked(d.id);
        play(d);
      }}
    />
  );
  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="green">
      <div className="gaple">
        <TopBar view={view} />
        {portrait ? <div className="row">{opps}</div> : opps}
        <Chain chain={game.chain} />
        <div className="say" aria-live="polite">
          <strong>{status}</strong>
          <span>{lastLine(view)}</span>
        </div>
        <div className="ends">
          {choice &&
            (["l", "r"] as const).map((s) => (
              <button
                key={s}
                className={`btn hot end-${s}`}
                onClick={() => play(choice, s)}
              >
                {s === "l" ? "Ujung biru" : "Ujung merah"} (
                {s === "l" ? game.chain[0].a : game.chain.at(-1)!.b})
              </button>
            ))}
        </div>
        <div className="foot">
          <Me seat={me} game={game} />
          {hand}
        </div>
      </div>
    </Frame>
  );
}
