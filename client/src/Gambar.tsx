import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  allow,
  ART_H,
  ART_W,
  INK_MAX,
  INK_NAMES,
  inkUsed,
  INKS,
  NIBS,
  type ArtOp,
} from "../../server/src/gambar-data";
import type {
  ArtPacket,
  GambarView,
  RoomView,
} from "../../server/src/protocol";
import { Board } from "./artboard";
import { DarePic, DARES } from "./dares";
import { Chat, useShown, type Line } from "./Chat";
import { GambarGuide } from "./GambarGuide";
import { act, live, onLive, useNet } from "./net";
import { away, Frame, nameIn, TopBar, useViewport } from "./parts";
import "./werewolf.css";
import "./gambar.css";

/** Gambar yang sudah selesai di ronde ini, untuk halaman hasil. Disimpan di browser saja */
let gallery: {
  pic: number;
  word: string;
  by: string;
  dare: string;
  src: string;
}[] = [];

/** Jeda antar kiriman goresan; server menerima paling banyak 20 pesan per detik */
const SEND_MS = 80;

interface Tool {
  ink: number;
  nib: number;
  kind: "pen" | "fill" | "rub";
}

function Canvas({
  view,
  game,
  tool,
  hands,
  onArt,
}: {
  view: RoomView;
  game: GambarView;
  tool: Tool;
  hands: { current: ((o: ArtOp) => void) | null };
  /** Isi kanvas sendiri berubah */ onArt: (list: ArtOp[]) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    board = useRef<Board | null>(null);
  const at = useRef({ pic: game.pic, n: 0, asked: false }),
    queue = useRef<ArtOp[]>([]);
  const mine =
    game.artist === view.you && game.phase === "draw" && !game.winner;
  const pen = useRef<{ id: number; x: number; y: number } | null>(null);
  const now = useRef({ mine, tool, pic: game.pic });
  now.current = { mine, tool, pic: game.pic };
  const net = useNet();
  const ask = () => {
    if (!at.current.asked) {
      at.current.asked = true;
      live({ t: "all" });
    }
  };

  useEffect(() => {
    const b = (board.current = new Board(ref.current!));
    const off = onLive((x) => {
      const p = x as ArtPacket,
        me = at.current;
      if (p.all) {
        // Isi lengkap tidak membawa nomor, jadi nomornya disamakan oleh paket berikutnya
        me.pic = p.pic;
        me.n = -1;
        me.asked = false;
        b.reset(p.ops);
        for (const o of queue.current) b.add(o);
        onArt(b.list);
        return;
      }
      // Goresan sendiri sudah ada di layar sejak dibuat
      if (now.current.mine && p.pic === now.current.pic) return;
      if (p.pic !== me.pic) {
        if (p.pic < me.pic) return;
        b.reset();
        me.pic = p.pic;
        me.n = 0;
      }
      if (me.n >= 0 && p.n !== me.n) return ask();
      for (const o of p.ops) b.add(o);
      me.n = p.n + p.ops.length;
    });
    return off;
  }, []);
  // Baru masuk, atau tersambung lagi: minta isi kanvasnya
  useEffect(() => {
    if (net.status === "on") {
      at.current.asked = false;
      ask();
    }
  }, [net.status]);
  useEffect(() => {
    if (at.current.pic < game.pic) {
      at.current = { pic: game.pic, n: 0, asked: false };
      board.current!.reset();
      onArt([]);
    }
    queue.current = [];
    pen.current = null;
  }, [game.pic]);
  useEffect(() => {
    if (game.phase !== "reveal" || !game.word) return;
    // Goresan terakhir bisa datang sedikit setelahnya
    const t = setTimeout(() => {
      gallery = [
        ...gallery.filter((g) => g.pic < game.pic),
        {
          pic: game.pic,
          word: game.word!,
          by: nameIn(view, game.artist),
          dare: game.dare ? DARES[game.dare.id].name : "",
          src: board.current!.shot(),
        },
      ];
    }, 300);
    return () => clearTimeout(t);
  }, [game.phase, game.pic]);

  useEffect(() => {
    if (!mine) return;
    const flush = () => {
      const q = queue.current;
      if (!q.length) return;
      const ops: ArtOp[] = [];
      for (
        let size = 0;
        q.length && ops.length < 50 && size + q[0].length < 700;
      ) {
        size += q[0].length;
        ops.push(q.shift()!);
      }
      // Selama koneksi putus, goresannya disimpan dulu
      if (!live({ t: "art", ops })) q.unshift(...ops);
    };
    const t = setInterval(flush, SEND_MS);
    return () => clearInterval(t);
  }, [mine]);

  /** false = tidak boleh menurut tantangannya */
  const put = (raw: ArtOp) => {
    const o = allow(board.current!.list, raw, game.dare);
    if (!o) {
      pen.current = null;
      return false;
    }
    board.current!.add(o);
    onArt(board.current!.list);
    const q = queue.current,
      last = q.at(-1);
    if (
      o[0] === "m" &&
      last &&
      (last[0] === "m" || last[0] === "s") &&
      last.length < 400
    )
      for (const v of o.slice(1)) last.push(v as never);
    else q.push([...o] as ArtOp);
    return true;
  };
  hands.current = mine ? put : null;
  const spot = (e: { clientX: number; clientY: number }) => {
    const r = ref.current!.getBoundingClientRect();
    return [
      Math.round(((e.clientX - r.left) / r.width) * ART_W),
      Math.round(((e.clientY - r.top) / r.height) * ART_H),
    ].map((v, i) => Math.max(0, Math.min(i ? ART_H : ART_W, v)));
  };
  const down = (e: PointerEvent) => {
    if (!mine || pen.current || (e.pointerType === "mouse" && e.button)) return;
    const [x, y] = spot(e);
    if (tool.kind === "fill") return void put(["f", tool.ink, x, y]);
    ref.current!.setPointerCapture(e.pointerId);
    pen.current = { id: e.pointerId, x, y };
    // Ditolak = pen dikosongkan lagi, jadi tarikan ini tidak menyambung goresan sebelumnya
    put(["s", tool.kind === "rub" ? 1 : tool.ink, tool.nib, x, y]);
  };
  const move = (e: PointerEvent) => {
    const p = pen.current;
    if (!p || p.id !== e.pointerId || !mine) return;
    const xy: number[] = [],
      all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const c of all.length ? all : [e.nativeEvent]) {
      const [x, y] = spot(c);
      if (Math.hypot(x - p.x, y - p.y) < 3) continue;
      xy.push(x, y);
      p.x = x;
      p.y = y;
    }
    if (xy.length) put(["m", ...xy]);
  };
  const up = (e: PointerEvent) => {
    if (pen.current?.id === e.pointerId) pen.current = null;
  };
  return (
    <canvas
      ref={ref}
      className={mine ? `mine ${tool.kind}` : ""}
      role="img"
      aria-label={mine ? "Kanvasmu" : `Gambar ${nameIn(view, game.artist)}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    />
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
function Tools({
  tool,
  set,
  put,
  dare,
  used,
  done,
}: {
  tool: Tool;
  set: (t: Tool) => void;
  put: (o: ArtOp) => void;
  dare: GambarView["dare"];
  /** Tinta yang terpakai */ used: number;
  /** Kanvasnya sudah terisi */ done: boolean;
}) {
  const left = Math.max(0, 1 - used / INK_MAX),
    dry = INK_MAX - used < 20;
  return (
    <div className="tg-tools" role="group" aria-label="Alat gambar">
      {dare?.id === "tinta" && (
        <p className={`tg-tank${left < 0.25 ? " low" : ""}`}>
          <span
            role="meter"
            aria-label="Sisa tinta"
            aria-valuenow={Math.round(left * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <i style={{ scale: `${left} 1` }} />
          </span>
          <b>{dry ? "Tintanya habis" : `Tinta ${Math.ceil(left * 100)}%`}</b>
        </p>
      )}
      {dare?.id === "sekali" && (
        <p className="tg-tank">
          <b>
            {done
              ? "Garisnya sudah dipakai. Batalkan untuk mengulang."
              : "Tarik satu garis, jangan diangkat sampai selesai."}
          </b>
        </p>
      )}
      {dare?.id === "warna" ? (
        <p className="tg-tank">
          <i className="tg-only" style={{ background: INKS[dare.ink!] }} />
          <b>Cuma boleh {INK_NAMES[dare.ink!].toLowerCase()}</b>
        </p>
      ) : (
        <div className="tg-inks">
          {INKS.map((c, i) =>
            dare && i === 1 ? null : (
              <button
                key={c}
                type="button"
                aria-label={INK_NAMES[i]}
                title={INK_NAMES[i]}
                aria-pressed={tool.kind !== "rub" && tool.ink === i}
                style={{ "--ink": c } as CSSProperties}
                onClick={() =>
                  set({
                    ...tool,
                    ink: i,
                    kind: tool.kind === "rub" ? "pen" : tool.kind,
                  })
                }
              />
            ),
          )}
        </div>
      )}
      <div className="tg-kit">
        {NIBS.map((n, i) => (
          <button
            key={n}
            type="button"
            aria-label={`Tebal ${i + 1}`}
            aria-pressed={tool.kind !== "fill" && tool.nib === i}
            onClick={() =>
              set({
                ...tool,
                nib: i,
                kind: tool.kind === "fill" ? "pen" : tool.kind,
              })
            }
          >
            <i style={{ width: 5 + i * 6, height: 5 + i * 6 }} />
          </button>
        ))}
        {(!dare || dare.id === "warna") && (
          <button
            type="button"
            aria-label="Isi warna"
            title="Isi warna"
            aria-pressed={tool.kind === "fill"}
            onClick={() =>
              set({ ...tool, kind: tool.kind === "fill" ? "pen" : "fill" })
            }
          >
            <Icon d="M10 3l9 9-8 8-8-8 7-7M4 12h14M21 15c2 3 1 5 0 5s-2-2 0-5" />
          </button>
        )}
        {dare?.id !== "sekali" && (
          <button
            type="button"
            aria-label="Penghapus"
            title="Penghapus"
            aria-pressed={tool.kind === "rub"}
            onClick={() =>
              set({ ...tool, kind: tool.kind === "rub" ? "pen" : "rub" })
            }
          >
            <Icon d="M14 4l6 6-9 9H7l-4-4zM9 9l6 6M11 20h10" />
          </button>
        )}
        <button
          type="button"
          aria-label="Batalkan goresan"
          title="Batalkan goresan"
          onClick={() => put(["u"])}
        >
          <Icon d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4" />
        </button>
        <button
          type="button"
          aria-label="Bersihkan kanvas"
          title="Bersihkan kanvas"
          onClick={() => put(["c"])}
        >
          <Icon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
        </button>
      </div>
    </div>
  );
}

function Word({ game, mine }: { game: GambarView; mine: boolean }) {
  if (game.word)
    return (
      <strong className="tg-word full">
        {mine && game.phase === "draw" && <small>Gambarlah</small>}
        {game.word}
      </strong>
    );
  if (!game.mask.length) return <strong className="tg-word" />;
  const words = game.mask.reduce<string[][]>(
    (a, c) => {
      if (c === " ") a.push([]);
      else a.at(-1)!.push(c);
      return a;
    },
    [[]],
  );
  const size = words
    .map((x) => x.filter((c) => c !== "-").length)
    .join(" dan ");
  return (
    <strong
      className="tg-word"
      aria-label={`Kata ${size} huruf`}
      style={{ "--n": game.mask.length } as CSSProperties}
    >
      {words.map((w, i) => (
        <span key={i}>
          {w.map((c, k) => (
            <i key={k} className={c === "-" ? "dash" : ""}>
              {c}
            </i>
          ))}
        </span>
      ))}
      <em>{size.replaceAll(" dan ", " + ")} huruf</em>
    </strong>
  );
}

export function Gambar({ view, game }: { view: RoomView; game: GambarView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480,
    box = useShown();
  const [tool, setTool] = useState<Tool>({
      ink: game.dare?.ink ?? 0,
      nib: 1,
      kind: "pen",
    }),
    [guide, setGuide] = useState(false);
  const [ink, setInk] = useState({ used: 0, done: false }),
    dare = game.dare;
  const hands = useRef<((o: ArtOp) => void) | null>(null);
  const mine = game.artist === view.you,
    artist = nameIn(view, game.artist),
    drawing = mine && game.phase === "draw" && !game.winner;
  const me = game.players.find((p) => p.id === view.you),
    typing = portrait && box.height < h - 120;
  useEffect(() => {
    if (game.phase === "pick")
      setTool({ ink: game.dare?.ink ?? 0, nib: 1, kind: "pen" });
  }, [game.pic]);
  const onArt = (list: ArtOp[]) =>
    setInk({
      used: dare?.id === "tinta" ? inkUsed(list) : 0,
      done: list.length > 0 && list.at(-1)![0] !== "c",
    });

  const lines: Line[] = game.chat.map((c) => ({
    n: c.n,
    who: nameIn(view, c.p),
    seat: view.seats.findIndex((s) => s.id === c.p),
    text: c.hit ? "berhasil menebak!" : c.text,
    tone: c.hit ? "kena" : "",
  }));
  const closed = game.canGuess
    ? ""
    : mine
      ? game.phase === "draw"
        ? "Kamu yang menggambar. Jangan menulis huruf, ya."
        : ""
      : me?.hit
        ? "Kamu sudah benar. Sst, jangan dibocorkan!"
        : "";
  const chat = (
    <Chat
      lines={lines}
      label="Tebakan"
      max={40}
      closed={game.canGuess ? "" : closed || "Tunggu sebentar"}
      focusKey={game.phase === "draw" && !mine ? `${game.pic}` : undefined}
      onSend={(text) => act({ t: "guess", text })}
      placeholder={game.phase === "draw" ? "Tebak di sini" : "Tulis pesan"}
    />
  );
  const tools = drawing && (
    <Tools
      tool={tool}
      set={setTool}
      put={(o) => hands.current?.(o)}
      dare={dare}
      {...ink}
    />
  );
  const order = [...game.players].sort((a, b) => b.score - a.score);
  const people = (
    <ol className="tg-people" aria-label="Skor">
      {game.players.map((p) => {
        const i = view.seats.findIndex((s) => s.id === p.id),
          s = view.seats[i];
        return (
          <li
            key={p.id}
            data-seat={p.id}
            className={`${p.hit ? "kena" : ""}${p.id === game.artist ? " artist" : ""}${p.id === view.you ? " you" : ""}`}
            style={
              {
                "--c": `var(--s${i})`,
                order: portrait ? 0 : order.indexOf(p),
              } as CSSProperties
            }
          >
            <i aria-hidden="true">
              {p.id === game.artist ? (
                <Icon d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4" />
              ) : p.hit ? (
                "✓"
              ) : (
                [...(s?.name ?? "?")][0].toUpperCase()
              )}
            </i>
            <span>
              {p.id === view.you ? "Kamu" : s?.name}
              {away(s)}
            </span>
            <b>{p.score}</b>
            {game.phase === "reveal" && p.gain > 0 && <em>+{p.gain}</em>}
          </li>
        );
      })}
    </ol>
  );
  const bar = (
    <TopBar view={view}>
      <button className="link" onClick={() => setGuide(true)}>
        Panduan
      </button>
    </TopBar>
  );
  const share = game.phase === "draw" ? game.left / game.limit : 0;
  return (
    <Frame portrait={portrait} short={short} cardW={60}>
      <div
        className={`tg${typing ? " typing" : ""}${drawing ? " drawing" : ""}${dare ? " dared" : ""}`}
        style={
          {
            height: box.height,
            translate: `0 ${box.top}px`,
            "--tinggi": `${box.height}px`,
          } as CSSProperties
        }
      >
        {bar}
        {people}
        <div className="tg-main">
          <div className="tg-head">
            <small>
              Putaran {game.round}/{game.rounds}
              {dare && (
                <span className="tg-dare" title={DARES[dare.id].about}>
                  <DarePic id={dare.id} />
                  {DARES[dare.id].name}
                </span>
              )}
            </small>
            <Word game={game} mine={mine} />
            {game.phase === "draw" ? (
              <time className={game.left <= 10 ? "late" : ""}>{game.left}</time>
            ) : (
              <time />
            )}
          </div>
          <div className="tg-paper">
            <div>
              <Canvas
                view={view}
                game={game}
                tool={tool}
                hands={hands}
                onArt={onArt}
              />
              <u style={{ scale: `${share} 1` }} />
              {game.phase === "pick" && !game.winner && (
                <div className="tg-over">
                  {dare && (
                    <p className="tg-news">
                      <DarePic id={dare.id} />
                      <span>
                        <b>
                          {DARES[dare.id].name}
                          {dare.ink !== undefined &&
                            `: ${INK_NAMES[dare.ink].toLowerCase()}`}
                        </b>
                        {DARES[dare.id].about}
                      </span>
                    </p>
                  )}
                  {mine ? (
                    <>
                      <h2>Mau menggambar apa?</h2>
                      <div className="tg-choices">
                        {game.choices.map((c, i) => (
                          <button
                            key={c}
                            className="btn"
                            onClick={() => act({ t: "word", word: c })}
                          >
                            <b>{c}</b>
                            <small>{["Gampang", "Lumayan", "Susah"][i]}</small>
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <h2>{artist} sedang memilih kata</h2>
                  )}
                </div>
              )}
              {game.near && (
                <p className="tg-near" role="status" key={game.near}>
                  "{game.near}" dikit lagi!
                </p>
              )}
            </div>
          </div>
          {!short && tools}
        </div>
        <div className="tg-side">{short && drawing ? tools : chat}</div>
      </div>
      {guide && <GambarGuide onClose={() => setGuide(false)} />}
    </Frame>
  );
}

/** Halaman hasil: semua gambar ronde ini, yang sempat terlihat di layar ini */
export const Gallery = () =>
  gallery.length ? (
    <div className="tg-gallery">
      {gallery.map((g) => (
        <figure key={g.pic}>
          <img src={g.src} alt={`Gambar ${g.word}`} width="480" height="360" />
          <figcaption>
            <b>{g.word}</b>
            <small>
              {g.by}
              {g.dare && `, ${g.dare.toLowerCase()}`}
            </small>
          </figcaption>
        </figure>
      ))}
    </div>
  ) : null;
