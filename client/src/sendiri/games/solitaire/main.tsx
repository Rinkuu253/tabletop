import { Box, Goal, Ic, Tips } from "../../../panduan";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as Press,
  type ReactNode,
} from "react";
import type { Suit } from "../../../../../server/src/protocol";
import { Face, name } from "../../../faces";
import { useSize } from "../../ukuran";
import {
  buzz,
  calm,
  finish,
  Frame,
  fx,
  jam,
  load,
  Modal,
  oops,
  play,
  Result,
  RUN,
  save,
  stats,
  useClock,
} from "../../kit";
import {
  apply,
  canFinish,
  deal,
  finishStep,
  hint,
  legal,
  lifted,
  mv,
  rank,
  readMove,
  replay,
  suit,
  tapTo,
  winnable,
  won,
  type Draw,
  type Move,
  type Pile,
  type Solitaire,
} from "./rules";
import "./style.css";

const ID = "solitaire";
interface Run {
  seed: number;
  draw: Draw;
  moves: Move[];
  hints: number;
  ms: number;
}
/** Simpanan hanya dipercaya kalau semua langkahnya sah dari kocokan yang sama */
const okRun = (r: Run) => {
  if (
    !Number.isInteger(r?.seed) ||
    (r.draw !== 1 && r.draw !== 3) ||
    !Array.isArray(r.moves) ||
    typeof r.ms !== "number"
  )
    return false;
  let s = deal(r.seed, r.draw);
  for (const m of r.moves) {
    if (!legal(s, m)) return false;
    s = apply(s, m);
  }
  return !won(s);
};
const face = (c: number) => {
  const r = rank(c),
    k = suit(c) as Suit;
  return { id: String(c), rank: r === 0 ? 14 : r === 1 ? 15 : r + 1, suit: k };
};
const nameOf = (c: number) => name(face(c));

const Card = ({ c, x = 0, y = 0 }: { c: number; x?: number; y?: number }) => (
  <span className="card" style={{ left: x, top: y }}>
    <Face card={face(c)} />
  </span>
);
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Susun sampai habis",
    body: (
      <>
        <Goal
          art={<Ic n="cards" />}
          top="Naikkan semua kartu ke"
          big="4 tumpukan"
          bottom="di kiri atas, satu lambang satu, dari As sampai Raja"
        />
        <Box title="Menyusun di kolom" tint="leaf">
          <div className="sl-demo" aria-hidden="true">
            <Card c={9 * 4 + 1} />
            <Card c={8 * 4 + 2} y={26} />
            <Card c={7 * 4 + 3} y={52} />
          </div>
          <p>
            Kartu <b>mengecil</b> dan <b>warnanya berselang</b> merah dan hitam.
          </p>
        </Box>
        <Tips
          items={[
            ["star", "Kolom kosong", "Hanya bisa diisi Raja."],
            [
              "turn",
              "Mentok?",
              "Buka kartu baru dari tumpukan kanan atas. Kalau habis, ketuk lagi untuk membaliknya.",
            ],
          ]}
        />
      </>
    ),
  },
  {
    id: "kendali",
    name: "Kendali",
    line: "Jari sakti",
    art: <Ic n="move" />,
    body: (
      <Tips
        items={[
          [
            "goal",
            "Ketuk",
            "Kartu dikirim ke tempat terbaik. Atau seret sesukamu.",
          ],
          [
            "cards",
            "Sebarisan",
            "Ketuk kartu di tengah barisan untuk memindahkannya sekaligus.",
          ],
          ["turn", "Urungkan", "Sebanyak yang kamu mau."],
          [
            "tips",
            "Petunjuk",
            "Mencari jalan sampai menang, lalu menunjukkan langkah pertamanya.",
          ],
          [
            "shield",
            "Pasti bisa menang",
            "Semua kocokan sudah dicek. Buntu? Kamu bisa ditarik mundur ke titik yang masih bisa menang.",
          ],
        ]}
      />
    ),
  },
];

