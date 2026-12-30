// Mesin arcade di Tuan Tanah: tiga mini game, loket tiket, dan pilihan tujuan keliling.
import { useEffect, useRef, useState } from "react";
import {
  MINI,
  PRIZES,
  TOUR_FEE,
  MAX_LEVEL,
  type PrizeId,
  type Theme,
} from "../../server/src/juragan-data";
import { STAKE, stakePay } from "../../server/src/juragan-khas";
import type { JuraganView } from "../../server/src/protocol";
import { Modal } from "./Modal";
import { act } from "./net";
import { play as sound } from "./sound";
import "./juragan.css";

type Done = (score: number) => void;

/** Jarumnya bolak-balik; hentikan sedekat mungkin ke tengah */
function Jarum({ done }: { done: Done }) {
  const at = useRef(0),
    mark = useRef<HTMLElement>(null),
    stopped = useRef(false);
  useEffect(() => {
    let id = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (stopped.current) return;
      const x = ((now - t0) / 800) % 2;
      at.current = x > 1 ? 2 - x : x;
      mark.current!.style.left = `${at.current * 100}%`;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <>
      <p>Hentikan jarum tepat di tengah.</p>
      <div className="mg-bar" aria-hidden="true">
        <span />
        <i ref={mark} />
      </div>
      <button
        className="btn primary mg-hit"
        autoFocus
        onPointerDown={() => stop()}
        onClick={() => stop()}
      >
        Stop!
      </button>
    </>
  );
  function stop() {
    if (stopped.current) return;
    stopped.current = true;
    const off = Math.abs(at.current - 0.5);
    done(off < 0.05 ? 3 : off < 0.12 ? 2 : off < 0.25 ? 1 : 0);
  }
}

/** Tekan begitu lampunya hijau */
function Refleks({ done }: { done: Done }) {
  const [go, setGo] = useState(false);
  const since = useRef(0),
    over = useRef(false);
  useEffect(() => {
    const t = setTimeout(
      () => {
        since.current = performance.now();
        setGo(true);
        sound("turn");
      },
      1200 + Math.random() * 2000,
    );
    // Didiamkan saja tetap selesai
    const late = setTimeout(() => finish(0), 7000);
    return () => {
      clearTimeout(t);
      clearTimeout(late);
    };
  }, []);
  const finish = (score: number) => {
    if (!over.current) {
      over.current = true;
      done(score);
    }
  };
  const hit = () => {
    const ms = performance.now() - since.current;
    finish(!since.current ? 0 : ms < 330 ? 3 : ms < 460 ? 2 : ms < 700 ? 1 : 0);
  };
  return (
    <>
      <p>Tekan secepatnya begitu tombolnya hijau. Terlalu cepat = gagal.</p>
      <button
        className={`mg-lamp${go ? " go" : ""}`}
        onPointerDown={hit}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") hit();
        }}
      >
        {go ? "TEKAN!" : "Tunggu..."}
      </button>
    </>
  );
}

const PADS = ["#e0338b", "#f0b429", "#2b8449", "#2f6fc4"];
/** Lima lampu menyala berurutan; ulangi urutannya */
function Ingat({ done }: { done: Done }) {
  const [order] = useState(() =>
    Array.from({ length: 5 }, () => Math.floor(Math.random() * 4)),
  );
  const [lit, setLit] = useState<number | null>(null);
  const [showing, setShowing] = useState(true);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timers = order.flatMap((k, n) => [
      setTimeout(() => setLit(k), 500 + n * 650),
      setTimeout(() => setLit(null), 900 + n * 650),
    ]);
    timers.push(setTimeout(() => setShowing(false), 500 + order.length * 650));
    return () => timers.forEach(clearTimeout);
  }, []);
  const tap = (k: number) => {
    if (showing || step >= order.length) return;
    sound("step");
    const right = order[step] === k,
      next = right ? step + 1 : step;
    setStep(right ? next : order.length);
    if (!right || next === order.length) done(Math.max(0, next - 2));
  };
  return (
    <>
      <p>
        {showing
          ? "Perhatikan urutannya..."
          : `Ulangi urutannya, ${step} dari ${order.length}`}
      </p>
      <div className="mg-pads">
        {PADS.map((c, k) => (
          <button
            key={c}
            aria-label={`Lampu ${k + 1}`}
            className={lit === k ? "lit" : ""}
            style={{ background: c }}
            disabled={showing}
            onClick={() => tap(k)}
          />
        ))}
      </div>
    </>
  );
}

const GAMES = [Jarum, Refleks, Ingat];

