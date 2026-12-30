// Kartu aksi Tuan Tanah dan gambar tingkat bangunan.
import { Fragment, useState } from "react";
import {
  ACTIONS,
  buildCost,
  effectText,
  named,
  NEWS_EVERY,
  NEWS_LAST,
  newsBuild,
  newsGood,
  newsRent,
  newsText,
  SIZE,
  LANDMARK,
  levelName,
  moodOf,
  PALAK,
  rentOf,
  THEMES,
  type ActionId,
  type Effect,
  type Theme,
  type ThemeId,
} from "../../server/src/juragan-data";
import { areaBuild, times, wade } from "../../server/src/juragan-khas";
import type { JuraganView, RoomView } from "../../server/src/protocol";
import { rentNow } from "./Khas";
import { Modal } from "./Modal";
import { Book, Box, Grid, Ic } from "./panduan";
import { act } from "./net";
import { nameIn } from "./parts";
import "./juragan.css";

const TONE: Record<ActionId, string> = {
  tolak: "#c8321e",
  gratis: "#2b8449",
  diskon: "#2b8449",
  ambil3: "#7a45a8",
  ambilmark: "#b8860b",
  kilat: "#d9731a",
  bebas: "#2359a3",
  langkah: "#2359a3",
  gusur: "#6b3f1d",
  palak: "#c8321e",
  lapor: "#33415c",
};
const ICON: Record<ActionId, string> = {
  tolak: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM5.500 5.500l13 13",
  gratis: "M4 12.500l5 5L20 6.500",
  diskon:
    "M6 18L18 6M7.500 6a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zM16.500 14.400a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z",
  ambil3: "M4 20V11l8-6 8 6v9zM9 14h6M12 11v6",
  ambilmark:
    "M12 2l3 6.500 7 .8-5.200 4.700 1.500 7L12 17.500 5.700 21l1.500-7L2 9.300l7-.8z",
  kilat: "M13 2L5 13h6l-1 9 9-12h-6z",
  bebas: "M7 11V7a5 5 0 0 1 9.500-2M5 11h14v10H5z",
  langkah: "M4 12h15M13 6l6 6-6 6",
  gusur: "M4 20h16M6 20V9l6-5 6 5v11M9 9l6 7M15 9l-6 7",
  palak: "M3 7h18v10H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z",
  lapor: "M5 21V3M5 4h13l-3 4.500 3 4.500H5",
};
const Glyph = ({ id, size = 24 }: { id: ActionId; size?: number }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={ICON[id]} />
  </svg>
);

/** Kartu besar dengan keterangannya */
export function ActionCard({ id }: { id: ActionId }) {
  const c = ACTIONS[id];
  return (
    <div
      className="acard"
      style={{ "--tone": TONE[id] } as React.CSSProperties}
    >
      <Glyph id={id} size={34} />
      <strong>{c.name}</strong>
      <p>{c.about}</p>
      <small>{c.when}</small>
    </div>
  );
}

/** Tiga rumah lalu landmark. Yang terisi = sudah dibangun, `next` = yang akan dibangun sekarang. */
export function Steps({
  level,
  next = level,
  theme,
}: {
  level: number;
  next?: number;
  theme: Theme;
}) {
  return (
    <span
      className="steps"
      role="img"
      aria-label={`Sekarang ${levelName(theme, level)}${next > level ? `, jadi ${levelName(theme, next)}` : ""}`}
    >
      {[1, 2, 3, LANDMARK].map((k) => (
        <svg
          key={k}
          viewBox="0 0 24 24"
          width={k === LANDMARK ? 26 : 20}
          className={k <= level ? "done" : k <= next ? "next" : ""}
        >
          <path
            d={
              k === LANDMARK
                ? "M4 22V11h4V7l4-6 4 6v4h4v11z"
                : "M4 21V11l8-7 8 7v10z"
            }
          />
        </svg>
      ))}
    </span>
  );
}