/** Tempat satu kartu di papan */
interface Spot {
  c: number;
  pile: Pile | "s";
  n: number;
  x: number;
  y: number;
  z: number;
  open: boolean;
}
function layout(s: Solitaire, w: number, h: number) {
  const gap = Math.max(4, Math.min(12, w * 0.012)),
    wide = w > h * 1.15;
  const cw = Math.min((w - 8 - gap * 6) / 7, h / (wide ? 4.3 : 5.4), 104),
    ch = cw * 1.42,
    left = (w - cw * 7 - gap * 6) / 2;
  const col = (i: number) => left + i * (cw + gap),
    top = ch + Math.max(12, cw * 0.26),
    spots: Spot[] = [];
  s.up.forEach((n, k) => {
    for (let r = 0; r < n; r++)
      spots.push({
        c: r * 4 + k,
        pile: `f${k}`,
        n: 1,
        x: col(k),
        y: 0,
        z: r,
        open: true,
      });
  });
  s.stock.forEach((c, i) =>
    spots.push({ c, pile: "s", n: 1, x: col(6), y: 0, z: i, open: false }),
  );
  const fan = s.draw === 3 ? Math.min(3, s.waste.length) : 1;
  s.waste.forEach((c, i) => {
    const k = Math.max(0, i - (s.waste.length - fan));
    spots.push({
      c,
      pile: "w",
      n: 1,
      x: col(5) - (fan - 1 - k) * cw * 0.3,
      y: 0,
      z: i,
      open: true,
    });
  });
  s.tab.forEach((t, i) => {
    const shut = s.down[i],
      up = t.length - shut,
      room = h - top - ch - 4;
    let a = cw * 0.2,
      b = cw * 0.52;
    const need = shut * a + Math.max(0, up - 1) * b;
    if (need > room) {
      const f = room / need;
      a *= f;
      b *= f;
    }
    t.forEach((c, j) =>
      spots.push({
        c,
        pile: String(i),
        n: t.length - j,
        x: col(i),
        y: top + Math.min(j, shut) * a + Math.max(0, j - shut) * b,
        z: j,
        open: j >= shut,
      }),
    );
  });
  return { cw, ch, top, col, spots: spots.sort((p, q) => p.c - q.c) };
}

