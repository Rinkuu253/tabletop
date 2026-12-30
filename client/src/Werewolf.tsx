import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { RoomView, WerewolfView } from "../../server/src/protocol";
import { ROLES, type Role } from "../../server/src/werewolf-data";
import { Chat, useSeconds, useShown, type Line } from "./Chat";
import { Modal } from "./Modal";
import { act } from "./net";
import { away, Frame, nameIn, TopBar, useViewport } from "./parts";
import { Fire, Grave, RoleArt, Village, Villager } from "./wolfart";
import { WerewolfGuide } from "./WerewolfGuide";
import "./werewolf.css";

const SKY: Record<WerewolfView["phase"], string> = {
  role: "dusk",
  night: "night",
  dawn: "dawn",
  hunt: "dawn",
  shot: "dawn",
  talk: "day",
  vote: "dusk",
  verdict: "dusk",
};
const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function title(game: WerewolfView): string {
  switch (game.phase) {
    case "role":
      return "Lihat peranmu";
    case "night":
      return `Malam ke-${game.day}`;
    case "dawn":
      return "Pagi datang";
    case "hunt":
    case "shot":
      return "Panah terakhir";
    case "talk":
      return `Siang ke-${game.day}`;
    case "vote":
      return "Siapa yang diusir?";
    case "verdict":
      return "Hasil suara";
  }
}

/** Kartu peran besar, dilihat di awal dan bisa dibuka lagi kapan saja */
function RoleCard({
  view,
  game,
  onClose,
  first,
}: {
  view: RoomView;
  game: WerewolfView;
  onClose: () => void;
  first: boolean;
}) {
  const mates = game.players
    .filter((p) => p.role === "serigala" && p.id !== view.you)
    .map((p) => nameIn(view, p.id));
  return (
    <Modal label="Peranmu" className="ww-card" onClose={onClose}>
      <RoleArt role={game.role} />
      <div>
        <small>{first ? "Jangan sampai dilihat orang lain" : "Peranmu"}</small>
        <h2>{ROLES[game.role].name}</h2>
        <p>{ROLES[game.role].about}</p>
        {game.role === "serigala" && (
          <p>
            <b>
              {mates.length
                ? `Serigala lain: ${mates.join(", ")}.`
                : "Kamu satu-satunya serigala."}
            </b>
          </p>
        )}
        <button className="btn primary" onClick={onClose}>
          {first ? "Aku sudah paham" : "Tutup"}
        </button>
      </div>
    </Modal>
  );
}

function Person({
  view,
  game,
  id,
  x,
  y,
  chosen,
  onPick,
}: {
  view: RoomView;
  game: WerewolfView;
  id: string;
  x: number;
  y: number;
  chosen: boolean;
  onPick: () => void;
}) {
  const p = game.players.find((q) => q.id === id)!,
    i = view.seats.findIndex((s) => s.id === id),
    seat = view.seats[i];
  const can = game.targets.includes(id),
    seen = game.seen.find((s) => s.id === id);
  const from =
    game.phase === "talk"
      ? game.players.filter((q) => q.point === id).map((q) => q.id)
      : game.phase === "verdict"
        ? game.ballot.filter((b) => b.to === id).map((b) => b.by)
        : game.pack.filter((b) => b.to === id).map((b) => b.by);
  const tag: [string, string] | null = !p.alive
    ? [ROLES[p.role!].name, "dead"]
    : p.role && id !== view.you
      ? [ROLES[p.role].name, p.role === "serigala" ? "bad" : ""]
      : seen
        ? seen.wolf
          ? ["Serigala", "bad"]
          : ["Bukan serigala", "good"]
        : null;
  const names = from.map((f) => nameIn(view, f)).join(", ");
  const body = (
    <>
      <span className="ww-face">
        {p.alive ? (
          <Villager
            seat={i}
            asleep={game.phase === "night" && id !== view.you}
          />
        ) : (
          <Grave />
        )}
        {p.alive && p.ready && (
          <i className="ww-ok" aria-label="sudah siap">
            ✓
          </i>
        )}
      </span>
      <b>
        {id === view.you ? "Kamu" : seat?.name}
        {away(seat)}
      </b>
      {tag && <small className={tag[1]}>{tag[0]}</small>}
      {from.length > 0 && (
        <span className="ww-from" title={names}>
          {from.slice(0, 6).map((f) => (
            <i
              key={f}
              style={{
                background: `var(--s${view.seats.findIndex((s) => s.id === f) % 12})`,
              }}
            />
          ))}
          <em>{from.length}</em>
        </span>
      )}
    </>
  );
  const cls = `ww-man${p.alive ? "" : " dead"}${chosen ? " chosen" : ""}${can ? " can" : ""}${game.fallen.includes(id) ? " fell" : ""}${game.pick === id ? " locked" : ""}`;
  const at = { "--x": x.toFixed(3), "--y": y.toFixed(3) } as CSSProperties;
  return (
    <li style={at} className={cls} data-seat={id}>
      {can ? (
        <button
          type="button"
          aria-pressed={chosen}
          aria-label={`${nameIn(view, id)}${tag ? `, ${tag[0]}` : ""}${names ? `, ditunjuk ${names}` : ""}`}
          onClick={onPick}
        >
          {body}
        </button>
      ) : (
        <div>{body}</div>
      )}
    </li>
  );
}

