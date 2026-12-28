// Layar Duel Pendekar: susun dek dulu, lalu gelanggang (lawan di atas, dua jurus yang beradu di tengah, tanganmu di bawah).
import { useEffect, useState, type CSSProperties } from "react";
import {
  CARDS,
  cardText,
  COPIES,
  DECK,
  deckProblem,
  ENERGY_MAX,
  poolOf,
  PRESETS,
  REST,
  SCHOOLS,
  TYPE_NAME,
  type SchoolId,
} from "../../server/src/duel-cards";
import type { DuelView, RoomView } from "../../server/src/protocol";
import { Emblem, Face, TYPE_COLOR } from "./duelart";
import { DuelGuide, Triangle } from "./DuelGuide";
import { Modal } from "./Modal";
import { act } from "./net";
import {
  around,
  Frame,
  nameIn,
  presence,
  Timer,
  TopBar,
  useViewport,
} from "./parts";
import "./duel.css";

type Fighter = DuelView["players"][number];
const KEEP = "meja.dek";
/** Dek terakhir tiap perguruan diingat di HP ini */
function saved(): { school: SchoolId; decks: number[][] } {
  try {
    const x = JSON.parse(localStorage.getItem(KEEP) ?? "");
    return {
      school: SCHOOLS.some((s) => s.id === x.school) ? x.school : 0,
      decks: PRESETS.map((p, i) =>
        deckProblem(i, x.decks?.[i]) ? p : x.decks[i],
      ),
    };
  } catch {
    return { school: 0, decks: PRESETS };
  }
}

