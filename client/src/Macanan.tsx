import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  moves,
  POINTS,
  SETUP,
  type MacananMove,
} from "../../server/src/macanan-board";
import type { MacananView, RoomView } from "../../server/src/protocol";
import { Macan, MacananLines, Orang } from "./jawaart";
import { MacananGuide } from "./JawaGuides";
import { Confirm } from "./Modal";
import { act, oops } from "./net";
import { Papan, usePick } from "./Papan";
import { facing, calm, lastLine, nameIn } from "./parts";
import "./jawa.css";

export function Macanan({ view, game }: { view: RoomView; game: MacananView }) {
  const side = game.ids.indexOf(view.you),
    mine = game.turn === view.you && !game.winner,
    setup = SETUP[game.tigers];
  const step = JSON.stringify([game.last, game.cells]) + game.turn;
  const [sel, setSel] = usePick<number | null>(step, null);
  const [quitting, setQuitting] = useState(false);
  const all: MacananMove[] = mine ? moves(game) : [];
  /** Sedang menaruh bidak baru: cukup ketuk titik kosong */
  const placing = all.length > 0 && all[0].from < 0;
  // Kalau cuma satu macan, langsung terpilih
  const own = game.cells.flatMap((c, p) =>
    c === (side === 0 ? 2 : 1) ? [p] : [],
  );
  const held =
    sel ?? (mine && !placing && side === 0 && own.length === 1 ? own[0] : null);
  const targets = new Map(
    all.filter((m) => m.from === (placing ? -1 : held)).map((m) => [m.to, m]),
  );
  const doomed = new Set([...targets.values()].flatMap((m) => m.eat));
  const pick = (p: number) => {
    if (!mine) {
      if (!game.winner) oops("Belum giliran kamu");
      return;
    }
    const m = targets.get(p);
    if (m) {
      act({ t: "move", from: m.from, to: m.to });
      setSel(null);
      return;
    }
    if (placing) return oops("Ketuk titik yang kosong");
    if (!own.includes(p) || p === sel) return setSel(null);
    if (!all.some((x) => x.from === p)) {
      setSel(null);
      return oops("Bidak ini tidak bisa jalan");
    }
    setSel(p);
  };

  const board = useRef<SVGSVGElement>(null);
  const tap = (e: PointerEvent) => {
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      board.current!.getScreenCTM()!.inverse(),
    );
    const near = [...targets.keys(), ...own]
      .map((p) => ({
        p,
        d: Math.hypot(POINTS[p][0] - at.x, POINTS[p][1] - at.y),
      }))
      .filter((x) => x.d < 0.62)
      .sort((a, b) => a.d - b.d)[0];
    if (near) pick(near.p);
    else setSel(null);
  };

  const men = useRef(new Map<number, SVGGElement>()),
    played = useRef(JSON.stringify(game.last) + game.cells.join(""));
  useLayoutEffect(() => {
    const now = JSON.stringify(game.last) + game.cells.join("");
    if (now === played.current) return;
    played.current = now;
    const l = game.last,
      el = l && men.current.get(l.to);
    if (!l || !el || calm()) return;
    const [x, y] = POINTS[l.to],
      to = `translate(${x}px, ${y}px)`;
    if (l.from < 0) {
      el.animate(
        [
          { transform: `${to} scale(1.7)`, opacity: 0 },
          { transform: to, opacity: 1 },
        ],
        { duration: 260, easing: "ease-out" },
      );
      return;
    }
    const [u, v] = POINTS[l.from];
    el.parentElement!.appendChild(el);
    el.animate(
      [
        { transform: `translate(${u}px, ${v}px)` },
        {
          transform: `translate(${(u + x) / 2}px, ${(v + y) / 2 - (l.eat.length ? 0.5 : 0)}px) scale(${l.eat.length ? 1.35 : 1.08})`,
        },
        { transform: to },
      ],
      { duration: l.eat.length ? 600 : 300, easing: "ease-in-out" },
    );
  }, [game.last, game.cells]);

  const key = (p: number, label: string) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pick(p);
      }
    },
  });
  const where = (p: number) =>
    `baris ${POINTS[p][1] + 3}, lajur ${POINTS[p][0] + 1}`;
  const picture = (
    <svg
      ref={board}
      className={`mc-board${mine ? " can" : ""}`}
      viewBox="-.7 -2.700 5.400 9.400"
      role="group"
      aria-label="Papan macanan"
      onPointerUp={tap}
    >
      <rect
        x="-.64"
        y="-2.640"
        width="5.280"
        height="9.280"
        rx=".32"
        className="jw-slab"
      />
      <MacananLines />
      {game.last &&
        [game.last.from, game.last.to].map(
          (p) =>
            p >= 0 && (
              <circle
                key={p}
                cx={POINTS[p][0]}
                cy={POINTS[p][1]}
                r=".42"
                className="jw-last"
              />
            ),
        )}
      {game.last?.eat.map((p) => (
        <g key={`${step}${p}`} transform={`translate(${POINTS[p].join(" ")})`}>
          <g className="jw-gone">
            <Orang />
          </g>
        </g>
      ))}
      <g>
        {game.cells.map((c, p) => {
          if (!c) return null;
          const [x, y] = POINTS[p],
            can = mine && !placing && own.includes(p);
          return (
            <g
              key={`${p}/${c}`}
              ref={(el) => {
                if (el) men.current.set(p, el);
              }}
              className="jw-man"
              style={{ transform: `translate(${x}px, ${y}px)` }}
              {...(can
                ? key(p, `${c === 2 ? "Macan" : "Orang"}, ${where(p)}`)
                : {})}
            >
              <circle r=".42" className="focus" />
              {held === p && <circle r=".43" className="ring" />}
              {c === 2 ? <Macan /> : <Orang />}
            </g>
          );
        })}
      </g>
      {[...doomed].map((p) => (
        <circle
          key={p}
          cx={POINTS[p][0]}
          cy={POINTS[p][1]}
          r=".34"
          className="jw-eat"
          pointerEvents="none"
        />
      ))}
      {[...targets].map(([p, m]) => (
        <circle
          key={p}
          cx={POINTS[p][0]}
          cy={POINTS[p][1]}
          r={m.eat.length ? ".27" : ".17"}
          className="jw-aim"
          {...key(
            p,
            `${m.eat.length ? `Terkam ${m.eat.length} orang` : "Ke sini"}, ${where(p)}`,
          )}
        />
      ))}
    </svg>
  );
  const eaten = setup.men - game.left;
  const rows = game.ids.map((id, i) => ({
    id,
    chip: (
      <svg viewBox="-.5 -.5 1 1">
        {i === 0 ? <Macan r={0.44} /> : <Orang r={0.42} />}
      </svg>
    ),
    score: i === 0 ? `${eaten}/${setup.men - setup.low}` : `${game.left}`,
    info:
      i === 0
        ? "Macan, orang dimakan"
        : game.hand
          ? `Orang, ${game.hand} belum turun`
          : "Orang tersisa",
  }));
  if (facing(view, side) === 0) rows.reverse();
  const foe = game.ids.find((x) => x !== view.you)!;
  const title = game.winner
    ? "Permainan selesai"
    : !mine
      ? `Giliran ${nameIn(view, game.turn)}`
      : side === 0
        ? placing
          ? "Taruh macanmu"
          : "Giliran macan"
        : placing
          ? "Turunkan satu orang"
          : held === null
            ? "Geser satu orang"
            : "Pilih titik tujuan";
  const hint = game.winner
    ? ""
    : mine
      ? placing
        ? "Ketuk titik yang bertanda"
        : side === 0
          ? doomed.size
            ? "Lingkaran merah bisa diterkam"
            : `Macan menerkam deretan ${setup.odd ? "ganjil" : "genap"}`
          : "Kepung sampai macan tidak bisa bergerak"
      : game.last
        ? lastLine(view)
        : side < 0
          ? ""
          : `Kamu memegang ${side === 0 ? "macan" : "orang-orang"}`;
  return (
    <Papan
      view={view}
      game={game}
      room="mc-room"
      rows={rows}
      board={picture}
      title={title}
      hint={hint}
      guide={(close, alert) => <MacananGuide onClose={close} alert={alert} />}
    >
      {!game.winner && side >= 0 && (
        <button className="btn" onClick={() => setQuitting(true)}>
          Menyerah
        </button>
      )}
      {quitting && !game.winner && (
        <Confirm
          title="Menyerah?"
          text={`${nameIn(view, foe)} langsung menang.`}
          no="Lanjut main"
          yes="Menyerah"
          onYes={() => {
            setQuitting(false);
            act({ t: "resign" });
          }}
          onClose={() => setQuitting(false)}
        />
      )}
    </Papan>
  );
}
