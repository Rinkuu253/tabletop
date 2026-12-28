// Dungeon: layar memilih gerakan melawan naga, pandai besi, dan perlengkapan semua pemain.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { SIZE, SHOP_PRICE, type Theme } from "../../server/src/juragan-data";
import {
  ARMORS,
  BUFFS,
  CHARMS,
  CRIT,
  furious,
  HEXES,
  isCharm,
  MOVES,
  SPOTS,
  WEAPONS,
  type GearId,
  type Hero,
  type NagaView,
} from "../../server/src/juragan-naga";
import type { JuraganView } from "../../server/src/protocol";
import { Modal } from "./Modal";
import { act } from "./net";
import "./juragan.css";

type Name = (id: string) => string;
const SWORD = "M19 3l2 0 0 2L10 16l-2-2zM5 13l6 6M7 17l-4 4",
  SHIELD = "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z",
  SPARK =
    "M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z";
const Icon = ({ d }: { d: string }) => (
  <svg
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.400"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
export const heroOf = (naga: NagaView, id: string) =>
  naga.heroes.find((h) => h.id === id);

/** Buff dan debuff yang sedang berlaku */
const states = (h: Hero) => [
  ...(["kuat", "perisai"] as const).flatMap((k) =>
    h[k] ? [{ ...BUFFS[k], good: true, left: 0 }] : [],
  ),
  ...(["bakar", "beku", "kutuk"] as const).flatMap((k) =>
    h[k]
      ? [
          {
            ...HEXES[k],
            good: false,
            left: k === "beku" ? 0 : (h[k] as number),
          },
        ]
      : [],
  ),
];
/** Tanda kecil di daftar pemain: tingkat pedang dan zirah, enchant, lalu buff dan debuff */
export function HeroMarks({ hero }: { hero: Hero }) {
  const bits = [
    hero.weapon && WEAPONS[hero.weapon].name,
    hero.armor && ARMORS[hero.armor].name,
    hero.charm && CHARMS[hero.charm].name,
    ...states(hero).map((x) => x.name),
  ]
    .filter(Boolean)
    .join(", ");
  if (!bits) return null;
  return (
    <span className="ng-marks" title={bits} aria-label={bits}>
      {hero.weapon > 0 && (
        <em>
          <Icon d={SWORD} />
          {hero.weapon}
        </em>
      )}
      {hero.armor > 0 && (
        <em>
          <Icon d={SHIELD} />
          {hero.armor}
        </em>
      )}
      {hero.charm && (
        <em className={hero.charm}>
          <Icon d={SPARK} />
        </em>
      )}
      {states(hero).map((x) => (
        <i key={x.name} className={x.good ? "good" : "bad"}>
          {x.name[0]}
        </i>
      ))}
    </span>
  );
}

/** Petak serangan terdekat di depan pemain */
export function nextSpot(theme: Theme, pos: number) {
  for (let k = 1; k <= SIZE; k++) {
    const i = (pos + k) % SIZE,
      t = theme.board[i];
    if (t.t === "boss") return { steps: k, tile: i, kind: t.kind ?? 0 };
  }
  return null;
}

export function HpBar({
  hp,
  max,
  hit,
}: {
  hp: number;
  max: number;
  /** Bagian yang diperkirakan hilang */ hit?: [number, number];
}) {
  const pc = (n: number) => `${Math.max(0, Math.min(100, (n / max) * 100))}%`;
  return (
    <div
      className={`ng-hp${furious({ hp, max }) ? " fury" : ""}`}
      role="meter"
      aria-label="Nyawa naga"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={hp}
    >
      <i style={{ width: pc(hp) }} />
      {hit && (
        <s
          style={{
            left: pc(hp - hit[1]),
            width: `calc(${pc(hp)} - ${pc(hp - hit[1])})`,
          }}
        />
      )}
      <b>
        {hp} / {max}
      </b>
    </div>
  );
}

/** Baris nyawa naga di layar; diketuk untuk melihat perlengkapan semua orang */
export function DragonLine({
  game,
  theme,
  you,
  nameOf,
  hp,
  bare,
}: {
  game: JuraganView;
  theme: Theme;
  you: string;
  nameOf: Name;
  hp: number;
  /** Nyawanya sudah tergambar di papan */ bare: boolean;
}) {
  const [open, setOpen] = useState(false),
    naga = game.khas.naga!,
    boss = game.live!.boss!,
    me = game.players.find((x) => x.id === you),
    near = me && !me.out ? nextSpot(theme, me.pos) : null;
  return (
    <>
      <button
        type="button"
        className="ng-line"
        onClick={() => setOpen(true)}
        aria-label={`Naga ${hp} dari ${boss.max}. Lihat perlengkapan semua pemain`}
      >
        {!bare && (
          <>
            <span>Naga</span>
            <HpBar hp={hp} max={boss.max} />
          </>
        )}
        <small>
          {near && !game.winner
            ? `${near.steps} langkah ke ${theme.tiles[near.tile]}. `
            : ""}
          <u>Perlengkapan</u>
        </small>
      </button>
      {/* Di luar tengah papan, supaya tidak ikut gaya tulisan putihnya */}
      {open &&
        createPortal(
          <Lair
            game={game}
            theme={theme}
            nameOf={nameOf}
            naga={naga}
            onClose={() => setOpen(false)}
          />,
          document.body,
        )}
    </>
  );
}

function Lair({
  game,
  theme,
  nameOf,
  naga,
  onClose,
}: {
  game: JuraganView;
  theme: Theme;
  nameOf: Name;
  naga: NagaView;
  onClose: () => void;
}) {
  const boss = game.live!.boss!,
    wait = naga.breath - game.round;
  return (
    <Modal label="Naga" onClose={onClose} className="info ng-lair">
      <h2>Naga</h2>
      <HpBar {...boss} />
      <p>
        Pukulan terakhir <b>langsung menang</b>.
        {game.rounds
          ? ` Kalau naganya masih hidup setelah putaran ${game.rounds}, yang paling kaya menang.`
          : ""}{" "}
        {furious(boss)
          ? "Naganya marah: balasannya 1,5x."
          : "Di bawah setengah nyawa ia marah, balasannya 1,5x."}
        {!game.rounds || naga.breath <= game.rounds
          ? ` Semburan api ${wait === 1 ? "putaran depan" : `${wait} putaran lagi`}.`
          : ""}
      </p>
      <ul className="ng-heroes">
        {naga.heroes.map((h) => {
          const p = game.players.find((x) => x.id === h.id)!,
            near = nextSpot(theme, p.pos);
          if (p.out) return null;
          return (
            <li key={h.id}>
              <div>
                <b>{nameOf(h.id)}</b>
                <small>
                  {h.dealt} luka
                  {near
                    ? `, ${near.steps} langkah ke ${theme.tiles[near.tile]}`
                    : ""}
                </small>
              </div>
              <p>
                {WEAPONS[h.weapon].name}, {ARMORS[h.armor].name}
                {h.charm ? `, ${CHARMS[h.charm].name}` : ""}
              </p>
              {states(h).length > 0 && (
                <p className="ng-states">
                  {states(h).map((x) => (
                    <span
                      key={x.name}
                      className={x.good ? "good" : "bad"}
                      title={x.about}
                    >
                      {x.name}
                      {x.left ? ` ${x.left}` : ""}
                    </span>
                  ))}
                </p>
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

/** Memilih gerakan di petak serangan */
export function Fight({
  game,
  theme,
  onClose,
}: {
  game: JuraganView;
  theme: Theme;
  onClose: () => void;
}) {
  const naga = game.khas.naga!,
    f = naga.fight!,
    boss = game.live!.boss!,
    h = heroOf(naga, game.turn)!,
    spot = SPOTS[f.kind];
  const [peek, setPeek] = useState(f.moves[0].id),
    on = f.moves.find((m) => m.id === peek)!;
  return (
    <Modal label="Lawan naga" onClose={onClose} className="info ng-fight">
      <h2>{theme.tiles[f.tile]}</h2>
      <HpBar {...boss} hit={on.max ? [on.min, on.max] : undefined} />
      <p>
        {spot.about}
        {furious(boss) ? " Naganya sedang marah, balasannya 1,5x." : ""}
      </p>
      <p className="ng-states">
        <span>{WEAPONS[h.weapon].name}</span>
        <span>{ARMORS[h.armor].name}</span>
        {h.charm && (
          <span className="good" title={CHARMS[h.charm].about}>
            {CHARMS[h.charm].name}
          </span>
        )}
        {states(h).map((x) => (
          <span
            key={x.name}
            className={x.good ? "good" : "bad"}
            title={x.about}
          >
            {x.name}
          </span>
        ))}
      </p>
      <div className="ng-moves">
        {f.moves.map((m) => (
          <button
            key={m.id}
            className={`btn${m.id === "biasa" ? " primary" : m.id === "nekat" ? " danger" : ""}`}
            onPointerEnter={() => setPeek(m.id)}
            onFocus={() => setPeek(m.id)}
            onClick={() => act({ t: "fight", move: m.id })}
          >
            <b>{MOVES[m.id].name}</b>
            {m.id === "siaga" ? (
              <small>Tidak menyerang. Dapat Kuat dan Perisai untuk nanti</small>
            ) : (
              <small>
                Luka {m.min} sampai {m.max}
                {h.charm === "petir" ? ` (kritis ${CRIT * 100}%)` : ""}.{" "}
                {h.perisai ? "Balasannya ditahan Perisai" : `Balasan ${m.hurt}`}
              </small>
            )}
            {m.kill > 0 && (
              <em>
                {m.kill >= 0.995
                  ? "Pasti menang!"
                  : `Peluang menang ${Math.max(1, Math.round(m.kill * 100))}%`}
              </em>
            )}
          </button>
        ))}
      </div>
    </Modal>
  );
}

const next = (h: Hero, item: GearId) =>
  isCharm(item)
    ? CHARMS[item].about
    : item === "weapon"
      ? `Luka +${WEAPONS[h.weapon + 1].hit}${h.weapon ? `, sekarang +${WEAPONS[h.weapon].hit}` : ""}. Lawan monster dadu +${h.weapon + 1}.`
      : `Balasan naga dan monster tinggal ${Math.round(ARMORS[h.armor + 1].take * 100)}%${h.armor ? `, sekarang ${Math.round(ARMORS[h.armor].take * 100)}%` : ""}.`;
/** Pandai besi: di petaknya, atau dengan kupon sebelum lempar dadu */
export function Smith({
  game,
  you,
  onClose,
}: {
  game: JuraganView;
  you: string;
  onClose: () => void;
}) {
  const naga = game.khas.naga!,
    h = heroOf(naga, you)!,
    cash = game.players.find((x) => x.id === you)!.cash,
    visit = !!game.offer;
  const [sure, setSure] = useState<GearId | null>(null);
  useEffect(() => {
    if (!naga.shop) onClose();
  }, [naga.shop]);
  const buy = (item: GearId) => {
    if (isCharm(item) && h.charm && sure !== item) {
      setSure(item);
      return;
    }
    act({ t: "gear", item });
    onClose();
  };
  return (
    <Modal label="Pandai besi" onClose={onClose} className="info ng-smith">
      <h2>Pandai besi</h2>
      <p>
        Uangmu <b>{cash}</b>.{" "}
        {visit
          ? "Harga miring 25%, pilih satu barang."
          : `Kuponmu ${h.coupon}, satu kupon untuk satu barang. Dapat kupon tiap lewat Start.`}
      </p>
      <ul>
        {naga.shop?.map((x) => (
          <li key={x.item}>
            <div>
              <b>{x.name}</b>
              <small>{next(h, x.item)}</small>
            </div>
            <button
              className="btn primary"
              disabled={cash < x.price}
              onClick={() => buy(x.item)}
            >
              {sure === x.item ? `Ganti ${CHARMS[h.charm!].name}?` : x.price}
            </button>
          </li>
        ))}
        {visit && (
          <li>
            <div>
              <b>Gulungan</b>
              <small>Satu kartu aksi acak.</small>
            </div>
            <button
              className="btn primary"
              disabled={cash < SHOP_PRICE}
              onClick={() => {
                act({ t: "buy" });
                onClose();
              }}
            >
              {SHOP_PRICE}
            </button>
          </li>
        )}
      </ul>
      <button className="btn" onClick={onClose}>
        Nanti dulu
      </button>
    </Modal>
  );
}
