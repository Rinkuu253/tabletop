// Kerangka dan alat bersama semua game sendirian. Cara memakainya ada di README.md di folder ini.
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { Confirm } from "../Modal";
import { oops } from "../net";
import { Book, type Chapter } from "../panduan";
import { Settings } from "../Settings";
import { infoOf } from "./list";
import { closeSolo } from "./route";
import { load, save } from "./save";

export * from "./save";
export * from "./num";
export { fx, play } from "../sound";
export { Confirm, Modal } from "../Modal";
export { oops } from "../net";

export type { Chapter };
export const calm = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Getar pendek di HP yang mendukung (Android) */
export const buzz = (ms: number | number[] = 12) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* tidak didukung */
  }
};

/** Layar satu game: bilah atas, angka-angka, papan yang mengisi sisa layar, dan tombol di jangkauan jempol.
 *  Papannya (children) ada di kotak ber-`container-type: size`, jadi ukur isinya dengan cqw dan cqh. */
export function Frame({
  id,
  nums = [],
  guide,
  onNew,
  ask = false,
  onHold,
  tools,
  children,
}: {
  id: string;
  /** Paling banyak 4 angka di atas papan */
  nums?: { label: string; value: ReactNode }[];
  /** Bab pertama terbuka sendiri saat pertama kali main, jadi buat singkat dan bergambar */
  guide: Chapter[];
  /** Tombol "Mulai baru"; `ask`: tanya dulu karena ada permainan yang bakal hilang */
  onNew?: () => void;
  ask?: boolean;
  /** Untuk game yang berjalan sendiri: dipanggil saat menu dibuka, tab ditinggal, atau layar mati */
  onHold?: () => void;
  /** Tombol di bawah papan, pakai .btn */
  tools?: ReactNode;
  children: ReactNode;
}) {
  const info = infoOf(id)!;
  const [first] = useState(
    () => load<number>(id, "panduan", (x) => x === 1) === null,
  );
  const [book, setBook] = useState(first),
    [asking, setAsking] = useState(false);
  const hold = useRef(onHold);
  hold.current = onHold;
  useEffect(() => {
    const stop = () => {
        if (document.hidden) hold.current?.();
      },
      blur = () => hold.current?.();
    document.addEventListener("visibilitychange", stop);
    addEventListener("blur", blur);
    return () => {
      document.removeEventListener("visibilitychange", stop);
      removeEventListener("blur", blur);
    };
  }, []);
  const close = () => {
    save(id, "panduan", 1);
    setBook(false);
  };
  return (
    <main className={`sn sn-${id}`} style={{ "--g": info.g } as CSSProperties}>
      <header className="sn-top" onClickCapture={() => onHold?.()}>
        <button
          className="theme"
          aria-label="Kembali ke daftar game"
          title="Kembali"
          onClick={closeSolo}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14.500 5L7.500 12l7 7" />
          </svg>
        </button>
        <h1>{info.name}</h1>
        {onNew && (
          <button
            className="theme"
            aria-label="Mulai baru"
            title="Mulai baru"
            onClick={() => (ask ? setAsking(true) : onNew())}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.500 3.500V8H15" />
            </svg>
          </button>
        )}
        <button
          className="theme"
          aria-label="Panduan"
          title="Panduan"
          onClick={() => setBook(true)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8.700 9a3.400 3.400 0 1 1 5 3c-1.200.700-1.700 1.300-1.700 2.700M12 18.700v.1" />
          </svg>
        </button>
        <Settings />
      </header>
      {nums.length > 0 && (
        <dl className="sn-nums">
          {nums.map((n) => (
            <div key={n.label}>
              <dt>{n.label}</dt>
              <dd>{n.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="sn-board">{children}</div>
      {tools && <div className="sn-tools">{tools}</div>}
      {book && (
        <Book
          title={`Panduan ${info.name}`}
          color={`color-mix(in srgb, ${info.g} 58%, #10141c)`}
          chapters={guide}
          onClose={close}
          done={first ? "Main" : undefined}
        />
      )}
      {asking && (
        <Confirm
          title="Mulai baru?"
          text="Permainan yang sekarang tidak dilanjutkan lagi."
          yes="Mulai baru"
          onYes={() => {
            setAsking(false);
            onNew?.();
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </main>
  );
}

/** Lembar hasil di bawah layar; papannya tetap kelihatan. Taruh di dalam <Frame>, di dalam children */
export function Result({
  title,
  text,
  score,
  record = false,
  nums = [],
  again = "Main lagi",
  party = false,
  onAgain,
  children,
}: {
  title: string;
  text?: ReactNode;
  /** Angka besar; `record`: tandai sebagai rekor baru */
  score?: ReactNode;
  record?: boolean;
  nums?: { label: string; value: ReactNode }[];
  again?: string;
  party?: boolean;
  onAgain: () => void;
  /** Tambahan, misalnya tombol bagikan */
  children?: ReactNode;
}) {
  const [look, setLook] = useState(false);
  if (look)
    return (
      <div className="sn-result small">
        <button className="btn" onClick={() => setLook(false)}>
          Lihat hasil
        </button>
        <button className="btn primary" onClick={onAgain}>
          {again}
        </button>
      </div>
    );
  return (
    <>
      {(party || record) && <Party />}
      <section className="sn-result" role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {score !== undefined && (
          <p className="sn-score">
            <b>{score}</b>
            {record && <span>Rekor baru!</span>}
          </p>
        )}
        {text && <p>{text}</p>}
        {nums.length > 0 && (
          <dl className="sn-nums">
            {nums.map((n) => (
              <div key={n.label}>
                <dt>{n.label}</dt>
                <dd>{n.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {children}
        <div className="choices">
          <button className="btn" onClick={() => setLook(true)}>
            Lihat papan
          </button>
          <button className="btn primary" autoFocus onClick={onAgain}>
            {again}
          </button>
        </div>
        <button className="link" onClick={closeSolo}>
          Pilih game lain
        </button>
      </section>
    </>
  );
}

const PAPER = ["#d9381e", "#f2b01e", "#2b8449", "#3d72ba", "#8a4fa8"];
export function Party() {
  const [bits] = useState(() =>
    Array.from(
      { length: 36 },
      (_, i) =>
        ({
          "--x": `${Math.random() * 100}vw`,
          "--r": `${Math.random() * 900 - 450}deg`,
          "--s": `${Math.random() * 90 - 45}px`,
          "--d": `${Math.random() * 500}ms`,
          "--l": `${1500 + Math.random() * 1300}ms`,
          background: PAPER[i % 5],
        }) as CSSProperties,
    ),
  );
  return calm() ? null : (
    <div className="sn-party" aria-hidden="true">
      {bits.map((s, i) => (
        <i key={i} style={s} />
      ))}
    </div>
  );
}

export type Dir = "up" | "down" | "left" | "right";
const KEYS: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};
/** Geser jari di dalam `ref`, atau tombol panah di keyboard. Langsung terpicu begitu jari cukup jauh, tidak menunggu diangkat.
 *  `chain`: satu sentuhan boleh belok berkali-kali. Beri elemennya `touch-action: none`. */
export function useSwipe(
  ref: RefObject<HTMLElement | null>,
  onDir: (d: Dir) => void,
  { chain = false, far = 22 } = {},
) {
  const fn = useRef(onDir);
  fn.current = onDir;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let at: { x: number; y: number; id: number } | null = null;
    const down = (e: PointerEvent) => {
      if (!(e.target as Element).closest("button, .sn-result"))
        at = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    const move = (e: PointerEvent) => {
      if (!at || e.pointerId !== at.id) return;
      const dx = e.clientX - at.x,
        dy = e.clientY - at.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return;
      at = chain ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
      fn.current(
        Math.abs(dx) > Math.abs(dy)
          ? dx > 0
            ? "right"
            : "left"
          : dy > 0
            ? "down"
            : "up",
      );
    };
    const up = () => {
      at = null;
    };
    const key = (e: KeyboardEvent) => {
      const d = KEYS[e.key];
      if (
        !d ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      e.preventDefault();
      fn.current(d);
    };
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    addEventListener("keydown", key);
    return () => {
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      removeEventListener("keydown", key);
    };
  }, [ref, chain, far]);
}

/** Jam main yang berhenti selama tab ditinggal. `now()` memberi milidetik terbaru untuk disimpan; layarnya berganti tiap detik */
export function useClock(on: boolean, start = 0) {
  const t = useRef({ sum: start, from: null as number | null }),
    [, tick] = useState(0);
  const now = () =>
    t.current.sum +
    (t.current.from === null ? 0 : performance.now() - t.current.from);
  useEffect(() => {
    if (!on) return;
    const go = () => {
      if (document.hidden) {
        t.current = { sum: now(), from: null };
      } else if (t.current.from === null) t.current.from = performance.now();
    };
    go();
    document.addEventListener("visibilitychange", go);
    const i = setInterval(() => tick((n) => n + 1), 1000);
    return () => {
      clearInterval(i);
      document.removeEventListener("visibilitychange", go);
      t.current = { sum: now(), from: null };
    };
  }, [on]);
  return {
    now,
    set: (ms: number) => {
      t.current = {
        sum: ms,
        from: on && !document.hidden ? performance.now() : null,
      };
      tick((n) => n + 1);
    },
  };
}

/** Lembar bagikan di HP, salin di laptop */
export async function shareText(text: string) {
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches)
      await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      oops("Hasilnya disalin");
    }
  } catch (e) {
    if ((e as Error).name !== "AbortError")
      oops("Tidak bisa dibagikan dari browser ini");
  }
}
