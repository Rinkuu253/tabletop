// Layar Desa Nelayan: warga lain di atas, tempat-tempat desa di tengah, barang dan bangunanmu di bawah.
import { useEffect, useState } from "react";
import {
  BUILD_IDS,
  BUILDINGS,
  canPay,
  capOf,
  COINS_PER_POINT,
  costAt,
  FEAST,
  FEAST_POINTS,
  FIRST_BONUS,
  GOOD_IDS,
  GOODS,
  HUNGER,
  haulText,
  meal,
  missing,
  PLACES,
  WHAT,
  yieldFor,
  type BuildId,
  type Haul,
  type PlaceId,
} from "../../server/src/nelayan-data";
import type { NelayanView, RoomView } from "../../server/src/protocol";
import { Modal } from "./Modal";
import { Good, BuildArt, PlaceArt, Warga } from "./nelayanart";
import { act } from "./net";
import {
  around,
  clamp,
  Frame,
  lastLine,
  nameIn,
  presence,
  Timer,
  TopBar,
  useTurnSound,
  useViewport,
} from "./parts";
import { NelayanGuide } from "./NelayanGuide";
import "./nelayan.css";

type Mine = NelayanView["players"][number];
type Spot = NelayanView["spots"][number];
const USE = [
  "makan, bahan",
  "bahan",
  "makan, bahan",
  `${COINS_PER_POINT} koin = 1 poin`,
];

/** Deretan barang: ikon dan angkanya. `have`: yang kurang ditandai */
export const Goods = ({
  haul,
  sign = "",
  have,
}: {
  haul: readonly number[];
  sign?: string;
  have?: Mine;
}) => (
  <span className="ds-haul" aria-label={haulText(haul as Haul)}>
    {haul.map((n, i) =>
      n ? (
        <b
          key={i}
          className={
            have && (i < 3 ? have.goods[i] : have.coin) < n ? "lack" : ""
          }
        >
          {sign}
          {n}
          <Good i={i} />
        </b>
      ) : null,
    )}
  </span>
);