export function Duel({ view, game }: { view: RoomView; game: DuelView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480;
  const [guide, setGuide] = useState(false);
  const own = game.players.find((p) => p.id === view.you)!,
    foe = game.players.find((p) => p.id !== view.you)!;
  return (
    <Frame portrait={portrait} short={short} cardW={80}>
      <div className="dl">
        <TopBar view={view}>
          <button className="link" onClick={() => setGuide(true)}>
            Panduan
          </button>
        </TopBar>
        {game.phase === "dek" ? (
          <Build view={view} game={game} own={own} foe={foe} />
        ) : (
          <Arena view={view} game={game} own={own} foe={foe} />
        )}
      </div>
      {guide && <DuelGuide onClose={() => setGuide(false)} />}
    </Frame>
  );
}

// ---------- susun dek ----------

function Build({
  view,
  game,
  own,
  foe,
}: {
  view: RoomView;
  game: DuelView;
  own: Fighter;
  foe: Fighter;
}) {
  const [state, setState] = useState(saved);
  const { school, decks } = state,
    deck = decks[school],
    info = SCHOOLS[school];
  const save = (next: { school: SchoolId; decks: number[][] }) => {
    setState(next);
    try {
      localStorage.setItem(KEEP, JSON.stringify(next));
    } catch {
      /* penyimpanan penuh atau dimatikan */
    }
  };
  const put = (cards: number[]) =>
    save({ school, decks: decks.map((d, i) => (i === school ? cards : d)) });
  const count = (id: number) => deck.filter((x) => x === id).length;
  // Ketuk: 0 → 1 → 2 → 0. Kalau dek sudah penuh, ketukan pada kartu yang ada mengeluarkannya
  const tap = (id: number) => {
    const n = count(id);
    put(
      n < COPIES && deck.length < DECK
        ? [...deck, id]
        : deck.filter((x) => x !== id),
    );
  };
  const fill = () => {
    const out = [...deck];
    for (const id of [...PRESETS[school], ...poolOf(school).map((c) => c.id)])
      if (out.length < DECK && out.filter((x) => x === id).length < COPIES)
        out.push(id);
    put(out);
  };
  const spend = [0, 1, 2].map(
    (t) => deck.filter((id) => CARDS[id].type === t).length,
  );
  if (own.ready)
    return (
      <div className="dl-wait">
        {own.school !== null && <Emblem school={own.school} />}
        <h2>Dekmu sudah siap</h2>
        <p>Menunggu {nameIn(view, foe.id)} menyusun dek…</p>
        <Triangle />
        {!game.winner && <Timer game={game} />}
      </div>
    );
  return (
    <div className="dl-build">
      <div className="dl-schools" role="group" aria-label="Perguruan">
        {SCHOOLS.map((s) => (
          <button
            key={s.id}
            aria-pressed={s.id === school}
            style={{ "--s": s.color, "--d": s.dark } as CSSProperties}
            onClick={() => save({ school: s.id, decks })}
          >
            <Emblem school={s.id} />
            <b>{s.short}</b>
          </button>
        ))}
      </div>
      <p className="dl-passive">
        <b>{info.name}.</b> {info.passive}
      </p>
      <div className="dl-tools">
        <b className={deck.length === DECK ? "ok" : ""}>
          {deck.length}/{DECK}
        </b>
        <span>
          {spend.map((n, t) => (
            <i key={t} style={{ background: TYPE_COLOR[t] }}>
              {n} {TYPE_NAME[t]}
            </i>
          ))}
        </span>
        <button className="link" onClick={() => put([])}>
          Kosongkan
        </button>
      </div>
      <div className="dl-pool">
        {[true, false].map((mine) => (
          <section key={`${mine}`}>
            <h3>{mine ? `Jurus ${info.name}` : "Jurus umum"}</h3>
            <div className="dl-grid">
              {poolOf(school)
                .filter((c) => c.school >= 0 === mine)
                .map((c) => (
                  <button
                    key={c.id}
                    className={`dl-card${count(c.id) ? " on" : ""}`}
                    onClick={() => tap(c.id)}
                    aria-label={`${c.name}, ${TYPE_NAME[c.type]}, tenaga ${c.cost}, ${cardText(c).join(", ")}. Di dek: ${count(c.id)}`}
                  >
                    <Face id={c.id} full />
                    {count(c.id) > 0 && <u>×{count(c.id)}</u>}
                  </button>
                ))}
            </div>
          </section>
        ))}
      </div>
      <div className="dl-foot">
        {deck.length < DECK ? (
          <button className="btn" onClick={fill}>
            Isi otomatis
          </button>
        ) : (
          <button className="btn" onClick={() => put(PRESETS[school])}>
            Dek bawaan
          </button>
        )}
        <button
          className="btn go"
          disabled={deck.length !== DECK}
          onClick={() => act({ t: "deck", school, cards: deck })}
        >
          {deck.length === DECK
            ? "Siap bertarung"
            : `Kurang ${DECK - deck.length} kartu`}
        </button>
        {foe.ready && <small>{nameIn(view, foe.id)} sudah siap</small>}
        <Timer game={game} />
      </div>
    </div>
  );
}

// ---------- gelanggang ----------

function Bar({
  view,
  p,
  mine,
  onClick,
}: {
  view: RoomView;
  p: Fighter;
  mine: boolean;
  onClick: () => void;
}) {
  const seat = view.seats.find((s) => s.id === p.id),
    note = presence(seat),
    s = SCHOOLS[p.school ?? 0],
    hit = p.hp * 2 <= p.max;
  return (
    <button
      className={`dl-bar${mine ? " mine" : ""}`}
      data-seat={p.id}
      onClick={onClick}
      aria-label={`${nameIn(view, p.id)}, ${s.name}, nyawa ${p.hp} dari ${p.max}, tenaga ${p.energy}, ${p.hand} kartu. Lihat jurus yang sudah keluar`}
    >
      <Emblem school={s.id} />
      <span className="mid">
        <span className="who">
          <b>{nameIn(view, p.id)}</b>
          <small>
            {s.short}
            {note && `, ${note}`}
          </small>
          {p.poison > 0 && <i className="poison">Racun {p.poison}</i>}
          {p.focus > 0 && <i className="focus">Serang +{p.focus}</i>}
          {p.school === 0 && p.chain && <i className="focus">Beruntun</i>}
        </span>
        <span className={`hp${hit ? " low" : ""}`}>
          <i style={{ width: `${(Math.max(0, p.hp) / p.max) * 100}%` }} />
          <b>{Math.max(0, p.hp)}</b>
        </span>
        <span className="ten" aria-hidden="true">
          {Array.from({ length: ENERGY_MAX }, (_, i) => (
            <i key={i} className={i < p.energy ? "on" : ""} />
          ))}
          <small>
            {p.energy} tenaga{!mine && `, ${p.hand} kartu`}
          </small>
        </span>
      </span>
    </button>
  );
}

function Arena({
  view,
  game,
  own,
  foe,
}: {
  view: RoomView;
  game: DuelView;
  own: Fighter;
  foe: Fighter;
}) {
  const [sel, setSel] = useState<number | null>(null),
    [look, setLook] = useState<string | null>(null);
  useEffect(() => {
    setSel(null);
  }, [game.round]);
  const mine = game.pick === null && !game.winner,
    chosen =
      sel !== null && game.hand[sel] !== undefined
        ? CARDS[game.hand[sel]]
        : null;
  const person = look ? game.players.find((p) => p.id === look)! : null;
  /** Sudah memilih, menunggu lawan: perlihatkan pilihanmu; selain itu hasil babak terakhir */
  const waiting = game.pick !== null && !game.winner;
  const side = (p: Fighter) => game.last?.sides.find((x) => x.id === p.id);
  return (
    <>
      <Bar view={view} p={foe} mine={false} onClick={() => setLook(foe.id)} />
      <section className="dl-ring" aria-live="polite">
        <h2>
          {waiting
            ? `Babak ${game.round}`
            : game.last
              ? `Hasil babak ${game.last.round}`
              : "Babak 1"}
        </h2>
        <div className="dl-clash" key={waiting ? "w" : (game.last?.round ?? 0)}>
          {[own, foe].map((p) => {
            const s = side(p);
            return (
              <div key={p.id} className="dl-slot">
                <small>{nameIn(view, p.id)}</small>
                {waiting ? (
                  p === own ? (
                    <Shown id={game.pick!} />
                  ) : (
                    <span className="dl-back">
                      {foe.ready ? "Siap" : "Memilih…"}
                    </span>
                  )
                ) : s ? (
                  <>
                    <Shown id={s.card} off={!s.worked} />
                    <Result s={s} />
                  </>
                ) : (
                  <span className="dl-back">?</span>
                )}
              </div>
            );
          })}
        </div>
        <Triangle />
      </section>
      <Bar view={view} p={own} mine onClick={() => setLook(own.id)} />
      <div className="dl-hand" role="group" aria-label="Kartu di tanganmu">
        {game.hand.map((id, i) => (
          <button
            key={`${i}-${id}`}
            className={`dl-card${sel === i ? " on" : ""}${CARDS[id].cost > own.energy ? " no" : ""}`}
            aria-pressed={sel === i}
            aria-label={`${CARDS[id].name}, ${TYPE_NAME[CARDS[id].type]}, tenaga ${CARDS[id].cost}`}
            onClick={() => setSel(sel === i ? null : i)}
          >
            <Face id={id} />
          </button>
        ))}
      </div>
      <div className="dl-act">
        <p>
          {chosen ? (
            <>
              <b style={{ color: "#ffd23f" }}>
                {chosen.name} ({TYPE_NAME[chosen.type]}, {chosen.cost} tenaga)
              </b>
              {cardText(chosen).join(". ")}.
            </>
          ) : game.winner ? (
            <b>
              {game.winner === "draw"
                ? "Seri!"
                : `${nameIn(view, game.winner)} menang!`}
            </b>
          ) : waiting ? (
            <b>Jurusmu terkunci. Menunggu lawan…</b>
          ) : (
            <>
              <b>Pilih jurusmu</b>Ketuk kartu, atau tarik napas untuk
              mengumpulkan tenaga.
            </>
          )}
        </p>
        <span className="dl-do">
          {chosen && (
            <button
              className="btn go"
              disabled={!mine || chosen.cost > own.energy}
              onClick={() => {
                act({ t: "play", card: chosen.id });
                setSel(null);
              }}
            >
              {chosen.cost > own.energy ? "Tenaga kurang" : "Mainkan"}
            </button>
          )}
          <button
            className="btn"
            disabled={!mine}
            onClick={() => {
              act({ t: "rest" });
              setSel(null);
            }}
          >
            Tarik napas <small>+{REST + (own.school === 3 ? 1 : 0)}</small>
          </button>
        </span>
        {mine && <Timer game={game} />}
      </div>
      {person && (
        <Person
          view={view}
          game={game}
          p={person}
          onClose={() => setLook(null)}
        />
      )}
    </>
  );
}
function Shown({ id, off = false }: { id: number; off?: boolean }) {
  if (id < 0) return <span className="dl-back rest">Tarik napas</span>;
  return (
    <span className={`dl-card dl-big${off ? " off" : ""}`}>
      <Face id={id} full />
      {off && <u>{CARDS[id].type === 2 ? "Terpotong" : "Meleset"}</u>}
    </span>
  );
}
function Result({ s }: { s: NonNullable<DuelView["last"]>["sides"][number] }) {
  return (
    <span className="dl-result">
      {s.hurt > 0 && <b className="hurt">−{s.hurt}</b>}
      {s.poisonHurt > 0 && <b className="poison">−{s.poisonHurt} racun</b>}
      {s.heal > 0 && <b className="heal">+{s.heal}</b>}
      {s.blocked > 0 && <b className="block">tahan {s.blocked}</b>}
      {s.discard > 0 && <b className="poison">buang {s.discard}</b>}
    </span>
  );
}
function Person({
  view,
  game,
  p,
  onClose,
}: {
  view: RoomView;
  game: DuelView;
  p: Fighter;
  onClose: () => void;
}) {
  const s = SCHOOLS[p.school ?? 0],
    me = p.id === view.you;
  const list = (ids: number[], empty: string) =>
    ids.length ? (
      <div className="dl-grid">
        {[...new Set(ids)]
          .sort((a, b) => CARDS[a].cost - CARDS[b].cost)
          .map((id) => {
            const n = ids.filter((x) => x === id).length;
            return (
              <span key={id} className="dl-card">
                <Face id={id} full />
                {n > 1 && <u>×{n}</u>}
              </span>
            );
          })}
      </div>
    ) : (
      <p className="muted">{empty}</p>
    );
  return (
    <Modal
      label={`Jurus ${nameIn(view, p.id)}`}
      onClose={onClose}
      className="info dl-person"
    >
      <h2>
        {nameIn(view, p.id)}, {s.name}
      </h2>
      <p>{s.passive}</p>
      <h3>Sudah dikeluarkan</h3>
      {list(p.used, "Belum ada.")}
      {me && (
        <>
          <h3>Masih di dekmu, {game.deck.length}</h3>
          {list(game.deck, "Habis. Yang sudah keluar akan dikocok lagi.")}
        </>
      )}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
