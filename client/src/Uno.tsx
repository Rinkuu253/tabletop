// Layar Sikat. Satu susunan untuk HP dan laptop: meja oval, lawan duduk mengelilinginya, kartumu di bawah.
// Tidak ada aturan main di sini, itu urusan server. Di kode, id gamenya tetap "satu".
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type {
  Card,
  Color,
  GameEvent,
  RoomView,
  SatuMatch,
  SatuView,
  SeatView,
  Side,
} from "../../server/src/protocol";
import { HOUSE, LIMIT, rulesOf } from "../../server/src/uno-rules";
import {
  CardFace,
  cardName,
  COLOR_NAME,
  COLORS,
  DARK,
  Glyph,
  Shape,
} from "./cards";
import { Modal } from "./Modal";
import { act, oops } from "./net";
import {
  around,
  calm,
  clamp,
  Frame,
  Hand,
  nameIn,
  presence,
  thick,
  tilt,
  Timer,
  TopBar,
  useLanding,
  useNewEvents,
  useViewport,
} from "./parts";
import "./uno.css";

interface Shared {
  view: RoomView;
  game: SatuView;
  seats: ReturnType<typeof around>;
  cardW: number;
  myTurn: boolean;
  play: (c: Card) => void;
  draw: () => void;
}

function say(e: GameEvent, view: RoomView): string {
  const who = (id: string) => nameIn(view, id),
    low = (id: string) => (id === view.you ? "kamu" : who(id));
  switch (e.t) {
    case "start":
      return "Ronde dimulai";
    case "play":
      return `${who(e.p)} main ${cardName(e.card)}${e.card.color ? "" : `, pilih ${COLOR_NAME[e.color]}`}`;
    case "draw":
      if (e.why === "mesin")
        return e.n
          ? `Mesin mengeluarkan ${e.n} kartu untuk ${low(e.p)}`
          : `Mesin kosong, ${low(e.p)} selamat`;
      return e.why === "hukuman"
        ? `${who(e.p)} kena ${e.n} kartu`
        : `${who(e.p)} ambil ${e.n > 1 ? `${e.n} kartu` : "kartu"}`;
    case "pass":
      return `${who(e.p)} lewat`;
    case "skip":
      return `${who(e.p)} dilewati`;
    case "bounce":
      return `${who(e.p)} memantulkan +${e.n}`;
    case "call":
      return `${who(e.p)}: SIKAT!`;
    case "catch":
      return `${who(e.p)} menangkap ${low(e.victim)}`;
    case "dare":
      return e.ok
        ? `${who(e.p)} benar, ${low(e.q)} masih punya warnanya`
        : `${who(e.p)} salah tuduh ${low(e.q)}`;
    case "swap":
      return `${who(e.p)} tukar tangan dengan ${low(e.q)}`;
    case "flip":
      return e.dark
        ? `${who(e.p)} membalik semuanya ke sisi gelap`
        : `${who(e.p)} membalik semuanya ke sisi terang`;
    case "shift":
      return "Semua tangan bergeser";
    case "jump":
      return `${who(e.p)} menyerobot!`;
    case "purge":
      return `${who(e.p)} buang ${e.n} kartu ${COLOR_NAME[e.color]} sekaligus`;
    case "out":
      return `${who(e.p)} tersingkir dengan ${e.n} kartu`;
    case "points":
      return `${who(e.p)} dapat ${e.n} poin`;
    case "win":
      return `${who(e.p)} menang`;
    default:
      return "";
  }
}

/** Letak kursi lawan di sekeliling meja dalam persen, searah jarum jam mulai dari sebelah kirimu */
const TALL: Record<number, [number, number][]> = {
  1: [[50, 9]],
  2: [
    [15, 30],
    [85, 30],
  ],
  3: [
    [15, 48],
    [50, 9],
    [85, 48],
  ],
  4: [
    [15, 52],
    [24, 14],
    [76, 14],
    [85, 52],
  ],
  5: [
    [15, 54],
    [15, 27],
    [50, 9],
    [85, 27],
    [85, 54],
  ],
};
const WIDE: Record<number, [number, number][]> = {
  1: [[50, 12]],
  2: [
    [14, 40],
    [86, 40],
  ],
  3: [
    [11, 48],
    [50, 12],
    [89, 48],
  ],
  4: [
    [10, 58],
    [28, 15],
    [72, 15],
    [90, 58],
  ],
  5: [
    [10, 64],
    [21, 21],
    [50, 12],
    [79, 21],
    [90, 64],
  ],
};