/** Tengah lingkaran: api unggun, atau kabar yang sedang diumumkan */
function Middle({ view, game }: { view: RoomView; game: WerewolfView }) {
  const news = ["dawn", "shot", "verdict"].includes(game.phase);
  const dead = game.fallen.map((id) => game.players.find((p) => p.id === id)!);
  if (!news)
    return (
      <div className="ww-tengah">
        <Fire />
      </div>
    );
  if (!dead.length)
    return (
      <div className="ww-tengah news">
        <strong>
          {game.phase === "verdict"
            ? "Tidak ada yang diusir"
            : game.phase === "shot"
              ? "Tidak ada yang dibawa"
              : "Tidak ada korban"}
        </strong>
      </div>
    );
  return (
    <div className="ww-tengah news">
      {dead.map((p) => (
        <span key={p.id}>
          <RoleArt role={p.role!} />
          <strong>{nameIn(view, p.id)}</strong>
          <small>{ROLES[p.role!].name}</small>
        </span>
      ))}
    </div>
  );
}

export function Werewolf({
  view,
  game,
}: {
  view: RoomView;
  game: WerewolfView;
}) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480,
    box = useShown();
  const [chosen, setChosen] = useState<string | null>(null);
  const [card, setCard] = useState(game.phase === "role"),
    [guide, setGuide] = useState(false),
    [claiming, setClaiming] = useState(false);
  const left = useSeconds(game.remainingMs);
  const step = `${game.phase}${game.day}`;
  useEffect(() => {
    setChosen(null);
    setClaiming(false);
    if (game.phase !== "role") setCard(false);
  }, [step]);
  const mine = game.players.find((p) => p.id === view.you)!,
    alive = mine.alive,
    target = chosen && game.targets.includes(chosen) ? chosen : null;
  const who = target
    ? nameIn(view, target).replace("Kamu", "diri sendiri")
    : "";
  const ring = view.seats.filter((s) =>
      game.players.some((p) => p.id === s.id),
    ),
    n = ring.length,
    me = Math.max(
      0,
      ring.findIndex((s) => s.id === view.you),
    );
  const typing = portrait && box.height < h - 120;
  const choosing = game.targets.length > 0 && game.phase !== "talk";
  const curse = game.role === "dukun" && game.curse;
  const pick = (id: string) => {
    act({ t: "pick", id });
    setChosen(null);
  };

  let head = "",
    buttons: ReactNode = null;
  const waiting = `${game.done} dari ${game.total} sudah memilih`;
  if (game.winner)
    head = game.winner === "warga" ? "Kampung aman" : "Serigala menang";
  else if (game.phase === "role") {
    head = mine.ready
      ? `Menunggu yang lain, ${game.done} dari ${game.total} siap`
      : `Kamu ${ROLES[game.role].name}`;
    buttons = !mine.ready && (
      <button className="btn primary" onClick={() => act({ t: "ready" })}>
        Siap main
      </button>
    );
  } else if (!alive && game.phase !== "hunt")
    head = "Kamu sudah gugur. Ngobrol di sini cuma terbaca sesama arwah.";
  else if (game.phase === "night") {
    const doing: Record<Role, string> = {
      serigala: "Mangsa",
      penerawang: "Terawang",
      penjaga: "Jaga",
      dukun: curse ? "Santet" : "Tebak",
      warga: "Tebak",
      pemburu: "Tebak",
    };
    head =
      game.pick !== null && !target
        ? `${game.pick ? `Pilihanmu ${nameIn(view, game.pick)}` : "Kamu lewat malam ini"}. ${waiting}`
        : game.role === "dukun" && !curse
          ? ROLES.warga.night
          : ROLES[game.role].night;
    buttons = (
      <>
        {curse && game.pick === null && (
          <button className="btn" onClick={() => pick("")}>
            Simpan dulu
          </button>
        )}
        {(target || game.pick === null) && (
          <button
            className="btn primary"
            disabled={!target}
            onClick={() => pick(target!)}
          >
            {target ? `${doing[game.role]} ${who}` : "Pilih orang"}
          </button>
        )}
      </>
    );
  } else if (game.phase === "vote") {
    head =
      game.pick !== null && !target
        ? `${game.pick ? `Suaramu untuk ${nameIn(view, game.pick)}` : "Kamu tidak memilih"}. ${waiting}`
        : "Suara terbanyak diusir. Imbang berarti tidak ada.";
    buttons = (
      <>
        {game.pick !== "" && (
          <button className="btn" onClick={() => pick("")}>
            Lewat
          </button>
        )}
        {(target || game.pick === null) && (
          <button
            className="btn primary"
            disabled={!target}
            onClick={() => pick(target!)}
          >
            {target ? `Usir ${who}` : "Pilih orang"}
          </button>
        )}
      </>
    );
  } else if (game.phase === "hunt") {
    head =
      game.turn === view.you
        ? "Kamu gugur. Bawa satu orang ikut pergi?"
        : `${nameIn(view, game.turn)} sedang membidik`;
    buttons = game.turn === view.you && (
      <>
        <button className="btn" onClick={() => pick("")}>
          Tidak usah
        </button>
        <button
          className="btn primary"
          disabled={!target}
          onClick={() => pick(target!)}
        >
          {target ? `Panah ${who}` : "Pilih orang"}
        </button>
      </>
    );
  } else if (game.phase === "talk") {
    const people = game.players.filter((p) => {
      const s = view.seats.find((x) => x.id === p.id);
      return p.alive && s && !s.bot && s.online;
    });
    const go = people.filter((p) => p.ready).length;
    head = target
      ? `Soal ${who}…`
      : `Ngobrol dan cari serigalanya. ${go ? `${go} dari ${people.length} mau memilih sekarang.` : "Ketuk orang yang kamu curigai."}`;
    buttons = target ? (
      <>
        <button
          className="btn"
          disabled={game.claimed}
          onClick={() => setClaiming(true)}
        >
          {game.claimed ? "Sudah mengaku" : "Ngaku penerawang"}
        </button>
        <button
          className="btn primary"
          onClick={() => {
            act({ t: "point", id: target });
            setChosen(null);
          }}
        >
          {mine.point === target ? "Batal curiga" : "Curigai"}
        </button>
      </>
    ) : (
      <button
        className={`btn${mine.ready ? "" : " primary"}`}
        aria-pressed={mine.ready}
        onClick={() => act({ t: "ready" })}
      >
        {mine.ready ? "Batal, masih mau ngobrol" : "Langsung memilih"}
      </button>
    );
  } else
    head =
      game.phase === "verdict"
        ? "Titik warna di samping kepala: siapa yang memilih siapa."
        : "Siap-siap, sebentar lagi siang.";

  const lines: Line[] = game.lines.map((l) => ({
    n: l.n,
    who: l.p ? nameIn(view, l.p) : "",
    seat: view.seats.findIndex((s) => s.id === l.p),
    text: l.text.replace(
      "{q}",
      l.q
        ? l.q === view.you
          ? l.p
            ? "kamu"
            : "Kamu"
          : nameIn(view, l.q)
        : "",
    ),
    tone: !l.p ? "mod" : l.room === "ghost" ? "arwah" : l.room,
  }));
  const closed = game.room ? "" : "Sst, malam hari. Ngobrolnya besok pagi.";
  const chat = (
    <Chat
      lines={lines}
      label="Obrolan"
      max={140}
      closed={closed}
      onSend={(text) => act({ t: "say", text })}
      placeholder={
        game.room === "wolf"
          ? "Bisik ke sesama serigala"
          : game.room === "ghost"
            ? "Obrolan arwah"
            : "Tulis pesan"
      }
    />
  );
  const role = (
    <button type="button" className="ww-role" onClick={() => setCard(true)}>
      <RoleArt role={game.role} />
      <span>
        <small>Peranmu</small>
        <b>{ROLES[game.role].name}</b>
      </span>
    </button>
  );
  const action = (
    <div className={`ww-act${choosing ? " choosing" : ""}`}>
      <p role="status">{head}</p>
      {buttons && <div>{buttons}</div>}
    </div>
  );
  const bar = (
    <TopBar view={view}>
      <button className="link" onClick={() => setGuide(true)}>
        Panduan
      </button>
    </TopBar>
  );

  return (
    <Frame portrait={portrait} short={short} cardW={60}>
      <div
        className={`ww ${SKY[game.phase]}${typing ? " typing" : ""}`}
        style={{ height: box.height, translate: `0 ${box.top}px` }}
      >
        <Village />
        {portrait && bar}
        <div className="ww-stage">
          <header>
            <h1>{title(game)}</h1>
            {!game.winner &&
              !["dawn", "shot", "verdict"].includes(game.phase) && (
                <time className={left <= 10 ? "late" : ""}>{clock(left)}</time>
              )}
          </header>
          <ul className={`ww-ring${n > 8 ? " many" : ""}`} aria-label="Pemain">
            {ring.map((s, i) => {
              const a = Math.PI * (0.5 + (2 * (i - me)) / n);
              return (
                <Person
                  key={s.id}
                  view={view}
                  game={game}
                  id={s.id}
                  x={Math.cos(a)}
                  y={Math.sin(a)}
                  chosen={target === s.id}
                  onPick={() => setChosen(target === s.id ? null : s.id)}
                />
              );
            })}
            <li className="ww-center">
              <Middle view={view} game={game} />
            </li>
          </ul>
        </div>
        <div className="ww-side">
          {!portrait && bar}
          <div className="ww-top">
            {role}
            {action}
          </div>
          {chat}
        </div>
      </div>
      {/* Kartu peran menunggu pembuka selesai; popup akan menimpanya */}
      {card && !view.opening && (
        <RoleCard
          view={view}
          game={game}
          first={game.phase === "role"}
          onClose={() => {
            setCard(false);
            if (game.phase === "role" && !mine.ready) act({ t: "ready" });
          }}
        />
      )}
      {guide && (
        <WerewolfGuide deck={game.deck} onClose={() => setGuide(false)} />
      )}
      {claiming && target && (
        <Modal
          label="Ngaku penerawang"
          className="ask"
          onClose={() => setClaiming(false)}
        >
          <h2>Ngaku penerawang</h2>
          <p>
            Umumkan hasil terawangan soal <b>{who}</b>. Siapa pun boleh mengaku,
            termasuk serigala yang berbohong. Cukup sekali sehari.
          </p>
          <div className="choices">
            {[false, true].map((wolf) => (
              <button
                key={`${wolf}`}
                className={`btn${wolf ? " danger" : ""}`}
                onClick={() => {
                  act({ t: "claim", id: target, wolf });
                  setClaiming(false);
                  setChosen(null);
                }}
              >
                {wolf ? "Dia serigala" : "Bukan serigala"}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </Frame>
  );
}

/** Halaman hasil: peran semua orang, dan apa yang sebenarnya terjadi tiap malam */
export function WolfStory({
  view,
  game,
}: {
  view: RoomView;
  game: WerewolfView;
}) {
  const name = (id: string) =>
    view.recap?.players.find((p) => p.id === id)?.name ?? nameIn(view, id);
  const days = [...new Set(game.story.map((s) => `${s.day}-${s.night}`))];
  return (
    <div className="ww-story">
      <ul>
        {game.players.map((p) => (
          <li key={p.id} className={p.alive ? "" : "dead"}>
            <RoleArt role={p.role!} />
            <b>{p.id === view.you ? "Kamu" : name(p.id)}</b>
            <small>{ROLES[p.role!].name}</small>
          </li>
        ))}
      </ul>
      <dl>
        {days.map((d) => {
          const xs = game.story.filter((s) => `${s.day}-${s.night}` === d);
          return (
            <div key={d}>
              <dt>
                {xs[0].night ? "Malam" : "Siang"} {xs[0].day}
              </dt>
              {xs.map((s, i) => (
                <dd key={i}>
                  {s.text.replace("{p}", name(s.p)).replace("{q}", name(s.q))}
                </dd>
              ))}
            </div>
          );
        })}
      </dl>
    </div>
  );
}
