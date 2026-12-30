// Tampilan mekanik khas tiap tema Tuan Tanah: keterangan papan, tanda di pemain, tombol aksi, dan catatan di petak.
import { useState } from "react";
import type { Theme } from "../../server/src/juragan-data";
import {
  areaRent,
  BOUNTY_FIX,
  BOUNTY_HEAD,
  BOUNTY_UP,
  clinicsOf,
  DAM_FEE,
  dayOf,
  DOWN_EVERY,
  DOWN_LAST,
  FEVER,
  FLOOD_EVERY,
  FLOOD_LAST,
  FLOOD_SLOW,
  inflation,
  KASBON,
  KPI_BONUS,
  KPI_EVERY,
  kpiText,
  NEST_CLEAN,
  NEST_FEE,
  PINJOL,
  RECORD_FEE,
  seasonOf,
  springs,
  STAKE,
  times,
  VACCINE,
} from "../../server/src/juragan-khas";
import {
  ARMORS,
  BREATH,
  BREATH_EVERY,
  BUFFS,
  CHARMS,
  HEXES,
  SPOTS,
  WEAPONS,
} from "../../server/src/juragan-naga";
import type { JuraganView } from "../../server/src/protocol";
import { Modal } from "./Modal";
import { heroOf, HeroMarks, Smith } from "./Naga";
import { act } from "./net";
import "./juragan.css";

type Name = (id: string) => string;
/** Sewa dasar setelah kalender, inflasi, atau panas bumi, dan pengali akhir permainan */
export const rentNow = (
  theme: Theme,
  game: JuraganView,
  base: number,
  i: number,
) => times(base, areaRent(game.theme, theme.board, game.round, i)) * game.heat;
const percent = (round: number) => Math.round((inflation(round) - 1) * 100);

/** Keadaan papan dalam satu baris pendek; null = tidak ada yang perlu diketahui */
export function khasNow(game: JuraganView, theme: Theme): string | null {
  const k = game.khas,
    names = k.down.map((i) => theme.tiles[i]).join(", ");
  switch (game.theme) {
    case "it":
      return names ? `Down: ${names}` : "Semua server sehat";
    case "jakarta":
      return names ? `Banjir: ${names}` : null;
    case "kos":
      return `Tgl ${dayOf(game.round)}${{ muda: ", bangun diskon 20%", biasa: "", tua: ", tanggal tua!" }[seasonOf(game.round)]}`;
    case "wni":
      return percent(game.round) ? `Inflasi +${percent(game.round)}%` : null;
    case "orbit":
      return k.spin && !(game.rounds && k.spin.at > game.rounds)
        ? `Putaran ${k.spin.at}: papan ${k.spin.dir > 0 ? "maju" : "mundur"} 3`
        : null;
    default:
      return null;
  }
}

/** KPI cuma kelihatan oleh pemiliknya */
export function KpiButton({
  game,
  theme,
}: {
  game: JuraganView;
  theme: Theme;
}) {
  const [open, setOpen] = useState(false),
    x = game.khas.kpi;
  if (!x) return null;
  const safe = x.id === "aman",
    ok = safe ? x.have <= 0 : x.have >= x.goal,
    left = x.until - game.round;
  return (
    <>
      <button
        className={`jr-kpi${ok ? " ok" : ""}`}
        onClick={() => setOpen(true)}
      >
        KPI Saya:{" "}
        {safe ? (ok ? "aman" : "gagal") : `${Math.max(0, x.have)}/${x.goal}`}
      </button>
      {open && (
        <Modal label="KPI Saya" onClose={() => setOpen(false)} className="info">
          <h2>KPI Saya</h2>
          <p>
            <b>{kpiText(x, theme)}</b>
          </p>
          {!safe && (
            <progress
              max={x.goal}
              value={Math.max(0, Math.min(x.goal, x.have))}
              aria-label="Kemajuan KPI"
            />
          )}
          <p>
            {ok
              ? "Targetnya sudah tercapai"
              : safe
                ? "Sudah gagal kuartal ini"
                : `Baru ${Math.max(0, x.have)} dari ${x.goal}`}
            . Dinilai{" "}
            {left > 0 ? `${left + 1} putaran lagi` : "di akhir putaran ini"}.
          </p>
          <p className="muted">
            Lulus: dapat {KPI_BONUS} dan bebas pajak sekali. Gagal: gaji
            berikutnya dipotong separuh. Lawan tidak tahu targetmu.
          </p>
          <button className="btn" onClick={() => setOpen(false)}>
            Tutup
          </button>
        </Modal>
      )}
    </>
  );
}