export default function Main() {
  const [run, setRun] = useState<Run | null>(() => load(ID, RUN, okRun));
  const s = useMemo(
    () => (run ? replay(run.seed, run.draw, run.moves) : null),
    [run?.seed, run?.draw, run?.moves],
  );
  const [end, setEnd] = useState<{ record: boolean; run: Run } | null>(null),
    [auto, setAuto] = useState(false);
  const [glow, setGlow] = useState<{ from: number[]; to: string } | null>(null),
    [lost, setLost] = useState<"" | "buntu" | "cari">("");
  const [drag, setDrag] = useState<{
    pile: Pile;
    n: number;
    cards: number[];
    dx: number;
    dy: number;
  } | null>(null);
  const { ref, w, h } = useSize();
  const clock = useClock(!!run && !end, run?.ms),
    now = useRef(run);
  now.current = run;
  /** Rencana petunjuk yang masih berlaku, supaya petunjuk berikutnya melanjutkan jalan yang sama */
  const plan = useRef<{ moves: Move[]; at: number } | null>(null);
  /** Kartu yang baru pindah digambar di atas yang lain selama meluncur */
  const flying = useRef<{ cards: Set<number>; until: number }>({
    cards: new Set(),
    until: 0,
  });
  useEffect(() => {
    const keep = () => {
      if (now.current && !end)
        save(ID, RUN, { ...now.current, ms: Math.round(clock.now()) });
    };
    const hide = () => {
      if (document.hidden) keep();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      keep();
    };
  }, [end]);
  useEffect(() => {
    if (glow) {
      const t = setTimeout(() => setGlow(null), 2600);
      return () => clearTimeout(t);
    }
  }, [glow]);

  const start = (draw: Draw) => {
    const r = { seed: winnable(draw), draw, moves: [], hints: 0, ms: 0 };
    plan.current = null;
    clock.set(0);
    setRun(r);
    save(ID, RUN, r);
    setEnd(null);
    setAuto(false);
    setGlow(null);
    fx((_, noise) => {
      for (let i = 0; i < 7; i++) noise(i * 0.05, 3000, 0.06, 0.2, 0.8);
    });
  };
  const commit = (next: Run) => {
    const r = { ...next, ms: Math.round(clock.now()) };
    now.current = r;
    setRun(r);
    save(ID, RUN, r);
    setGlow(null);
  };
  const go = (m: Move) => {
    const r = now.current;
    if (!r || !s || end || !legal(s, m)) return;
    const p = plan.current;
    if (p && p.moves[p.at] === m) p.at++;
    else plan.current = null;
    const next = apply(s, m),
      { from, n, to } = m === "d" ? { from: "", n: 0, to: "" } : readMove(m);
    flying.current = {
      cards: new Set(
        m === "d" ? next.waste.slice(-r.draw) : lifted(s, from, n)!,
      ),
      until: performance.now() + 260,
    };
    if (m === "d")
      fx((_, noise) =>
        noise(
          0,
          s.stock.length ? 3200 : 1800,
          s.stock.length ? 0.07 : 0.2,
          0.24,
          0.8,
        ),
      );
    else if (to === "f") {
      const f = 440 * 2 ** (next.up.reduce((a, b) => a + b) / 24);
      fx((tone) => {
        tone(0, f, 0.1, 0.14, "triangle");
        tone(0.06, f * 1.5, 0.14, 0.12, "triangle");
      });
      buzz(12);
    } else {
      fx((_, noise) => noise(0, 2600, 0.08, 0.28, 0.8));
      buzz(6);
    }
    const x = { ...r, moves: [...r.moves, m] };
    if (won(next)) {
      const ms = Math.round(clock.now()),
        { record } = finish(ID, {
          mode: String(r.draw),
          won: true,
          low: true,
          score: r.hints ? undefined : ms,
        });
      now.current = null;
      setRun({ ...x, ms });
      setAuto(false);
      setEnd({ record, run: { ...x, ms } });
      play("win");
      buzz([20, 50, 20, 50, 60]);
    } else commit(x);
  };
  const step = useRef(go);
  step.current = go;
  useEffect(() => {
    if (!auto || !s) return;
    const t = setTimeout(() => step.current(finishStep(s)), calm() ? 20 : 85);
    return () => clearTimeout(t);
  }, [auto, s]);

  const undo = () => {
    const r = now.current;
    if (!r?.moves.length || end || auto) return;
    plan.current = null;
    flying.current = { cards: new Set(), until: 0 };
    fx((_, noise) => noise(0, 2000, 0.07, 0.2, 0.8));
    commit({ ...r, moves: r.moves.slice(0, -1) });
  };
  const help = () => {
    const r = now.current;
    if (!r || !s || auto || end) return;
    let p = plan.current;
    if (!p || p.at >= p.moves.length || !legal(s, p.moves[p.at])) {
      const found = hint(s);
      if (!found) {
        setLost("buntu");
        return;
      }
      p = { moves: found.plan, at: 0 };
      plan.current = found.sure ? p : null;
    }
    const m = p.moves[p.at];
    if (!r.hints) commit({ ...r, hints: 1 });
    else commit({ ...r, hints: r.hints + 1 });
    if (m === "d") {
      setGlow({ from: [], to: "s" });
      oops(
        s.stock.length ? "Buka kartu dari tumpukan" : "Balik lagi tumpukannya",
      );
    } else {
      const { from, n, to } = readMove(m);
      setGlow({
        from: lifted(s, from, n)!,
        to: to === "f" ? `f${suit(lifted(s, from, n)![0])}` : to,
      });
    }
  };
  /** Kembali ke langkah terakhir yang masih punya jalan menang. Sekali buntu tetap buntu, jadi cukup dibelah dua */
  const rescue = () => {
    const r = now.current;
    if (!r) return;
    setLost("cari");
    setTimeout(() => {
      let ok = 0,
        bad = r.moves.length;
      while (bad - ok > 1) {
        const mid = (ok + bad) >> 1;
        if (hint(replay(r.seed, r.draw, r.moves.slice(0, mid)))?.sure) ok = mid;
        else bad = mid;
      }
      plan.current = null;
      commit({ ...r, moves: r.moves.slice(0, ok), hints: r.hints + 1 });
      setLost("");
      oops(ok ? `Mundur ${r.moves.length - ok} langkah` : "Kembali ke awal");
    }, 60);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || document.querySelector("dialog[open]")) return;
      if (e.key === "z") {
        e.preventDefault();
        undoRef.current();
      } else if (e.key === " " && !(e.target as Element).closest?.("button")) {
        e.preventDefault();
        step.current("d");
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const undoRef = useRef(undo);
  undoRef.current = undo;

  if (!run || !s)
    return (
      <Frame id={ID} guide={GUIDE}>
        <div className="sl-pick">
          <h2>Mau yang mana?</h2>
          {([1, 3] as const).map((d) => {
            const x = stats(ID, String(d));
            return (
              <button key={d} className="btn" onClick={() => start(d)}>
                <span className={`sl-fan n${d}`} aria-hidden="true">
                  {Array.from({ length: d }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
                <span>
                  <b>Buka {d} kartu</b>
                  <small>
                    {x.wins
                      ? `${x.wins} kali menang${x.best ? `, tercepat ${jam(x.best)}` : ""}`
                      : d === 1
                        ? "Santai, semua kartu gampang dijangkau"
                        : "Lebih menantang, cuma yang teratas bisa dipakai"}
                  </small>
                </span>
              </button>
            );
          })}
          <p className="muted">
            Semua kocokan sudah dicek dan pasti bisa dimenangkan.
          </p>
        </div>
      </Frame>
    );

  const { cw, ch, top, col, spots } = layout(s, w, h),
    lift =
      performance.now() < flying.current.until ? flying.current.cards : null;
  const press = (e: Press, p: Spot) => {
    if (end || auto || e.button) return;
    const el = e.currentTarget as HTMLElement,
      x0 = e.clientX,
      y0 = e.clientY,
      id = e.pointerId;
    const cards = p.pile === "s" || !p.open ? null : lifted(s, p.pile, p.n);
    let far = false;
    el.setPointerCapture(id);
    const move = (v: PointerEvent) => {
      if (v.pointerId !== id) return;
      const dx = v.clientX - x0,
        dy = v.clientY - y0;
      if (!far && Math.hypot(dx, dy) < 9) return;
      far = true;
      if (cards) setDrag({ pile: p.pile, n: p.n, cards, dx, dy });
    };
    const stop = (v: PointerEvent) => {
      if (v.pointerId !== id) return;
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", stop);
      el.removeEventListener("pointercancel", stop);
      setDrag(null);
      if (v.type === "pointercancel") return;
      if (!far) {
        if (p.pile === "s") return go("d");
        const m = cards && tapTo(s, p.pile, p.n);
        if (m) go(m);
        else if (cards) {
          buzz([15, 30, 15]);
          setGlow({ from: cards, to: "no" });
          setTimeout(() => setGlow(null), 320);
        }
        return;
      }
      if (!cards) return;
      // Dilepas di atas tujuan sah yang paling banyak tertutup kartunya
      const x = p.x + v.clientX - x0,
        y = p.y + v.clientY - y0;
      let best: Move | null = null,
        most = cw * 0.2;
      for (const to of ["f", ..."0123456"]) {
        const m = mv(p.pile, p.n, to);
        if (!legal(s, m)) continue;
        const tx = to === "f" ? col(suit(cards[0])) : col(+to),
          wideX =
            to === "f"
              ? Math.max(0, Math.min(x + cw, col(3) + cw) - Math.max(x, col(0)))
              : cw - Math.abs(x - tx);
        if (
          (to === "f" ? y < top - ch * 0.3 : y > top - ch * 0.6) &&
          wideX > most
        ) {
          most = wideX;
          best = m;
        }
      }
      if (best) {
        go(best);
        flying.current.until = performance.now() + 160;
      }
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  };
  const base = (
    id: string,
    x: number,
    y: number,
    mark: ReactNode,
    press?: () => void,
    label = "",
  ) => (
    <button
      key={id}
      type="button"
      tabIndex={press ? 0 : -1}
      aria-label={label}
      className={`sl-base${glow?.to === id ? " glow" : ""}`}
      style={{ transform: `translate(${x}px, ${y}px)` }}
      onClick={press}
    >
      {mark}
    </button>
  );
  const moves = end ? end.run.moves.length : run.moves.length;
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => {
        save(ID, RUN, null);
        now.current = null;
        setRun(null);
        setEnd(null);
      }}
      ask={!end && run.moves.length > 0}
      nums={[
        { label: "Naik", value: `${s.up.reduce((a, b) => a + b)}/52` },
        { label: "Langkah", value: moves },
        { label: "Waktu", value: jam(end ? end.run.ms : clock.now()) },
      ]}
      tools={
        !end && (
          <>
            <button
              className="btn"
              disabled={!run.moves.length || auto}
              onClick={undo}
            >
              Urungkan
            </button>
            {canFinish(s) ? (
              <button
                className="btn primary"
                disabled={auto}
                onClick={() => setAuto(true)}
              >
                Selesaikan
              </button>
            ) : (
              <button className="btn" onClick={help}>
                Petunjuk
              </button>
            )}
          </>
        )
      }
    >
      <div
        className="sl"
        ref={ref}
        style={{ "--cw": `${cw}px` } as CSSProperties}
      >
        {w > 0 && (
          <>
            {[0, 1, 2, 3].map((k) =>
              base(
                `f${k}`,
                col(k),
                0,
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path
                    d={
                      [
                        "M10 .5L17.500 10 10 19.500 2.500 10z",
                        "M10 1a4.300 4.300 0 0 1 3.900 6.200A4.300 4.300 0 1 1 11 14.300L12.500 19h-5L9 14.300A4.300 4.300 0 1 1 6.100 7.200 4.300 4.300 0 0 1 10 1z",
                        "M10 18.500C4 13.500 1 10.300 1 6.500a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.800-3 7-9 12z",
                        "M10 1c5.500 4.500 9 7.500 9 11a4.300 4.300 0 0 1-7.700 2.600L12.500 19h-5l1.200-4.400A4.300 4.300 0 0 1 1 12c0-3.500 3.500-6.500 9-11z",
                      ][k]
                    }
                  />
                </svg>,
              ),
            )}
            {base(
              "s",
              col(6),
              0,
              s.waste.length ? (
                <svg className="turn" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.500 3.500V8H15" />
                </svg>
              ) : null,
              () => go("d"),
              "Balik tumpukan",
            )}
            {[0, 1, 2, 3, 4, 5, 6].map((i) =>
              base(String(i), col(i), top, null),
            )}
            {spots.map((p) => {
              const held = drag?.cards.includes(p.c),
                hot = glow?.from.includes(p.c),
                last =
                  glow &&
                  p.pile === glow.to &&
                  p.n === 1 &&
                  (p.pile[0] === "f"
                    ? p.c >> 2 === s.up[+p.pile[1]] - 1
                    : p.pile !== "s" || p.z === s.stock.length - 1);
              // Kartu di tumpukan yang tertutup kartu lain tidak perlu bisa disentuh
              const live =
                p.pile === "s"
                  ? p.z === s.stock.length - 1
                  : p.pile === "w"
                    ? p.z === s.waste.length - 1
                    : p.pile[0] === "f"
                      ? p.c >> 2 === s.up[+p.pile[1]] - 1
                      : p.open;
              return (
                <div
                  key={p.c}
                  role={live ? "button" : undefined}
                  aria-label={
                    p.open
                      ? nameOf(p.c)
                      : live
                        ? `Buka kartu, sisa ${s.stock.length}`
                        : undefined
                  }
                  aria-hidden={!live || undefined}
                  className={`card sl-card${held ? " sl-held" : ""}${hot ? (glow!.to === "no" ? " no" : " glow") : last ? " glow" : ""}${live ? "" : " sl-idle"}`}
                  style={{
                    transform: `translate(${p.x + (held ? drag!.dx : 0)}px, ${p.y + (held ? drag!.dy : 0)}px)`,
                    zIndex: p.z + (held ? 200 : lift?.has(p.c) ? 100 : 0),
                  }}
                  onPointerDown={live ? (e) => press(e, p) : undefined}
                >
                  {p.open ? (
                    <Face card={face(p.c)} />
                  ) : (
                    <span className="back" />
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
      {lost && (
        <Modal
          label="Sudah buntu"
          className="ask"
          onClose={() => {
            if (lost !== "cari") setLost("");
          }}
        >
          <h2>Sudah buntu</h2>
          <p>
            Dari posisi ini tidak ada jalan sampai menang. Mundur ke langkah
            terakhir yang masih bisa menang?
          </p>
          <div className="choices">
            <button
              className="btn"
              disabled={lost === "cari"}
              onClick={() => setLost("")}
            >
              Nanti dulu
            </button>
            <button
              className="btn primary"
              disabled={lost === "cari"}
              onClick={rescue}
            >
              {lost === "cari" ? "Mencari…" : "Mundur"}
            </button>
          </div>
        </Modal>
      )}
      {end && (
        <Result
          title="Menang!"
          party
          record={end.record}
          score={jam(end.run.ms)}
          again="Kocok lagi"
          onAgain={() => start(run.draw)}
          text={
            end.run.hints
              ? "Pakai petunjuk, jadi waktunya tidak masuk rekor."
              : undefined
          }
          nums={[
            { label: "Langkah", value: moves },
            { label: "Petunjuk", value: end.run.hints },
            { label: "Menang", value: stats(ID, String(run.draw)).wins },
          ]}
        />
      )}
    </Frame>
  );
}
