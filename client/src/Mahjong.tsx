import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type {
  MahjongView,
  MjMeld,
  MjTile,
  RoomView,
  SeatView,
} from "../../server/src/protocol";
import { MahjongGuide } from "./Guide";
import { act, oops } from "./net";
import { HONOR, NUM, PIPS } from "./tileart";
import type { MjScene, MjStage } from "./mahjong3d";
import { rowsOf, TH, TW } from "./mjspots";
import { useStage } from "./useStage";
import {
  around,
  calm,
  clamp,
  Frame,
  Hand,
  lastLine,
  presence,
  Timer,
  TopBar,
  useViewport,
} from "./parts";
import "./mahjong.css";

const WIND = ["Timur", "Selatan", "Barat", "Utara"];
export const tileName = (k: number) =>
  k < 27
    ? `${(k % 9) + 1} ${["Karakter", "Lingkaran", "Bambu"][Math.floor(k / 9)]}`
    : k < 31
      ? `Angin ${WIND[k - 27]}`
      : `Naga ${["Merah", "Hijau", "Putih"][k - 31]}`;

export function TileFace({ kind }: { kind: number }) {
  const suit = Math.floor(kind / 9),
    n = kind % 9;
  if (kind >= 27) {
    return (
      <span className={`tile honor k${kind}`}>
        {kind === 33 ? (
          <i className="blank" />
        ) : (
          <span className="han">{HONOR[kind - 27]}</span>
        )}
      </span>
    );
  }
  return (
    <span className={`tile s${suit}`}>
      <span className="idx">{n + 1}</span>
      {suit === 0 ? (
        <span className="han num">
          {NUM[n]}
          <em>萬</em>
        </span>
      ) : (
        <svg viewBox="0 0 30 40" aria-hidden="true">
          {PIPS[n].map(([x, y], i) =>
            suit === 1 ? (
              <g key={i}>
                <circle
                  cx={x}
                  cy={y}
                  r={n ? 4 : 9}
                  className={i % 2 ? "b" : "a"}
                />
                <circle cx={x} cy={y} r={n ? 1.5 : 4} className="hole" />
              </g>
            ) : (
              <rect
                key={i}
                x={x - (n ? 1.8 : 3)}
                y={y - (n > 5 ? 3.9 : n ? 5 : 13)}
                width={n ? 3.6 : 6}
                height={n > 5 ? 7.8 : n ? 10 : 26}
                rx="1.600"
                className={n === 4 && i === 2 ? "b" : "a"}
              />
            ),
          )}
        </svg>
      )}
    </span>
  );
}
const Mini = ({ t, mark = false }: { t: MjTile; mark?: boolean }) => (
  <span
    className={`mj${mark ? " mark" : ""}`}
    role="img"
    aria-label={tileName(t.kind)}
  >
    <TileFace kind={t.kind} />
  </span>
);
const Meld = ({ m }: { m: MjMeld }) => (
  <span className="meld">
    {m.tiles.length
      ? m.tiles.map((t) => <Mini key={t.id} t={t} />)
      : [0, 1, 2, 3].map((i) => <span key={i} className="mj back" />)}
  </span>
);

