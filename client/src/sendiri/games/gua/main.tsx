import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  angka,
  buzz,
  calm,
  finish,
  Frame,
  load,
  Modal,
  oops,
  play as sound,
  Result,
  RUN,
  save,
  stats,
} from "../../kit";
import { Hero, Icon, Monster } from "./art";
import {
  CARDS,
  FOES,
  JIMAT,
  KEDALAMAN,
  LANTAI,
  RAMUAN,
  TOKOH,
  WILAYAH,
  type TokohId,
} from "./data";
import { GUIDE, STATUS } from "./guide";
import { KartuMuka } from "./Kartu";
import * as G from "./rules";
import "./style.css";

const ID = "gua";
const cardsOk = (cs: G.Card[]) =>
  Array.isArray(cs) && cs.every((c) => c?.k in CARDS);
/** Simpanan lama yang bentuknya tidak dikenal dibuang, supaya tidak membuat layarnya macet */
const okRun = (r: G.Run) =>
  r?.v === 1 &&
  r.tokoh in TOKOH &&
  [
    "jelajah",
    "tarung",
    "hadiah",
    "acara",
    "warung",
    "unggun",
    "pilih",
  ].includes(r.phase) &&
  cardsOk(r.deck) &&
  r.deck.length > 0 &&
  r.jimat.every((k) => k in JIMAT) &&
  r.ramuan.every((k) => k in RAMUAN) &&
  r.peta.length === G.W * G.H &&
  r.hp > 0 &&
  r.minyak >= 0 &&
  Array.isArray(r.hadiah) &&
  Array.isArray(r.warung) &&
  (r.phase !== "tarung" ||
    (!!r.fight &&
      r.fight.foes.length > 0 &&
      r.fight.foes.every((x) => x.k in FOES && !!FOES[x.k].moves[x.next]) &&
      [r.fight.hand, r.fight.pile, r.fight.out, r.fight.gone].every(
        cardsOk,
      ))) &&
  (r.phase !== "acara" || (!!r.acara && r.acara in G.ACARA));
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
type Float = { id: number; foe?: number; text: string; cls: string };

const Bar = ({
  hp,
  max,
  tameng = 0,
  racun = 0,
}: {
  hp: number;
  max: number;
  tameng?: number;
  racun?: number;
}) => (
  <span
    className={`tg-bar${tameng ? " guard" : ""}${racun ? " sick" : ""}`}
    aria-label={`Darah ${hp} dari ${max}${tameng ? `, tameng ${tameng}` : ""}`}
  >
    <i style={{ width: `${Math.max(0, (hp / max) * 100)}%` }} />
    <b>
      {Math.max(0, hp)}/{max}
    </b>
    {tameng > 0 && <em>{tameng}</em>}
  </span>
);
function Tags({ x }: { x: Partial<Record<string, number>> }) {
  return (
    <span className="tg-tags">
      {STATUS.filter((s) => s.k !== "tameng" && x[s.k]).map((s) => (
        <em key={s.k} className={s.k} title={s.about}>
          {s.name} {x[s.k]}
        </em>
      ))}
    </span>
  );
}
function Intent({ run, x }: { run: G.Run; x: G.Foe }) {
  const m = G.moveOf(x),
    n = G.threat(run, x),
    back = G.blockedFoe(run, x);
  if (x.bius)
    return (
      <span className="tg-intent calm">
        <b>Terjerat</b>
      </span>
    );
  const extra = [
    m.beri && Object.keys(m.beri).join(", "),
    m.lumpur && "lumpur",
    m.panggil && "panggil kawan",
    (m.tameng || m.lindungi) && "bertahan",
    (m.otot || m.semangati) && "menguat",
    m.sembuh && "sembuh",
    m.siap && "bersiap",
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <span
      className={`tg-intent${m.n && !back ? " hurt" : " calm"}${back ? " back" : ""}`}
    >
      {m.n ? (
        <b>
          {n}
          {m.x ? `×${m.x}` : ""}
        </b>
      ) : null}
      {back ? <small>Tertahan</small> : extra ? <small>{extra}</small> : null}
    </span>
  );
}
/** Penjelasan lengkap rencana musuh */
function tell(run: G.Run, x: G.Foe): string {
  const m = G.moveOf(x),
    n = G.threat(run, x),
    out: string[] = [];
  if (m.maju && run.fight!.foes[0] !== x) out.push("melompat ke depan");
  if (m.n)
    out.push(
      `memukul ${n}${m.x ? ` sebanyak ${m.x} kali` : ""}${m.dekat && !m.maju ? " dari dekat" : ""}`,
    );
  if (m.tameng) out.push(`memasang ${m.tameng} tameng`);
  if (m.lindungi) out.push(`memberi ${m.lindungi} tameng ke semua kawannya`);
  if (m.otot) out.push(`menambah ${m.otot} otot`);
  if (m.semangati) out.push(`menambah ${m.semangati} otot ke semua kawannya`);
  if (m.sembuh) out.push(`menyembuhkan ${m.sembuh} darah`);
  if (m.beri)
    out.push(
      `memberimu ${Object.entries(m.beri)
        .map(([k, v]) => `${v} ${k}`)
        .join(" dan ")}`,
    );
  if (m.lumpur) out.push(`menyelipkan ${m.lumpur} kartu Lumpur ke dekmu`);
  if (m.panggil) out.push(`memanggil ${FOES[m.panggil].name}`);
  return `${m.name}: ${out.join(", ") || "bersiap untuk giliran berikutnya"}.${G.blockedFoe(run, x) ? " Tapi ia tertahan karena bukan yang terdepan." : ""}`;
}