export function MiniGame({
  game,
  name,
  staked,
  cash,
}: {
  game: number;
  name: string;
  staked: boolean;
  cash: number;
}) {
  const [state, setState] = useState<"siap" | "main" | number>("siap");
  const Play = GAMES[game];
  const done = (score: number) => {
    setState(score);
    sound(score ? "turn" : "step");
    setTimeout(() => act({ t: "mini", score }), 1200);
  };
  return (
    <Modal label={name} onClose={() => {}} className="info mg">
      <h2>{name}</h2>
      {!name.endsWith(MINI.names[game]) && (
        <p className="muted">{MINI.names[game]}</p>
      )}
      {state === "siap" ? (
        <>
          {staked ? (
            <p>
              <b>Taruhan {STAKE} terpasang.</b> Nilai 2 atau 3 uangnya dobel, di
              bawah itu kalah.
            </p>
          ) : (
            cash >= STAKE && (
              <button
                className="btn mg-stake"
                onClick={() => act({ t: "stake" })}
              >
                Pasang taruhan {STAKE}
                <small className="mg-note">
                  Nilai bagus: uang dobel. Jelek: tidak dapat apa-apa
                </small>
              </button>
            )
          )}
          <button
            className="btn primary mg-hit"
            autoFocus
            onClick={() => setState("main")}
          >
            Mulai
          </button>
        </>
      ) : (
        <Play done={done} />
      )}
      {typeof state === "number" && (
        <p className="mg-result" role="status">
          <b>{["Meleset", "Lumayan", "Bagus!", "Sempurna!"][state]}</b>{" "}
          {staked && state < 2
            ? `Kalah taruhan, bayar ${STAKE}`
            : `Dapat ${stakePay(MINI.money[state], state, staked)}${MINI.tickets[state] ? ` dan ${MINI.tickets[state]} tiket` : ""}`}
        </p>
      )}
    </Modal>
  );
}

/** Tukar tiket dengan hadiah */
export function Loket({
  game,
  theme,
  you,
  onClose,
}: {
  game: JuraganView;
  theme: Theme;
  you: string;
  onClose: () => void;
}) {
  const [pick, setPick] = useState<PrizeId | null>(null);
  const have = game.live!.tickets.find((x) => x.id === you)?.n ?? 0;
  const targets =
    pick === "bangun"
      ? game.own
          .filter(
            (o) =>
              o.p === you &&
              o.level < MAX_LEVEL &&
              theme.board[o.tile].t === "prop",
          )
          .map((o) => o.tile)
      : pick === "lahan"
        ? theme.board.flatMap((t, i) =>
            t.t === "prop" && !game.own.some((o) => o.tile === i) ? [i] : [],
          )
        : [];
  const take = (prize: PrizeId, tile?: number) => {
    act({ t: "redeem", prize, tile });
    onClose();
  };
  return (
    <Modal label="Loket tiket" onClose={onClose} className="info">
      <h2>Loket tiket</h2>
      <p>
        Tiketmu <b>{have}</b>. Menukar tidak memakan giliran.
      </p>
      {!pick ? (
        <div className="picks">
          {(Object.keys(PRIZES) as PrizeId[]).map((k) => (
            <button
              key={k}
              className="btn"
              disabled={have < PRIZES[k].cost || (k === "kartu" && !!game.hand)}
              onClick={() => (k === "kartu" ? take(k) : setPick(k))}
            >
              <b>{PRIZES[k].name}</b>
              <small>
                {PRIZES[k].cost} tiket. {PRIZES[k].about}
              </small>
            </button>
          ))}
        </div>
      ) : (
        <>
          <p>
            {targets.length
              ? "Pilih petaknya:"
              : "Belum ada petak yang bisa dipilih."}
          </p>
          <div className="picks">
            {targets.map((i) => {
              const t = theme.board[i];
              return (
                <button key={i} className="btn" onClick={() => take(pick, i)}>
                  <b className={`jr-tag g${t.t === "prop" ? t.group : 0}`}>
                    {theme.tiles[i]}
                  </b>
                </button>
              );
            })}
          </div>
          <button className="btn" onClick={() => setPick(null)}>
            Kembali
          </button>
        </>
      )}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

/** Daftar tujuan keliling; bisa juga mengetuk petaknya langsung di papan */
export function Keliling({
  game,
  theme,
  you,
  onClose,
}: {
  game: JuraganView;
  theme: Theme;
  you: string;
  onClose: () => void;
}) {
  const here = game.players.find((p) => p.id === you)!.pos;
  return (
    <Modal label="Keliling" onClose={onClose} className="info">
      <h2>Mau ke mana?</h2>
      <p>
        Ongkos {TOUR_FEE}. Kalau melewati {theme.tiles[0]}, gajinya tetap dapat.
      </p>
      <div className="picks">
        {theme.tiles.map((name, i) => {
          if (i === here) return null;
          const t = theme.board[i],
            own = game.own.find((o) => o.tile === i);
          return (
            <button
              key={i}
              className="btn"
              onClick={() => {
                act({ t: "tour", tile: i });
                onClose();
              }}
            >
              <b className={t.t === "prop" ? `jr-tag g${t.group}` : ""}>
                {name}
              </b>
              <small>
                {(i - here + theme.board.length) % theme.board.length} petak di
                depan
                {own
                  ? `, ${own.p === you ? "punyamu" : `sewa ${own.rent}`}`
                  : "price" in t
                    ? `, harga ${t.price}`
                    : ""}
              </small>
            </button>
          );
        })}
      </div>
      <button className="btn" onClick={onClose}>
        Nanti dulu
      </button>
    </Modal>
  );
}
