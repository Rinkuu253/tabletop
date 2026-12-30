// Tukar petak Tuan Tanah: menyusun tawaran, dan menjawab tawaran orang lain.
import { useState } from "react";
import type { Theme } from "../../server/src/juragan-data";
import type { JuraganView, RoomView } from "../../server/src/protocol";
import { Modal } from "./Modal";
import { Steps } from "./MonopolyCards";
import { act } from "./net";
import { nameIn, Timer } from "./parts";
import "./juragan.css";

const MOST = 4;
const names = (theme: Theme, xs: number[], cash: number) =>
  [
    ...xs.map((i) => theme.tiles[i]),
    ...(cash > 0 ? [`uang ${cash}`] : []),
  ].join(" + ") || "tidak ada";
/** "Mat menawar Solo + uang 100 untuk Malang" */
export const tradeText = (view: RoomView, game: JuraganView, theme: Theme) => {
  const t = game.trade!;
  return `${nameIn(view, t.by)} beri ${names(theme, t.give, t.cash)}, minta ${names(theme, t.get, -t.cash)}`;
};

/** Warna yang jadi lengkap atau pecah karena pertukaran ini */
function effects(
  view: RoomView,
  game: JuraganView,
  theme: Theme,
  by: string,
  to: string,
  give: number[],
  get: number[],
) {
  const before = (i: number) => game.own.find((o) => o.tile === i)?.p,
    after = (i: number) =>
      give.includes(i) ? to : get.includes(i) ? by : before(i);
  const out: { good: boolean; text: string }[] = [];
  for (const g of new Set(
    [...give, ...get].flatMap((i) => {
      const t = theme.board[i];
      return t.t === "prop" ? [t.group] : [];
    }),
  )) {
    const all = theme.board.flatMap((t, i) =>
        t.t === "prop" && t.group === g ? [i] : [],
      ),
      label = all.map((i) => theme.tiles[i]).join(", ");
    for (const id of [by, to]) {
      const full = (of: typeof before) =>
          all.filter((i) => of(i) === id).length === theme.sizes[g],
        had = full(before),
        has = full(after),
        mine = id === view.you,
        who = mine ? "kamu" : nameIn(view, id);
      if (has && !had)
        out.push({
          good: mine,
          text: `Satu warna jadi lengkap buat ${who}, sewanya dobel: ${label}`,
        });
      if (had && !has)
        out.push({
          good: !mine,
          text: `Satu warna punya ${who} jadi pecah: ${label}`,
        });
    }
  }
  return out;
}
const Effects = ({ list }: { list: ReturnType<typeof effects> }) =>
  list.length ? (
    <ul className="tr-notes">
      {list.map((e) => (
        <li key={e.text} className={e.good ? "good" : "bad"}>
          {e.text}
        </li>
      ))}
    </ul>
  ) : null;

function Tiles({
  title,
  game,
  theme,
  owner,
  picked,
  onPick,
}: {
  title: string;
  game: JuraganView;
  theme: Theme;
  owner: string;
  picked: number[];
  onPick: (i: number) => void;
}) {
  const list = game.own
    .filter((o) => o.p === owner)
    .sort((a, b) => a.tile - b.tile);
  return (
    <fieldset className="tr-side">
      <legend>{title}</legend>
      {!list.length && <p className="muted">Belum punya petak</p>}
      {list.map((o) => {
        const t = theme.board[o.tile],
          on = picked.includes(o.tile);
        return (
          <label key={o.tile} className={on ? "on" : ""}>
            <input
              type="checkbox"
              checked={on}
              disabled={!on && picked.length >= MOST}
              onChange={() => onPick(o.tile)}
            />
            <span className={`jr-tag${t.t === "prop" ? ` g${t.group}` : ""}`}>
              {theme.tiles[o.tile]}
            </span>
            <small>
              {"price" in t ? t.price : 0}
              {o.level > 0 && <Steps level={o.level} theme={theme} />}
            </small>
          </label>
        );
      })}
    </fieldset>
  );
}