export default function Main() {
  const [run, setRun] = useState<G.Run | null>(() => load(ID, RUN, okRun));
  /** Pertarungan yang sedang ditampilkan; tertinggal dari `run` selama animasinya jalan */
  const [view, setView] = useState(run);
  const [busy, setBusy] = useState(false),
    skip = useRef(false),
    [floats, setFloats] = useState<Float[]>([]),
    seq = useRef(0),
    [hurt, setHurt] = useState<number | "me" | null>(null),
    [doing, setDoing] = useState<number | null>(null),
    [say, setSay] = useState("");
  const [sel, setSel] = useState<number | null>(null),
    [foeInfo, setFoeInfo] = useState<number | null>(null),
    [sheet, setSheet] = useState<"dek" | "jimat" | null>(null),
    [pot, setPot] = useState<number | null>(null);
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

  const over = (r: G.Run) => {
    const won = r.phase === "menang",
      s = finish(ID, { score: r.lantai, won });
    if (won) {
      const open = load<number>(ID, "dalam", (x) => typeof x === "number") ?? 0;
      if (r.dalam >= open && open < KEDALAMAN.length - 1)
        save(ID, "dalam", r.dalam + 1);
    }
    setEnd({ record: s.record, won });
    sound(won ? "win" : "lose");
    buzz(won ? [30, 60, 30, 60, 60] : [20, 60, 40]);
  };
  /** Menerapkan satu langkah: simpan dulu, baru dianimasikan, jadi menutup aplikasi di tengah animasi tidak mengulang apa pun */
  const act = async (fn: (r: G.Run) => G.Ev[] | void) => {
    if (!run || busy || end) return false;
    const r = structuredClone(run);
    let ev: G.Ev[];
    try {
      ev = fn(r) || [];
    } catch (e) {
      oops((e as Error).message);
      return false;
    }
    const dead = r.phase === "menang" || r.phase === "mati";
    save(ID, RUN, dead ? null : r);
    setRun(r);
    setSel(null);
    setFoeInfo(null);
    if (run.phase === "tarung" && ev.length) {
      setBusy(true);
      await film(run, ev);
      if (!alive.current) return true;
      setBusy(false);
    }
    setView(r);
    setHurt(null);
    setDoing(null);
    setSay("");
    if (dead) over(r);
    else if (run.phase === "tarung" && r.phase === "hadiah") sound("win");
    else if (run.phase !== "tarung" && r.phase === "tarung") sound("news");
    return true;
  };
  const film = async (from: G.Run, ev: G.Ev[]) => {
    skip.current = calm();
    const v = structuredClone(from),
      g = v.fight!;
    g.hand = [];
    const put = (text: string, cls: string, foe?: number) => {
      const id = ++seq.current;
      setFloats((f) => [...f.slice(-7), { id, foe, text, cls }]);
      setTimeout(() => {
        if (alive.current) setFloats((f) => f.filter((x) => x.id !== id));
      }, 900);
    };
    const beat = ev.length > 14 ? 130 : 210;
    for (const e of ev) {
      if (skip.current || document.hidden || !alive.current) break;
      const x =
          "foe" in e && e.foe !== undefined
            ? g.foes.find((y) => y.id === e.foe)
            : undefined,
        mine = e.foe === undefined;
      let ms = beat;
      switch (e.t) {
        case "luka":
        case "racun":
          if (mine) v.hp -= e.n;
          else if (x) x.hp -= e.n;
          put(`-${e.n}`, e.t, e.foe);
          setHurt(mine ? "me" : e.foe!);
          sound(e.t === "racun" ? "splash" : "hit");
          if (mine) buzz(18);
          break;
        case "tangkis":
          if (mine) g.tameng = Math.max(0, g.tameng - e.n);
          else if (x) x.tameng = Math.max(0, x.tameng - e.n);
          put(`${e.n} tertahan`, "block", e.foe);
          setHurt(null);
          sound("step");
          break;
        case "tameng":
          if (mine) g.tameng += e.n;
          else if (x) x.tameng += e.n;
          put(`+${e.n} tameng`, "block", e.foe);
          sound("build");
          break;
        case "sembuh":
          if (mine) v.hp = Math.min(v.max, v.hp + e.n);
          else if (x) x.hp += e.n;
          put(`+${e.n}`, "heal", e.foe);
          sound("coin");
          break;
        case "status":
          put(e.text!, "note", e.foe);
          ms *= 0.8;
          sound("card");
          break;
        case "bentur":
          put("Terbentur!", "note", e.foe);
          setHurt(e.foe!);
          sound("cannon");
          buzz(30);
          break;
        case "tumbang":
          g.foes = g.foes.filter((y) => y.id !== e.foe);
          sound("splash");
          ms *= 1.3;
          break;
        case "geser":
          if (x) {
            const front = g.foes[0] === x;
            g.foes = g.foes.filter((y) => y !== x);
            if (front) g.foes.push(x);
            else g.foes.unshift(x);
          }
          sound("flip");
          break;
        case "gerak":
          if (x) {
            x.tameng = 0;
            setDoing(x.id);
            setSay(`${FOES[x.k].name}: ${e.text}`);
          }
          ms *= 1.7;
          break;
        case "tertahan":
        case "bius":
          put(e.text!, "note", e.foe);
          ms *= 1.2;
          break;
        case "muncul":
          put("Ada yang datang!", "note");
          break;
      }
      setView(structuredClone(v));
      await wait(ms);
      setHurt(null);
    }
    if (!skip.current) await wait(120);
  };

  const start = (t: TokohId, d: number) => {
    const r = G.newRun(Math.floor(Math.random() * 2 ** 31), t, d);
    setEnd(null);
    setView(r);
    setRun(r);
    save(ID, RUN, r);
    sound("news");
  };
  const fresh = () => {
    save(ID, RUN, null);
    setRun(null);
    setView(null);
    setEnd(null);
    setBusy(false);
    setSel(null);
  };
  if (!run || !view)
    return (
      <Frame id={ID} guide={GUIDE}>
        <Mulai onStart={start} />
      </Frame>
    );

  const v = view,
    g = v.fight,
    fighting = v.phase === "tarung" && !!g;
  const card = fighting ? (g.hand.find((c) => c.id === sel) ?? null) : null;
  const aim = !!card && G.needsTarget(card);
  const fire = (target?: number) => {
    if (!card) return;
    const no = G.cannotPlay(v, card);
    if (no) return oops(no);
    sound("card");
    void act((r) => G.playCard(r, card.id, target));
  };
  const tapCard = (c: G.Card) => {
    if (busy) return;
    if (sel === c.id) {
      if (!aim || g!.foes.length === 1) fire(g!.foes[0]?.id);
      else oops("Ketuk musuhnya");
      return;
    }
    setSel(c.id);
    setFoeInfo(null);
    sound("step");
  };
  const tapFoe = (x: G.Foe) => {
    if (busy) return;
    if (card) fire(x.id);
    else setFoeInfo(foeInfo === x.id ? null : x.id);
  };
  const watched = fighting ? g.foes.find((x) => x.id === foeInfo) : null;
  const wil = Math.min(2, Math.floor((v.lantai - 1) / 2));
  const incoming = fighting
    ? g.foes.reduce(
        (a, x) =>
          a +
          (x.bius || G.blockedFoe(v, x)
            ? 0
            : G.threat(v, x) * (G.moveOf(x).x ?? 1)),
        0,
      )
    : 0;

  const tools = end ? null : fighting ? (
    <>
      <button
        className="btn"
        disabled={busy}
        onClick={() => {
          sound("flip");
          void act(G.endTurn);
        }}
      >
        Akhiri giliran
      </button>
      <button
        className="btn primary"
        disabled={busy || !card || !!G.cannotPlay(v, card)}
        onClick={() =>
          aim && g.foes.length > 1
            ? oops("Ketuk musuhnya")
            : fire(g.foes[0]?.id)
        }
      >
        {card && aim && g.foes.length > 1 ? "Pilih musuhnya" : "Mainkan"}
      </button>
    </>
  ) : null;

  return (
    <Frame id={ID} guide={GUIDE} onNew={fresh} ask={!end} tools={tools}>
      <div
        className={`tg w${wil} p-${v.phase}`}
        onPointerDown={() => {
          if (busy) skip.current = true;
        }}
      >
        <div className="tg-head">
          <div className="tg-life">
            <Bar hp={v.hp} max={v.max} tameng={g?.tameng} racun={g?.racun} />
          </div>
          <span
            className={`tg-fuel${v.minyak < 4 ? " low" : ""}`}
            aria-label={`Minyak ${v.minyak} dari ${G.maxMinyak(v)}`}
          >
            <Icon isi="minyak" />
            {v.minyak}
          </span>
          <span className="tg-coin" aria-label={`${v.koin} koin`}>
            <Icon isi="koin" />
            {v.koin}
          </span>
          <button onClick={() => setSheet("dek")}>Dek {v.deck.length}</button>
        </div>
        <div className="tg-gear">
          <div className="tg-relics" aria-label="Jimat">
            {v.jimat.map((k) => (
              <button
                key={k}
                aria-label={JIMAT[k].name}
                onClick={() => setSheet("jimat")}
              >
                <Icon jimat={k} />
              </button>
            ))}
          </div>
          <div className="tg-pots" aria-label="Ramuan">
            {Array.from({ length: G.saku(v) }, (_, i) =>
              v.ramuan[i] ? (
                <button
                  key={i}
                  disabled={busy || !!end}
                  aria-label={RAMUAN[v.ramuan[i]].name}
                  onClick={() => setPot(i)}
                >
                  <Icon ramuan={v.ramuan[i]} />
                </button>
              ) : (
                <span key={i} />
              ),
            )}
          </div>
        </div>

        {fighting ? (
          <>
            <div className="tg-stage">
              <p className="tg-say" role="status">
                {say}
              </p>
              <div
                className="tg-line"
                style={{ "--n": g.foes.length } as CSSProperties}
              >
                <div className={`tg-me${hurt === "me" ? " kena" : ""}`}>
                  <Hero k={v.tokoh} />
                  <Tags x={g as unknown as Record<string, number>} />
                  {floats
                    .filter((f) => f.foe === undefined)
                    .map((f) => (
                      <i key={f.id} className={`tg-float ${f.cls}`}>
                        {f.text}
                      </i>
                    ))}
                </div>
                {g.foes.map((x, i) => (
                  <button
                    key={x.id}
                    className={`tg-foe${FOES[x.k].raja ? " raja" : ""}${aim || (card && i === 0) ? " aim" : ""}${hurt === x.id ? " kena" : ""}${doing === x.id ? " doing" : ""}${foeInfo === x.id ? " on" : ""}`}
                    aria-label={`${FOES[x.k].name}, darah ${x.hp}. ${tell(v, x)}`}
                    onClick={() => tapFoe(x)}
                  >
                    <Intent run={v} x={x} />
                    <Monster k={x.k} />
                    <Bar
                      hp={x.hp}
                      max={x.max}
                      tameng={x.tameng}
                      racun={x.racun}
                    />
                    <b>{FOES[x.k].name}</b>
                    <Tags x={x as unknown as Record<string, number>} />
                    {floats
                      .filter((f) => f.foe === x.id)
                      .map((f) => (
                        <i key={f.id} className={`tg-float ${f.cls}`}>
                          {f.text}
                        </i>
                      ))}
                  </button>
                ))}
              </div>
            </div>
            <div className="tg-info">
              <span className="tg-power" aria-label={`${g.tenaga} tenaga`}>
                {g.tenaga}
                <small>tenaga</small>
              </span>
              <p>
                {card ? (
                  <>
                    <b>{G.spec(card).name}</b> {G.words(card)}
                    {G.cannotPlay(v, card) && (
                      <em> {G.cannotPlay(v, card)}.</em>
                    )}
                  </>
                ) : watched ? (
                  <>
                    <b>{FOES[watched.k].name}</b> {tell(v, watched)}
                  </>
                ) : busy ? (
                  ""
                ) : incoming ? (
                  <>
                    Serangan yang datang: <b>{incoming}</b>.{" "}
                    {g.tameng >= incoming
                      ? "Tamengmu cukup."
                      : `Tamengmu baru ${g.tameng}.`}
                  </>
                ) : (
                  "Tidak ada yang akan memukulmu giliran ini."
                )}
              </p>
              <span
                className="tg-pile"
                aria-label={`${g.pile.length} kartu di tumpukan, ${g.out.length} di buangan`}
              >
                <b>{g.pile.length}</b> sisa
                <br />
                <b>{g.out.length}</b> buangan
              </span>
            </div>
            <div
              className="tg-hand"
              style={{ "--n": Math.max(1, g.hand.length) } as CSSProperties}
            >
              {g.hand.map((c) => (
                <button
                  key={c.id}
                  className={sel === c.id ? "up" : ""}
                  aria-pressed={sel === c.id}
                  aria-label={`${G.spec(c).name}, ${G.spec(c).tenaga} tenaga. ${G.words(c)}`}
                  onClick={() => tapCard(c)}
                >
                  <KartuMuka c={c} teks={false} off={!!G.cannotPlay(v, c)} />
                </button>
              ))}
            </div>
          </>
        ) : v.phase === "hadiah" ? (
          <Hadiah run={v} act={act} />
        ) : v.phase === "warung" ? (
          <Warung run={v} act={act} />
        ) : v.phase === "pilih" ? (
          <Pilih run={v} act={act} />
        ) : v.phase === "unggun" ? (
          <div className="tg-page">
            <div className="tg-pic lebar">
              <Icon isi="unggun" />
            </div>
            <h2>Api unggun</h2>
            <p>
              Hangat, dan tidak ada yang mendekat. Apinya cukup untuk satu hal.
            </p>
            <button
              className="tg-opt"
              disabled={!G.restHeal(v)}
              onClick={() => act((r) => G.rest(r, "tidur"))}
            >
              <b>Tidur</b>
              <span>
                {G.restHeal(v)
                  ? `Sembuh ${G.restHeal(v)} darah`
                  : "Jantung Batu tidak bisa tidur"}
              </span>
            </button>
            <button
              className="tg-opt"
              onClick={() => act((r) => G.rest(r, "asah"))}
            >
              <b>Asah satu kartu</b>
              <span>Kartunya lebih kuat sampai permainan selesai</span>
            </button>
            <button className="link" onClick={() => act(G.leave)}>
              Nanti saja
            </button>
          </div>
        ) : v.phase === "acara" && v.acara ? (
          <div className="tg-page">
            <div className="tg-pic lebar">
              <Icon acara={v.acara} />
            </div>
            <h2>{G.ACARA[v.acara].title}</h2>
            <p>{G.ACARA[v.acara].text}</p>
            {G.ACARA[v.acara].opsi.map((o, i) => (
              <button
                key={o.label}
                className="tg-opt"
                disabled={!(o.can?.(v) ?? true)}
                onClick={() => act((r) => G.answer(r, i))}
              >
                <b>{o.label}</b>
                <span>{o.hint}</span>
              </button>
            ))}
          </div>
        ) : (
          <Peta run={v} act={act} name={WILAYAH[wil].name} />
        )}
      </div>

      {sheet === "dek" && (
        <Modal label="Dek" className="tg-sheet" onClose={() => setSheet(null)}>
          <h2>Dekmu, {v.deck.length} kartu</h2>
          <div className="tg-grid">
            {urut(v.deck).map((c) => (
              <KartuMuka key={c.id} c={c} />
            ))}
          </div>
          <button className="btn" onClick={() => setSheet(null)}>
            Tutup
          </button>
        </Modal>
      )}
      {sheet === "jimat" && (
        <Modal
          label="Jimat"
          className="tg-sheet"
          onClose={() => setSheet(null)}
        >
          <h2>Jimat</h2>
          <ul className="tg-rows">
            {v.jimat.map((k) => (
              <li key={k}>
                <Icon jimat={k} />
                <p>
                  <b>{JIMAT[k].name}</b>
                  <br />
                  {JIMAT[k].about}.
                </p>
              </li>
            ))}
          </ul>
          <button className="btn" onClick={() => setSheet(null)}>
            Tutup
          </button>
        </Modal>
      )}
      {pot !== null &&
        v.ramuan[pot] &&
        (() => {
          const p = RAMUAN[v.ramuan[pot]],
            no = p.fight && !fighting;
          return (
            <Modal label={p.name} className="ask" onClose={() => setPot(null)}>
              <div className="tg-row">
                <div className="tg-pic">
                  <Icon ramuan={v.ramuan[pot]} />
                </div>
                <h2>{p.name}</h2>
              </div>
              <p>
                {p.about}.{no ? " Diminum saat bertarung." : ""}
              </p>
              <div className="choices">
                <button
                  className="btn"
                  onClick={() => {
                    void act((r) => {
                      r.ramuan.splice(pot, 1);
                    });
                    setPot(null);
                  }}
                >
                  Buang
                </button>
                <button
                  className="btn primary"
                  disabled={no}
                  onClick={() => {
                    sound("splash");
                    void act((r) => G.drink(r, pot));
                    setPot(null);
                  }}
                >
                  Minum
                </button>
              </div>
            </Modal>
          );
        })()}
      {end && (
        <Result
          party={end.won}
          record={end.record && !end.won}
          title={
            end.won
              ? "Dasar gua sudah kamu taklukkan!"
              : "Guanya menang kali ini"
          }
          text={
            end.won
              ? run.dalam < KEDALAMAN.length - 1
                ? `Kedalaman berikutnya terbuka: ${KEDALAMAN[run.dalam + 1].name}.`
                : "Tidak ada yang lebih dalam dari ini."
              : `Kamu tumbang di lantai ${run.lantai} karena ${run.dibunuh}.`
          }
          nums={[
            { label: "Lantai", value: run.lantai },
            { label: "Musuh tumbang", value: run.tumbang },
            { label: "Kartu di dek", value: run.deck.length },
          ]}
          again={end.won ? "Turun lagi" : "Coba lagi"}
          onAgain={fresh}
        />
      )}
    </Frame>
  );
}
const TIPE = ["serang", "siasat", "kekuatan", "sial"];
const urut = (d: G.Card[]) =>
  [...d].sort(
    (a, b) =>
      TIPE.indexOf(CARDS[a.k].tipe) - TIPE.indexOf(CARDS[b.k].tipe) ||
      CARDS[a.k].name.localeCompare(CARDS[b.k].name),
  );
