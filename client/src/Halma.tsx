import {
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { camp, HOLES, opposite, reach } from "../../server/src/halma-board";
import type { HalmaView, RoomView } from "../../server/src/protocol";
import { cornerPath, Marble, MARBLES, Paints, place, STAR } from "./halmaart";
import { act, oops } from "./net";
import { Papan, usePick } from "./Papan";
import { HalmaGuide } from "./PapanGuides";
import { facing, calm, lastLine, nameIn } from "./parts";

const LEAP_MS = 190;

export function Halma({ view, game }: { view: RoomView; game: HalmaView }) {
  const me = game.players.find((p) => p.id === view.you),
    turn = -facing(view, me?.corner ?? 0),
    mine = game.turn === view.you && !game.winner;
  /** Warna mengikuti kursi, bukan urutan giliran */
  const color = (id: string) =>
    Math.max(
      0,
      view.seats.findIndex((s) => s.id === id),
    );
  const step = JSON.stringify(game.last) + game.turn;
  const [sel, setSel] = usePick<number | null>(step, null);
  const taken = new Set(game.players.flatMap((p) => p.pawns)),
    goal = new Set(me ? camp(opposite(me.corner), game.men) : []);
  const paths = (pawn: number) => {
    const from = me!.pawns[pawn],
      out = reach((h) => taken.has(h), from);
    if (goal.has(from))
      for (const h of out.keys()) if (!goal.has(h)) out.delete(h);
    return out;
  };
  const targets =
    mine && sel !== null ? paths(sel) : new Map<number, number[]>();
  const pick = (h: number) => {
    if (!mine) {
      if (!game.winner) oops("Belum giliran kamu");
      return;
    }
    if (sel !== null && targets.has(h)) {
      act({ t: "move", pawn: sel, to: h });
      setSel(null);
      return;
    }
    const k = me!.pawns.indexOf(h);
    if (k < 0 || k === sel) return setSel(null);
    if (!paths(k).size) {
      setSel(null);
      return oops("Pion ini belum bisa jalan");
    }
    setSel(k);
  };

  // Jarinya bisa meleset sedikit: lubang yang berguna di dekatnya yang dipilih
  const board = useRef<SVGSVGElement>(null);
  const tap = (e: PointerEvent) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      board.current!.getScreenCTM()!.inverse(),
    );
    const near = (hs: Iterable<number>, max: number) =>
      [...hs]
        .map((h) => {
          const [x, y] = place(h, turn);
          return { h, d: Math.hypot(x - p.x, y - p.y) };
        })
        .filter((x) => x.d < max)
        .sort((a, b) => a.d - b.d)[0]?.h;
    const h = near([...targets.keys(), ...(me?.pawns ?? [])], 0.72);
    if (h !== undefined) pick(h);
    else if (!mine) pick(-1);
    else setSel(null);
  };

  // Pion menapaki lubang-lubang yang dilompatinya
  const pawns = useRef(new Map<string, SVGGElement>()),
    played = useRef(JSON.stringify(game.last));
  useLayoutEffect(() => {
    const now = JSON.stringify(game.last);
    if (now === played.current) return;
    played.current = now;
    const l = game.last,
      el = l && pawns.current.get(`${l.p}/${l.pawn}`);
    if (!l || !el || calm()) return;
    const at = l.path.map((h) => place(h, turn)),
      n = at.length - 1;
    el.parentElement!.appendChild(el); // yang bergerak tampil paling atas
    el.animate(
      at.flatMap(([x, y], i) => {
        const here = {
          transform: `translate(${x}px, ${y}px) scale(1)`,
          offset: i / n,
        };
        if (i === n) return [here];
        const [u, v] = at[i + 1];
        return [
          here,
          {
            transform: `translate(${(x + u) / 2}px, ${(y + v) / 2 - 0.25}px) scale(1.3)`,
            offset: (i + 0.5) / n,
          },
        ];
      }),
      { duration: n * LEAP_MS + 60, easing: "linear" },
    );
  }, [game.last]);

  const key = (h: number, label: string) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pick(h);
      }
    },
  });
  const trail = game.last?.path.map((h) => place(h, turn)) ?? [];
  const picture = (
    <svg
      ref={board}
      className={`hl-board${mine ? " can" : ""}`}
      viewBox="-6.700 -7.600 13.400 15.200"
      role="group"
      aria-label="Papan halma"
      onPointerUp={tap}
    >
      <Paints />
      <path d={STAR} className="edge" />
      <path d={STAR} className="wood" />
      {game.players.map((p) => (
        <g key={p.id}>
          <path
            d={cornerPath((p.corner + turn + 6) % 6)}
            style={{ fill: MARBLES[color(p.id)][0] }}
            className="home"
          />
          {p.id === view.you && (
            <path
              d={cornerPath((opposite(p.corner) + turn + 6) % 6)}
              style={{ stroke: MARBLES[color(p.id)][0] }}
              className="goal"
            />
          )}
        </g>
      ))}
      {HOLES.map((_, h) => {
        const [x, y] = place(h, turn);
        return <circle key={h} cx={x} cy={y} r=".25" className="hole" />;
      })}
      {trail.length > 1 && (
        <polyline
          points={trail.map((p) => p.join(",")).join(" ")}
          className="trail"
        />
      )}
      <g>
        {game.players.flatMap((p) =>
          p.pawns.map((h, k) => {
            const [x, y] = place(h, turn),
              own = p.id === view.you,
              on = own && sel === k;
            return (
              <g
                key={`${p.id}/${k}`}
                ref={(el) => {
                  if (el) pawns.current.set(`${p.id}/${k}`, el);
                }}
                className={`hl-pawn${on ? " on" : ""}`}
                style={{ transform: `translate(${x}px, ${y}px)` }}
                {...(own && mine ? key(h, `Pion ${k + 1}`) : {})}
              >
                {on && <circle r=".53" className="ring" />}
                <Marble c={color(p.id)} />
              </g>
            );
          }),
        )}
      </g>
      {[...targets.keys()].map((h) => {
        const [x, y] = place(h, turn);
        return (
          <circle
            key={h}
            cx={x}
            cy={y}
            r=".3"
            className="aim"
            style={{ fill: MARBLES[color(view.you)][0] }}
            {...key(h, `Tujuan, ${targets.get(h)!.length - 1} langkah`)}
          />
        );
      })}
    </svg>
  );
  const rows = game.players.map((p) => ({
    id: p.id,
    chip: (
      <svg viewBox="-.5 -.5 1 1.100">
        <Paints />
        <Marble c={color(p.id)} r={0.44} />
      </svg>
    ),
    score: `${p.home}/${game.men}`,
  }));
  const title = game.winner
    ? "Permainan selesai"
    : mine
      ? sel === null
        ? "Pilih pionmu"
        : "Pilih lubang tujuan"
      : `Giliran ${nameIn(view, game.turn)}`;
  const hint = game.winner
    ? ""
    : mine && sel !== null
      ? "Titik berwarna bisa dituju, termasuk lompatan beruntun"
      : !game.last
        ? "Pindahkan semua pionmu ke sudut seberang"
        : lastLine(view);
  return (
    <Papan
      view={view}
      game={game}
      room="hl-room"
      rows={rows}
      board={picture}
      title={title}
      hint={hint}
      guide={(close, alert) => (
        <HalmaGuide men={game.men} onClose={close} alert={alert} />
      )}
    />
  );
}
