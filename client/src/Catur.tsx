import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { CaturView, RoomView } from "../../server/src/protocol";
import { Man, ManIcon, PIECE } from "./caturart";
import { wornBy } from "./worn";
import { Confirm } from "./Modal";
import { act, oops } from "./net";
import { Papan, usePick } from "./Papan";
import { CaturGuide } from "./PapanGuides";
import { facing, lastLine, nameIn } from "./parts";

const WORTH = [0, 1, 3, 3, 5, 9, 0];
const nameOf = (s: number) => "abcdefgh"[s % 8] + (Math.floor(s / 8) + 1);

export function Catur({ view, game }: { view: RoomView; game: CaturView }) {
  const side = game.ids[1] === view.you ? 1 : 0,
    black = facing(view, side) === 1,
    mine = game.turn === view.you && !game.winner;
  const skin = (s: 0 | 1) => wornBy(view, game.ids[s], "catur");
  /** Letak petak di layar; warnamu selalu di bawah */
  const xy = (s: number): [number, number] => {
    const x = s % 8,
      y = Math.floor(s / 8);
    return black ? [7 - x, y] : [x, 7 - y];
  };
  const at = (x: number, y: number) =>
    black ? y * 8 + 7 - x : (7 - y) * 8 + x;
  const step = game.notes.length;
  const [sel, setSel] = usePick<number | null>(step, null);
  const [up, setUp] = usePick<[number, number] | null>(step, null);
  const [drag, setDrag] = usePick<{
    from: number;
    x: number;
    y: number;
  } | null>(step, null);
  const [quitting, setQuitting] = useState(false);
  const board = useRef<SVGSVGElement>(null),
    grab = useRef<{ from: number; x: number; y: number; was: boolean } | null>(
      null,
    );
  const notes = useRef<HTMLOListElement>(null);
  useEffect(() => {
    notes.current?.scrollTo(0, 9e6);
  }, [step]);

  const targets = new Set(
    sel === null ? [] : game.moves.filter((m) => m[0] === sel).map((m) => m[1]),
  );
  const own = (s: number) =>
    game.men.some((m) => m.at === s && m.side === side);
  const go = (from: number, to: number) => {
    const ms = game.moves.filter((m) => m[0] === from && m[1] === to);
    if (!ms.length) return false;
    if (ms.length > 1) setUp([from, to]);
    else act({ t: "move", from, to, up: 0 });
    setSel(null);
    return true;
  };
  const choose = (s: number) => {
    if (!mine) {
      if (!game.winner) oops("Belum giliran kamu");
      return;
    }
    if (sel !== null && go(sel, s)) return;
    if (own(s) && s !== sel) {
      setSel(s);
      if (!game.moves.some((m) => m[0] === s))
        oops(
          game.check !== null
            ? "Rajamu diskak, buah ini tidak bisa menolong"
            : "Buah ini belum bisa jalan",
        );
    } else setSel(null);
  };
  const spot = (e: PointerEvent) => {
    const r = board.current!.getBoundingClientRect();
    return [
      ((e.clientX - r.left) / r.width) * 8,
      ((e.clientY - r.top) / r.height) * 8,
    ];
  };
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < 8 && y < 8;
  const down = (e: PointerEvent) => {
    if (e.button || up) return;
    const [x, y] = spot(e);
    if (!inside(x, y)) return;
    const s = at(Math.floor(x), Math.floor(y));
    if (mine && own(s)) {
      grab.current = { from: s, x: e.clientX, y: e.clientY, was: sel === s };
      board.current!.setPointerCapture(e.pointerId);
      if (sel !== s) choose(s);
    } else choose(s);
  };
  const move = (e: PointerEvent) => {
    const g = grab.current;
    if (!g || (!drag && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6))
      return;
    const [x, y] = spot(e);
    setDrag({ from: g.from, x, y });
  };
  const drop = (e: PointerEvent) => {
    const g = grab.current;
    grab.current = null;
    if (!g) return;
    if (drag) {
      const [x, y] = spot(e);
      setDrag(null);
      if (inside(x, y)) go(g.from, at(Math.floor(x), Math.floor(y)));
    } else if (g.was) setSel(null);
  };

  const squares = Array.from({ length: 64 }, (_, s) => s);
  const key = (s: number) => ({
    role: "button",
    tabIndex: 0,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        choose(s);
      }
    },
  });
  const picture = (
    <div className="ct-box">
      <svg
        ref={board}
        className="ct-board"
        viewBox="0 0 8 8"
        role="group"
        aria-label="Papan catur"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerCancel={() => {
          grab.current = null;
          setDrag(null);
        }}
      >
        {squares.map((s) => {
          const [x, y] = xy(s),
            dark = ((s % 8) + Math.floor(s / 8)) % 2 === 0,
            man = game.men.find((m) => m.at === s),
            can =
              mine &&
              (targets.has(s) ||
                (man?.side === side && game.moves.some((m) => m[0] === s)));
          return (
            <g
              key={s}
              transform={`translate(${x} ${y})`}
              {...(can ? key(s) : {})}
              aria-label={`${nameOf(s)}${man ? `, ${PIECE[man.k]} ${man.side ? "hitam" : "putih"}` : ""}${targets.has(s) ? ", bisa ke sini" : ""}`}
            >
              <rect
                width="1.004"
                height="1.004"
                className={dark ? "dark" : "light"}
              />
              {game.last?.includes(s) && (
                <rect width="1" height="1" className="last" />
              )}
              {sel === s && <rect width="1" height="1" className="sel" />}
              {game.check === s && (
                <circle cx=".5" cy=".5" r=".48" className="check" />
              )}
              {y === 7 && (
                <text
                  x=".93"
                  y=".94"
                  textAnchor="end"
                  className={dark ? "on-dark" : "on-light"}
                >
                  {nameOf(s)[0]}
                </text>
              )}
              {x === 0 && (
                <text x=".05" y=".2" className={dark ? "on-dark" : "on-light"}>
                  {nameOf(s)[1]}
                </text>
              )}
              <rect
                className="focus"
                x=".03"
                y=".03"
                width=".94"
                height=".94"
              />
            </g>
          );
        })}
        {[...game.men]
          .sort((a, b) => a.id - b.id)
          .map((m) => {
            const held = drag?.from === m.at,
              [x, y] = held ? [drag.x - 0.5, drag.y - 0.7] : xy(m.at);
            return (
              <g
                key={m.id}
                className={`ct-man${held ? " held" : ""}`}
                style={{ transform: `translate(${x}px, ${y}px)` }}
              >
                <g transform="translate(.06 .05) scale(.0088)">
                  <Man k={m.k} side={m.side} skin={skin(m.side)} />
                </g>
              </g>
            );
          })}
        {[...targets].map((s) => {
          const [x, y] = xy(s);
          return game.men.some((m) => m.at === s) ? (
            <circle key={s} className="eat" cx={x + 0.5} cy={y + 0.5} r=".44" />
          ) : (
            <circle key={s} className="aim" cx={x + 0.5} cy={y + 0.5} r=".16" />
          );
        })}
      </svg>
      {up && (
        <div
          className="ct-up"
          role="group"
          aria-label="Pionmu sampai di ujung, ganti jadi apa?"
        >
          <b>Pion naik jadi</b>
          <div>
            {[5, 4, 3, 2].map((k) => (
              <button
                key={k}
                aria-label={PIECE[k]}
                onClick={() => {
                  act({ t: "move", from: up[0], to: up[1], up: k });
                  setUp(null);
                }}
              >
                <ManIcon k={k} side={side} skin={skin(side)} />
                <small>{PIECE[k]}</small>
              </button>
            ))}
          </div>
          <button className="link" onClick={() => setUp(null)}>
            Batal
          </button>
        </div>
      )}
    </div>
  );

  const taken = (c: number) =>
    [...game.taken[c]].sort((a, b) => WORTH[b] - WORTH[a] || a - b);
  const worth = (c: number) =>
    game.men.reduce((n, m) => n + (m.side === c ? WORTH[m.k] : 0), 0);
  const rows = game.ids.map((id, c) => {
    const lead = worth(c) - worth(1 - c);
    return {
      id,
      chip: <ManIcon k={6} side={c as 0 | 1} skin={skin(c as 0 | 1)} />,
      score: lead > 0 ? `+${lead}` : undefined,
      info: taken(c).length ? (
        <span className="ct-taken">
          {taken(c).map((k, i) => (
            <ManIcon
              key={i}
              k={k}
              side={(1 - c) as 0 | 1}
              skin={skin((1 - c) as 0 | 1)}
            />
          ))}
        </span>
      ) : c ? (
        "Hitam"
      ) : (
        "Putih"
      ),
    };
  });
  if (!black) rows.reverse(); // lawan di atas, seperti di papannya
  const asked = game.offer && game.offer !== view.you,
    foe = game.ids.find((x) => x !== view.you)!;
  const title = game.winner
    ? "Permainan selesai"
    : mine
      ? game.check !== null
        ? "Rajamu diskak!"
        : "Giliran kamu"
      : `Giliran ${nameIn(view, game.turn)}`;
  const hint = game.winner
    ? ""
    : asked
      ? `${nameIn(view, game.offer!)} menawar seri`
      : game.offer
        ? "Menunggu jawaban tawaran seri"
        : step
          ? lastLine(view)
          : mine
            ? "Pilih buah, lalu petak tujuannya"
            : "Putih jalan duluan";
  const pairs = Array.from({ length: Math.ceil(step / 2) }, (_, i) =>
    game.notes.slice(i * 2, i * 2 + 2),
  );
  return (
    <Papan
      view={view}
      game={game}
      room="ct-room"
      rows={rows}
      board={picture}
      title={title}
      hint={hint}
      side={
        <ol
          className="ct-notes"
          ref={notes}
          tabIndex={0}
          aria-label="Catatan langkah"
        >
          {pairs.map((p, i) => (
            <li key={i}>
              <i>{i + 1}</i>
              <span>{p[0]}</span>
              <span>{p[1]}</span>
            </li>
          ))}
        </ol>
      }
      guide={(close, alert) => <CaturGuide onClose={close} alert={alert} />}
    >
      {!game.winner &&
        (asked ? (
          <>
            <button className="btn" onClick={() => act({ t: "decline" })}>
              Tolak seri
            </button>
            <button
              className="btn primary"
              onClick={() => act({ t: "accept" })}
            >
              Terima seri
            </button>
          </>
        ) : (
          <>
            <button
              className="btn"
              disabled={!game.canOffer}
              onClick={() => act({ t: "offer" })}
            >
              Tawar seri
            </button>
            <button className="btn" onClick={() => setQuitting(true)}>
              Menyerah
            </button>
          </>
        ))}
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