/** Tanda kecil di nama pemain */
export function marksOf(
  game: JuraganView,
  id: string,
): { text: string; about: string; tone: string }[] {
  const k = game.khas,
    out: { text: string; about: string; tone: string }[] = [];
  const star = k.bounty.find((x) => x.id === id)?.n,
    owe = k.kasbon.find((x) => x.id === id),
    loan = k.pinjol.find((x) => x.id === id);
  if (star)
    out.push({
      text: "★".repeat(star),
      about: `Buronan bintang ${star}`,
      tone: "#b5531a",
    });
  if (owe)
    out.push({
      text: `Kasbon ${owe.n}`,
      about: `Utang kasbon ${owe.n}`,
      tone: "#a8431a",
    });
  if (loan)
    out.push({
      text: `Pinjol ${loan.left}`,
      about: `Sisa pinjol ${loan.left}, batas putaran ${loan.until}`,
      tone: "#a8431a",
    });
  if (k.warned.includes(id))
    out.push({
      text: "SP1",
      about: "Gaji berikutnya dipotong separuh",
      tone: "#a8431a",
    });
  if (k.free.includes(id))
    out.push({
      text: "Bebas pajak",
      about: "Bebas pajak satu kali",
      tone: "#2b7a3f",
    });
  if (game.live?.bitten.includes(id))
    out.push({
      text: "Tergigit",
      about: `Demam, bayar ${FEVER} tiap giliran`,
      tone: "#3d7a12",
    });
  return out;
}
export const Marks = ({ game, id }: { game: JuraganView; id: string }) => (
  <>
    {game.khas.naga && <HeroMarks hero={heroOf(game.khas.naga, id)!} />}
    {marksOf(game, id).map((x) => (
      <em
        key={x.text}
        className="mark"
        style={{ background: x.tone }}
        title={x.about}
      >
        {x.text}
      </em>
    ))}
  </>
);

