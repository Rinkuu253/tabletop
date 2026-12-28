import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  angka,
  buzz,
  calm,
  finish,
  Frame,
  fx,
  load,
  Modal,
  oops,
  play as sound,
  Result,
  RUN,
  save,
  stats,
} from "../../kit";
import { Face, floorStyle, Icon, Pip } from "./art";
import {
  ALAT,
  BABAK,
  BADAI,
  COMBOS,
  CUACA,
  DEK,
  FONDASI,
  IZIN,
  MATS,
  RARE,
  SAKTI,
  SUIT_NAME,
  TINGKAT,
  type BadaiId,
  type DekId,
  type Suit,
} from "./data";
import { GUIDE } from "./guide";
import * as M from "./rules";
import "./style.css";

const ID = "menara";
/** Simpanan lama yang bentuknya tidak dikenal dibuang, supaya tidak membuat layarnya macet */
const okRun = (r: M.Run) =>
  r?.v === 1 &&
  r.dek in DEK &&
  ["badai", "main", "pasar"].includes(r.phase) &&
  [r.deck, r.hand, r.pile, r.floors, r.shop, r.izin].every(Array.isArray) &&
  r.deck.length > 0 &&
  r.sakti.every((x) => x.k in SAKTI) &&
  r.alat.every((k) => k in ALAT) &&
  r.denah.length === COMBOS.length + 1 &&
  r.denah.every((n) => n > 0) &&
  [...r.hand, ...r.pile].every((id) => r.deck.some((c) => c.id === id)) &&
  r.shop.every((w) =>
    w.t === "sakti"
      ? w.k in SAKTI
      : w.t === "alat"
        ? w.k in ALAT
        : w.t === "izin"
          ? w.k in IZIN
          : true,
  ) &&
  (!r.badai || r.badai in BADAI) &&
  r.choice.every((k) => k in BADAI);
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const short = (n: number) =>
  n < 1e6
    ? angka(n)
    : n < 1e9
      ? `${(n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 })} jt`
      : n < 1e12
        ? `${(n / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 2 })} M`
        : n.toExponential(2);
const kaliText = (n: number) =>
  n >= 1000
    ? short(Math.round(n))
    : n.toLocaleString("id-ID", { maximumFractionDigits: 1 });

/** Angka yang sedang tumbuh di kartu sakti, atau "" */
const grown = (x: M.Sakti) =>
  (
    ({
      pemulung: `+${x.n} poin`,
      rayap: `+${x.n} kali`,
      kontrak: `+${x.n} kali`,
      monumen: `×${(1 + x.n / 10).toLocaleString("id-ID")}`,
      bertuah: `×${(1 + x.n / 2).toLocaleString("id-ID")}`,
    }) as Record<string, string>
  )[x.k] ?? "";

function Charms({
  run,
  pop,
  onPick,
}: {
  run: M.Run;
  pop?: { id: number; text: string; n: number } | null;
  onPick: (x: M.Sakti) => void;
}) {
  return (
    <ul
      className="mk-charms"
      aria-label="Kartu sakti"
      style={{ "--n": M.slots(run) } as CSSProperties}
    >
      {run.sakti.map((x, i) => (
        <li key={x.id}>
          <button
            className={`mk-charm ${SAKTI[x.k].rare}${pop?.id === x.id ? " pop" : ""}${run.phase === "main" && run.badai === "razia" && i === 0 ? " off" : ""}`}
            onClick={() => onPick(x)}
          >
            <Icon sakti={x.k} />
            <b>{SAKTI[x.k].name}</b>
            {grown(x) && <small>{grown(x)}</small>}
          </button>
          {pop?.id === x.id && (
            <span className="mk-bubble" key={pop.n}>
              {pop.text}
            </span>
          )}
        </li>
      ))}
      {Array.from(
        { length: Math.max(0, M.slots(run) - run.sakti.length) },
        (_, i) => (
          <li key={`k${i}`} className="mk-slot" />
        ),
      )}
    </ul>
  );
}

interface Show {
  score: M.Score;
  ids: number[];
  poin: number;
  kali: number;
  i: number;
  pop: { card?: number; sakti?: number; kokoh?: boolean; text: string } | null;
  total: boolean;
}