/** Kartu yang kamu simpan; ditekan untuk melihat dan memakainya */
export function MyCard({
  view,
  game,
  theme,
  busy,
}: {
  view: RoomView;
  game: JuraganView;
  theme: Theme;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = game.hand;
  if (!id)
    return (
      <>
        <div className="held-card none" aria-hidden="true">
          <b>?</b>
        </div>
        <p className="held-text">
          <b>Tanganmu kosong</b>
          <span>Berhenti di {theme.chance} untuk dapat kartu</span>
        </p>
      </>
    );
  const usable = game.canPlay && !busy,
    play = (more = {}) => {
      act({ t: "card", ...more });
      setOpen(false);
    };
  const foes = game.players.filter((p) => p.id !== view.you && !p.out);
  return (
    <>
      <button
        key={id}
        className={`held-card${usable ? " usable" : ""}`}
        style={{ "--tone": TONE[id] } as React.CSSProperties}
        aria-label={`Kartu aksimu: ${ACTIONS[id].name}. Buka`}
        onClick={() => setOpen(true)}
      >
        <Glyph id={id} size={34} />
        <strong>{ACTIONS[id].name}</strong>
      </button>
      <div className="held-text">
        <b>{ACTIONS[id].name}</b>
        <span>
          {ACTIONS[id].about
            .replaceAll("Landmark", theme.landmark)
            .replaceAll("landmark", theme.landmark)
            .replaceAll("rumah", theme.house)}
        </span>
        {usable ? (
          <button
            className="btn small"
            style={{ "--tone": TONE[id] } as React.CSSProperties}
            onClick={() => setOpen(true)}
          >
            Pakai kartu
          </button>
        ) : (
          <small>{ACTIONS[id].when}</small>
        )}
      </div>
      {open && (
        <Modal
          label="Kartu aksimu"
          onClose={() => setOpen(false)}
          className="info"
        >
          <ActionCard id={id} />
          {usable && id === "bebas" && (
            <button className="btn primary" onClick={() => play()}>
              Pakai sekarang
            </button>
          )}
          {usable && id === "langkah" && (
            <div className="picks six">
              {[1, 2, 3, 4, 5, 6].map((n) => {
                const at =
                  (game.players.find((p) => p.id === view.you)!.pos +
                    (game.theme === "jakarta"
                      ? wade(
                          game.khas.down,
                          game.players.find((p) => p.id === view.you)!.pos,
                          n,
                        )
                      : n)) %
                  SIZE;
                return (
                  <button
                    key={n}
                    className="btn"
                    onClick={() => play({ steps: n })}
                  >
                    <b>{n}</b>
                    <small>{theme.tiles[at]}</small>
                  </button>
                );
              })}
            </div>
          )}
          {usable && (id === "palak" || id === "lapor") && (
            <div className="picks">
              {foes.map((p) => (
                <button
                  key={p.id}
                  className="btn"
                  onClick={() => play({ target: p.id })}
                >
                  <b>{nameIn(view, p.id)}</b>
                  <small>
                    {id === "palak"
                      ? `dapat ${Math.min(PALAK, p.cash)}`
                      : `total ${p.worth}`}
                  </small>
                </button>
              ))}
            </div>
          )}
          {usable && id === "gusur" && (
            <div className="picks">
              {game.own
                .filter(
                  (o) => o.p !== view.you && o.level > 0 && o.level < LANDMARK,
                )
                .map((o) => (
                  <button
                    key={o.tile}
                    className="btn"
                    onClick={() => play({ tile: o.tile })}
                  >
                    <b>{theme.tiles[o.tile]}</b>
                    <small>{nameIn(view, o.p)}</small>
                    <Steps level={o.level} theme={theme} />
                  </button>
                ))}
            </div>
          )}
          <button className="btn" onClick={() => setOpen(false)}>
            Tutup
          </button>
        </Modal>
      )}
    </>
  );
}

/** Dapat kartu baru padahal sudah menyimpan satu */
export function SwapCard({ game }: { game: JuraganView }) {
  return (
    <Modal label="Pilih kartu" onClose={() => {}} className="info">
      <h2>Simpan yang mana?</h2>
      <p>Cuma boleh menyimpan satu kartu aksi.</p>
      <div className="two">
        <div>
          <ActionCard id={game.hand!} />
          <button
            className="btn"
            onClick={() => act({ t: "keep", fresh: false })}
          >
            Tetap ini
          </button>
        </div>
        <div>
          <ActionCard id={game.swap!} />
          <button
            className="btn primary"
            onClick={() => act({ t: "keep", fresh: true })}
          >
            Ambil baru
          </button>
        </div>
      </div>
    </Modal>
  );
}

/** Kamu diserang dan memegang kartu Tolak */
export function Defend({
  view,
  game,
  theme,
}: {
  view: RoomView;
  game: JuraganView;
  theme: Theme;
}) {
  const a = game.attack!,
    who = nameIn(view, a.by),
    tile = a.tile === null ? "" : theme.tiles[a.tile];
  const what =
    a.kind === "palak"
      ? `mau memalak ${PALAK} dari kamu`
      : a.kind === "lapor"
        ? "mau mengirim kamu ke penjara"
        : a.kind === "gusur"
          ? `mau menggusur satu ${theme.house} di ${tile}`
          : `mau mengambil alih ${tile}`;
  return (
    <Modal label="Kamu diserang" onClose={() => {}} className="info">
      <h2>
        {who} {what}
      </h2>
      <ActionCard id="tolak" />
      <div className="choices">
        <button className="btn" onClick={() => act({ t: "allow" })}>
          Biarkan
        </button>
        <button className="btn danger" onClick={() => act({ t: "block" })}>
          Tolak!
        </button>
      </div>
    </Modal>
  );
}

/** Semua lahan sewarna dengan petak itu dipegang pemilik yang sama */
export const isFull = (theme: Theme, game: JuraganView, i: number) => {
  const t = theme.board[i],
    p = game.own.find((o) => o.tile === i)?.p;
  if (t.t !== "prop" || !p) return false;
  return (
    theme.board.filter(
      (x, k) =>
        x.t === "prop" &&
        x.group === t.group &&
        game.own.find((o) => o.tile === k)?.p === p,
    ).length === theme.sizes[t.group]
  );
};

/** Efek kejadian papan yang sedang berlaku */
export const newsOf = (game: JuraganView, theme: Theme) =>
  game.news ? theme.news[game.news.i].fx : null;

/** Bonus Start: pilih satu lahan untuk dinaikkan satu tingkat */
export function PickSite({
  game,
  theme,
  onClose,
}: {
  game: JuraganView;
  theme: Theme;
  onClose: () => void;
}) {
  return (
    <Modal label="Bonus Start" onClose={onClose} className="info">
      <h2>Bonus {theme.tiles[0]}</h2>
      <p>
        Kamu berhenti pas di {theme.tiles[0]}. Pilih <b>satu</b> petakmu untuk
        naik satu tingkat.
      </p>
      <ul className="sites">
        {game.offer!.sites.map((i) => {
          const own = game.own.find((o) => o.tile === i)!,
            t = theme.board[i],
            price = "price" in t ? t.price : 0,
            full = isFull(theme, game, i);
          return (
            <li key={i}>
              <button onClick={() => act({ t: "buy", tile: i })}>
                <span className={`jr-tag g${t.t === "prop" ? t.group : 0}`}>
                  {theme.tiles[i]}
                </span>
                <Steps level={own.level} next={own.level + 1} theme={theme} />
                <small>
                  sewa {own.rent} jadi{" "}
                  {rentNow(theme, game, rentOf(price, own.level + 1, full), i) *
                    newsRent(theme, newsOf(game, theme), i)}
                </small>
                <b>
                  {times(
                    buildCost(price, own.level + 1) *
                      newsBuild(newsOf(game, theme)),
                    areaBuild(game.theme, game.round),
                  )}
                </b>
              </button>
            </li>
          );
        })}
      </ul>
      <button className="btn" onClick={onClose}>
        Nanti dulu
      </button>
    </Modal>
  );
}

/** Semua kartu dan efeknya untuk satu tema; di lobby temanya bisa diganti untuk melihat yang lain */
export function CardGuide({
  theme: first,
  only = false,
  onClose,
}: {
  theme: ThemeId;
  /** Di tengah permainan cukup tema yang sedang dipakai */ only?: boolean;
  onClose: () => void;
}) {
  const [id, setId] = useState(first),
    t = THEMES[id],
    spot = t.chance;
  const themes = !only && (
    <div className="chips" role="group" aria-label="Tema">
      {Object.values(THEMES).map((x) => (
        <label key={x.id} className={x.id === id ? "on" : ""}>
          <input
            type="radio"
            name="guide-theme"
            checked={x.id === id}
            onChange={() => setId(x.id)}
          />
          {x.name}
        </label>
      ))}
    </div>
  );
  return (
    <Book
      title={`Kartu ${only ? t.name : "Tuan Tanah"}`}
      color="#14663f"
      onClose={onClose}
      chapters={[
        {
          id: "aksi",
          name: "Aksi",
          line: "Kartu yang disimpan",
          art: <Ic n="cards" />,
          body: (
            <>
              {themes}
              <Box tint="sun">
                <p>
                  Ambil satu kartu tiap berhenti di petak <b>{spot}</b>. Papan
                  ini punya {named(t, "card").length} petak {spot},{" "}
                  {named(t, "station").length} transportasi,{" "}
                  {named(t, "util").length} utilitas, dan{" "}
                  {named(t, "tax").length} pajak.
                </p>
                <p>Kartu aksi paling banyak disimpan 1, dan isinya rahasia.</p>
              </Box>
              <Grid
                wide
                items={(Object.keys(ACTIONS) as ActionId[]).map((a) => ({
                  art: (
                    <span className="rg-glyph" style={{ background: TONE[a] }}>
                      <Glyph id={a} size={26} />
                    </span>
                  ),
                  name: ACTIONS[a].name,
                  about: (
                    <>
                      {ACTIONS[a].about
                        .replaceAll("landmark", t.landmark)
                        .replaceAll("Landmark", t.landmark)
                        .replaceAll("rumah", t.house)}
                      <br />
                      <i>
                        {ACTIONS[a].when.replaceAll("landmark", t.landmark)}
                      </i>
                    </>
                  ),
                }))}
              />
            </>
          ),
        },
        {
          id: "pasif",
          name: "Langsung",
          line: "Kartu yang langsung kena",
          art: <Ic n="bolt" />,
          body: (
            <>
              {themes}
              {t.decks.map((name, deck) => (
                <Fragment key={name}>
                  <h3>
                    {t.decks.length > 1
                      ? `Kartu ${name}`
                      : `Kartu khusus ${t.name}`}
                  </h3>
                  <Grid
                    wide
                    items={t.cards
                      .filter((c) => c.deck === deck)
                      .map((c) => ({
                        art: <Picture fx={c.fx} />,
                        name: c.text,
                        about: effectText(c.fx, t),
                      }))}
                  />
                </Fragment>
              ))}
            </>
          ),
        },
        {
          id: "kabar",
          name: "Kabar",
          line: `Kabar papan tiap ${NEWS_EVERY} putaran`,
          art: <Ic n="chat" />,
          body: (
            <>
              {themes}
              <p>
                Kena ke semua orang. Yang mengubah sewa, gaji, atau biaya bangun
                berlaku {NEWS_LAST} putaran.
              </p>
              <Grid
                wide
                items={t.news.map((c) => ({
                  art: "chat" as const,
                  name: c.text,
                  about: newsText(c.fx, t),
                }))}
              />
            </>
          ),
        },
      ]}
    />
  );
}

/** Gambar besar menurut jenis efeknya */
const PICTURE = {
  coin: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM14.800 9.200c-.6-1-1.600-1.400-2.800-1.400-1.600 0-2.800.8-2.800 2s1.200 1.700 2.800 2.100 2.800 1 2.800 2.200-1.200 2.100-2.800 2.100c-1.300 0-2.300-.5-2.900-1.500M12 6v12",
  walk: "M4 12h15M13 5.500l6.500 6.500-6.500 6.500",
  house: "M4 20V11l8-7 8 7v9zM12 9l-2 3.500 3.500 1.500-2 4",
  bars: "M4 4h16v16H4zM9 4v16M14.500 4v16",
  star: "M12 2l3 6.500 7 .8-5.200 4.700 1.500 7L12 17.500 5.700 21l1.500-7L2 9.300l7-.8z",
  cards: "M8 3h11v15H8zM8 7L4.500 8.500 8 20",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5.500l3.500 2",
};
const pictureOf = (fx: Effect): keyof typeof PICTURE =>
  "jail" in fx
    ? "bars"
    : "quake" in fx || "quakeAll" in fx || "repair" in fx || "seize" in fx
      ? "house"
      : "action" in fx || "drop" in fx
        ? "cards"
        : "boost" in fx || "again" in fx
          ? "star"
          : "skip" in fx || "freeze" in fx
            ? "clock"
            : "to" in fx ||
                "back" in fx ||
                "station" in fx ||
                "swap" in fx ||
                "vacant" in fx ||
                "scatter" in fx
              ? "walk"
              : "coin";

const Picture = ({ fx }: { fx: Effect }) => (
  <svg
    viewBox="0 0 24 24"
    width="40"
    height="40"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.800"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={PICTURE[pictureOf(fx)]} />
  </svg>
);

/** Kartu yang baru diambil, terbuka di tengah layar untuk semua orang */
export function ChanceCard({
  who,
  text,
  deck,
  theme,
  onClose,
}: {
  who: string;
  text: string;
  deck: number;
  theme: Theme;
  onClose: () => void;
}) {
  const fx: Effect = theme.cards.find((c) => c.text === text)?.fx ?? {
      action: true,
    },
    passive = theme.cards.some((c) => c.text === text);
  return (
    <div
      className="chance"
      role="dialog"
      aria-label="Kartu terbuka"
      onClick={onClose}
    >
      <div className={`chance-card ${passive ? moodOf(fx) : "secret"}`}>
        <div className={`chance-back deck${deck}`} aria-hidden="true">
          <b>{deck ? theme.mark : "?"}</b>
          <span>{theme.decks[deck]}</span>
        </div>
        <div className="chance-face">
          <small>
            {who} ambil {theme.decks[deck]}
          </small>
          <svg
            viewBox="0 0 24 24"
            width="76"
            height="76"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.800"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={PICTURE[pictureOf(fx)]} />
          </svg>
          <strong>{passive ? text : "Kartu aksi!"}</strong>
          <p>
            {passive
              ? effectText(fx, theme)
              : who === "Kamu"
                ? "Masuk ke tanganmu"
                : `Isinya cuma ${who} yang tahu`}
          </p>
          <button className="btn" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

/** Pengumuman papan hidup: peta berubah, monster, naga */
export function AlertCard({
  title,
  text,
  good,
  theme,
  onClose,
}: {
  title: string;
  text: string;
  good: boolean;
  theme: Theme;
  onClose: () => void;
}) {
  return (
    <div className="chance" role="dialog" aria-label={title} onClick={onClose}>
      <div className={`news-card ${good ? "good" : "bad"}`}>
        <small>{theme.name}</small>
        <strong>{title}</strong>
        <p>{text}</p>
        <button className="btn" onClick={onClose}>
          Tutup
        </button>
      </div>
    </div>
  );
}

/** Kabar untuk seluruh papan, dalam bentuk koran */
export function NewsCard({
  i,
  theme,
  onClose,
}: {
  i: number;
  theme: Theme;
  onClose: () => void;
}) {
  const { text, fx } = theme.news[i],
    lasting = !("pay" in fx);
  return (
    <div
      className="chance"
      role="dialog"
      aria-label="Kabar papan"
      onClick={onClose}
    >
      <div className={`news-card ${newsGood(fx) ? "good" : "bad"}`}>
        <small>Kabar {theme.name}</small>
        <strong>{text}</strong>
        <p>{newsText(fx, theme)}</p>
        <em>{lasting ? `Berlaku ${NEWS_LAST} putaran` : "Langsung berlaku"}</em>
        <button className="btn" onClick={onClose}>
          Tutup
        </button>
      </div>
    </div>
  );
}
