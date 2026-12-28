// Bagian meja yang sama untuk semua game.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import type {
  GameEvent,
  GameView,
  RoomView,
  SeatView,
} from "../../server/src/protocol";
import { gameTitle } from "./GamePicker";
import { Confirm } from "./Modal";
import { PlayersMenu } from "./Kick";
import { LAIN_GUIDES } from "./lainguides";
import { turnBuzz } from "./awake";
import { leave, onBack, send } from "./net";
import { Settings } from "./Settings";
import { CodeButton } from "./Share";
import { announce } from "./Show";
import { play as sound } from "./sound";
import { SoundButton, StickerButton } from "./Stickers";

export const calm = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (a: number, x: number, b: number) =>
  Math.max(a, Math.min(x, b));

export const SPOTS: Record<number, string[]> = {
  1: ["top"],
  2: ["left", "right"],
  3: ["left", "top", "right"],
  4: ["left", "top-a", "top-c", "right"],
  5: ["left", "top-a", "top", "top-c", "right"],
};

export function useViewport() {
  const get = () => ({ w: innerWidth, h: innerHeight });
  const [v, set] = useState(get);
  useEffect(() => {
    const f = () => set(get());
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  return v;
}

/** Kamu selalu di bawah; lawan berurutan searah jarum jam. */
export function around(view: RoomView): { me: SeatView; others: SeatView[] } {
  const i = Math.max(
    0,
    view.seats.findIndex((s) => s.id === view.you),
  );
  const order = [...view.seats.slice(i), ...view.seats.slice(0, i)];
  return { me: order[0], others: order.slice(1) };
}

/** Meja satu HP tidak punya kode meja, dan "kamu"-nya berganti tiap giliran */
export const sameDevice = (view: RoomView) => !view.code;
/** Kursi yang sisinya ada di bawah layar: kursimu, kecuali di meja satu HP yang papannya tidak boleh berputar tiap giliran */
export const facing = <T extends number>(view: RoomView, seat: T) =>
  sameDevice(view) ? (0 as T) : seat;
export const nameIn = (view: RoomView, id: string) =>
  id === view.you && !sameDevice(view)
    ? "Kamu"
    : (view.seats.find((s) => s.id === id)?.name ?? "Pemain");

/** Kalimat event dari server, dengan nama pemain; "" kalau tidak ada yang perlu dikatakan. */
export function sayLog(e: GameEvent, view: RoomView): string {
  const who = (id: string) => nameIn(view, id);
  if (e.t === "start") return "Ronde dimulai";
  if (e.t === "log")
    return e.text
      .replace("{p}", who(e.p))
      .replace(
        "{q}",
        e.q === view.you && !sameDevice(view) ? "kamu" : who(e.q),
      );
  return "";
}
export const lastLine = (view: RoomView) => {
  for (let i = view.events.length - 1; i >= 0; i--) {
    const s = sayLog(view.events[i].e, view);
    if (s) return s;
  }
  return "";
};

/** Menjalankan `fn` sekali untuk tiap event yang baru datang. */
export function useNewEvents(view: RoomView, fn: (e: GameEvent) => void) {
  const seen = useRef(view.events.at(-1)?.n ?? 0);
  useEffect(() => {
    for (const { n, e } of view.events) if (n > seen.current) fn(e);
    seen.current = view.events.at(-1)?.n ?? seen.current;
  }, [view.events]);
}

/** Memutar event satu per satu. `sync` dipanggil di akhir untuk menyamakan dengan keadaan asli. */
export function useQueue(
  view: RoomView,
  play: (e: GameEvent) => Promise<void> | void,
  sync: () => void,
) {
  const [busy, setBusy] = useState(false);
  const queue = useRef<GameEvent[]>([]);
  const state = useRef({ running: false, alive: true, play, sync });
  Object.assign(state.current, { play, sync });
  useEffect(() => {
    state.current.alive = true;
    return () => {
      state.current.alive = false;
    };
  }, []);
  useNewEvents(view, (e) => {
    queue.current.push(e);
    const s = state.current;
    if (s.running) return;
    s.running = true;
    setBusy(true);
    void (async () => {
      await null; // tunggu semua event dari pesan yang sama masuk antrean
      while (queue.current.length && s.alive) {
        // Tab lama di belakang layar: langsung loncat ke keadaan terakhir
        if (queue.current.length > 48 || document.hidden || calm()) {
          queue.current = [];
          break;
        }
        const e = queue.current.shift()!;
        announce(e, view);
        await s.play(e);
      }
      s.running = false;
      if (s.alive) {
        s.sync();
        setBusy(false);
      }
    })();
  });
  useTurnSound(view, busy);
  return busy;
}
/** Bunyi pelan begitu giliranmu mulai dan animasi sebelumnya sudah selesai */
export function useTurnSound(view: RoomView, busy: boolean) {
  const mine =
    view.phase === "playing" && view.game?.turn === view.you && !busy;
  useEffect(() => {
    if (mine) {
      sound("turn");
      turnBuzz();
    }
  }, [mine]);
}
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Seperti wait(), tapi tiap langkah punya jadwal: perangkat lambat mengejar, tidak menumpuk telat sampai memakan waktu giliran */
export function schedule() {
  let due = performance.now();
  return async (ms: number) => {
    due += ms;
    const left = due - performance.now();
    if (left > 0) await wait(left);
  };
}

/** Elemen yang ditunjuk ref terbang dari kursi pemain setiap kali `n` berganti. */
export function useLanding(n: number, from: string | null) {
  const ref = useRef<HTMLDivElement>(null);
  const prev = useRef(n);
  useLayoutEffect(() => {
    if (n === prev.current) return;
    prev.current = n;
    const a =
      from &&
      document.querySelector(`[data-seat="${from}"]`)?.getBoundingClientRect();
    const b = ref.current?.getBoundingClientRect();
    if (!a || !b || calm()) return;
    const dx = a.left + a.width / 2 - b.left - b.width / 2;
    const dy = a.top + a.height / 2 - b.top - b.height / 2;
    ref.current!.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) rotate(${dx > 0 ? 40 : -40}deg) scale(.7)`,
        },
        {
          transform: `translate(${dx * 0.3}px, ${dy * 0.3 - 46}px) rotate(${dx > 0 ? 12 : -12}deg) scale(1.28)`,
          offset: 0.55,
        },
        { transform: "scale(1.02)", offset: 0.9 },
        { transform: "none" },
      ],
      { duration: 420, easing: "cubic-bezier(.3,.6,.4,1)" },
    );
  }, [n, from]);
  return ref;
}

/** `room`: ruangan gelap dengan meja felt warna itu */
export function Frame({
  portrait,
  short,
  cardW,
  room = "",
  children,
}: {
  portrait: boolean;
  short: boolean;
  cardW: number;
  room?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`table ${portrait ? "portrait" : "landscape"}${short ? " short" : ""}${room ? ` room ${room}` : ""}`}
      style={{ "--cw": `${cardW}px` } as CSSProperties}
    >
      {children}
    </div>
  );
}

/** "otomatis" = pemiliknya sudah pergi dan kursinya dimainkan bot */
export const presence = (s: SeatView | undefined) =>
  s?.autopilot || s?.auto ? "otomatis" : s && !s.online ? "terputus" : "";
/** Untuk ditempel di belakang nama */
export const away = (s: SeatView | undefined) =>
  presence(s) ? ` (${presence(s)})` : "";

const CHIPS: [number, string][] = [
  [500, "#5b2f78"],
  [100, "#c8321e"],
  [50, "#2359a3"],
  [10, "#23743f"],
];
/** Tumpukan chip senilai n, paling banyak 8 keping */
export function Chips({ n }: { n: number }) {
  const pile: string[] = [];
  for (const [v, c] of CHIPS)
    for (; n >= v && pile.length < 8; n -= v) pile.push(c);
  if (!pile.length) pile.push(CHIPS[3][1]);
  const h = 16 + pile.length * 4;
  return (
    <svg
      className="chips"
      viewBox={`0 0 30 ${h}`}
      width="30"
      height={h}
      aria-hidden="true"
    >
      {pile.map((c, i) => {
        const y = h - 9 - i * 4;
        return (
          <g key={i}>
            <path d={`M2 ${y}v3.500a13 6 0 0 0 26 0V${y}`} fill={c} />
            <path
              d={`M7 ${y + 5}v3M15 ${y + 6}v3.500M23 ${y + 5}v3`}
              stroke="#fff"
              strokeWidth="2.400"
            />
            <ellipse
              cx="15"
              cy={y}
              rx="13"
              ry="6"
              fill={c}
              stroke="#fff"
              strokeWidth=".8"
            />
            <ellipse
              cx="15"
              cy={y}
              rx="7.500"
              ry="3.300"
              fill="none"
              stroke="#fff"
              strokeWidth="1.100"
            />
          </g>
        );
      })}
    </svg>
  );
}
/** Miring acak tapi tetap untuk kartu ke-n, supaya tumpukan buangan kelihatan berantakan seperti aslinya */
export const tilt = (n: number) => ((n * 47) % 31) - 15;
/** Tebal tumpukan kartu di meja, dalam piksel */
export const thick = (cards: number) =>
  ({
    "--n": `${Math.max(1, Math.min(14, Math.ceil(cards / 6)))}px`,
  }) as CSSProperties;

export function Me({ seat, game }: { seat: SeatView; game: GameView }) {
  const active = game.turn === seat.id && !game.winner;
  return (
    <div className={`me${active ? " active" : ""}`}>
      <div className="plate">
        <span className="who">{seat.name}</span>
        <b>{seat.cards}</b>
        {active && <Timer game={game} />}
      </div>
    </div>
  );
}

/** Menanyakan dulu sebelum meninggalkan meja */
function LeaveAsk({ view, onClose }: { view: RoomView; onClose: () => void }) {
  const playing = view.phase === "playing",
    alone = !view.seats.some((s) => s.id !== view.you && !s.bot && s.online);
  return (
    <Confirm
      title="Keluar dari meja?"
      no={playing ? "Lanjut main" : "Batal"}
      yes="Keluar"
      onYes={leave}
      onClose={onClose}
      text={
        view.paused
          ? "Mejanya dijeda, jadi kursimu tetap disimpan."
          : alone
            ? `Tidak ada pemain lain selain bot, jadi meja ini akan bubar${playing ? " dan rondenya hilang" : ""}.${playing && view.game?.kind === "front" ? " Mau disimpan? Batal, lalu tekan Jeda." : ""}`
            : playing
              ? "Ronde masih jalan. Kursimu akan dimainkan otomatis sampai ronde selesai."
              : "Kamu bisa masuk lagi lewat link yang sama."
      }
    />
  );
}
/** Tombol kembali di HP: bertanya, bukan langsung menutup situsnya. Dipasang sekali di App */
export function BackGuard({ view }: { view: RoomView }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => onBack(() => setAsking(true)), []);
  return asking ? (
    <LeaveAsk view={view} onClose={() => setAsking(false)} />
  ) : null;
}

export function TopBar({
  view,
  children,
}: {
  view: RoomView;
  children?: ReactNode;
}) {
  const [asking, setAsking] = useState(false),
    [guide, setGuide] = useState(false);
  const playing = view.phase === "playing",
    Guide = LAIN_GUIDES[view.gameId];
  useEffect(() => {
    if (!playing) setAsking(false);
  }, [playing]);
  if (sameDevice(view))
    return (
      <header className="topbar">
        <span>
          {playing
            ? `Giliran ${view.seats.find((s) => s.id === view.you)?.name}`
            : gameTitle(view)}
        </span>
        <span className="top-end">
          {children}
          {Guide && (
            <button
              type="button"
              className="link"
              onClick={() => setGuide(true)}
            >
              Panduan
            </button>
          )}
          <SoundButton />
          <Settings />
          <button className="link" onClick={() => send("leave")}>
            Keluar
          </button>
        </span>
        {Guide && guide && (
          <Guide mode={view.mode} onClose={() => setGuide(false)} />
        )}
      </header>
    );
  return (
    <header className="topbar">
      <span>
        <CodeButton view={view} /> {gameTitle(view)}
      </span>
      <span className="top-end">
        {children}
        {Guide && (
          <button type="button" className="link" onClick={() => setGuide(true)}>
            Panduan
          </button>
        )}
        {view.host === view.you && playing && <PlayersMenu view={view} />}
        <StickerButton />
        <SoundButton />
        <Settings />
        <button
          className="link"
          onClick={() => (playing ? setAsking(true) : leave())}
        >
          Keluar
        </button>
      </span>
      {asking && <LeaveAsk view={view} onClose={() => setAsking(false)} />}
      {Guide && guide && (
        <Guide
          mode={view.mode}
          onClose={() => setGuide(false)}
          alert={playing && view.game?.turn === view.you ? "Giliran kamu." : ""}
        />
      )}
    </header>
  );
}

export function Timer({ game }: { game: GameView }) {
  const from = game.totalMs ? Math.min(1, game.remainingMs / game.totalMs) : 0;
  return (
    <i
      className="timer"
      key={`${game.turn}-${game.remainingMs}`}
      style={
        {
          "--from": from,
          animationDuration: `${game.remainingMs}ms`,
        } as CSSProperties
      }
    />
  );
}

export function Opponent({
  seat,
  game,
  spot = "",
  status = "",
}: {
  seat: SeatView;
  game: GameView;
  spot?: string;
  status?: string;
}) {
  const active = game.turn === seat.id && !game.winner;
  const note = presence(seat) || status;
  return (
    <div
      className={`opp ${spot}${status === "lewat" ? " passed" : ""}${active ? " active" : ""}`}
      data-seat={seat.id}
    >
      <div className="mini" aria-hidden="true">
        {Array.from(
          { length: Math.min(seat.cards, 7) },
          (_, i, all = Math.min(seat.cards, 7)) => (
            <span
              key={i}
              className="back"
              style={{ "--a": i - (all - 1) / 2 } as CSSProperties}
            />
          ),
        )}
      </div>
      <div className="plate">
        <span className="who">{seat.name}</span>
        <b
          className={seat.cards === 1 ? "last" : ""}
          aria-label={`${seat.cards} kartu`}
        >
          {seat.cards}
        </b>
        {active && <Timer game={game} />}
      </div>
      {note && <span className="note">{note}</span>}
    </div>
  );
}

/**
 * Kartu di tangan. Mengurus susunan, kipas, dan geser; arti dari tap dan lempar ditentukan tiap game.
 */
export function Hand<T extends { id: string }>({
  cards,
  cardW,
  owner,
  fan,
  up,
  multi = false,
  spread = 0.86,
  fresh,
  dim,
  label,
  face,
  onTap,
  onFling,
}: {
  cards: T[];
  cardW: number;
  owner: string;
  fan: boolean;
  up: (c: T) => boolean;
  /** Bisa memilih beberapa kartu: urutan tumpukan dijaga supaya angka tetangga tetap terlihat */
  multi?: boolean;
  /** Jarak antar kartu sebagai kelipatan lebar kartu; > 1 berarti tidak bertumpuk */
  spread?: number;
  fresh?: string | string[] | null;
  dim: (c: T) => boolean;
  label: (c: T) => string;
  face: (c: T) => ReactNode;
  onTap: (c: T, touch: boolean) => void;
  onFling: (c: T) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [drag, setDrag] = useState<{
    id: string;
    dx: number;
    dy: number;
  } | null>(null);
  const start = useRef<{
    id: string;
    x: number;
    y: number;
    moved: boolean;
    touch: boolean;
  } | null>(null);
  const tap = useRef<"key" | "mouse" | "touch" | "drag">("key");

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  const n = cards.length;
  const gap = (count: number) =>
    Math.min(cardW * spread, (width - cardW - 8) / Math.max(1, count - 1));
  const twoRows = gap(n) < Math.max(30, cardW * (spread > 1 ? 0.95 : 0.4));
  const perRow = twoRows ? Math.ceil(n / 2) : n;
  const rows = twoRows
    ? [cards.slice(0, perRow), cards.slice(perRow)]
    : [cards];

  const down = (e: PointerEvent, id: string) => {
    if (e.button) return;
    tap.current = "key";
    start.current = {
      id,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      touch: e.pointerType !== "mouse",
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x,
      dy = e.clientY - s.y;
    if (!s.moved && Math.hypot(dx, dy) < 8) return;
    s.moved = true;
    setDrag({ id: s.id, dx, dy });
  };
  const release = (e: PointerEvent, c: T) => {
    const s = start.current;
    start.current = null;
    setDrag(null);
    if (!s) return;
    if (s.moved && e.clientY - s.y < -cardW * 0.7) onFling(c);
    tap.current = s.moved ? "drag" : s.touch ? "touch" : "mouse";
  };
  // Dijalankan di click, bukan pointerup: kalau dialog terbuka lebih dulu,
  // click susulan dari jari yang sama akan langsung menutupnya.
  const click = (c: T) => {
    const kind = tap.current;
    tap.current = "key";
    if (kind !== "drag") onTap(c, kind === "touch");
  };

  return (
    <div
      className={`hand${multi ? " multi" : ""}`}
      ref={box}
      data-seat={owner}
      role="group"
      aria-label="Kartu kamu"
    >
      {rows.map((row, r) => (
        <div className="hand-row" key={r}>
          {row.map((c, i) => {
            const mid = i - (row.length - 1) / 2;
            const arc = fan && !twoRows;
            const isDrag = drag?.id === c.id;
            const style = {
              marginLeft: i ? gap(perRow) - cardW : 0,
              "--rot": arc ? `${mid * Math.min(2.5, 14 / n)}deg` : "0deg",
              "--y": arc
                ? `${mid * mid * Math.min(1.2, 36 / (n * n))}px`
                : "0px",
              ...(isDrag
                ? {
                    transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.060)`,
                    zIndex: 50,
                    transition: "none",
                  }
                : {}),
            } as CSSProperties;
            const cls = [
              "card",
              dim(c) ? "dim" : "ok",
              up(c) && "up",
              (Array.isArray(fresh) ? fresh.includes(c.id) : fresh === c.id) &&
                "fresh",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                key={c.id}
                className={cls}
                style={style}
                aria-label={label(c)}
                aria-pressed={up(c)}
                onPointerDown={(e) => down(e, c.id)}
                onPointerMove={move}
                onPointerUp={(e) => release(e, c)}
                onPointerCancel={() => {
                  start.current = null;
                  setDrag(null);
                }}
                onClick={() => click(c)}
              >
                {face(c)}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