export default function Main() {
  const [run, setRun] = useState<M.Run | null>(() => load(ID, RUN, okRun));
  const [view, setView] = useState(run);
  const [sel, setSel] = useState<number[]>([]),
    [suitSort, setSuitSort] = useState(
      () => load<boolean>(ID, "urut", (x) => typeof x === "boolean") ?? false,
    );
  const [show, setShow] = useState<Show | null>(null),
    skip = useRef(false);
  const [charm, setCharm] = useState<number | null>(null),
    [tool, setTool] = useState<number | null>(null),
    [peek, setPeek] = useState<"dek" | "kombinasi" | null>(null);
  const [end, setEnd] = useState<{ record: boolean; won: boolean } | null>(
    null,
  );
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const progress = (r: M.Run) =>
    (r.tingkat - 1) * 3 + r.babak + (r.phase === "menang" ? 1 : 0);
  const over = (r: M.Run) => {
    const won = r.phase === "menang",
      s = finish(ID, { score: progress(r), won: r.endless ? undefined : won });
    if (won) {
      const open = load<number>(ID, "cuaca", (x) => typeof x === "number") ?? 0;
      if (r.cuaca >= open && open < CUACA.length - 1)
        save(ID, "cuaca", r.cuaca + 1);
    }
    setEnd({ record: s.record, won });
    sound(won ? "win" : "lose");
    buzz(won ? [30, 60, 30, 60, 60] : [20, 60, 40]);
  };
  const commit = (r: M.Run) => {
    setRun(r);
    if (r.phase === "menang" || r.phase === "kalah") over(r);
    else save(ID, RUN, r);
  };
  /** Mengubah salinan, supaya langkah yang gagal tidak merusak permainan */
  const act = (
    fn: (r: M.Run) => void,
    noise: () => void = () => sound("card"),
  ) => {
    if (!run || show) return false;
    const r = structuredClone(run);
    try {
      fn(r);
    } catch (e) {
      oops((e as Error).message);
      return false;
    }
    commit(r);
    setView(r);
    noise();
    return true;
  };

  const build = async () => {
    if (!run || show) return;
    const r = structuredClone(run);
    let got: M.Score;
    try {
      got = M.play(r, sel);
    } catch (e) {
      oops((e as Error).message);
      return;
    }
    // Disimpan sebelum animasinya, jadi menutup aplikasi di tengah hitungan tidak mengulang apa pun
    if (r.phase !== "menang" && r.phase !== "kalah") save(ID, RUN, r);
    else save(ID, RUN, null);
    skip.current = calm();
    const st: Show = {
      score: got,
      ids: sel,
      poin: got.base[0],
      kali: got.base[1],
      i: 0,
      pop: null,
      total: false,
    };
    setShow(st);
    setSel([]);
    sound("card");
    const pause = async (ms: number) => {
      if (!skip.current && !document.hidden) await wait(ms);
    };
    await pause(420);
    const each = Math.max(
      90,
      Math.min(330, 3600 / Math.max(1, got.steps.length)),
    );
    for (const [i, s] of got.steps.entries()) {
      if (skip.current || document.hidden) break;
      st.poin += s.poin ?? 0;
      st.kali += s.kali ?? 0;
      if (s.x) st.kali *= s.x;
      const text = [
        s.poin && `+${s.poin}`,
        s.kali && `+${s.kali} kali`,
        s.x &&
          s.x !== 1 &&
          `×${s.x.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`,
        s.koin && `+${s.koin} koin`,
      ]
        .filter(Boolean)
        .join(" ");
      if (!alive.current) return;
      setShow({ ...st, i: i + 1, pop: { ...s.at, text } });
      const f = 260 * 2 ** (Math.min(i, 24) / 12);
      fx((tone, noise) => {
        tone(
          0,
          s.x ? f * 1.5 : f,
          0.09,
          0.16,
          s.x ? "square" : "triangle",
          s.x ? f * 2 : f,
        );
        if (s.x) noise(0, 2400, 0.08, 0.2);
      });
      if (s.x) buzz(12);
      await pause(each);
    }
    if (!alive.current) return;
    setShow({
      ...st,
      poin: got.poin,
      kali: got.kali,
      i: 999,
      pop: null,
      total: true,
    });
    sound(got.tinggi >= run.target ? "cannon" : "build");
    buzz(got.tinggi >= run.target / 2 ? 40 : 18);
    await pause(got.broken.length ? 1300 : 1000);
    if (!alive.current) return;
    if (got.broken.length) oops(`${got.broken.length} kartu Kaca pecah`);
    if (r.saved) oops("Tali Pengaman menyelamatkan menaramu");
    setShow(null);
    setView(r);
    commit(r);
    if (r.phase === "pasar") sound("coin");
  };

  const start = (dek: DekId, cuaca: number) => {
    const r = M.newRun(Math.floor(Math.random() * 2 ** 31), dek, cuaca);
    setEnd(null);
    setSel([]);
    setView(r);
    commit(r);
    sound("flip");
  };
  const fresh = () => {
    save(ID, RUN, null);
    setRun(null);
    setView(null);
    setEnd(null);
    setShow(null);
    setSel([]);
  };

  if (!run || !view)
    return (
      <Frame id={ID} guide={GUIDE}>
        <Start onStart={start} />
      </Frame>
    );

  const v = view,
    busy = !!show;
  const gauge = Math.min(1, v.tinggi / v.target);
  const order = [...v.hand]
    .map((id) => M.cardOf(show ? run : v, id))
    .filter(Boolean)
    .sort((a, b) =>
      suitSort ? a.s - b.s || b.r - a.r : b.r - a.r || a.s - b.s,
    );
  const picked = sel.filter((id) => v.hand.includes(id));
  const shape =
    picked.length && v.phase === "main"
      ? M.shapeOf(
          v,
          picked.map((id) => M.cardOf(v, id)),
        )
      : null;
  const plan = shape && M.score(v, picked);
  const why = v.phase === "main" ? M.blocked(v, picked) : "";
  const dry = (c: M.Card) =>
    (v.badai &&
      c.m !== "karet" &&
      ((v.badai === "hujan" && c.s % 2 === 1) ||
        (v.badai === "kabut" && c.s % 2 === 0))) ||
    (v.badai === "mati" && c.r > 10 && c.r < 14);
  const toggle = (id: number) => {
    if (busy) return;
    setSel(
      picked.includes(id)
        ? picked.filter((x) => x !== id)
        : picked.length < 5
          ? [...picked, id]
          : (oops("Paling banyak 5 kartu"), picked),
    );
    fx((_, noise) => noise(0, 2600, 0.03, 0.14));
  };
  const mySakti = run.sakti.find((x) => x.id === charm);

  const head = (
    <div className="mk-head">
      <p>
        <b>
          {v.endless
            ? `Tingkat ${v.tingkat}`
            : `Tingkat ${v.tingkat}/${TINGKAT}`}
        </b>
        <span>
          {v.phase === "main"
            ? v.badai
              ? BADAI[v.badai].name
              : BABAK[v.babak]
            : v.phase === "pasar"
              ? "Pasar"
              : v.phase === "badai"
                ? "Badai datang"
                : ""}
        </span>
      </p>
      <button className="mk-look" onClick={() => setPeek("dek")}>
        Dek{" "}
        {v.phase === "main"
          ? `${v.pile.length}/${v.deck.length}`
          : v.deck.length}
      </button>
      <button className="mk-look" onClick={() => setPeek("kombinasi")}>
        Kombinasi
      </button>
      <span className="mk-coin" aria-label={`${v.koin} koin`}>
        {v.koin}
      </span>
    </div>
  );
  const tools = end ? null : v.phase === "main" ? (
    <>
      <button
        className="btn"
        disabled={busy || !picked.length || !v.tukar}
        onClick={() =>
          act(
            (r) => {
              M.swap(r, picked);
              setSel([]);
            },
            () => sound("flip"),
          )
        }
      >
        Tukar <small>sisa {v.tukar}</small>
      </button>
      <button
        className="btn primary"
        disabled={busy || !picked.length || !!why}
        onClick={build}
      >
        Susun <small>sisa {show ? v.susun - 1 : v.susun}</small>
      </button>
    </>
  ) : v.phase === "pasar" ? (
    <>
      <button
        className="btn"
        disabled={v.koin < M.rerollCost(v)}
        onClick={() => act(M.reroll, () => sound("dice"))}
      >
        Ganti barang <small>{M.rerollCost(v)} koin</small>
      </button>
      <button
        className="btn primary"
        onClick={() => {
          act(M.next, () => sound("flip"));
          setSel([]);
        }}
      >
        Lanjut membangun
      </button>
    </>
  ) : null;

  return (
    <Frame id={ID} guide={GUIDE} onNew={fresh} ask={!end} tools={tools}>
      <div
        className={`mk-root ${v.phase} sky${v.badai && v.phase === "main" ? 2 : v.babak}${show?.total ? " land" : ""}`}
        onPointerDown={() => {
          if (show) skip.current = true;
        }}
      >
        {head}
        <Charms
          run={v}
          pop={
            show?.pop?.sakti
              ? { id: show.pop.sakti, text: show.pop.text, n: show.i }
              : null
          }
          onPick={(x) => {
            if (!busy) setCharm(x.id);
          }}
        />
        {v.phase === "pasar" ? (
          <Market
            run={v}
            buy={(i) =>
              act(
                (r) => M.buy(r, i),
                () => sound("coin"),
              )
            }
          />
        ) : v.phase === "badai" ? (
          <Storms
            run={v}
            pick={(k) => {
              act(
                (r) => M.brave(r, k),
                () => sound("cannon"),
              );
              setSel([]);
            }}
          />
        ) : (
          <>
            <div className="mk-scene">
              <div className="mk-goal">
                <small>Target</small>
                <b>{short(v.target)}</b>
                <div
                  className="mk-gauge"
                  role="progressbar"
                  aria-label="Tinggi menara"
                  aria-valuemin={0}
                  aria-valuemax={v.target}
                  aria-valuenow={v.tinggi}
                >
                  <i style={{ height: `${gauge * 100}%` }} />
                </div>
                <b className="kini">{short(v.tinggi)}</b>
              </div>
              <div className="mk-tower">
                {[...v.floors]
                  .reverse()
                  .slice(0, 7)
                  .map((f, i) => (
                    <div
                      key={v.floors.length - i}
                      className={`mk-floor${f.goyah ? " lean" : ""}`}
                      style={floorStyle(f.combo)}
                    >
                      <b>{COMBOS[f.combo].name}</b>
                      <span>{short(f.tinggi)}</span>
                    </div>
                  ))}
                {show?.total && (
                  <div
                    className={`mk-floor drop${show.score.goyah ? " lean" : ""}`}
                    style={floorStyle(show.score.combo)}
                  >
                    <b>{COMBOS[show.score.combo].name}</b>
                    <span>{short(show.score.tinggi)}</span>
                  </div>
                )}
                <div className="mk-ground" />
              </div>
              <div className="mk-side">
                {v.badai ? (
                  <p className="storm">
                    <Icon badai={v.badai} />
                    {BADAI[v.badai].about}
                  </p>
                ) : !v.floors.length && v.tingkat === 1 && !show ? (
                  <p>
                    Mulai dari kombinasi besar, lalu mengecil, supaya menaranya
                    kokoh.
                  </p>
                ) : null}
              </div>
              {show && (
                <div className="mk-count" role="status">
                  <p>
                    {COMBOS[show.score.combo].name}
                    {show.score.goyah ? (
                      <em className="bad">Goyah</em>
                    ) : show.score.kokoh ? (
                      <em>Kokoh {show.score.kokoh}</em>
                    ) : null}
                  </p>
                  {show.total ? (
                    <strong className="sum">{short(show.score.tinggi)}</strong>
                  ) : (
                    <strong>
                      <b className="mk-p">{angka(Math.round(show.poin))}</b> ×{" "}
                      <b className="mk-k">{kaliText(show.kali)}</b>
                    </strong>
                  )}
                  <div className="mk-played">
                    {show.ids.map((id) => {
                      const c = M.cardOf(run, id),
                        hit = show.pop?.card === id;
                      return (
                        <span
                          key={id}
                          className={`${hit ? "kena" : ""}${show.score.counted.includes(id) ? "" : " diam"}${show.total && show.score.broken.includes(id) ? " broken" : ""}`}
                        >
                          <Face {...c} />
                          {hit && !show.pop!.sakti && (
                            <i className="mk-bubble" key={show.i}>
                              {show.pop!.text}
                            </i>
                          )}
                        </span>
                      );
                    })}
                  </div>
                  {show.pop?.kokoh && (
                    <i className="mk-bubble wide">Kokoh {show.pop.text}</i>
                  )}
                </div>
              )}
            </div>
            <div className="mk-plan" role="status">
              {shape && !why ? (
                <>
                  <b>{COMBOS[shape.combo].name}</b>
                  <span>
                    <b className="mk-p">{plan!.base[0]}</b> ×{" "}
                    <b className="mk-k">{plan!.base[1]}</b>
                  </span>
                  {plan!.goyah ? (
                    <em className="bad">Goyah</em>
                  ) : plan!.kokoh && v.badai !== "ribut" ? (
                    <em>Kokoh +{plan!.kokoh * M.kokohStep(v)} kali</em>
                  ) : null}
                </>
              ) : (
                <span>
                  {picked.length
                    ? why
                    : show
                      ? ""
                      : "Pilih kartu untuk disusun atau ditukar"}
                </span>
              )}
            </div>
            <div
              className="mk-hand"
              style={{ "--n": order.length } as CSSProperties}
            >
              {order
                .filter((c) => !show?.ids.includes(c.id))
                .map((c) => {
                  const at = picked.indexOf(c.id),
                    hit = show?.pop?.card === c.id;
                  return (
                    <button
                      key={c.id}
                      className={`${at >= 0 ? "up" : ""}${hit ? " kena" : ""}`}
                      aria-pressed={at >= 0}
                      aria-label={`${c.r > 10 ? "JQKA"[c.r - 11] : c.r} ${SUIT_NAME[c.s]}${c.m ? `, ${MATS[c.m].name}` : ""}`}
                      onClick={() => toggle(c.id)}
                    >
                      <Face {...c} off={!!dry(c)} />
                      {hit && !show!.pop!.sakti && (
                        <i className="mk-bubble" key={show!.i}>
                          {show!.pop!.text}
                        </i>
                      )}
                    </button>
                  );
                })}
            </div>
            <div className="mk-belt">
              <div className="mk-bag" aria-label="Alat">
                {v.alat.map((k, i) => (
                  <button
                    key={`${k}${i}`}
                    disabled={busy}
                    onClick={() => setTool(i)}
                  >
                    <Icon alat={k} />
                    <b>{ALAT[k].name}</b>
                  </button>
                ))}
                {Array.from(
                  { length: Math.max(0, M.bag(v) - v.alat.length) },
                  (_, i) => (
                    <span key={i} className="mk-noalat">
                      Tas kosong
                    </span>
                  ),
                )}
              </div>
              <button
                className="mk-sort"
                onClick={() => {
                  setSuitSort(!suitSort);
                  save(ID, "urut", !suitSort);
                }}
              >
                Urut {suitSort ? "angka" : "lambang"}
              </button>
            </div>
          </>
        )}
        {v.phase === "pasar" && v.alat.length > 0 && (
          <div className="mk-belt">
            <div className="mk-bag" aria-label="Alat">
              {v.alat.map((k, i) => (
                <button key={`${k}${i}`} onClick={() => setTool(i)}>
                  <Icon alat={k} />
                  <b>{ALAT[k].name}</b>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {mySakti && !busy && (
        <Modal
          label={SAKTI[mySakti.k].name}
          className="ask mk-card"
          onClose={() => setCharm(null)}
        >
          <div className="mk-big">
            <span className={`mk-charm ${SAKTI[mySakti.k].rare}`}>
              <Icon sakti={mySakti.k} />
            </span>
            <div>
              <h2>{SAKTI[mySakti.k].name}</h2>
              <small>
                {RARE[SAKTI[mySakti.k].rare].name}
                {grown(mySakti) && `, sekarang ${grown(mySakti)}`}
              </small>
            </div>
          </div>
          <p>{SAKTI[mySakti.k].about}.</p>
          <div className="choices">
            <button
              className="btn"
              disabled={run.sakti[0] === mySakti}
              onClick={() => act((r) => M.move(r, mySakti.id, -1))}
            >
              Geser kiri
            </button>
            <button
              className="btn"
              disabled={run.sakti.at(-1) === mySakti}
              onClick={() => act((r) => M.move(r, mySakti.id, 1))}
            >
              Geser kanan
            </button>
            <button
              className="btn danger"
              disabled={v.phase === "badai"}
              onClick={() => {
                act(
                  (r) => M.sell(r, mySakti.id),
                  () => sound("coin"),
                );
                setCharm(null);
              }}
            >
              Jual, {M.resale(mySakti)} koin
            </button>
            <button className="btn" onClick={() => setCharm(null)}>
              Tutup
            </button>
          </div>
        </Modal>
      )}
      {tool !== null &&
        run.alat[tool] &&
        !busy &&
        (() => {
          const k = run.alat[tool],
            no = M.cannotUse(run, k, picked);
          return (
            <Modal
              label={ALAT[k].name}
              className="ask mk-card"
              onClose={() => setTool(null)}
            >
              <div className="mk-big">
                <span className="mk-charm">
                  <Icon alat={k} />
                </span>
                <h2>{ALAT[k].name}</h2>
              </div>
              <p>{ALAT[k].about}.</p>
              {ALAT[k].pick && picked.length > 0 && !no && (
                <div className="mk-few">
                  {picked.map((id) => (
                    <Face key={id} {...M.cardOf(run, id)} />
                  ))}
                </div>
              )}
              {no && <p className="mk-no">{no}.</p>}
              <div className="choices">
                <button
                  className="btn"
                  onClick={() => {
                    act(
                      (r) => M.sellAlat(r, tool),
                      () => sound("coin"),
                    );
                    setTool(null);
                  }}
                >
                  Jual, 1 koin
                </button>
                <button
                  className="btn primary"
                  disabled={!!no}
                  onClick={() => {
                    if (
                      act(
                        (r) => M.use(r, tool, picked),
                        () => sound("build"),
                      )
                    )
                      setSel([]);
                    setTool(null);
                  }}
                >
                  Pakai
                </button>
              </div>
            </Modal>
          );
        })()}
      {peek === "dek" && <DeckSheet run={v} onClose={() => setPeek(null)} />}
      {peek === "kombinasi" && (
        <ComboSheet run={v} onClose={() => setPeek(null)} />
      )}

      {end && (
        <Result
          party={end.won}
          title={
            end.won
              ? "Menaranya berdiri!"
              : run.endless
                ? "Akhirnya roboh juga"
                : "Menaranya kurang tinggi"
          }
          record={end.record && !end.won}
          text={
            end.won
              ? run.cuaca < CUACA.length - 1
                ? `Cuaca berikutnya terbuka: ${CUACA[run.cuaca + 1].name}.`
                : "Musim Badai pun kamu taklukkan."
              : `Sampai tingkat ${run.tingkat}, ${run.badai ? BADAI[run.badai].name : BABAK[run.babak]}. Kurang ${short(run.target - run.tinggi)} lagi.`
          }
          nums={[
            { label: "Lantai dibangun", value: run.built },
            { label: "Lantai tertinggi", value: short(run.best?.tinggi ?? 0) },
            {
              label: "Andalan",
              value: (
                <span className="mk-fav">{COMBOS[M.favourite(run)].name}</span>
              ),
            },
          ]}
          again={end.won ? "Menara baru" : "Coba lagi"}
          onAgain={fresh}
        >
          {end.won && !run.endless && (
            <button
              className="btn"
              onClick={() => {
                const r = structuredClone(run);
                M.onward(r);
                setEnd(null);
                setView(r);
                commit(r);
              }}
            >
              Lanjut tanpa batas
            </button>
          )}
        </Result>
      )}
    </Frame>
  );
}

function Start({ onStart }: { onStart: (d: DekId, c: number) => void }) {
  const open = load<number>(ID, "cuaca", (x) => typeof x === "number") ?? 0,
    st = stats(ID);
  const [dek, setDek] = useState<DekId>("biasa"),
    [cuaca, setCuaca] = useState(open);
  return (
    <div className="mk-root sky0 mk-start">
      <h2>Pilih dek awal</h2>
      <div className="mk-decks" role="group" aria-label="Dek awal">
        {(Object.keys(DEK) as DekId[]).map((k) => (
          <button key={k} aria-pressed={dek === k} onClick={() => setDek(k)}>
            <b>{DEK[k].name}</b>
            <span>{DEK[k].about}</span>
          </button>
        ))}
      </div>
      <h2>Cuaca</h2>
      <div className="mk-weather" role="group" aria-label="Cuaca">
        {CUACA.map((c, i) => (
          <button
            key={c.name}
            aria-pressed={cuaca === i}
            disabled={i > open}
            onClick={() => setCuaca(i)}
            aria-label={c.name}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p>
        <b>{CUACA[cuaca].name}.</b> {CUACA[cuaca].about}
        {cuaca > 1 ? " Ditambah semua aturan cuaca sebelumnya." : ""}
        {open < CUACA.length - 1
          ? " Menang untuk membuka cuaca berikutnya."
          : ""}
      </p>
      {st.plays > 0 && (
        <p className="mk-note">
          {st.plays} kali main, {st.wins} kali menang.
        </p>
      )}
      <button className="btn primary" onClick={() => onStart(dek, cuaca)}>
        Mulai bangun
      </button>
    </div>
  );
}

function Storms({ run, pick }: { run: M.Run; pick: (k: BadaiId) => void }) {
  return (
    <div className="mk-storms">
      <h2>Dua badai mendekat. Hadapi yang mana?</h2>
      {run.choice.map((k) => (
        <button key={k} onClick={() => pick(k)}>
          <Icon badai={k} />
          <span>
            <b>{BADAI[k].name}</b>
            {BADAI[k].about}
          </span>
          <em>Target {short(M.targetOf(run, run.tingkat, 2, k))}</em>
        </button>
      ))}
      <p>
        Badai yang lain lewat begitu saja. Kartu saktimu masih bisa digeser dulu
        sebelum memilih.
      </p>
    </div>
  );
}

function Market({ run, buy }: { run: M.Run; buy: (i: number) => void }) {
  const p = run.pay;
  const groups: [string, (w: M.Ware) => boolean][] = [
    ["Izin", (w) => w.t === "izin"],
    ["Kartu sakti", (w) => w.t === "sakti"],
    ["Alat", (w) => w.t === "alat"],
    ["Denah", (w) => w.t === "denah"],
    ["Kartu berbahan", (w) => w.t === "kartu"],
  ];
  const tell = (w: M.Ware): [ReactNode, string, string] => {
    if (w.t === "sakti")
      return [<Icon sakti={w.k} />, SAKTI[w.k].name, SAKTI[w.k].about];
    if (w.t === "alat")
      return [<Icon alat={w.k} />, ALAT[w.k].name, ALAT[w.k].about];
    if (w.t === "izin")
      return [<Icon izin={w.k} />, IZIN[w.k].name, IZIN[w.k].about];
    if (w.t === "kartu")
      return [
        <Face r={w.r} s={w.s} m={w.m} />,
        `${w.r > 10 ? "JQKA"[w.r - 11] : w.r} ${SUIT_NAME[w.s]} ${MATS[w.m].name}`,
        `${MATS[w.m].about}. Masuk ke dekmu`,
      ];
    if (w.k === FONDASI)
      return [
        <Icon denah={w.k} />,
        "Denah Pondasi",
        `Bonus kokoh +${M.kokohStep(run)} jadi +${M.kokohStep(run) + 1} kali tiap tingkat kokoh`,
      ];
    const lv = run.denah[w.k],
      a = M.baseOf(w.k, lv),
      b = M.baseOf(w.k, lv + 1);
    return [
      <Icon denah={w.k} />,
      `Denah ${COMBOS[w.k].name}`,
      `Tingkat ${lv} ke ${lv + 1}: ${a[0]} × ${a[1]} jadi ${b[0]} × ${b[1]}`,
    ];
  };
  return (
    <div className="mk-market">
      {p && (
        <p className="mk-pay">
          Dapat <b>{p.hadiah + p.susun + p.bunga + p.lain} koin</b>:{" "}
          {[
            p.hadiah && `babak ${p.hadiah}`,
            p.susun && `sisa susun ${p.susun}`,
            p.bunga && `bunga ${p.bunga}`,
            p.lain && `Buku Kas ${p.lain}`,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      )}
      {groups.map(([name, is]) => {
        const list = run.shop
          .map((w, i) => ({ w, i }))
          .filter(({ w }) => is(w));
        return (
          list.length > 0 && (
            <section key={name}>
              <h3>{name}</h3>
              <ul>
                {list.map(({ w, i }) => {
                  const [icon, title, about] = tell(w),
                    why = M.cannotBuy(run, w);
                  return (
                    <li
                      key={i}
                      className={`${w.t}${w.t === "sakti" ? ` ${SAKTI[w.k].rare}` : ""}${w.sold ? " sold" : ""}`}
                    >
                      <span className="mk-pic">{icon}</span>
                      <div>
                        <b>{title}</b>
                        <p>{about}.</p>
                      </div>
                      <button
                        className="btn"
                        aria-disabled={!!why}
                        aria-label={`Beli ${title}, ${M.price(run, w)} koin`}
                        onClick={() => (why ? oops(why) : buy(i))}
                      >
                        {w.sold ? (
                          "Terjual"
                        ) : (
                          <span className="mk-coin">{M.price(run, w)}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )
        );
      })}
    </div>
  );
}

function DeckSheet({ run, onClose }: { run: M.Run; onClose: () => void }) {
  const left = new Set(
    run.phase === "main" ? run.pile : run.deck.map((c) => c.id),
  );
  return (
    <Modal label="Dek" className="mk-sheet" onClose={onClose}>
      <h2>Dekmu, {run.deck.length} kartu</h2>
      {run.phase === "main" && <p>Yang pudar sudah keluar di babak ini.</p>}
      {([0, 1, 2, 3] as Suit[]).map((s) => {
        const cs = run.deck.filter((c) => c.s === s).sort((a, b) => b.r - a.r);
        return (
          cs.length > 0 && (
            <div key={s} className="mk-suit">
              <b className={`s${s}`}>
                <Pip k={s} /> {cs.filter((c) => left.has(c.id)).length}
              </b>
              <div>
                {cs.map((c) => (
                  <span key={c.id} className={left.has(c.id) ? "" : "gone"}>
                    <Face {...c} />
                  </span>
                ))}
              </div>
            </div>
          )
        );
      })}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
function ComboSheet({ run, onClose }: { run: M.Run; onClose: () => void }) {
  return (
    <Modal label="Kombinasi" className="mk-sheet" onClose={onClose}>
      <h2>Kombinasi</h2>
      <p>Bonus kokoh: +{M.kokohStep(run)} kali tiap tingkat.</p>
      <table className="mk-table">
        <thead>
          <tr>
            <th>Dari yang terbesar</th>
            <th>Tingkat</th>
            <th>Poin × kali</th>
            <th>Disusun</th>
          </tr>
        </thead>
        <tbody>
          {COMBOS.map((c, i) => ({ c, i }))
            .filter(({ i }) => i < 9 || run.played[9] > 0)
            .reverse()
            .map(({ c, i }) => {
              const [p, k] = M.baseOf(i, M.levelOf(run, i));
              return (
                <tr key={c.name}>
                  <td>
                    <b>{c.name}</b>
                    <small>{c.need}</small>
                  </td>
                  <td>{M.levelOf(run, i)}</td>
                  <td>
                    <b className="mk-p">{p}</b> × <b className="mk-k">{k}</b>
                  </td>
                  <td>{run.played[i]}</td>
                </tr>
              );
            })}
        </tbody>
      </table>
      {run.izin.length > 0 && (
        <>
          <h3>Izin</h3>
          <ul className="mk-izin">
            {run.izin.map((k) => (
              <li key={k}>
                <b>{IZIN[k].name}</b>: {IZIN[k].about}.
              </li>
            ))}
          </ul>
        </>
      )}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