export function TradeSheet({
  view,
  game,
  theme,
  onClose,
}: {
  view: RoomView;
  game: JuraganView;
  theme: Theme;
  onClose: () => void;
}) {
  const foes = game.players.filter((p) => p.id !== view.you && !p.out),
    me = game.players.find((p) => p.id === view.you)!;
  const [to, setTo] = useState(
    () =>
      foes.find((p) => game.own.some((o) => o.p === p.id))?.id ?? foes[0].id,
  );
  const [give, setGive] = useState<number[]>([]);
  const [get, setGet] = useState<number[]>([]);
  const [cash, setCash] = useState(0);
  const foe = game.players.find((p) => p.id === to)!,
    limit = (n: number) => Math.max(-foe.cash, Math.min(me.cash, n));
  const flip = (xs: number[], i: number) =>
    xs.includes(i) ? xs.filter((x) => x !== i) : [...xs, i];
  const ready = give.length + get.length > 0,
    who = nameIn(view, to);
  return (
    <Modal label="Tukar petak" onClose={onClose} className="info trade">
      <h2>Tukar petak</h2>
      <div className="chips" role="group" aria-label="Tukar dengan">
        {foes.map((p) => (
          <label key={p.id} className={p.id === to ? "on" : ""}>
            <input
              type="radio"
              name="trade-to"
              checked={p.id === to}
              onChange={() => {
                setTo(p.id);
                setGet([]);
                setCash(Math.max(0, cash));
              }}
            />
            {nameIn(view, p.id)}
          </label>
        ))}
      </div>
      <div className="tr-cols">
        <Tiles
          title="Kamu beri"
          game={game}
          theme={theme}
          owner={view.you}
          picked={give}
          onPick={(i) => setGive(flip(give, i))}
        />
        <Tiles
          title={`Kamu minta dari ${who}`}
          game={game}
          theme={theme}
          owner={to}
          picked={get}
          onPick={(i) => setGet(flip(get, i))}
        />
      </div>
      <div className="tr-cash">
        <b aria-live="polite">
          {cash > 0
            ? `Kamu tambah uang ${cash}`
            : cash < 0
              ? `Kamu minta uang ${-cash}`
              : "Tanpa uang"}
        </b>
        <div>
          <button
            type="button"
            className="btn"
            aria-label="Kurangi 10"
            onClick={() => setCash(limit(cash - 10))}
          >
            −
          </button>
          <input
            type="range"
            min={-Math.floor(foe.cash / 10) * 10}
            max={Math.floor(me.cash / 10) * 10}
            step={10}
            value={cash}
            aria-label="Uang tambahan; ke kiri meminta, ke kanan menambah"
            onChange={(e) => setCash(limit(Number(e.target.value)))}
          />
          <button
            type="button"
            className="btn"
            aria-label="Tambah 10"
            onClick={() => setCash(limit(cash + 10))}
          >
            +
          </button>
        </div>
        <small className="muted">
          Uangmu {me.cash}, uang {who} {foe.cash}
        </small>
      </div>
      <Effects list={effects(view, game, theme, view.you, to, give, get)} />
      <div className="choices">
        <button className="btn" onClick={onClose}>
          Batal
        </button>
        <button
          className="btn primary"
          disabled={!ready}
          onClick={() => {
            act({ t: "trade", target: to, give, get, cash });
            onClose();
          }}
        >
          {ready ? "Kirim tawaran" : "Pilih petaknya"}
        </button>
      </div>
    </Modal>
  );
}

export function TradeAnswer({
  view,
  game,
  theme,
}: {
  view: RoomView;
  game: JuraganView;
  theme: Theme;
}) {
  const t = game.trade!;
  const List = ({
    title,
    tiles,
    cash,
  }: {
    title: string;
    tiles: number[];
    cash: number;
  }) => (
    <div className="tr-side">
      <b>{title}</b>
      {tiles.map((i) => {
        const x = theme.board[i],
          own = game.own.find((o) => o.tile === i);
        return (
          <p key={i}>
            <span className={`jr-tag${x.t === "prop" ? ` g${x.group}` : ""}`}>
              {theme.tiles[i]}
            </span>
            <small>
              {"price" in x ? x.price : 0}
              {!!own?.level && <Steps level={own.level} theme={theme} />}
            </small>
          </p>
        );
      })}
      {cash > 0 && (
        <p>
          <span className="tr-money">Uang {cash}</span>
        </p>
      )}
      {!tiles.length && cash <= 0 && <p className="muted">Tidak ada</p>}
    </div>
  );
  return (
    <Modal
      label="Tawaran tukar petak"
      onClose={() => {}}
      className="info trade"
    >
      <h2>{nameIn(view, t.by)} mau tukar petak</h2>
      <span className="turn-bar wide">
        <Timer game={game} />
      </span>
      <div className="tr-cols">
        <List title="Kamu dapat" tiles={t.give} cash={t.cash} />
        <List title="Kamu lepas" tiles={t.get} cash={-t.cash} />
      </div>
      <Effects list={effects(view, game, theme, t.by, t.to, t.give, t.get)} />
      <div className="choices">
        <button className="btn danger" onClick={() => act({ t: "decline" })}>
          Tolak
        </button>
        <button className="btn primary" onClick={() => act({ t: "accept" })}>
          Terima
        </button>
      </div>
    </Modal>
  );
}
