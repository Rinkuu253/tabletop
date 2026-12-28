// Reaksi cepat: satu tombol di bar atas, enam stiker, muncul sebentar di atas nama pengirimnya.
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { RoomView } from "../../server/src/protocol";
import { onSticker, send, type Sticker } from "./net";
import { nameIn } from "./parts";
import { play, sound } from "./sound";

const Face = ({ color, children }: { color: string; children: ReactNode }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <circle
      cx="24"
      cy="24"
      r="21"
      fill={color}
      stroke="#10141c"
      strokeWidth="2.500"
    />
    <g
      fill="none"
      stroke="#10141c"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </g>
  </svg>
);
const Word = ({ color, children }: { color: string; children: string }) => (
  <b className="word" style={{ background: color }}>
    {children}
  </b>
);
/** Urutannya ikut nomor yang dikirim ke server; jumlahnya sama dengan STICKERS di CardRoom.ts */
const STICKERS: { name: string; art: ReactNode }[] = [
  {
    name: "Ketawa",
    art: (
      <Face color="#ffcf3f">
        <path d="M12 20l5-4 5 4M26 20l5-4 5 4" />
        <path d="M13 27h22a11 11 0 0 1-22 0z" fill="#10141c" />
        <path d="M18 35.500a8 8 0 0 1 12 0" stroke="#ef4a31" />
      </Face>
    ),
  },
  {
    name: "Nangis",
    art: (
      <Face color="#8ecbff">
        <path d="M12 19l8 2M36 19l-8 2M16 35a9 9 0 0 1 16 0" />
        <path d="M15 24v9M33 24v9" stroke="#2359a3" strokeWidth="5" />
      </Face>
    ),
  },
  {
    name: "Marah",
    art: (
      <Face color="#ff7a5c">
        <path d="M12 15l9 5M36 15l-9 5M16 34h16M20 31v6M24 31v6M28 31v6" />
        <path d="M17 23v1M31 23v1" strokeWidth="5" />
      </Face>
    ),
  },
  {
    name: "Kaget",
    art: (
      <Face color="#ffcf3f">
        <circle cx="16.500" cy="19" r="4" fill="#fff" />
        <circle cx="31.500" cy="19" r="4" fill="#fff" />
        <path d="M16.500 19v.1M31.500 19v.1" />
        <ellipse cx="24" cy="34" rx="5" ry="6.500" fill="#10141c" />
      </Face>
    ),
  },
  { name: "Bayar woi!", art: <Word color="#c8321e">Bayar woi!</Word> },
  { name: "GG", art: <Word color="#23743f">GG!</Word> },
];

export function StickerButton() {
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!at) return;
    const shut = (e: Event) => {
      if (!(e.target as Element).closest?.(".sticker-tray, .sticker-open"))
        setAt(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAt(null);
        button.current?.focus();
      }
    };
    addEventListener("pointerdown", shut);
    addEventListener("keydown", esc);
    addEventListener("resize", shut);
    return () => {
      removeEventListener("pointerdown", shut);
      removeEventListener("keydown", esc);
      removeEventListener("resize", shut);
    };
  }, [at]);
  const toggle = () => {
    const r = button.current!.getBoundingClientRect();
    setAt(
      at
        ? null
        : {
            top: r.bottom + 6,
            right: Math.max(
              8,
              Math.min(innerWidth - 268, innerWidth - r.right - 90),
            ),
          },
    );
  };
  return (
    <>
      <button
        ref={button}
        type="button"
        className="theme sticker-open"
        aria-label="Kirim reaksi"
        title="Kirim reaksi"
        aria-expanded={!!at}
        onClick={toggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9.500" />
          <path d="M8 14.500a4.500 4.500 0 0 0 8 0M9 9.300v.1M15 9.300v.1" />
        </svg>
      </button>
      {at &&
        createPortal(
          <div
            className="sticker-tray"
            style={at}
            role="group"
            aria-label="Pilih reaksi"
          >
            {STICKERS.map((s, k) => (
              <button
                key={k}
                type="button"
                aria-label={s.name}
                onClick={() => {
                  send("sticker", k);
                  setAt(null);
                }}
              >
                {s.art}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

export function SoundButton() {
  const on = useSyncExternalStore(sound.watch, sound.get);
  return (
    <button
      type="button"
      className="theme"
      aria-label={on ? "Matikan suara" : "Nyalakan suara"}
      title={on ? "Matikan suara" : "Nyalakan suara"}
      onClick={() => sound.set(!on)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z" />
        {on ? (
          <path d="M16.500 9a4.200 4.200 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11" />
        ) : (
          <path d="M16.500 9.500l5 5M21.500 9.500l-5 5" />
        )}
      </svg>
    </button>
  );
}

interface Shown extends Sticker {
  n: number;
  x: number;
  y: number;
  who: string;
}
/** Dipasang sekali di App */
export function Stickers({ view }: { view: RoomView }) {
  const [list, setList] = useState<Shown[]>([]);
  const now = useRef(view),
    n = useRef(0);
  now.current = view;
  useEffect(
    () =>
      onSticker((s) => {
        const box = [...document.querySelectorAll(`[data-seat="${s.p}"]`)]
          .map((e) => e.getBoundingClientRect())
          .find((r) => r.width && r.height);
        // Kursi yang tidak punya tempat di layar: tengah atas, tetap dengan namanya
        const x = box ? box.left + box.width / 2 : innerWidth / 2,
          y = box ? box.top + Math.min(box.height / 2, 40) : 110;
        const me = {
          ...s,
          n: ++n.current,
          x: Math.max(64, Math.min(innerWidth - 64, x)),
          y: Math.max(84, y),
          who: nameIn(now.current, s.p),
        };
        setList((xs) => [...xs.filter((o) => o.p !== s.p), me].slice(-6));
        play("sticker");
        setTimeout(() => setList((xs) => xs.filter((o) => o !== me)), 2400);
      }),
    [],
  );
  return createPortal(
    <div aria-live="polite">
      {list.map(
        (s) =>
          STICKERS[s.k] && (
            <div key={s.n} className="sticker" style={{ left: s.x, top: s.y }}>
              {STICKERS[s.k].art}
              <small>{s.who}</small>
              <span className="sr">{STICKERS[s.k].name}</span>
            </div>
          ),
      )}
    </div>,
    document.body,
  );
}