export function Uno({ view, game }: { view: RoomView; game: SatuView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(70, Math.min(w * 0.235, h * 0.125), 112)
    : clamp(52, Math.min(h * 0.15, w * 0.1), 128);
  /** Kartu yang masih butuh pilihan: warna untuk kartu bebas, lawan untuk kartu 7 */
  const [asking, setAsking] = useState<Card | null>(null);
  const [rules, setRules] = useState(false);
  /** Pemain yang sisi belakang kartunya sedang dilihat */
  const [peek, setPeek] = useState<string | null>(null);
  const dark = !!game.flip?.dark;
  const seats = around(view),
    foes = seats.others.filter((s) => !game.out.includes(s.id));
  const myTurn = game.turn === view.you && !game.winner;
  const can = (c: Card) =>
    game.playable.includes(c.id) || game.jump.includes(c.id);
  useEffect(() => {
    if (asking && !can(asking)) setAsking(null);
  }, [game]);
  useNewEvents(view, (e) => effect(e, view.you));

  const swaps = rulesOf(game.mode).swap && game.hand.length > 1;
  const shared: Shared = {
    view,
    game,
    seats,
    cardW,
    myTurn,
    play: (c) => {
      if (!can(c))
        return oops(
          !myTurn
            ? "Belum giliran kamu"
            : game.dare
              ? "Ambil kartunya atau tantang dulu"
              : game.canPass
                ? "Cuma kartu yang baru diambil"
                : `${cardName(c)} belum cocok`,
        );
      if (!c.color || (c.value === "7" && swaps && foes.length > 1))
        setAsking(c);
      else act({ t: "play", cardId: c.id });
    },
    draw: () => {
      if (game.canDraw) act({ t: "draw" });
      else if (!myTurn) oops("Belum giliran kamu");
    },
  };
  const done = (more: { color?: Color; target?: string }) => {
    act({ t: "play", cardId: asking!.id, ...more });
    setAsking(null);
  };
  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="navy">
      <div className={`uno${dark ? " night" : ""}`}>
        <TopBar view={view} />
        <Arena
          {...shared}
          portrait={portrait}
          rules={() => setRules(true)}
          peek={setPeek}
        />
        <Dock {...shared} portrait={portrait} />
        {game.match?.last && !game.winner && (
          <RoundEnd view={view} match={game.match} last={game.match.last} />
        )}
      </div>
      {asking && !asking.color && (
        <Modal label="Pilih warna" onClose={() => setAsking(null)}>
          <h2>Pilih warna</h2>
          <div className="colors">
            {(dark ? DARK : COLORS).map((c) => (
              <button
                key={c}
                className={`c-${c}`}
                onClick={() => done({ color: c })}
              >
                <Shape color={c} />
                {COLOR_NAME[c]}
                <small>
                  {game.hand.filter((x) => x.color === c).length} di tanganmu
                </small>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {asking?.color && (
        <Modal label="Tukar tangan" onClose={() => setAsking(null)}>
          <h2>Tukar tangan dengan siapa?</h2>
          <div className="uno-targets">
            {foes.map((s) => (
              <button
                key={s.id}
                className="btn"
                onClick={() => done({ target: s.id })}
              >
                <b>{s.name}</b>
                <small>{s.cards} kartu</small>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {peek && game.flip && (
        <Behind
          who={nameIn(view, peek)}
          sides={game.flip.behind[peek] ?? []}
          dark={dark}
          onClose={() => setPeek(null)}
        />
      )}
      {rules && <HouseRules game={game} onClose={() => setRules(false)} />}
    </Frame>
  );
}

/** Sikat Flip: sisi belakang kartu lawan memang terlihat semua orang */
function Behind({
  who,
  sides,
  dark,
  onClose,
}: {
  who: string;
  sides: Side[];
  dark: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      label={`Sisi belakang kartu ${who}`}
      onClose={onClose}
      className="info"
    >
      <h2>Kartu {who} dari belakang</h2>
      <p className="muted">
        Ini yang akan dipegang {who} kalau semuanya dibalik ke sisi{" "}
        {dark ? "terang" : "gelap"}.
      </p>
      <div className="uno-behind">
        {sides.map((x, i) => (
          <div key={i} className="card" aria-label={cardName(x)}>
            <CardFace card={x} />
          </div>
        ))}
      </div>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

/** Jeda antar ronde: siapa dapat berapa, dan seberapa dekat ke targetnya */
function RoundEnd({
  view,
  match,
  last,
}: {
  view: RoomView;
  match: SatuMatch;
  last: NonNullable<SatuMatch["last"]>;
}) {
  const ranks = [...view.seats]
    .filter((s) => s.id in match.scores)
    .sort((a, b) => match.scores[b.id] - match.scores[a.id]);
  return (
    <div className="uno-round" role="status">
      <div>
        <h2>
          {nameIn(view, last.p)} dapat {last.n} poin
        </h2>
        <p>
          Ronde {match.round} selesai. Duluan {match.goal} poin menang.
        </p>
        <ol>
          {ranks.map((s) => {
            const left = last.hands.find((h) => h.id === s.id),
              n = match.scores[s.id];
            return (
              <li key={s.id}>
                <i className={`p${view.seats.indexOf(s)}`}>
                  {s.name[0].toUpperCase()}
                </i>
                <span>
                  <b>{nameIn(view, s.id)}</b>
                  <small>
                    {left
                      ? `${left.out ? "tersingkir" : `sisa ${left.cards} kartu`}, senilai ${left.points}`
                      : "kartunya habis"}
                  </small>
                </span>
                <strong>
                  {n}
                  {s.id === last.p && <em>+{last.n}</em>}
                </strong>
                <u>
                  <s
                    className={`p${view.seats.indexOf(s)}`}
                    style={{
                      width: `${Math.min(100, (n / match.goal) * 100)}%`,
                    }}
                  />
                </u>
              </li>
            );
          })}
        </ol>
        <small>Ronde berikutnya sebentar lagi</small>
        <span className="left">
          <i style={{ animationDuration: `${last.pauseMs}ms` }} />
        </span>
      </div>
    </div>
  );
}

/** Ada yang sisa satu kartu dan belum bilang SIKAT: siapa cepat dia dapat */
function Race({ view, game }: { view: RoomView; game: SatuView }) {
  if (!game.race) return null;
  if (game.race === view.you)
    return (
      <button className="uno-race" onClick={() => act({ t: "call" })}>
        <strong>SIKAT!</strong>
        <span>Tekan sebelum ditangkap</span>
      </button>
    );
  return (
    game.canCatch && (
      <button className="uno-race catch" onClick={() => act({ t: "catch" })}>
        <strong>Tangkap!</strong>
        <span>{nameIn(view, game.race)} lupa bilang SIKAT</span>
      </button>
    )
  );
}

function HouseRules({
  game,
  onClose,
}: {
  game: SatuView;
  onClose: () => void;
}) {
  const on = rulesOf(game.mode);
  return (
    <Modal label="Aturan meja ini" onClose={onClose} className="info">
      <h2>Aturan meja ini</h2>
      <ul className="builds">
        <li>
          <b>Dasar</b>
          <span>
            Cocokkan warna atau angkanya. Sisa satu kartu, tekan SIKAT! sebelum
            ada yang menangkapmu, atau kamu dapat 2 kartu.
          </span>
        </li>
        {HOUSE.filter((h) => on[h.id]).map((h) => (
          <li key={h.id}>
            <b>{h.name}</b>
            <span>{h.about}</span>
          </li>
        ))}
        {on.mercy && (on.stacking || on.dare) && (
          <li>
            <b>+6 dan +10</b>
            <span>
              {on.stacking &&
                "Cuma bisa ditumpuk dengan kartu + bebas yang sama besar atau lebih besar. "}
              {on.dare && "Boleh ditantang seperti +4."}
            </span>
          </li>
        )}
        {game.match && (
          <li>
            <b>Sampai {game.match.goal} poin</b>
            <span>
              Pemenang ronde dapat nilai sisa kartu lawan: angka sesuai
              angkanya, kartu aksi {on.flip ? "10 sampai 30" : "20"}, kartu
              bebas {on.flip ? "40 sampai 60" : "50"}.
              {on.mercy && " Lawan yang tersingkir bernilai 100."}
            </span>
          </li>
        )}
      </ul>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

// ---------- meja ----------

function Arena(
  p: Shared & {
    portrait: boolean;
    rules: () => void;
    peek: (id: string) => void;
  },
) {
  const { view, game, seats, myTurn, draw, portrait, rules, peek } = p;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const all = view.events.filter((x) => x.e.t === "play"),
    last = all.at(-1),
    n = last?.n ?? 0;
  // Tumpukan yang sudah dibalik mulai dari awal: kartu lamanya sekarang menghadap ke bawah
  const turned = view.events.findLast((x) => x.e.t === "flip")?.n ?? 0,
    plays = all.filter((x) => x.n > turned),
    hand = turned > n ? 0 : n;
  const top = useLanding(hand, hand && last?.e.t === "play" ? last.e.p : null);
  const spots = (portrait ? TALL : WIDE)[seats.others.length];
  const name = nameIn(view, game.turn),
    next = nameIn(view, game.next);
  // Warna sebelum +4 dilempar: itulah yang dipertaruhkan saat menantang
  const before = plays.at(-2)?.e,
    asked = before?.t === "play" ? COLOR_NAME[before.color] : "";
  const gone = game.out.includes(view.you),
    foes =
      seats.others.length - game.out.filter((id) => id !== view.you).length;
  const status =
    game.winner || game.match?.last
      ? "Ronde selesai"
      : game.jump.length
        ? "Bisa serobot!"
        : !myTurn
          ? `Giliran ${name}`
          : game.hunt
            ? `Ambil sampai dapat ${COLOR_NAME[game.color]}`
            : game.dare
              ? `Kena +${game.pending} dari ${nameIn(view, game.dare)}`
              : game.pending
                ? game.playable.length
                  ? `Kena +${game.pending}. Balas atau ambil`
                  : `Kena +${game.pending}. Ambil kartunya`
                : game.canPass
                  ? "Mainkan kartu baru, atau lewat"
                  : game.playable.length
                    ? "Giliran kamu"
                    : "Tidak ada yang cocok";
  const line = view.events.findLast(
    (x) =>
      x.n > (view.events.findLast((y) => y.e.t === "start")?.n ?? 0) &&
      x.e.t !== "start" &&
      x.e.t !== "skip" &&
      x.e.t !== "opener",
  );
  return (
    <div className={`uno-arena with${seats.others.length}`} ref={box}>
      <Felt color={game.color} />
      {size.w > 0 && (
        <Flow w={size.w} h={size.h} dir={game.dir} portrait={portrait} />
      )}
      {seats.others.map((s, i) => (
        <Seat
          key={s.id}
          seat={s}
          no={view.seats.indexOf(s)}
          game={game}
          at={spots[i]}
          peek={peek}
        />
      ))}
      <div className="uno-mid">
        <div className="uno-piles">
          <button
            className={`deck${game.flip?.deck ? " faced" : " back"}${game.canDraw && !game.playable.length && !game.dare ? " hint" : ""}`}
            onClick={draw}
            style={thick(game.deck)}
            aria-disabled={!game.canDraw}
            aria-label={
              game.pending && myTurn
                ? `Ambil ${game.pending} kartu`
                : `Ambil kartu, sisa ${game.deck}`
            }
          >
            {game.flip?.deck && (
              <div className="dface">
                <CardFace card={game.flip.deck} />
              </div>
            )}
            <span className={game.pending ? "hurt" : ""}>
              {game.hunt
                ? "???"
                : game.pending
                  ? `+${game.pending}`
                  : game.deck}
            </span>
          </button>
          <div
            className="pile"
            aria-label={`Kartu teratas ${cardName(game.top)}, warna ${COLOR_NAME[game.color]}`}
          >
            {plays.slice(-4, -1).map(
              (x) =>
                x.e.t === "play" && (
                  <div
                    key={x.n}
                    className="card under"
                    style={{ rotate: `${tilt(x.n)}deg` }}
                  >
                    <CardFace card={x.e.card} as={x.e.color} />
                  </div>
                ),
            )}
            <div
              className="lay"
              style={{ rotate: `${n ? tilt(n) / 2 : 0}deg` }}
            >
              <div ref={top} className="card">
                <CardFace card={game.top} as={game.color} />
              </div>
            </div>
          </div>
        </div>
        <span
          key={`${game.color}${n}${turned}`}
          className={`uno-now c-${game.color}`}
        >
          <Shape color={game.color} />
          {COLOR_NAME[game.color]}
        </span>
        <div className="uno-say" aria-live="polite">
          <strong className={myTurn || game.jump.length ? "mine" : ""}>
            {status}
          </strong>
          <span>
            {game.dare
              ? `Curiga dia masih punya ${asked || "warna sebelumnya"}? Tantang!`
              : line
                ? say(line.e, view)
                : ""}
          </span>
          {gone && !game.winner && !game.match?.last && (
            <em>
              Kamu tersingkir.{" "}
              {game.match
                ? "Main lagi di ronde berikutnya"
                : "Tonton sampai selesai"}
            </em>
          )}
          {!game.winner &&
            !game.match?.last &&
            !myTurn &&
            game.next === view.you && <em>Habis ini kamu</em>}
          {myTurn && foes > 1 && <em>Habis kamu: {next}</em>}
        </div>
      </div>
      <Race view={view} game={game} />
      <button className="uno-rules" onClick={rules}>
        Aturan
        {game.match && (
          <small>
            Ronde {game.match.round}, sampai {game.match.goal}
          </small>
        )}
      </button>
    </div>
  );
}

/** Kain meja ikut warna aktif. Warna baru menyebar dari tumpukan kartu. */
function Felt({ color }: { color: Color }) {
  const [old, setOld] = useState(color),
    prev = useRef(color);
  useEffect(() => {
    if (prev.current === color) return;
    setOld(prev.current);
    prev.current = color;
  }, [color]);
  return (
    <div className="uno-felt">
      <i className={`f-${old}`} />
      <i key={color} className={`wash f-${color}`} />
    </div>
  );
}

/** Panah yang mengalir di pinggir meja, searah giliran */
function Flow({
  w,
  h,
  dir,
  portrait,
}: {
  w: number;
  h: number;
  dir: 1 | -1;
  portrait: boolean;
}) {
  const rx = w * (portrait ? 0.35 : 0.35),
    ry = h * (portrait ? 0.37 : 0.34),
    x = w / 2,
    y = h / 2,
    count = 10,
    still = calm();
  const sweep = dir === 1 ? 1 : 0,
    path = `M${x} ${y + ry}A${rx} ${ry} 0 1 ${sweep} ${x} ${y - ry}A${rx} ${ry} 0 1 ${sweep} ${x} ${y + ry}`;
  return (
    <svg
      className="uno-flow"
      key={`${dir}${Math.round(w)}${Math.round(h)}`}
      width={w}
      height={h}
      role="img"
      aria-label={
        dir === 1 ? "Giliran searah jarum jam" : "Giliran berlawanan jarum jam"
      }
    >
      <path d={path} />
      {Array.from({ length: count }, (_, i) => (
        <path key={i} className="tip" d="M-7 -8L5 0L-7 8">
          <animateMotion
            path={path}
            rotate="auto"
            dur={still ? "indefinite" : "14s"}
            begin={`${(-14 * i) / count}s`}
            repeatCount="indefinite"
          />
        </path>
      ))}
    </svg>
  );
}

function Seat({
  seat,
  no,
  game,
  at,
  peek,
}: {
  seat: SeatView;
  no: number;
  game: SatuView;
  at: [number, number];
  peek: (id: string) => void;
}) {
  const active = game.turn === seat.id && !game.winner,
    next =
      game.next === seat.id && !game.winner && !game.match?.last && !active,
    out = game.out.includes(seat.id);
  const note = out
      ? "Tersingkir"
      : presence(seat) || (seat.cards === 1 && seat.called ? "SIKAT!" : ""),
    sides = game.flip?.behind[seat.id],
    shown = Math.min(seat.cards, 7);
  return (
    <div
      className={`uno-seat${active ? " active" : ""}${next ? " next" : ""}${out ? " out" : ""}`}
      data-seat={seat.id}
      style={{
        left: `clamp(var(--half), ${at[0]}%, 100% - var(--half))`,
        top: `${at[1]}%`,
      }}
    >
      {sides ? (
        <button
          className="fan sides"
          aria-label={`Lihat sisi belakang kartu ${seat.name}`}
          onClick={() => peek(seat.id)}
        >
          {sides.slice(0, 9).map((x, i, xs) => (
            <i
              key={i}
              className={`${x.color ? `c-${x.color}` : "c-wild"}${x.dark ? " dk" : ""}`}
              style={{ "--a": i - (xs.length - 1) / 2 } as CSSProperties}
            >
              <Glyph value={x.value} />
            </i>
          ))}
        </button>
      ) : (
        <div className="fan" aria-hidden="true">
          {Array.from({ length: shown }, (_, i) => (
            <span
              key={i}
              className="back"
              style={{ "--a": i - (shown - 1) / 2 } as CSSProperties}
            />
          ))}
        </div>
      )}
      <div className="id">
        <i className={`p${no}`}>{seat.name[0].toUpperCase()}</i>
        <span>{seat.name}</span>
        <b
          className={seat.cards === 1 ? "last" : ""}
          aria-label={`${seat.cards} kartu`}
        >
          {seat.cards}
        </b>
        {active && <Timer game={game} />}
      </div>
      {game.match && (
        <small className="pts">{game.match.scores[seat.id]} poin</small>
      )}
      {note ? (
        <em className={note === "SIKAT!" ? "call" : ""}>{note}</em>
      ) : (
        next && <em>Berikutnya</em>
      )}
    </div>
  );
}

// ---------- bagian bawah ----------

function Dock(p: Shared & { portrait: boolean }) {
  const { view, game, seats, myTurn, draw, portrait } = p,
    me = seats.me;
  return (
    <div className="uno-dock">
      <div className={`uno-me${myTurn ? " active" : ""}`}>
        <i className={`p${view.seats.indexOf(me)}`}>
          {me.name[0].toUpperCase()}
        </i>
        <span>{me.name}</span>
        <b>{me.cards}</b>
        {game.match && <small>{game.match.scores[me.id]} poin</small>}
        {myTurn && <Timer game={game} />}
      </div>
      {portrait ? <Rack {...p} /> : <FanHand {...p} />}
      <div className="actions">
        {game.dare && (
          <button className="btn danger hot" onClick={() => act({ t: "dare" })}>
            Tantang!
          </button>
        )}
        {game.canPass ? (
          <button className="btn" onClick={() => act({ t: "pass" })}>
            Lewat
          </button>
        ) : (
          <button className="btn" disabled={!game.canDraw} onClick={draw}>
            {game.canDraw && game.hunt
              ? "Berburu"
              : game.canDraw && game.pending
                ? `Ambil ${game.pending}`
                : "Ambil"}
          </button>
        )}
        {!game.dare && (
          <button
            className={`btn shout${game.canCall ? " hot" : ""}`}
            disabled={!game.canCall}
            onClick={() => act({ t: "call" })}
          >
            SIKAT!
          </button>
        )}
      </div>
    </div>
  );
}

const ORDER = [
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "skip",
  "skipall",
  "reverse",
  "flip",
  "purge",
  "draw1",
  "draw2",
  "draw5",
  "wild",
  "wild2",
  "wild4",
  "wild6",
  "wild10",
  "hunt",
];
const rank = (c: Card) =>
  (c.color ? (c.dark ? DARK : COLORS).indexOf(c.color) : 9) * 100 +
  ORDER.indexOf(c.value);
const useSorted = (hand: Card[]) =>
  useMemo(() => [...hand].sort((a, b) => rank(a) - rank(b)), [hand]);

const fullName = (c: Card) =>
  c.back ? `${cardName(c)}, belakangnya ${cardName(c.back)}` : cardName(c);
/** Kartu dua sisi: berputar begitu sisinya berganti, dengan intipan kecil isi belakangnya. Di mode lain cuma muka biasa. */
function TwoFaced({ card, i }: { card: Card; i: number }) {
  const first = useRef(card.dark);
  if (!card.back) return <CardFace card={card} />;
  const back = card.back;
  return (
    <>
      <span
        key={String(!!card.dark)}
        className={`flipper${first.current === card.dark ? "" : " go"}`}
        style={{ "--i": i } as CSSProperties}
      >
        <CardFace card={card} />
        <span className="rear">
          <CardFace card={back} />
        </span>
      </span>
      <i
        className={`peek ${back.color ? `c-${back.color}` : "c-wild"}`}
        aria-hidden="true"
      >
        <Glyph value={back.value} />
      </i>
    </>
  );
}

/** HP: satu baris yang bisa digeser. Jarak antar kartu cukup lebar untuk jari, jadi sekali ketuk langsung main. */
function Rack({ game, seats, myTurn, play, cardW }: Shared) {
  const box = useRef<HTMLDivElement>(null),
    cards = useSorted(game.hand),
    [width, setWidth] = useState(366),
    n = cards.length;
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const step = Math.max(
    46,
    Math.min(cardW * 0.92, (width - 28 - cardW) / Math.max(1, n - 1)),
  );
  const press = useRef<{ x: number; y: number } | null>(null),
    flung = useRef(false);
  const first = cards.find(
      (c) => game.playable.includes(c.id) || game.jump.includes(c.id),
    )?.id,
    target = game.drawnId ?? first;
  // Kartu yang bisa dimainkan jangan sampai tersembunyi di luar layar
  useEffect(() => {
    if (!target) return;
    const el = box.current!.querySelector<HTMLElement>(
        `[data-card="${target}"]`,
      ),
      b = box.current!;
    if (
      el &&
      (el.offsetLeft < b.scrollLeft ||
        el.offsetLeft + cardW > b.scrollLeft + b.clientWidth)
    )
      b.scrollTo({
        left: el.offsetLeft - b.clientWidth / 2 + cardW / 2,
        behavior: calm() ? "auto" : "smooth",
      });
  }, [target, myTurn]);
  return (
    <div
      className="uno-rack"
      ref={box}
      data-seat={seats.me.id}
      role="group"
      aria-label="Kartu kamu"
    >
      <div>
        {cards.map((c, i) => {
          const ok = game.playable.includes(c.id),
            jump = game.jump.includes(c.id);
          return (
            <button
              key={c.id}
              data-card={c.id}
              className={`card${myTurn && !ok ? " dim" : ""}${ok ? " ok" : ""}${jump ? " jump" : ""}${game.drawnId === c.id ? " fresh" : ""}`}
              style={{ marginLeft: i ? step - cardW : 0 }}
              aria-label={fullName(c)}
              onPointerDown={(e) => {
                flung.current = false;
                press.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                const s = press.current;
                press.current = null;
                if (
                  s &&
                  e.clientY - s.y < -36 &&
                  Math.abs(e.clientX - s.x) < 60
                ) {
                  flung.current = true;
                  play(c);
                }
              }}
              onClick={() => {
                if (!flung.current) play(c);
                flung.current = false;
              }}
            >
              <TwoFaced card={c} i={i} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FanHand({ game, seats, myTurn, play, cardW }: Shared) {
  const [picked, setPicked] = useState<string | null>(null),
    cards = useSorted(game.hand);
  return (
    <Hand
      cards={cards}
      cardW={cardW}
      owner={seats.me.id}
      fan
      fresh={game.jump.length ? game.jump : game.drawnId}
      up={(c) => picked === c.id || game.jump.includes(c.id)}
      dim={(c) => myTurn && !game.playable.includes(c.id)}
      label={fullName}
      face={(c) => <TwoFaced card={c} i={cards.indexOf(c)} />}
      onFling={play}
      onTap={(c, touch) => {
        // Tablet dan HP miring: kartunya rapat, jadi tap pertama mengangkat dan tap kedua memainkan
        if (touch && picked !== c.id) return setPicked(c.id);
        setPicked(null);
        play(c);
      }}
    />
  );
}

// ---------- efek kartu aksi ----------

const middle = (el: Element | null) => {
  const r = el?.getBoundingClientRect();
  return r && r.width
    ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    : null;
};
const seatAt = (id: string) =>
  middle(document.querySelector(`.uno [data-seat="${id}"]`));

/** Beberapa kartu tertutup terbang dari satu titik ke titik lain */
function flyCards(
  a: { x: number; y: number } | null,
  b: { x: number; y: number } | null,
  n: number,
  big = false,
) {
  if (!a || !b) return;
  for (let i = 0; i < Math.min(n, 10); i++) {
    const el = document.createElement("span"),
      side = b.x >= a.x ? 1 : -1,
      spread = (i - (Math.min(n, 10) - 1) / 2) * (big ? 34 : 9);
    el.className = `back flying${big ? " big" : ""}`;
    el.setAttribute("aria-hidden", "true");
    document.body.append(el);
    const at = (x: number, y: number, rest: string) =>
      `translate(${x}px, ${y}px) translate(-50%, -50%) ${rest}`;
    el.animate(
      [
        { transform: at(a.x, a.y, "scale(.7)"), opacity: 1 },
        {
          transform: at(
            (a.x + b.x) / 2 + spread,
            (a.y + b.y) / 2 - 60,
            `rotateY(180deg) rotate(${side * 14}deg) scale(${big ? 1.5 : 1.05})`,
          ),
          offset: 0.5,
        },
        {
          transform: at(
            b.x + spread,
            b.y,
            `rotateY(360deg) rotate(${side * 30}deg) scale(${big ? 0.95 : 0.5})`,
          ),
          opacity: 0.85,
        },
      ],
      {
        duration: big ? 620 : 480,
        delay: i * (big ? 110 : 70),
        easing: "cubic-bezier(.3,.1,.3,1)",
        fill: "both",
      },
    ).finished.finally(() => el.remove());
  }
}
/** Tulisan atau tanda yang muncul sebentar di satu kursi */
function stamp(at: { x: number; y: number } | null, html: string, cls: string) {
  if (!at) return;
  const el = document.createElement("div");
  el.className = `uno-stamp ${cls}`;
  el.innerHTML = html;
  el.setAttribute("aria-hidden", "true");
  el.style.left = `${clamp(56, at.x, innerWidth - 56)}px`;
  el.style.top = `${at.y}px`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1250);
}
const BAN =
  '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" /><path d="M11.500 36.500l25-25" /></svg>';
const TURN =
  '<svg viewBox="0 0 100 100"><path d="M50 12a38 38 0 0 1 36 26M50 88a38 38 0 0 1-36-26" /><path class="tip" d="M92 22l-5 18-17-6zM8 78l5-18 17 6z" /></svg>';

function effect(e: GameEvent, you: string) {
  if (calm() || document.hidden) return;
  const deck = () => middle(document.querySelector(".uno .deck"));
  if (e.t === "draw" && e.n) {
    const hit = e.why === "hukuman" || e.n > 1,
      mine = e.p === you;
    flyCards(deck(), seatAt(e.p), e.n, hit && mine);
    if (!hit) return;
    stamp(seatAt(e.p), `+${e.n}`, "plus");
    if (mine)
      document
        .querySelector(".uno")
        ?.animate(
          [
            { transform: "none" },
            { transform: "translate(-7px, 3px)" },
            { transform: "translate(6px, -4px)" },
            { transform: "translate(-4px, 2px)" },
            { transform: "none" },
          ],
          { duration: 340, delay: 420 },
        );
  } else if (e.t === "flip")
    document
      .querySelector(".uno-piles")
      ?.animate(
        [
          { transform: "perspective(700px) rotateY(180deg) scale(1)" },
          { transform: "perspective(700px) rotateY(90deg) scale(1.25)" },
          { transform: "perspective(700px) rotateY(0) scale(1)" },
        ],
        { duration: 900, easing: "cubic-bezier(.3,.1,.3,1)" },
      );
  else if (e.t === "out") {
    flyCards(seatAt(e.p), deck(), 10);
    stamp(seatAt(e.p), `${e.n} kartu`, "plus");
  } else if (e.t === "purge")
    flyCards(
      seatAt(e.p),
      middle(document.querySelector(".uno-piles .pile")),
      e.n,
    );
  else if (e.t === "skip") stamp(seatAt(e.p), BAN, "ban");
  else if (e.t === "play" && e.card.value === "reverse")
    stamp(middle(document.querySelector(".uno-piles")), TURN, "turn");
  else if (e.t === "swap") {
    flyCards(seatAt(e.p), seatAt(e.q), 6);
    flyCards(seatAt(e.q), seatAt(e.p), 6);
  } else if (e.t === "shift")
    for (const [a, b] of e.moves) flyCards(seatAt(a), seatAt(b), 4);
}