/** Aksi khas sebelum lempar dadu */
export function KhasButtons({
  game,
  theme,
  nameOf,
  you,
}: {
  game: JuraganView;
  theme: Theme;
  nameOf: Name;
  you: string;
}) {
  const [pick, setPick] = useState(false),
    [loan, setLoan] = useState(false),
    [smith, setSmith] = useState(false),
    k = game.khas;
  if (!game.canRoll) return null;
  const owned = (tile: number) => game.own.find((o) => o.tile === tile);
  const repairs = [
    ...k.fix.map((x) => ({ ...x, t: "fix" })),
    ...k.dam.map((tile) => ({ tile, cost: DAM_FEE, t: "dam" })),
  ];
  const verb = k.dam.length ? "Bangun tanggul" : "Hotfix",
    one = repairs.length === 1 ? repairs[0] : null,
    clinic = game.players.find((x) => x.id === you)?.pos ?? 0;
  const buttons = [
    repairs.length > 0 && (
      <button
        key="r"
        className="btn"
        onClick={() =>
          one ? act({ t: one.t, tile: one.tile }) : setPick(true)
        }
      >
        {one
          ? `${verb} ${theme.tiles[one.tile]} · ${one.cost}`
          : `${verb} (${repairs.length} petak)`}
      </button>
    ),
    k.vaccine && (
      <button key="v" className="btn" onClick={() => act({ t: "vaccine" })}>
        Beli vaksin dari {nameOf(owned(clinic)?.p ?? "")} · {VACCINE}
      </button>
    ),
    k.repay && (
      <button key="l" className="btn" onClick={() => act({ t: "repay" })}>
        Lunasi pinjol · {k.repay}
      </button>
    ),
    k.naga?.shop && k.naga.shop.length > 0 && (
      <button key="s" className="btn" onClick={() => setSmith(true)}>
        Pandai besi · {heroOf(k.naga, you)!.coupon} kupon
      </button>
    ),
    k.borrow && (
      <button key="b" className="btn" onClick={() => setLoan(true)}>
        Pinjol
      </button>
    ),
  ].filter(Boolean);
  if (!buttons.length) return null;
  return (
    <>
      <div className={`jr-actions even${buttons.length > 1 ? "" : " one"}`}>
        {buttons}
      </div>
      {pick && (
        <Modal label={verb} onClose={() => setPick(false)} className="info">
          <h2>{verb} di mana?</h2>
          <div className="picks">
            {repairs.map((x) => (
              <button
                key={x.tile}
                className="btn"
                onClick={() => {
                  act({ t: x.t, tile: x.tile });
                  setPick(false);
                }}
              >
                <b>{theme.tiles[x.tile]}</b>
                <small>bayar {x.cost}</small>
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => setPick(false)}>
            Nanti dulu
          </button>
        </Modal>
      )}
      {smith && <Smith game={game} you={you} onClose={() => setSmith(false)} />}
      {loan && (
        <Modal label="Pinjol" onClose={() => setLoan(false)} className="info">
          <h2>Ajukan pinjol?</h2>
          <PinjolTerms theme={theme} />
          <div className="choices">
            <button className="btn" onClick={() => setLoan(false)}>
              Nggak jadi
            </button>
            <button
              className="btn danger"
              onClick={() => {
                act({ t: "pinjol" });
                setLoan(false);
              }}
            >
              Ajukan
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export const PinjolTerms = ({ theme }: { theme: Theme }) => (
  <p>
    Langsung dapat <b>{PINJOL.get}</b>, utangnya <b>{PINJOL.owe}</b>. Tiap lewat{" "}
    {theme.tiles[0]} dipotong {PINJOL.pay}. Belum lunas dalam {PINJOL.rounds}{" "}
    putaran: uangmu diambil, dan kalau kurang petak termahalmu disita.
  </p>
);

/** Keterangan khas di lembar rincian petak */
export function TileNotes({
  game,
  theme,
  nameOf,
  i,
}: {
  game: JuraganView;
  theme: Theme;
  nameOf: Name;
  i: number;
}) {
  const k = game.khas,
    t = theme.board[i],
    area = areaRent(game.theme, theme.board, game.round, i),
    holder = k.records.find((x) => x.tile === i),
    group = t.t === "prop" ? t.group : -1;
  const fix = k.fix.find((x) => x.tile === i);
  return (
    <>
      {k.down.includes(i) &&
        (game.theme === "it" ? (
          <p>
            <b>500 Server Error:</b> tidak ada sewa dan tidak bisa dibangun.
            Lawan yang berhenti di sini memperbaikinya dan dapat {BOUNTY_FIX}.
          </p>
        ) : (
          <p>
            <b>Kebanjiran:</b> tidak ada sewa. Lewat sini kehilangan{" "}
            {FLOOD_SLOW} langkah.
          </p>
        ))}
      {fix && (
        <button
          className="btn primary"
          onClick={() => act({ t: "fix", tile: i })}
        >
          Hotfix · {fix.cost}
        </button>
      )}
      {k.dam.includes(i) && (
        <button
          className="btn primary"
          onClick={() => act({ t: "dam", tile: i })}
        >
          Bangun tanggul · {DAM_FEE}
        </button>
      )}
      {game.theme === "gunung" && area > 1 && (
        <p>
          <b>Panas bumi:</b> dekat lava, sewanya 1,5x.
        </p>
      )}
      {game.theme === "kos" && area !== 1 && (
        <p>
          <b>Tanggal tua:</b> sewanya{" "}
          {group === 0 || group === 3 ? "tinggal separuh" : "1,5x"}.
        </p>
      )}
      {k.nest.includes(i) && (
        <p>
          <b>Sarang zombie:</b> satu warna tertular semua. Lawan bayar{" "}
          {NEST_FEE}, pemiliknya bayar {NEST_CLEAN} untuk membersihkan.
        </p>
      )}
      {clinicsOf(theme).includes(i) && (
        <p>
          <b>Klinik:</b> kalau ada pemiliknya, kebal wabah. Pemilik sembuh
          gratis di sini, lawan yang tergigit bisa beli vaksin {VACCINE}.
        </p>
      )}
      {t.t === "boss" && game.khas.naga && (
        <>
          <p>
            <b>{SPOTS[t.kind ?? 0].name}:</b> {SPOTS[t.kind ?? 0].about}
          </p>
          <p className="muted">
            {game.players
              .filter((p) => !p.out)
              .map(
                (p) =>
                  `${nameOf(p.id)} ${(i - p.pos + 40) % 40 || 40} langkah lagi`,
              )
              .join(", ")}
            .
          </p>
        </>
      )}
      {t.t === "mini" && (
        <p>
          {holder ? (
            <>
              <b>Rekor dipegang {nameOf(holder.id)}.</b> Dia dapat {RECORD_FEE}{" "}
              tiap lawan gagal dapat nilai sempurna.
            </>
          ) : (
            "Belum ada pemegang rekor. Dapat nilai sempurna untuk merebutnya."
          )}
        </p>
      )}
    </>
  );
}

/** Satu paragraf aturan khas untuk "Cara menang" */
export function khasRules(theme: Theme): string {
  const start = theme.tiles[0];
  switch (theme.id) {
    case "it":
      return `Tiap ${DOWN_EVERY} putaran satu petak milik pemain down: tidak menagih sewa dan tidak bisa dibangun, sampai ${DOWN_LAST} putaran. Kalau yang kena utilitas atau transportasi, lahan terdekat ikut down. Pemilik bisa bayar hotfix di gilirannya, atau singgah. Lawan yang singgah memperbaikinya dan dapat ${BOUNTY_FIX}.`;
    case "jakarta":
      return `Tiap ${FLOOD_EVERY} putaran dua petak di sisi 2 dan 3 kebanjiran selama ${FLOOD_LAST} putaran. Sewanya mati, dan melewatinya dengan dadu menghabiskan ${FLOOD_SLOW} langkah.`;
    case "kos":
      return `Tiap putaran tanggalnya maju 5 hari. Tanggal 1 sampai 10 bangun diskon 20%. Tanggal 21 ke atas sewa tempat makan tinggal separuh, tapi sewa kos mahal dan ${theme.tiles[theme.board.findIndex((t) => t.t === "tax")]} 1,5x. Sewa sampai ${KASBON} boleh dikasbon: dibayar 120% waktu lewat ${start}, dan mengurangi total kekayaanmu sampai lunas. Satu kasbon sekali jalan.`;
    case "corporate":
      return `Tiap ${KPI_EVERY} putaran semua dapat KPI rahasia. Lulus: dapat ${KPI_BONUS} dan bebas pajak sekali. Gagal: gaji berikutnya dipotong separuh.`;
    case "wni":
      return `Tiap 5 putaran inflasi naik 20% (paling banyak 100%): sewa, biaya bangun, nilai bangunan, dan pajak ikut naik, gajinya tidak. Pinjol: dapat ${PINJOL.get}, utang ${PINJOL.owe}, dipotong ${PINJOL.pay} tiap lewat ${start}, dan harus lunas dalam ${PINJOL.rounds} putaran. Pinjaman biasa tetap ada, sekali saja.`;
    case "arcade":
      return `Nilai sempurna merebut rekor mesinnya. Pemegang rekor dapat ${RECORD_FEE} tiap lawan main di situ dan tidak sempurna; yang merebut rekor orang dapat 1 tiket. Sebelum main boleh taruhan ${STAKE}: nilai 2 atau 3 uangnya dobel, di bawah itu tidak dapat apa-apa dan bayar ${STAKE}.`;
    case "gunung":
      return `Petakmu yang bertanda bisa diselamatkan dengan tanggul, bayar ${DAM_FEE} sebelum lempar dadu. Lahan terdekat di kiri dan kanan lava sewanya 1,5x.`;
    case "dungeon": {
      const list = (xs: { name: string; about: string }[]) =>
        xs
          .map((x) => `${x.name} (${x.about.replace(/\.$/, "").toLowerCase()})`)
          .join(", ");
      return `Di petak serangan kamu pilih serang, serang nekat, atau siaga. Luka = dua dadu x8 + pedang, dan kamu dibayar setengah lukanya. Naganya membalas dan bisa memberi debuff. Pedang: +${WEAPONS.slice(
        1,
      )
        .map((x) => x.hit)
        .join("/")} luka. Zirah: balasan tinggal ${ARMORS.slice(1)
        .map((x) => `${Math.round(x.take * 100)}%`)
        .join(
          "/",
        )}. Enchant, satu per orang: ${list(Object.values(CHARMS))}. Buff: ${list(Object.values(BUFFS))}. Debuff: ${list(Object.values(HEXES))}. Alat dibeli di petak Pandai Besi (diskon 25%), atau pakai kupon sebelum lempar dadu; semua mulai dengan satu kupon dan dapat lagi tiap lewat ${start}. Peti, monster, dan sisik naga yang rontok tiap seperempat nyawanya juga memberi alat atau buff. Tiap ${BREATH_EVERY} putaran naga menyembur semua orang (${BREATH}, dikurangi zirah), yang paling banyak melukainya kena debuff, dan sebagian ruangan runtuh.`;
    }
    case "bajak":
      return `Tiap merampok atau menggali harta, bintang buronanmu naik (paling banyak 3). Tiap bintangmu menambah rampasanmu ${BOUNTY_UP}, tapi yang merampokmu dapat tambahan ${BOUNTY_HEAD} per bintang, dan bintangmu habis.`;
    case "zombie":
      return `Yang tergigit demam dan bayar ${FEVER} tiap giliran sampai sembuh. Satu warna tertular semua jadi sarang: lawan bayar ${NEST_FEE}, pemiliknya bayar ${NEST_CLEAN} untuk membersihkan. Klinik (Toko Obat, Apotek Tua, Klinik Gelap, Rumah Sakit, Laboratorium) yang punya pemilik kebal wabah, menyembuhkan pemiliknya, dan menjual vaksin ${VACCINE} ke lawan.`;
    case "orbit":
      return "Arah putaran berikutnya, maju atau mundur, selalu diumumkan duluan.";
    default:
      return "";
  }
}

/** Tanda khas untuk digambar di papan */
export const tileMarks = (game: JuraganView, theme: Theme) => ({
  down: game.khas.down,
  flood: game.theme === "jakarta",
  nest: game.khas.nest,
  warm: game.theme === "gunung" ? springs(theme.board) : [],
  clinic: clinicsOf(theme),
  crown: game.khas.records.map((x) => ({
    tile: x.tile,
    color: game.players.findIndex((p) => p.id === x.id),
  })),
});
export type TileMarks = ReturnType<typeof tileMarks>;