export function Mahjong({ view, game }: { view: RoomView; game: MahjongView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(40, Math.min((w - 34) / 7 / 1.05, h * 0.07), 78)
    : clamp(34, Math.min((w - 200) / 14.8, h * 0.115), 84);
  const { me, others } = around(view);
  const [guide, setGuide] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  const mine = game.turn === view.you && !game.winner;
  const hand = useMemo(() => {
    const drawn = game.hand.find((t) => t.id === game.drawnId);
    return drawn ? [...game.hand.filter((t) => t !== drawn), drawn] : game.hand;
  }, [game.hand, game.drawnId]);
  // Tombol Riichi ditekan: ubin berikutnya yang dibuang harus salah satu dari pilihan riichi
  const [arming, setArming] = useState(false);
  const riichi = arming && mine && game.riichi.length > 0;
  useEffect(() => {
    if (!mine) setArming(false);
  }, [mine]);
  const locked = game.players.find((p) => p.id === view.you)?.riichi;
  const discard = (t: MjTile) =>
    mine
      ? riichi && !game.riichi.includes(t.id)
        ? oops("Pilih ubin yang terang untuk riichi")
        : act({ t: "discard", id: t.id, riichi })
      : oops(
          locked
            ? "Sudah riichi, ubin dibuang otomatis"
            : game.claiming
              ? "Tunggu dulu, buangan sedang ditawarkan"
              : "Belum giliran kamu",
        );

  // Saat buangan ditawarkan, ubinmu yang akan dipakai terangkat dan sisanya redup
  const usable = useMemo(() => {
    const c = game.claim;
    if (!c) return null;
    const kind = game.players
      .flatMap((p) => p.discards)
      .find((t) => t.id === game.last)?.kind;
    if (c.hu) return new Set(game.hand.map((t) => t.id));
    return new Set([
      ...c.chi.flat(),
      ...(c.pon || c.kan
        ? game.hand.filter((t) => t.kind === kind).map((t) => t.id)
        : []),
    ]);
  }, [game]);

  const nameOf = (id: string | null) =>
    id === view.you
      ? "kamu"
      : (view.seats.find((s) => s.id === id)?.name ?? "");
  const status = game.winner
    ? "Ronde selesai"
    : game.claim
      ? `Ambil buangan ${nameOf(game.lastBy)}?`
      : game.claiming
        ? "Menunggu yang mau ambil"
        : mine
          ? game.canHu
            ? "Tanganmu jadi!"
            : riichi
              ? "Riichi: buang ubin yang terang"
              : locked
                ? "Riichi, buang otomatis"
                : "Buang satu ubin"
          : `Giliran ${nameOf(game.turn)}`;

  // Giliran berputar ke kanan, jadi CHI selalu dari pemain di kirimu
  const sides = [
    ["right", others[0]],
    ["top", others[1]],
    ["left", others[2]],
    ["me", me],
  ] as const;
  const { canvas, stage, flat } = useStage<MjStage>(() =>
    import("./mahjong3d").then(
      (m) => (el, giveUp) => m.mahjong3d(el, calm(), giveUp),
    ),
  );
  const scene: MjScene = {
    last: game.last,
    wall: game.wall,
    sides: [me, ...others].map((s) => {
      const p = game.players.find((x) => x.id === s.id)!;
      return {
        name: s.name + (presence(s) ? ` (${presence(s)})` : ""),
        wind: WIND[p.wind][0],
        turn: game.turn === s.id && !game.winner,
        riichi: p.riichi,
        hand: s === me ? 0 : s.cards,
        discards: p.discards.map((t) => ({
          id: t.id,
          kind: t.kind,
          side: t.id === p.sideways,
        })),
        melds: p.melds.map((m, i) =>
          m.tiles.length
            ? m.tiles.map((t) => ({ id: t.id, kind: t.kind }))
            : [0, 1, 2, 3].map((n) => ({ id: `k${s.id}${i}${n}`, kind: -1 })),
        ),
      };
    }),
  };
  const key = JSON.stringify(scene);
  const ready = !!stage.current;
  useEffect(() => stage.current?.draw(scene), [key, ready]);

  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="blue">
      <div className="mahjong">
        <TopBar view={view}>
          <button className="link" onClick={() => setGuide(true)}>
            Panduan
          </button>
        </TopBar>
        {guide && (
          <MahjongGuide
            onClose={() => setGuide(false)}
            alert={
              game.claim ? "Ada pilihan!" : mine && !locked ? "Giliranmu!" : ""
            }
          />
        )}
        <div className={flat ? "mj-table" : "mj-table solid"}>
          {!flat && (
            <canvas
              ref={canvas}
              role="img"
              aria-label={`Meja mahjong, sisa ${game.wall} ubin. ${game.players.map((p) => `Buangan ${nameOf(p.id)}: ${p.discards.map((t) => tileName(t.kind)).join(", ") || "belum ada"}`).join(". ")}`}
            />
          )}
          {flat && (
            <>
              {sides.map(([side, s]) => (
                <Side key={side} side={side} seat={s} game={game} />
              ))}
              <div className="pond-box">
                <div className="pond">
                  {sides.map(([side, s]) => (
                    <Pond key={side} side={side} seat={s} game={game} />
                  ))}
                  <div className="core">
                    <b>{game.wall}</b>
                    <small>sisa ubin</small>
                  </div>
                </div>
              </div>
            </>
          )}
          <Claims
            game={game}
            from={nameOf(game.lastBy)}
            arming={riichi}
            onRiichi={() => setArming(!riichi)}
          />
        </div>
        <div className="mj-info">
          <div className="say" aria-live="polite">
            <strong>{status}</strong>
            <span>{lastLine(view) || "Ronde dimulai"}</span>
            {game.turn && !game.winner && !flat && (
              <i className="turn-bar">
                <Timer game={game} />
              </i>
            )}
          </div>
          {game.waits.length > 0 && (
            <span className="waits">
              Nunggu{" "}
              {game.waits.map((k) => (
                <Mini key={k} t={{ id: String(k), kind: k }} />
              ))}
            </span>
          )}
        </div>
        <Hand
          cards={hand}
          cardW={cardW}
          owner={view.you}
          fan={false}
          spread={1.05}
          fresh={game.drawnId}
          up={(t) => picked === t.id || !!usable?.has(t.id)}
          dim={(t) =>
            riichi ? !game.riichi.includes(t.id) : !!usable && !usable.has(t.id)
          }
          label={(t) => tileName(t.kind)}
          face={(t) => <TileFace kind={t.kind} />}
          onFling={discard}
          onTap={(t, touch) => {
            if (touch && picked !== t.id) return setPicked(t.id);
            setPicked(null);
            discard(t);
          }}
        />
      </div>
    </Frame>
  );
}

