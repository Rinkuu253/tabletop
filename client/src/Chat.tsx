// Ruang obrolan di meja, dipakai Werewolf dan Tebak Gambar.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

export interface Line {
  n: number;
  who: string;
  seat: number;
  text: ReactNode;
  tone?: string;
}

/** Bagian layar yang benar-benar terlihat: di HP mengecil saat keyboard terbuka */
export function useShown() {
  const get = () => ({
    top: visualViewport?.offsetTop ?? 0,
    height: visualViewport?.height ?? innerHeight,
  });
  const [box, set] = useState(get);
  useEffect(() => {
    const f = () => set(get()),
      v = visualViewport;
    addEventListener("resize", f);
    v?.addEventListener("resize", f);
    v?.addEventListener("scroll", f);
    return () => {
      removeEventListener("resize", f);
      v?.removeEventListener("resize", f);
      v?.removeEventListener("scroll", f);
    };
  }, []);
  // Kalau layarnya diperbesar dengan cubitan, biarkan browser yang mengatur
  return visualViewport && visualViewport.scale > 1.01
    ? { top: 0, height: innerHeight }
    : box;
}
/** Sisa detik penantian sekarang, dihitung sendiri di antara dua pesan server */
export function useSeconds(ms: number) {
  const [now, tick] = useState(0);
  const end = useRef({ ms: -1, at: 0 });
  if (end.current.ms !== ms) end.current = { ms, at: performance.now() + ms };
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 250);
    return () => clearInterval(t);
  }, []);
  void now;
  return Math.max(0, Math.ceil((end.current.at - performance.now()) / 1000));
}

export function Chat({
  lines,
  label,
  placeholder,
  closed,
  max,
  onSend,
  focusKey,
}: {
  lines: Line[];
  label: string;
  placeholder: string;
  /** Alasan tidak boleh mengetik; kosong = boleh */
  closed?: string;
  max: number;
  onSend: (text: string) => void;
  /** Berganti = kotak ketik difokuskan (hanya di perangkat dengan mouse, supaya keyboard HP tidak muncul sendiri) */
  focusKey?: string;
}) {
  const [text, setText] = useState("");
  const list = useRef<HTMLOListElement>(null),
    input = useRef<HTMLInputElement>(null),
    stuck = useRef(true);
  const last = lines.at(-1)?.n ?? 0;
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const down = () => {
      if (stuck.current) el.scrollTop = el.scrollHeight;
    };
    down();
    const ro = new ResizeObserver(down);
    ro.observe(el);
    return () => ro.disconnect();
  }, [last]);
  useEffect(() => {
    if (focusKey && !closed && matchMedia("(pointer: fine)").matches)
      input.current?.focus({ preventScroll: true });
  }, [focusKey, closed]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || closed) return;
    onSend(text.trim());
    setText("");
    stuck.current = true;
  };
  return (
    <section className="chat" aria-label={label}>
      <ol
        ref={list}
        aria-live="polite"
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          stuck.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
      >
        {lines.map((l) => (
          <li key={l.n} className={l.tone ?? ""}>
            {l.who && (
              <b style={{ "--c": `var(--s${l.seat % 12})` } as object}>
                {l.who}
              </b>
            )}
            {l.text}
          </li>
        ))}
      </ol>
      {closed ? (
        <p className="chat-closed">{closed}</p>
      ) : (
        <form onSubmit={submit}>
          <input
            ref={input}
            value={text}
            maxLength={max}
            aria-label={placeholder}
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            onChange={(e) => setText(e.target.value)}
          />
          <button
            className="btn primary"
            aria-label="Kirim"
            disabled={!text.trim()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4l18 8-18 8 3-8zM6 12h8" />
            </svg>
          </button>
        </form>
      )}
    </section>
  );
}
