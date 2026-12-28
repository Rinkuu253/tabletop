// Lembar bengkel Jagat Rempah: level, barang yang bisa dibuat, jual logam, perlindungan angka 7, dan ringkasan pemain.
import { useState } from "react";
import {
  CASH,
  COW_LOAD,
  COWS_MAX,
  GEAR,
  GEAR_IDS,
  JOB_IDS,
  JOBS,
  SHIELDS,
  SMITHY,
  VAULT,
  WARE_MAX,
  WARES,
  wildOn,
  type Gear,
} from "../../server/src/jagat-data";
import type { RempahView, RoomView } from "../../server/src/protocol";
import {
  covers,
  METALS,
  ORE,
  safeOf,
  WARE,
  type Goods,
} from "../../server/src/rempah-map";
import { NOTHING, withOre } from "./Jagat";
import { Modal } from "./Modal";
import { act } from "./net";
import { nameIn } from "./parts";
import { deret, goodName, kata } from "./rasa";
import { GoodIcon, Koin, Pile } from "./rempahart";

const TABS = ["Bengkel", "Jual logam", "Angka 7", "Sapi dan pemain"] as const;
type Tab = (typeof TABS)[number] | "Jagoan";

/** Barang yang masih kurang untuk harga ini, kosong = sudah cukup */
const lacks = (cost: Goods, have: Goods) =>
  deret(cost.length)
    .flatMap((g) =>
      cost[g] > (have[g] ?? 0)
        ? [`${cost[g] - (have[g] ?? 0)} ${goodName(g).toLowerCase()}`]
        : [],
    )
    .join(", ");
/** Isi levelnya dalam potongan pendek, supaya kelihatan sekilas */
const LEVELS = [
  ["1 poin.", "Membuat 1 jenis barang biasa"],
  ["2 poin.", "Bisa membuat 1 jenis perhiasan"],
  ["3 poin.", "Membuat 2 barang tiap giliran"],
];

type Part = { view: RoomView; game: RempahView; turn: boolean; have: Goods };

