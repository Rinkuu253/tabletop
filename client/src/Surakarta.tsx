import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { RoomView, SurakartaView } from "../../server/src/protocol";
import {
  captures,
  steps,
  xy,
  type SurakartaMove,
} from "../../server/src/surakarta-board";
import { Batu, SurakartaLines, trace } from "./jawaart";
import { SurakartaGuide } from "./JawaGuides";
import { Confirm } from "./Modal";
import { act, oops } from "./net";
import { Papan, usePick } from "./Papan";
import { facing, calm, lastLine, nameIn } from "./parts";
import "./jawa.css";

export function Surakarta({
  view,
  game,
}: {
  view: RoomView;
  game: SurakartaView;
}) {
  const side = game.ids.indexOf(view.you),
    mine = game.turn === view.you && !game.winner;
  /** Bidakmu selalu di bawah */
  const flip = facing(view, side) === 1;
  const place = (x: number, y: number): [number, number] =>
    flip ? [5 - x, 5 - y] : [x, y];
  const step = JSON.stringify(game.last) + game.turn;
  const [sel, setSel] = usePick<number | null>(step, null);
  const [quitting, setQuitting] = useState(false);
  const own = game.cells.flatMap((c, p) => (c === side + 1 ? [p] : []));
  const targets = new Map<number, SurakartaMove>(
    mine && sel !== null
      ? [...steps(game.cells, sel), ...captures(game.cells, sel)].map((m) => [
          m.to,
          m,
        ])
      : [],
  );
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
    if (!own.includes(p) || p === sel) return setSel(null);
    if (!steps(game.cells, p).length && !captures(game.cells, p).length) {
      setSel(null);
      return oops("Bidak ini belum bisa jalan");
    }
    setSel(p);
  };

  const board = useRef<SVGSVGElement>(null);
  const tap = (e: PointerEvent) => {
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      board.current!.getScreenCTM()!.inverse(),
    );
    const near = [...targets.keys(), ...own]
      .map((p) => {
        const [x, y] = place(...xy(p));
        return { p, d: Math.hypot(x - at.x, y - at.y) };
      })
      .filter((x) => x.d < 0.62)
      .sort((a, b) => a.d - b.d)[0];
    if (near) pick(near.p);
    else setSel(null);
  };

  const men = useRef(new Map<number, SVGGElement>()),
    played = useRef(JSON.stringify(game.last));
  useLayoutEffect(() => {
    const now = JSON.stringify(game.last);
    if (now === played.current) return;
    played.current = now;
    const l = game.last,
      el = l && men.current.get(l.to);
    if (!l || !el || calm()) return;
    const path = (l.route ? trace(l.route) : [xy(l.from), xy(l.to)]).map(
      ([x, y]) => place(x, y),
    );
    // Lama tiap potongan sebanding dengan panjangnya, supaya lajunya rata
    const far = [0];
    for (let i = 1; i < path.length; i++)
      far.push(
        far[i - 1] +
          Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]),
      );
    const total = far[far.length - 1];
    el.parentElement!.appendChild(el);
    el.animate(
      path.map(([x, y], i) => ({
        transform: `translate(${x}px, ${y}px)`,
        offset: far[i] / total,
      })),
      { duration: Math.min(1500, 220 + total * 70), easing: "ease-in-out" },
    );
  }, [game.last]);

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
  const where = (p: number) => {
    const [x, y] = place(...xy(p));
    return `baris ${y + 1}, lajur ${x + 1}`;
  };
  const line = (m: SurakartaMove) =>
    `M${trace(m.route!)
      .map(([x, y]) => place(x, y).join(" "))
      .join("L")}`;
  const picture = (
    <svg
      ref={board}
      className={`sk-board${mine ? " can" : ""}`}
      viewBox="-2.450 -2.450 9.900 9.900"
      role="group"
      aria-label="Papan Surakarta"
      onPointerUp={tap}
    >
      <rect
        x="-2.400"
        y="-2.400"
        width="9.800"
        height="9.800"
        rx=".55"
        className="jw-slab"
      />
      <SurakartaLines />
      {game.last &&
        [game.last.from, game.last.to].map((p) => {
          const [x, y] = place(...xy(p));
          return <circle key={p} cx={x} cy={y} r=".44" className="jw-last" />;
        })}
      {sel === null && game.last?.route && (
        <path d={line(game.last)} className="jw-route done" />
      )}
      {[...targets.values()].map(
        (m) => m.route && <path key={m.to} d={line(m)} className="jw-route" />,
      )}
      <g>
        {game.cells.map((c, p) => {
          if (!c) return null;
          const [x, y] = place(...xy(p)),
            can = mine && own.includes(p);
          return (
            <g
              key={`${p}/${c}`}
              ref={(el) => {
                if (el) men.current.set(p, el);
              }}
              className="jw-man"
              style={{ transform: `translate(${x}px, ${y}px)` }}
              {...(can ? key(p, `Bidakmu, ${where(p)}`) : {})}
            >
              <circle r=".42" className="focus" />
              {sel === p && <circle r=".43" className="ring" />}
              <Batu side={c} />
            </g>
          );
        })}
      </g>
      {[...targets].map(([p, m]) => {
        const [x, y] = place(...xy(p));
        return (
          <circle
            key={p}
            cx={x}
            cy={y}
            r={m.route ? ".44" : ".19"}
            className={m.route ? "jw-eat" : "jw-aim"}
            {...key(p, `${m.route ? "Makan" : "Ke sini"}, ${where(p)}`)}
          />
        );
      })}
    </svg>
  );
  const rows = game.ids.map((id, i) => ({
    id,
    chip: (
      <svg viewBox="-.5 -.5 1 1">
        <Batu side={i + 1} r={0.42} />
      </svg>
    ),
    score: `${game.cells.filter((c) => c === i + 1).length}`,
    info: i ? "Hijau" : "Gading",
  }));
  if (facing(view, side) !== 1) rows.reverse();
  const foe = game.ids.find((x) => x !== view.you)!;
  const title = game.winner
    ? "Permainan selesai"
    : !mine
      ? `Giliran ${nameIn(view, game.turn)}`
      : sel === null
        ? "Pilih bidakmu"
        : "Geser atau makan";
  const quiet =
    game.quiet >= 40
      ? `${60 - game.quiet} langkah lagi tanpa makan, permainan diakhiri`
      : "";
  const hint = game.winner
    ? ""
    : quiet ||
      (mine && sel !== null
        ? [...targets.values()].some((m) => m.route)
          ? "Garis putus-putus adalah jalur makan"
          : "Makan hanya bisa lewat lingkaran sudut"
        : game.last
          ? lastLine(view)
          : "Habiskan bidak lawan");
  return (
    <Papan
      view={view}
      game={game}
      room="sk-room"
      rows={rows}
      board={picture}
      title={title}
      hint={hint}
      guide={(close, alert) => <SurakartaGuide onClose={close} alert={alert} />}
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