/** Papan nama satu pemain: ubin tertutup dan set terbukanya. */
function Side({
  side,
  seat,
  game,
}: {
  side: string;
  seat: SeatView;
  game: MahjongView;
}) {
  const p = game.players.find((x) => x.id === seat.id)!;
  const active = game.turn === seat.id && !game.winner;
  return (
    <section
      data-seat={seat.id}
      className={`mj-side ${side}${active ? " active" : ""}`}
      aria-label={`Sisi ${seat.name}`}
    >
      <div className="plate">
        <span className="who">{seat.name}</span>
        <b>{WIND[p.wind][0]}</b>
        {active && <Timer game={game} />}
      </div>
      {presence(seat) && <span className="note">{presence(seat)}</span>}
      {side !== "me" && (
        <div className="wallet" aria-label={`${seat.cards} ubin tertutup`}>
          {Array.from({ length: seat.cards }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      )}
      {p.melds.length > 0 && (
        <div className="melds">
          {p.melds.map((m, i) => (
            <Meld key={i} m={m} />
          ))}
        </div>
      )}
    </section>
  );
}

/** Semua buangan satu pemain, 6 per baris dari tengah ke luar. Baris ketiga boleh memanjang ke pojok. */
function Pond({
  side,
  seat,
  game,
}: {
  side: string;
  seat: SeatView;
  game: MahjongView;
}) {
  const p = game.players.find((x) => x.id === seat.id)!;
  const rows = rowsOf(p.discards).filter((r) => r.length);
  /** Baris panjang dirapatkan dulu kalau lebih dari 12, lalu mulai lebih kiri supaya ujung kanannya tetap di meja */
  const fit = (r: MjTile[]) => {
    const wide =
        r.length * 1.04 + (r.some((t) => t.id === p.sideways) ? TH - TW : 0),
      over = Math.max(0, wide - 13.2);
    return {
      "--squeeze": over ? -over / (r.length - 1) : 0,
      "--shift": Math.min(0, 10.5 - Math.min(wide, 13.2)),
    } as CSSProperties;
  };
  return (
    <div className={`pond-side p-${side}`} aria-label={`Buangan ${seat.name}`}>
      <div
        className={`mj-tag${game.turn === seat.id && !game.winner ? " on" : ""}`}
      >
        <b>{WIND[p.wind][0]}</b>
        <span>{seat.name}</span>
        {p.riichi && <em>Riichi</em>}
      </div>
      <div className="pond-rows">
        {rows.map((r, i) => (
          <div key={i} className="pond-row" style={fit(r)}>
            {r.map((t) => (
              <span
                key={t.id}
                className={`slot${t.id === p.sideways ? " side" : ""}`}
              >
                <Mini t={t} mark={t.id === game.last} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Pilihan yang muncul di atas meja hanya saat ada yang bisa dilakukan. */
function Claims({
  game,
  from,
  arming,
  onRiichi,
}: {
  game: MahjongView;
  from: string;
  arming: boolean;
  onRiichi: () => void;
}) {
  const c = game.claim;
  const many = !!c || game.canHu || game.riichi.length > 0;
  useEffect(() => {
    if (many && !calm()) navigator.vibrate?.(40);
  }, [many]);
  if (!c && !game.canHu && !game.riichi.length && !game.kans.length)
    return null;
  const last =
    c &&
    game.players.flatMap((p) => p.discards).find((t) => t.id === game.last);
  const go = (cls: string, name: string, m: object, tiles?: ReactNode) => (
    <button
      key={name + JSON.stringify(m)}
      className={`call ${cls}`}
      onClick={() => act(m as { t: string })}
    >
      {name}
      {tiles && <span className="use">{tiles}</span>}
    </button>
  );
  const own = (ids: string[]) =>
    ids.map((id) => <Mini key={id} t={game.hand.find((t) => t.id === id)!} />);
  return (
    <>
      {c && <div className="scrim" />}
      <div
        className={`claims${c ? " urgent" : ""}`}
        role="group"
        aria-label="Pilihan"
      >
        {last && (
          <div className="offer">
            <Mini t={last} />
            <small>dari {from}</small>
          </div>
        )}
        <div className="calls">
          {c?.hu && go("win", "Ron", { t: "hu" })}
          {game.canHu && go("win", "Tsumo", { t: "hu" })}
          {game.riichi.length > 0 && (
            <button
              className="call riichi"
              aria-pressed={arming}
              onClick={onRiichi}
            >
              {arming ? "Batal riichi" : "Riichi"}
            </button>
          )}
          {c?.kan && go("kan", "Kan", { t: "kan" })}
          {game.kans.map((k) =>
            go(
              "kan",
              "Kan",
              { t: "kan", kind: k },
              <Mini t={{ id: "k", kind: k }} />,
            ),
          )}
          {c?.pon && go("pon", "Pon", { t: "pon" })}
          {c?.chi.map((use, i) => go("chi", "Chi", { t: "chi", i }, own(use)))}
          {c && go("skip", "Lewat", { t: "pass" })}
        </div>
        {c && <Timer game={game} />}
      </div>
    </>
  );
}

export function WinningHand({
  result,
  view,
}: {
  result: NonNullable<MahjongView["result"]>;
  view: RoomView;
}) {
  return (
    <div className="winning">
      <div className="river">
        {result.hand.map((t) => (
          <Mini key={t.id} t={t} />
        ))}
      </div>
      {result.melds.length > 0 && (
        <div className="melds">
          {result.melds.map((m, i) => (
            <Meld key={i} m={m} />
          ))}
        </div>
      )}
      <p>{result.fans.map((f) => `${f.name} ${f.fan}`).join(", ")}</p>
      {result.from && (
        <p className="muted">
          Dari buangan{" "}
          {result.from === view.you
            ? "kamu"
            : view.seats.find((s) => s.id === result.from)?.name}
        </p>
      )}
    </div>
  );
}