type Act = (fn: (r: G.Run) => G.Ev[] | void) => Promise<boolean>;

function Mulai({ onStart }: { onStart: (t: TokohId, d: number) => void }) {
  const open = load<number>(ID, "dalam", (x) => typeof x === "number") ?? 0,
    st = stats(ID);
  const [t, setT] = useState<TokohId>("tambang"),
    [d, setD] = useState(open);
  return (
    <div className="tg w0 tg-start">
      <h2>Siapa yang turun?</h2>
      <div className="tg-who" role="group" aria-label="Tokoh">
        {(Object.keys(TOKOH) as TokohId[]).map((k) => (
          <button key={k} aria-pressed={t === k} onClick={() => setT(k)}>
            <Hero k={k} />
            <span>
              <b>{TOKOH[k].name}</b>
              <small>{TOKOH[k].hp} darah</small>
              {TOKOH[k].about}
            </span>
          </button>
        ))}
      </div>
      <h2>Kedalaman</h2>
      <div className="tg-deep" role="group" aria-label="Kedalaman">
        {KEDALAMAN.map((x, i) => (
          <button
            key={x.name}
            aria-pressed={d === i}
            disabled={i > open}
            aria-label={x.name}
            onClick={() => setD(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p>
        <b>{KEDALAMAN[d].name}.</b> {KEDALAMAN[d].about}
        {d > 1 ? " Ditambah semua aturan sebelumnya." : ""}
        {open < KEDALAMAN.length - 1
          ? " Menang untuk membuka yang berikutnya."
          : ""}
      </p>
      {st.plays > 0 && (
        <p>
          {st.plays} kali turun, {st.wins} kali menang.
        </p>
      )}
      <button className="btn primary" onClick={() => onStart(t, d)}>
        Nyalakan obor
      </button>
    </div>
  );
}

function Peta({ run, act, name }: { run: G.Run; act: Act; name: string }) {
  const NAME: Partial<Record<G.Isi, string>> = {
    lawan: "musuh",
    besar: "penjaga besar",
    harta: "harta",
    acara: "kejadian",
    warung: "warung",
    unggun: "api unggun",
    tangga: "tangga",
    minyak: "kaleng minyak",
    koin: "koin",
    kosong: "kosong",
  };
  const dark = run.minyak <= 0;
  return (
    <div className="tg-map">
      <p className="tg-floor">
        <b>
          Lantai {run.lantai} dari {LANTAI}
        </b>
        <span>{name}</span>
      </p>
      <div className="tg-tiles">
        {run.peta.map((p, i) => {
          const can = G.canStep(run, i),
            here = run.di === i,
            back = p.buka && p.isi === "warung" && !here;
          const show =
            p.lihat &&
            p.isi !== "kosong" &&
            p.isi !== "mulai" &&
            p.isi !== "dinding" &&
            (!p.buka || p.isi === "warung" || p.isi === "tangga");
          return (
            <button
              key={i}
              className={`tg-tile${p.buka ? " open" : ""}${p.lihat ? " seen" : ""}${p.isi === "dinding" && p.lihat ? " wall" : ""}${can ? " can" : ""}${here ? " here" : ""} v${(i * 7) % 4}`}
              disabled={!can && !back && !(here && p.isi === "warung")}
              aria-label={`${here ? "Kamu di sini, " : ""}${p.lihat ? (NAME[p.isi] ?? p.isi) : "gelap"}${can ? ", bisa dilangkahi" : ""}`}
              onClick={() => {
                sound("step");
                void act((r) => (can ? G.step(r, i) : G.revisit(r, i)));
              }}
            >
              {show && (
                <Icon
                  isi={
                    p.isi === "tangga" && run.lantai % 2 === 0
                      ? "rajagua"
                      : p.isi
                  }
                />
              )}
              {here && <Hero k={run.tokoh} />}
              {!p.lihat && can && <span>?</span>}
            </button>
          );
        })}
      </div>
      <p className="tg-story" role="status">
        {run.cerita ||
          (dark
            ? `Obormu mati. Tiap petak baru melukaimu ${G.gelapnya(run)}.`
            : run.langkah === 0
              ? "Ketuk petak yang menyala untuk melangkah."
              : run.minyak < 4
                ? "Obormu hampir habis. Cari tangganya."
                : "")}
      </p>
    </div>
  );
}

function Hadiah({ run, act }: { run: G.Run; act: Act }) {
  const pick = run.hadiah.findIndex(
      (h) => (h.t === "kartu" || h.t === "pilihjimat") && !h.got,
    ),
    [see, setSee] = useState<number | null>(null);
  const ready = run.peta[run.di]?.isi === "tangga";
  return (
    <div className="tg-page top">
      <h2>{ready ? "Tangganya terbuka" : "Hadiah"}</h2>
      {run.cerita && <p>{run.cerita}</p>}
      {run.hadiah.map((h, i) => {
        if (h.t === "kartu")
          return h.got ? null : (
            <section key={i}>
              <h3>Pilih satu kartu, atau lewati</h3>
              <div className={`tg-offer n${h.k.length}`}>
                {h.k.map((c) => (
                  <button
                    key={c.id}
                    className={see === c.id ? "on" : ""}
                    aria-pressed={see === c.id}
                    onClick={() => setSee(c.id)}
                  >
                    <KartuMuka c={c} />
                  </button>
                ))}
              </div>
              {h.k.some((c) => c.id === see) && (
                <button
                  className="btn"
                  onClick={() => {
                    sound("card");
                    void act((r) =>
                      G.take(
                        r,
                        i,
                        h.k.findIndex((c) => c.id === see),
                      ),
                    );
                  }}
                >
                  Ambil {G.spec(h.k.find((c) => c.id === see)!).name}
                </button>
              )}
            </section>
          );
        if (h.t === "pilihjimat")
          return h.got ? null : (
            <section key={i}>
              <h3>Pilih satu jimat raja</h3>
              {h.k.map((k, j) => (
                <button
                  key={k}
                  className="tg-opt pic"
                  onClick={() => {
                    sound("coin");
                    void act((r) => G.take(r, i, j));
                  }}
                >
                  <Icon jimat={k} />
                  <b>{JIMAT[k].name}</b>
                  <span>{JIMAT[k].about}</span>
                </button>
              ))}
            </section>
          );
        const [icon, name, about] =
          h.t === "koin"
            ? [<Icon isi="koin" />, `${h.n} koin`, ""]
            : h.t === "minyak"
              ? [<Icon isi="minyak" />, `${h.n} minyak`, ""]
              : h.t === "jimat"
                ? [<Icon jimat={h.k} />, JIMAT[h.k].name, JIMAT[h.k].about]
                : [<Icon ramuan={h.k} />, RAMUAN[h.k].name, RAMUAN[h.k].about];
        return (
          <button
            key={i}
            className="tg-opt pic"
            disabled={h.got}
            onClick={() => {
              sound("coin");
              void act((r) => G.take(r, i));
            }}
          >
            {icon}
            <b>{name}</b>
            <span>
              {h.got ? "Sudah diambil" : about || "Ketuk untuk mengambil"}
            </span>
          </button>
        );
      })}
      <button
        className="btn primary"
        onClick={() => {
          sound("flip");
          void act((r) => {
            r.hadiah.forEach((h, i) => {
              if (h.t === "koin" && !h.got) G.take(r, i);
            });
            G.leave(r);
          });
        }}
      >
        {ready
          ? `Turun ke lantai ${run.lantai + 1}`
          : pick >= 0
            ? "Lewati dan lanjut"
            : "Lanjut"}
      </button>
    </div>
  );
}

function Warung({ run, act }: { run: G.Run; act: Act }) {
  const [see, setSee] = useState<number | null>(null);
  const chosen = see === null ? null : run.warung[see];
  const deal = (w: G.Barang, i: number) => {
    const no = G.cannotBuy(run, w);
    if (no) return oops(no);
    sound("coin");
    void act((r) => G.buy(r, i));
  };
  const cards = run.warung
      .map((w, i) => ({ w, i }))
      .filter((x) => x.w.t === "kartu"),
    rest = run.warung
      .map((w, i) => ({ w, i }))
      .filter((x) => x.w.t !== "kartu");
  return (
    <div className="tg-page top">
      <h2>Warung bawah tanah</h2>
      <p>Buka 24 jam. Mataharinya memang tidak pernah kelihatan.</p>
      <div className="tg-offer n3">
        {cards.map(
          ({ w, i }) =>
            w.t === "kartu" && (
              <button
                key={i}
                className={`${w.sold ? "sold" : ""}${see === i ? " on" : ""}`}
                aria-disabled={w.sold}
                onClick={() => setSee(i)}
              >
                <KartuMuka c={w.k} />
                <em className={run.koin < w.harga ? "poor" : ""}>
                  {w.sold ? "Terjual" : `${w.harga} koin`}
                </em>
              </button>
            ),
        )}
      </div>
      {chosen?.t === "kartu" && !chosen.sold && (
        <button className="btn" onClick={() => deal(chosen, see!)}>
          Beli {G.spec(chosen.k).name}, {chosen.harga} koin
        </button>
      )}
      {rest.map(({ w, i }) => {
        const [icon, name, about] =
          w.t === "jimat"
            ? [<Icon jimat={w.k} />, JIMAT[w.k].name, JIMAT[w.k].about]
            : w.t === "ramuan"
              ? [<Icon ramuan={w.k} />, RAMUAN[w.k].name, RAMUAN[w.k].about]
              : w.t === "minyak"
                ? [<Icon isi="minyak" />, "Seliter minyak", "+5 minyak"]
                : [
                    <Icon kartu="lumpur" />,
                    "Buang kartu",
                    "Hapus satu kartu dari dekmu",
                  ];
        return (
          <button
            key={i}
            className="tg-opt pic"
            aria-disabled={!!G.cannotBuy(run, w)}
            onClick={() => deal(w, i)}
          >
            {icon}
            <b>{name}</b>
            <span>{about}</span>
            <em>{w.sold ? "Terjual" : angka(w.harga)}</em>
          </button>
        );
      })}
      <button className="btn primary" onClick={() => act(G.leave)}>
        Pergi
      </button>
    </div>
  );
}

function Pilih({ run, act }: { run: G.Run; act: Act }) {
  const [see, setSee] = useState<number | null>(null),
    up = run.pilih === "asah",
    c = run.deck.find((x) => x.id === see);
  const back = ["warung", "unggun"].includes(run.peta[run.di].isi);
  return (
    <div className="tg-page top">
      <h2>
        {up
          ? "Asah kartu yang mana?"
          : run.pilih === "buang"
            ? "Buang kartu yang mana?"
            : "Salin kartu yang mana?"}
      </h2>
      <div className="tg-grid">
        {urut(run.deck)
          .filter((x) => !up || G.canPlus(x))
          .map((x) => (
            <button
              key={x.id}
              className={see === x.id ? "on" : ""}
              aria-pressed={see === x.id}
              onClick={() => setSee(x.id)}
            >
              <KartuMuka c={x} />
            </button>
          ))}
      </div>
      <div className="tg-foot">
        {c && up && (
          <p>
            <b>{G.spec(c).name}+</b>{" "}
            {G.spec({ ...c, plus: true }).tenaga !== G.spec(c).tenaga
              ? `Tenaganya turun jadi ${G.spec({ ...c, plus: true }).tenaga}. `
              : ""}
            {G.words({ ...c, plus: true })}
          </p>
        )}
        <div className="choices">
          {back && (
            <button className="btn" onClick={() => act(G.unchoose)}>
              Batal
            </button>
          )}
          <button
            className="btn primary"
            disabled={!c}
            onClick={() => {
              sound("build");
              void act((r) => G.choose(r, c!.id));
            }}
          >
            {up ? "Asah" : run.pilih === "buang" ? "Buang" : "Salin"}
          </button>
        </div>
      </div>
    </div>
  );
}