export function JagatSheet({
  view,
  game,
  onBuild,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  /** Bengkel pertama: pilih kampungnya di papan */ onBuild: () => void;
  onClose: () => void;
}) {
  const j = game.jagat!,
    wild = wildOn(game.map.size),
    tabs: Tab[] = wild ? ["Jagoan", ...TABS] : [...TABS],
    [tab, setTab] = useState<Tab>(tabs[0]);
  const part: Part = {
    view,
    game,
    turn: game.turn === view.you && game.phase === "main" && !game.winner,
    have: withOre(game.hand, j.metals),
  };
  return (
    <Modal
      label={wild ? "Jagoan dan bengkel" : "Bengkel"}
      onClose={onClose}
      className="info rp-sheet jg-sheet bk-sheet"
    >
      <h2>{wild ? "Jagoan dan bengkel" : "Bengkel"}</h2>
      <div className="chips" role="group" aria-label="Isi lembar">
        {tabs.map((t) => (
          <label key={t} className={tab === t ? "on" : ""}>
            <input
              type="radio"
              name="bk-tab"
              checked={tab === t}
              onChange={() => setTab(t)}
            />
            {t}
          </label>
        ))}
      </div>
      <div className="bk-isi">
        {tab === "Bengkel" && (
          <Buat
            {...part}
            onBuild={() => {
              onClose();
              onBuild();
            }}
          />
        )}
        {tab === "Jual logam" && <Logam {...part} />}
        {tab === "Angka 7" && <Tujuh {...part} />}
        {tab === "Sapi dan pemain" && <Lain {...part} />}
        {tab === "Jagoan" && <Jagoan {...part} />}
      </div>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

/** Level di atas, barang jadi di bawahnya */
function Buat({
  game,
  turn,
  have,
  onBuild,
}: Part & {
  onBuild: () => void;
}) {
  const j = game.jagat!,
    no = j.why.bengkel,
    here = j.jobs.bengkel[0];
  return (
    <>
      <p className={`bk-kerja${j.forge ? " siap" : ""}`}>
        {!j.smithy
          ? "Kamu belum punya bengkel. Bangun di atas kampung biasa, lalu buat barang untuk dijual ke kota."
          : !turn
            ? "Bengkel bekerja di giliranmu."
            : j.forge
              ? `Bengkelmu bisa membuat ${j.forge} barang lagi di giliran ini.`
              : "Bengkelmu sudah bekerja di giliran ini."}
      </p>
      <ol className="bk-level">
        {SMITHY.map((x, i) => {
          const cost = withOre(x.cost, x.metal),
            miss = lacks(cost, have),
            next = i === j.smithy;
          return (
            <li
              key={i}
              className={i < j.smithy ? "punya" : next ? "lanjut" : ""}
            >
              <b>
                Level {i + 1}
                <small>
                  {i < j.smithy
                    ? i === j.smithy - 1
                      ? "levelmu sekarang"
                      : "sudah"
                    : next
                      ? "berikutnya"
                      : "nanti"}
                </small>
              </b>
              <p>
                <strong>{LEVELS[i][0]}</strong> {LEVELS[i][1]}
              </p>
              {i >= j.smithy && <Pile goods={cost} have={have} />}
              {next && (
                <>
                  {miss ? (
                    <p className="bk-kurang">Kurang {miss}</p>
                  ) : (
                    turn && no && <p className="bk-kurang">{no.short}</p>
                  )}
                  <button
                    className="btn"
                    disabled={!turn || !!no}
                    onClick={() =>
                      j.smithy
                        ? act({ t: "job", job: "bengkel", v: here })
                        : onBuild()
                    }
                  >
                    {j.smithy ? `Naik ke level ${i + 1}` : "Bangun bengkel"}
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ol>
      <h3>
        Barang jadi{" "}
        <small>yang pertama kamu buat jadi keahlian bengkelmu selamanya</small>
      </h3>
      <ul className="bk-barang">
        {WARES.map((_, i) => (
          <Barang key={i} {...{ game, turn, have, i }} />
        ))}
      </ul>
      <p className="muted">
        Barang jadi dijual lewat karavan ke kota dagang, atau dibarter dengan
        pemain lain.
      </p>
    </>
  );
}

function Barang({
  game,
  turn,
  have,
  i,
}: Pick<Part, "game" | "turn" | "have"> & { i: number }) {
  const j = game.jagat!,
    w = WARES[i],
    cost = withOre(w.cost, w.metal),
    miss = lacks(cost, have),
    mine = j.skills.includes(i),
    taken = j.skills.some((s) => s !== i && !!WARES[s].jewel === !!w.jewel);
  const lock = taken
      ? "Bukan keahlianmu, dapatkan lewat barter"
      : w.jewel && j.smithy < 2
        ? "Butuh bengkel level 2"
        : !j.smithy
          ? "Butuh bengkel"
          : "",
    full = j.wares[i] >= WARE_MAX,
    ready = turn && j.makes.includes(i) && !full && !miss;
  return (
    <li className={lock ? "kunci" : ready ? "siap" : ""}>
      <GoodIcon g={WARE + i} />
      <div>
        <b>
          {goodName(WARE + i)} x{j.wares[i]}
        </b>
        {mine && <em>Keahlianmu</em>}
        <small>
          Laku sekitar {w.price} koin
          {w.jewel && ", dobel waktu bazaar"}
        </small>
      </div>
      <Pile goods={cost} have={lock ? undefined : have} />
      {lock ? (
        <p>{lock}</p>
      ) : (
        <>
          <p className={miss || full ? "bk-kurang" : "bk-cukup"}>
            {full ? "Gudangnya penuh" : miss ? `Kurang ${miss}` : "Bahan cukup"}
          </p>
          <button
            className={`btn${ready ? " primary" : ""}`}
            disabled={!ready}
            onClick={() => act({ t: "craft", ware: i })}
          >
            Buat
          </button>
        </>
      )}
    </li>
  );
}

function Logam({ view, game, turn }: Part) {
  const j = game.jagat!;
  return (
    <>
      <p className="bk-kerja">
        Kamu punya{" "}
        <b>{game.players.find((p) => p.id === view.you)?.coins ?? 0} koin</b>.
        Logam yang dijual langsung jadi koin.
      </p>
      <ul className="bk-barang">
        {METALS.map((_, m) => (
          <li key={m} className={turn && j.metals[m] ? "siap" : ""}>
            <GoodIcon g={ORE + m} />
            <div>
              <b>{goodName(ORE + m)}</b>
              <small>Punya {j.metals[m]}</small>
            </div>
            <button
              className="btn"
              disabled={!turn || !j.metals[m]}
              onClick={() => act({ t: "cash", metal: m })}
            >
              Jual 1, dapat <Koin />
              {CASH[m]}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Tujuh({ view, game, turn, have }: Part) {
  const j = game.jagat!,
    mine = j.kits.find((k) => k.p === view.you),
    share = mine?.share ?? 100,
    cost = withOre(NOTHING, VAULT),
    miss = lacks(cost, have);
  return (
    <>
      <p className="bk-kerja">
        Waktu angka 7 keluar, yang memegang lebih dari {safeOf(game.map.size)}{" "}
        barang membuang separuhnya. Bangunanmu mengurangi yang hilang, dan cuma
        perlindungan terbaik yang dipakai.
      </p>
      <ol className="bk-level empat">
        {SHIELDS.map((s) => (
          <li key={s.share} className={s.share === share ? "punya" : ""}>
            <b>
              {s.name
                ? s.name[0].toUpperCase() + s.name.slice(1)
                : "Tanpa perlindungan"}
              {s.share === share && <small>kamu sekarang</small>}
            </b>
            <p>
              <strong>{s.share}%</strong> dari yang biasanya dibuang
            </p>
            {s.name === "brankas" && mine?.by !== "brankas" && (
              <>
                <Pile goods={cost} have={have} />
                <p className={miss || !j.vault ? "bk-kurang" : "bk-cukup"}>
                  {!j.vault
                    ? "Butuh benteng dulu"
                    : miss
                      ? `Kurang ${miss}`
                      : "Bahan cukup"}
                </p>
                <button
                  className="btn"
                  disabled={!turn || !j.vault || !!miss}
                  onClick={() => act({ t: "brankas" })}
                >
                  Pasang
                </button>
              </>
            )}
          </li>
        ))}
      </ol>
      <p className="muted">
        Perompaknya cuma menutup petak, tidak mengambil barang di tanganmu.
        Brankas dibeli sekali dan ditaruh di bentengmu.
      </p>
    </>
  );
}

function Lain({ view, game, have }: Part) {
  const j = game.jagat!,
    wild = wildOn(game.map.size),
    mine = j.kits.find((k) => k.p === view.you);
  return (
    <div className="bk-dua">
      <section>
        <h3>
          Sapi{" "}
          <small>
            {mine?.cows ?? 0} dari {COWS_MAX}
          </small>
        </h3>
        <p className="muted">
          {kata(
            "Kawanan sapi berkeliaran di sekitar petak padi dan domba. Kalau ada yang di sebelah bangunanmu, jinakkan dengan 1 padi.",
          )}{" "}
          Tiap sapi menambah muatan karavan {COW_LOAD}, sekarang muatanmu{" "}
          {j.load}.
        </p>
        <h3>
          Jurusan kampung{" "}
          <small>permanen, tidak bisa lagi jadi bandar atau keraton</small>
        </h3>
        <ul className="jg-list">
          {JOB_IDS.map((id) => (
            <li key={id}>
              <span>
                <b>{JOBS[id].name}</b>
                <Pile
                  goods={withOre(JOBS[id].cost, JOBS[id].metal)}
                  have={have}
                />
                <small>
                  {wild ? JOBS[id].wild : JOBS[id].gain}. Paling banyak{" "}
                  {JOBS[id].max}
                  {id === "bengkel" && ", bisa naik sampai level 3"}.
                </small>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{wild ? "Para jagoan" : "Para pemain"}</h3>
        <ul className="jg-list">
          {j.kits.map((k) => {
            const h = j.heroes.find((x) => x.p === k.p);
            return (
              <li key={k.p}>
                <span>
                  <b>{nameIn(view, k.p)}</b>
                  <small>
                    {h &&
                      `Level ${h.level}, nyawa ${h.hp}/${h.max}, ${k.hunted} monster, `}
                    {k.level > 0 && `bengkel level ${k.level}, `}
                    {k.orders} pesanan{k.cows > 0 && `, ${k.cows} sapi`}
                    {k.skills.length > 0 &&
                      `, ahli ${k.skills.map((s) => goodName(WARE + s).toLowerCase()).join(" dan ")}`}
                  </small>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/** Cuma di peta lama yang masih ada monsternya */
function Jagoan({ view, game, turn, have }: Part) {
  const j = game.jagat!,
    me = j.heroes.find((x) => x.p === view.you);
  const stat = (g: Gear) =>
    me
      ? g === "tombak"
        ? me.weapon
        : g === "zirah"
          ? me.armor
          : me.potion
      : 0;
  return (
    <>
      {me && (
        <p className="jg-me">
          Level <b>{me.level}</b>
          {me.next > 0 && ` (pengalaman ${me.xp}/${me.next})`}, nyawa{" "}
          <b>
            {me.hp}/{me.max}
          </b>
          {me.out && " (gugur)"}, serang <b>{me.atk}</b>, jalan <b>{me.move}</b>
          .
          {me.potion > 0 && (
            <button
              className="btn"
              disabled={!turn || me.out || me.hp >= me.max}
              onClick={() => act({ t: "drink" })}
            >
              Minum ramuan ({me.potion})
            </button>
          )}
        </p>
      )}
      <ul className="jg-list">
        {GEAR_IDS.map((id) => {
          const g = GEAR[id],
            cost = withOre(g.cost, g.metal);
          return (
            <li key={id}>
              <span>
                <b>{g.name}</b> {stat(id)}/{g.max}
                <Pile goods={cost} have={have} />
                <small>{g.gain}</small>
              </span>
              <button
                className="btn"
                disabled={
                  !turn || !j.forge || stat(id) >= g.max || !covers(have, cost)
                }
                onClick={() => act({ t: "forge", gear: id })}
              >
                Tempa
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