export function Nelayan({ view, game }: { view: RoomView; game: NelayanView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480;
  const { others } = around(view),
    own = game.players.find((p) => p.id === view.you)!;
  const [pick, setPick] = useState<PlaceId | null>(null),
    [look, setLook] = useState<string | null>(null),
    [open, setOpen] = useState<"build" | "guide" | null>(null);
  const mine = game.turn === view.you && !game.winner;
  useTurnSound(view, false);
  useEffect(() => {
    setPick(null);
    setOpen((x) => (x === "build" ? null : x));
  }, [game.turn, game.round]);
  const seatOf = (id: string) => view.seats.findIndex((s) => s.id === id);
  const spot = game.spots.find((s) => s.id === pick) ?? null;
  const taken = (s: Spot) =>
    s.id !== "pantai" && s.taken.length >= capOf(s.id, game.players.length);
  const go = (more: object = {}) => {
    if (pick) act({ t: "go", at: pick, ...more });
    setPick(null);
    setOpen(null);
  };
  const ate = meal(own.goods, own.men),
    person = look ? game.players.find((p) => p.id === look) : null;
  return (
    <Frame portrait={portrait} short={short} cardW={clamp(60, w * 0.2, 130)}>
      <div className="ds">
        <TopBar view={view}>
          <button className="link" onClick={() => setOpen("guide")}>
            Panduan
          </button>
        </TopBar>
        <ul className="ds-foes" aria-label="Lawan">
          {others.map((s) => {
            const p = game.players.find((x) => x.id === s.id)!,
              active = game.turn === s.id && !game.winner,
              note = presence(s);
            return (
              <li
                key={s.id}
                data-seat={s.id}
                className={`p${seatOf(s.id)}${active ? " active" : ""}`}
              >
                <button
                  onClick={() => setLook(s.id)}
                  aria-label={`${s.name}, ${p.points} poin, ${p.free} warga belum dikirim`}
                >
                  <span className="who">
                    <b>
                      {s.name}
                      {note && <small> {note}</small>}
                    </b>
                    <strong>{p.points}</strong>
                  </span>
                  <span className="have">
                    {[...p.goods, p.coin].map((n, i) => (
                      <i key={i}>
                        <Good i={i} />
                        {n}
                      </i>
                    ))}
                  </span>
                  <span className="men">
                    {Array.from({ length: p.free }, (_, i) => (
                      <Warga key={i} />
                    ))}
                    <small>{p.built.length} bangunan</small>
                  </span>
                </button>
                {active && <Timer game={game} />}
              </li>
            );
          })}
        </ul>
        <p className="ds-round">
          <b>
            Putaran {game.round}/{game.rounds}
          </b>
          <span>
            {game.round === game.rounds
              ? "Terakhir!"
              : game.closed
                ? `${game.closed} tempat belum dibuka`
                : "Semua tempat sudah dibuka"}
          </span>
        </p>
        <ul className="ds-map" aria-label="Tempat di desa">
          {game.spots.map((s) => {
            const place = PLACES[s.id],
              cap = capOf(s.id, game.players.length),
              full = taken(s);
            const gain =
              place.gain &&
              (yieldFor(own, place.gain).map((n, i) => n + s.pile[i]) as Haul);
            const fresh =
              s.id === game.spots.at(-1)!.id && s.taken.length === 0;
            return (
              <li key={s.id}>
                <button
                  className={`ds-spot k-${place.kind}${pick === s.id ? " on" : ""}${full ? " full" : ""}`}
                  aria-pressed={pick === s.id}
                  onClick={() => setPick(pick === s.id ? null : s.id)}
                  aria-label={`${place.name}. ${place.about}${full ? " Sudah diisi." : ""}`}
                >
                  <PlaceArt id={s.id} />
                  <span className="name">{place.name}</span>
                  <span className="gives">
                    {gain ? (
                      <Goods haul={gain} sign="+" />
                    ) : place.kind === "pick" ? (
                      <>
                        <b>pilih 1</b>
                        <Good i={0} />
                        <Good i={1} />
                        <Good i={2} />
                      </>
                    ) : place.kind === "sell" ? (
                      <>
                        <b>jual {place.price}</b>
                        <Good i={3} />
                      </>
                    ) : place.kind === "feast" ? (
                      <b>+{FEAST_POINTS} poin</b>
                    ) : (
                      <b>bangun{place.off ? ", kayu −1" : ""}</b>
                    )}
                  </span>
                  {s.pile.some((n) => n > 0) && (
                    <em className="pile">menumpuk</em>
                  )}
                  {fresh && game.round > 1 && !s.pile.some((n) => n > 0) && (
                    <em className="new">baru</em>
                  )}
                  {(s.taken.length > 0 || cap > 1) && (
                    <span className="who">
                      {(s.id === "pantai" ? s.taken.slice(-4) : s.taken).map(
                        (id, i) => (
                          <i key={i} className={`p${seatOf(id)}`}>
                            <Warga />
                          </i>
                        ),
                      )}
                      {cap > 1 &&
                        Array.from({ length: cap - s.taken.length }, (_, i) => (
                          <i key={`e${i}`} className="empty" />
                        ))}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <div
          className={`ds-dock${mine ? " active" : ""} p${seatOf(view.you)}`}
          data-seat={view.you}
        >
          <ul className="ds-own" aria-label="Barangmu">
            {[...own.goods, own.coin].map((n, i) => (
              <li key={i}>
                <Good i={i} />
                <b>{n}</b>
                <span>{i < 3 ? GOODS[i] : "Koin"}</span>
                <small>{USE[i]}</small>
              </li>
            ))}
          </ul>
          <div className="ds-village">
            <button
              className="ds-score"
              onClick={() => setLook(view.you)}
              aria-label="Lihat rincian poinmu"
            >
              <b>{own.points}</b> poin
            </button>
            <span
              className="men"
              aria-label={`${own.free} dari ${own.men} warga belum dikirim`}
            >
              {Array.from({ length: own.men }, (_, i) => (
                <i key={i} className={i < own.free ? "" : "gone"}>
                  <Warga />
                </i>
              ))}
            </span>
            <button className="btn small" onClick={() => setOpen("build")}>
              Bangunan {own.built.length}/{BUILD_IDS.length}
            </button>
          </div>
          <p className={`ds-eat${ate.short ? " short" : ""}`}>
            Malam ini wargamu makan {own.men} (ikan atau padi).{" "}
            {ate.short
              ? `Masih kurang ${ate.short}: −${ate.short * HUNGER} poin.`
              : "Sudah cukup."}
          </p>
          <div className="ds-act" aria-live="polite">
            <Say
              view={view}
              game={game}
              own={own}
              spot={spot}
              full={!!spot && taken(spot)}
              mine={mine}
            />
            {spot && (
              <Act
                own={own}
                spot={spot}
                can={mine && !taken(spot)}
                go={go}
                build={() => setOpen("build")}
              />
            )}
          </div>
          {mine && <Timer game={game} />}
        </div>
      </div>
      {open === "guide" && (
        <NelayanGuide
          mode={view.mode}
          onClose={() => setOpen(null)}
          alert={mine ? "Giliran kamu." : ""}
        />
      )}
      {open === "build" && (
        <Buildings
          view={view}
          game={game}
          own={own}
          at={
            mine && spot && PLACES[spot.id].kind === "build" && !taken(spot)
              ? spot.id
              : null
          }
          onBuild={(build) => go({ build })}
          onClose={() => setOpen(null)}
        />
      )}
      {person && (
        <Person view={view} p={person} onClose={() => setLook(null)} />
      )}
    </Frame>
  );
}

function Say({
  view,
  game,
  own,
  spot,
  full,
  mine,
}: {
  view: RoomView;
  game: NelayanView;
  own: Mine;
  spot: Spot | null;
  full: boolean;
  mine: boolean;
}) {
  if (spot) {
    const place = PLACES[spot.id];
    return (
      <p>
        <b>{place.name}</b>
        {full
          ? `Sudah diisi ${spot.taken.map((id) => nameIn(view, id)).join(" dan ")}. Kosong lagi besok.`
          : place.kind === "feast" && !canPay(own, FEAST)
            ? "Butuh 2 ikan dan 2 padi."
            : place.about}
      </p>
    );
  }
  const night = game.night?.list.find((x) => x.p === view.you);
  const slept =
    night &&
    game.night!.round === game.round - 1 &&
    game.spots.every((s) => !s.taken.length);
  const top = game.winner
    ? `${nameIn(view, game.winner)} menang!`
    : mine
      ? "Giliranmu: ketuk satu tempat"
      : `Giliran ${nameIn(view, game.turn)}`;
  return (
    <p>
      <b>{top}</b>
      {slept
        ? `Tadi malam wargamu makan ${night.ikan} ikan dan ${night.padi} padi${night.short ? `, kurang ${night.short}` : ""}${night.coin ? ". Warung memberi 1 koin" : ""}.`
        : lastLine(view)}
    </p>
  );
}

function Act({
  own,
  spot,
  can,
  go,
  build,
}: {
  own: Mine;
  spot: Spot;
  can: boolean;
  go: (more?: object) => void;
  build: () => void;
}) {
  const place = PLACES[spot.id];
  if (place.kind === "pick" || place.kind === "sell")
    return (
      <span className="ds-choose">
        {GOOD_IDS.map((g) => {
          const n =
            place.kind === "sell"
              ? Math.min(place.most!, own.goods[g])
              : yieldFor(own, [
                  g === 0 ? 1 : 0,
                  g === 1 ? 1 : 0,
                  g === 2 ? 1 : 0,
                  0,
                ])[g];
          return (
            <button
              key={g}
              className="btn go"
              disabled={!can || !n}
              onClick={() => go({ good: g })}
              aria-label={
                place.kind === "sell"
                  ? `Jual ${n} ${WHAT[g]}, dapat ${n * place.price!} koin`
                  : `Ambil ${n} ${WHAT[g]}`
              }
            >
              {place.kind === "sell" ? (
                <>
                  <span>
                    {n}
                    <Good i={g} />
                  </span>
                  <small>jadi {n * place.price!} koin</small>
                </>
              ) : (
                <>
                  <span>
                    +{n}
                    <Good i={g} />
                  </span>
                  <small>{WHAT[g]}</small>
                </>
              )}
            </button>
          );
        })}
      </span>
    );
  if (place.kind === "build")
    return (
      <button className="btn go" disabled={!can} onClick={build}>
        Pilih bangunan
      </button>
    );
  return (
    <button
      className="btn go"
      disabled={!can || (place.kind === "feast" && !canPay(own, FEAST))}
      onClick={() => go()}
    >
      {place.kind === "feast" ? "Adakan pesta" : "Kirim warga"}
    </button>
  );
}

function Buildings({
  view,
  game,
  own,
  at,
  onBuild,
  onClose,
}: {
  view: RoomView;
  game: NelayanView;
  own: Mine;
  at: PlaceId | null;
  onBuild: (b: BuildId) => void;
  onClose: () => void;
}) {
  return (
    <Modal label="Bangunan" onClose={onClose} className="info ds-build">
      <h2>Bangunan</h2>
      <p className="muted">
        {at
          ? "Pilih yang mau dibangun."
          : "Untuk membangun, pilih Balai Desa di giliranmu."}{" "}
        Yang pertama membangun dapat +{FIRST_BONUS} poin.
      </p>
      <ul>
        {BUILD_IDS.map((id) => {
          const b = BUILDINGS[id],
            built = own.built.includes(id),
            cost = costAt(id, at ?? "balai"),
            lack = missing(own, cost);
          const others = game.players.filter(
            (p) => p.id !== view.you && p.built.includes(id),
          );
          const early = !game.players.some((p) => p.built.includes(id));
          return (
            <li key={id} className={built ? "built" : ""}>
              <BuildArt id={id} />
              <div>
                <b>
                  {b.name}{" "}
                  <em>
                    {b.points} poin{early ? ` +${FIRST_BONUS}` : ""}
                  </em>
                </b>
                <span>{b.about}</span>
                {!built && <Goods haul={cost} have={own} />}
                {others.length > 0 && (
                  <small>
                    Sudah punya:{" "}
                    {others.map((p) => nameIn(view, p.id)).join(", ")}
                  </small>
                )}
              </div>
              {built ? (
                <strong>✓</strong>
              ) : at ? (
                <button
                  className="btn primary small"
                  disabled={!canPay(own, cost)}
                  onClick={() => onBuild(id)}
                >
                  Bangun
                </button>
              ) : (
                <small className="lack">
                  {lack.some((n) => n)
                    ? `kurang ${haulText(lack)}`
                    : "bahan cukup"}
                </small>
              )}
            </li>
          );
        })}
      </ul>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

function Person({
  view,
  p,
  onClose,
}: {
  view: RoomView;
  p: Mine;
  onClose: () => void;
}) {
  const rows: [string, number][] = [
    ["Bangunan", p.built.reduce((a, b) => a + BUILDINGS[b].points, 0)],
    ["Pertama di desa", p.first.length * FIRST_BONUS],
    ["Pesta desa", p.feasts * FEAST_POINTS],
    [`Koin (${p.coin})`, Math.floor(p.coin / COINS_PER_POINT)],
    ["Kelaparan", -p.hungry * HUNGER],
  ];
  return (
    <Modal
      label={`Desa ${nameIn(view, p.id)}`}
      onClose={onClose}
      className="info ds-build"
    >
      <h2>
        {nameIn(view, p.id)}, {p.points} poin
      </h2>
      <table>
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <td>{k}</td>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Bangunan</h3>
      {p.built.length ? (
        <div className="ds-minis">
          {p.built.map((id) => (
            <span key={id}>
              <BuildArt id={id} />
              <small>{BUILDINGS[id].name}</small>
            </span>
          ))}
        </div>
      ) : (
        <p className="muted">Belum ada.</p>
      )}
      <p>{haulText([...p.goods, p.coin] as Haul) || "Tidak punya barang."}</p>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
