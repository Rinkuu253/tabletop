import { LAIN_GUIDES } from "./lainguides";
import { useEffect, useState, type CSSProperties } from "react";
import { Art } from "./Art";
import { pakai } from "./rasa";
import {
  LEVEL_NAME,
  levelsOf,
  NO_LEVEL,
  type BotLevel,
} from "../../server/src/bots";
import { LEVELS } from "../../server/src/catur-rules";
import { BEST_OF, FIRST_TO, matchMode, readMode } from "../../server/src/pitch";
import { SEATS, seatsText } from "../../server/src/seats";
import { KILAT, THEMES, type ThemeId } from "../../server/src/juragan-data";
import type { GameId, RoomView } from "../../server/src/protocol";
import {
  CLASH,
  GOALS,
  goalOf,
  HOUSE,
  modeName,
  modeOf,
  presetOf,
  PRESETS,
  rulesOf,
  type RuleId,
  type Rules,
} from "../../server/src/uno-rules";
import {
  DARE_IDS,
  gambarMode,
  readGambar,
  type DareId,
} from "../../server/src/gambar-data";
import { DARES } from "./dares";
import {
  BEST,
  poolMode,
  poolName,
  readPool,
} from "../../server/src/pool-modes";
import { POOL_ART } from "./PoolBar";
import { ISENG_ART } from "./ularkartu";
import { Dot } from "./KartuMeja";
import { Modal } from "./Modal";
import { send } from "./net";
import { search } from "./cari";
import { SearchBox } from "./SearchBox";
import { Tiles } from "./Tiles";
import { deckOf } from "../../server/src/werewolf-data";
import { readMacanan } from "../../server/src/macanan";
import {
  carry,
  flipTheme,
  GROUPS,
  groupOf,
  themeRules,
  THEMES as MAP_THEMES,
  SEASON_CLASH,
  themesOf,
  themesOn,
  type ThemeId as MapTheme,
  readRempah,
  rempahMode,
  rulesOf as mapRules,
  ruleText,
  SIZE_IDS,
  SIZES,
  WORLDS,
  teamGoal,
  hasSea,
  type RuleId as MapRule,
  type SizeId,
} from "../../server/src/rempah-map";
import { ARMS, kapalMode, readKapal } from "../../server/src/kapal-map";
import { ARM_ART } from "./kapalart";
import { ruleArt, themeArt } from "./RempahKabar";
import { RuleGroups, RuleTiles, UNO_ART } from "./RuleTiles";
import { DuniaPicker } from "./JagatDunia";
import { JAGAT_GOALS, jagatMode, readJagat } from "../../server/src/jagat-data";
import { part } from "./part";
import { ENDS, FAMILIES, GAMES, siblings, type Option } from "./games";

const GambarGuide = part(() =>
  import("./GambarGuide").then((m) => m.GambarGuide),
);
const MagicGuide = part(() => import("./PoolBar").then((m) => m.MagicGuide));
const IsengGuide = part(() => import("./ularkartu").then((m) => m.IsengGuide));
const BomGuide = part(() => import("./BomGuide").then((m) => m.BomGuide));
const BohongGuide = part(() =>
  import("./PasarGuides").then((m) => m.BohongGuide),
);
const PasarGuide = part(() =>
  import("./PasarGuides").then((m) => m.PasarGuide),
);
const RecehGuide = part(() =>
  import("./PasarGuides").then((m) => m.RecehGuide),
);
const PermataGuide = part(() =>
  import("./PermataGuide").then((m) => m.PermataGuide),
);
const NelayanGuide = part(() =>
  import("./NelayanGuide").then((m) => m.NelayanGuide),
);
const DuelGuide = part(() => import("./DuelGuide").then((m) => m.DuelGuide));
const KeretaGuide = part(() =>
  import("./KeretaGuide").then((m) => m.KeretaGuide),
);
const FrontGuide = part(() => import("./FrontGuide").then((m) => m.FrontGuide));
const MahjongGuide = part(() => import("./Guide").then((m) => m.MahjongGuide));
const PadangGuide = part(() =>
  import("./PadangGuide").then((m) => m.PadangGuide),
);
const WerewolfGuide = part(() =>
  import("./WerewolfGuide").then((m) => m.WerewolfGuide),
);
const EmpatSatuGuide = part(() =>
  import("./KartuGuides").then((m) => m.EmpatSatuGuide),
);
const TrufGuide = part(() => import("./KartuGuides").then((m) => m.TrufGuide));
const MacananGuide = part(() =>
  import("./JawaGuides").then((m) => m.MacananGuide),
);
const SurakartaGuide = part(() =>
  import("./JawaGuides").then((m) => m.SurakartaGuide),
);
const CaturGuide = part(() =>
  import("./PapanGuides").then((m) => m.CaturGuide),
);
const HalmaGuide = part(() =>
  import("./PapanGuides").then((m) => m.HalmaGuide),
);
const KapalGuide = part(() =>
  import("./PapanGuides").then((m) => m.KapalGuide),
);
const BalikGuide = part(() => import("./DuaGuides").then((m) => m.BalikGuide));
const LabirinGuide = part(() =>
  import("./DuaGuides").then((m) => m.LabirinGuide),
);
const KampungGuide = part(() =>
  import("./KampungGuide").then((m) => m.KampungGuide),
);
const CardGuide = part(() =>
  import("./MonopolyCards").then((m) => m.CardGuide),
);
const RempahGuide = part(() =>
  import("./RempahGuide").then((m) => m.RempahGuide),
);
const JagatGuide = part(() => import("./JagatGuide").then((m) => m.JagatGuide));

const ROLES: Option[] = [
  {
    id: "acak",
    name: "Diundi",
    about: "Lempar koin menentukan siapa yang jadi macan.",
  },
  { id: "macan", name: "Macan", about: "Host memegang macan." },
  { id: "orang", name: "Orang", about: "Host memimpin orang-orang." },
];

/** Waktu tiap langkah catur, dalam detik */
const PACES: Option[] = [
  { id: "180", name: "Santai", about: "3 menit tiap langkah." },
  { id: "60", name: "Normal", about: "1 menit tiap langkah." },
  { id: "20", name: "Kilat", about: "20 detik tiap langkah." },
];
const BOT_ABOUT: Record<BotLevel, string> = {
  pemula: "Baru belajar, langkahnya sering asal.",
  mudah: "Sering salah langkah. Cocok untuk yang baru belajar mainnya.",
  sedang: "Lawan yang wajar, kadang masih keliru.",
  sulit:
    "Main serius dan memikirkan langkah lawan. Tetap tidak mengintip yang kamu sembunyikan.",
};

function Choice({
  legend,
  name,
  options,
  value,
  onPick,
  disabled,
}: {
  legend: string;
  name: string;
  options: Option[];
  value: string;
  onPick: (x: string) => void;
  disabled: boolean;
}) {
  return (
    <fieldset className="modes" disabled={disabled}>
      <legend>{legend}</legend>
      <div className="chips">
        {options.map((o) => (
          <label key={o.id} className={o.id === value ? "on" : ""}>
            <input
              type="radio"
              name={name}
              checked={o.id === value}
              onChange={() => onPick(o.id)}
            />
            {o.name}
          </label>
        ))}
      </div>
      <p>{options.find((o) => o.id === value)?.about}</p>
    </fieldset>
  );
}

/** Satu tingkat untuk semua bot di meja */
function BotPicker({ view, disabled }: { view: RoomView; disabled: boolean }) {
  const all = levelsOf(view.gameId, view.mode);
  // Yang bukan host cukup melihat tingkatnya kalau memang ada botnya
  if (disabled && !view.seats.some((s) => s.bot)) return null;
  if (!all.length)
    return <p className="muted bot-note">{NO_LEVEL[view.gameId]}</p>;
  const about = (l: BotLevel) =>
    view.gameId === "catur" ? LEVELS[l].about : BOT_ABOUT[l];
  return (
    <Choice
      legend="Tingkat bot"
      name="level"
      options={all.map((l) => ({
        id: l,
        name: LEVEL_NAME[l],
        about: about(l),
      }))}
      value={view.level}
      disabled={disabled}
      onPick={(x) => send("level", x)}
    />
  );
}

function Stepper({
  label,
  unit,
  options,
  value,
  onPick,
  disabled,
}: {
  label: string;
  unit: string;
  options: number[];
  value: number;
  onPick: (n: number) => void;
  disabled: boolean;
}) {
  const i = options.indexOf(value);
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button
        type="button"
        aria-label={`Kurangi ${label}`}
        disabled={disabled || i <= 0}
        onClick={() => onPick(options[i - 1])}
      >
        −
      </button>
      <b aria-live="polite">{value}</b>
      <button
        type="button"
        aria-label={`Tambah ${label}`}
        disabled={disabled || i >= options.length - 1}
        onClick={() => onPick(options[i + 1])}
      >
        +
      </button>
      <small>{unit}</small>
    </div>
  );
}

function MatchPicker({ mode, disabled }: { mode: string; disabled: boolean }) {
  const { bestOf, firstTo } = readMode(mode);
  return (
    <div className="match">
      <Stepper
        label="Best of"
        unit="babak"
        options={BEST_OF}
        value={bestOf}
        disabled={disabled}
        onPick={(n) => setMode(matchMode(n, firstTo))}
      />
      <Stepper
        label="First to"
        unit="gol"
        options={FIRST_TO}
        value={firstTo}
        disabled={disabled}
        onPick={(n) => setMode(matchMode(bestOf, n))}
      />
      <p>
        {bestOf > 1
          ? `Menang ${(bestOf + 1) / 2} babak dari ${bestOf}. Tiap babak `
          : "Satu babak, "}
        {firstTo === 1
          ? "gol pertama menang."
          : `duluan ${firstTo} gol menang.`}
      </p>
    </div>
  );
}

const LENGTHS: Option[] = GOALS.map((g) => ({
  id: `${g}`,
  name: g ? `Sampai ${g} poin` : "Satu ronde",
  about: g
    ? `Pemenang ronde dapat poin dari sisa kartu semua lawan. Duluan ${g} poin menang.`
    : "Sekali main. Kartu habis duluan langsung menang.",
}));

/** Aturan rumah UNO: mulai dari paket, lalu centang sesukanya */
function UnoPicker({ mode, disabled }: { mode: string; disabled: boolean }) {
  const on = rulesOf(mode),
    goal = goalOf(mode),
    preset = presetOf(mode);
  const pick = (rules: Rules, to = goal) => setMode(modeOf(rules, to));
  const flip = (id: RuleId) =>
    pick({
      ...on,
      [id]: !on[id],
      ...(!on[id] && CLASH[id] ? { [CLASH[id]!]: false } : {}),
    });
  return (
    <>
      <fieldset className="modes" disabled={disabled}>
        <legend>Paket aturan</legend>
        <div className="chips">
          {PRESETS.map((p) => (
            <label key={p.id} className={p === preset ? "on" : ""}>
              <input
                type="radio"
                name="mode"
                checked={p === preset}
                onChange={() => pick(rulesOf(p.id))}
              />
              {p.name}
            </label>
          ))}
          {!preset && <label className="on">{modeName(modeOf(on))}</label>}
        </div>
      </fieldset>
      <Choice
        legend="Lama main"
        name="goal"
        options={LENGTHS}
        value={`${goal}`}
        disabled={disabled}
        onPick={(x) => pick(on, Number(x))}
      />
      <RuleTiles
        legend="Aturan rumah"
        disabled={disabled}
        onFlip={(id) => flip(id as RuleId)}
        rules={HOUSE.map((h) => {
          const foe = CLASH[h.id];
          return {
            id: h.id,
            name: h.name,
            on: on[h.id],
            ...UNO_ART[h.id],
            about:
              h.about +
              (foe
                ? ` Tidak bisa bareng ${HOUSE.find((x) => x.id === foe)!.name}.`
                : ""),
          };
        })}
      />
    </>
  );
}

const DECKS: Option[] = [
  {
    id: "klasik",
    name: "Klasik",
    about:
      "Serigala, penerawang, penjaga, dan warga. Cocok untuk yang baru pertama main.",
  },
  {
    id: "rame",
    name: "Rame",
    about:
      "Ditambah pemburu, dan dukun mulai dari 7 pemain. Lebih banyak kejutan.",
  },
];
const TALKS: Option[] = [
  ["1", "1 menit", "Cepat, cocok kalau banyak bot."],
  ["2", "2 menit", "Cukup untuk saling tuduh."],
  ["4", "4 menit", "Untuk yang doyan debat panjang."],
].map(([id, name, about]) => ({
  id,
  name,
  about: `${about} Bisa dipercepat kalau semua setuju.`,
}));
const DRAWS: Option[] = [
  ["1", "1 putaran"],
  ["2", "2 putaran"],
  ["3", "3 putaran"],
].map(([id, name]) => ({
  id,
  name,
  about: `Tiap orang menggambar ${id} kali.`,
}));
const PENS: Option[] = [
  ["60", "60 detik", "Buru-buru, gambarnya pasti lucu."],
  ["80", "80 detik", "Pas untuk kebanyakan orang."],
  ["120", "120 detik", "Santai, bisa menggambar rapi."],
].map(([id, name, about]) => ({ id, name, about }));

/** Truf: siapa setim dengan siapa. Yang duduk berhadapan (kursi 1 dan 3, 2 dan 4) satu tim */
/** Dua tim yang duduk selang-seling. Truf menukar pasangan, Jalur Rempah mengacaknya karena bisa berenam */
function Pairs({
  view,
  disabled,
  mix = false,
}: {
  view: RoomView;
  disabled: boolean;
  mix?: boolean;
}) {
  const full = view.seats.length >= 4,
    side = (k: number) =>
      (view.seats.length > 4 ? [0, 2, 4] : [0, 2]).map((i) => who(i + k));
  const who = (i: number) => {
    const s = view.seats[i];
    return (
      <b key={i} className={s ? "" : "none"}>
        {s && <Dot view={view} id={s.id} />}
        <span>{s ? (s.id === view.you ? "Kamu" : s.name) : "Diisi bot"}</span>
      </b>
    );
  };
  return (
    <section className="pairs" aria-label="Tim">
      <h3>{mix ? "Tim" : "Tim, yang duduk berhadapan"}</h3>
      <div>
        <span style={{ "--c": "var(--kunyit)" } as CSSProperties}>
          {side(0)}
        </span>
        lawan
        <span style={{ "--c": "var(--cabai)" } as CSSProperties}>
          {side(1)}
        </span>
      </div>
      {!disabled && (
        <button
          type="button"
          className="btn"
          disabled={!full}
          onClick={() => send("pairs")}
        >
          {mix ? "Acak tim" : "Tukar pasangan"}
        </button>
      )}
      {!disabled && !full && (
        <p>
          Isi dulu keempat kursinya, dengan teman atau bot, untuk{" "}
          {mix ? "mengacak tim" : "menukar pasangan"}.
        </p>
      )}
    </section>
  );
}

/** Jagat Rempah: cuma ukuran peta dan target */
function JagatPicker({
  view,
  disabled,
}: {
  view: RoomView;
  disabled: boolean;
}) {
  // Meja yang dibuat sebelum peta samudra ada ikut pindah begitu targetnya dipilih
  const { goal, size: asked } = readJagat(view.mode),
    size = (WORLDS as readonly string[]).includes(asked) ? asked : WORLDS[0];
  return (
    <>
      <DuniaPicker
        size={size}
        disabled={disabled}
        onPick={(x) =>
          setMode(
            jagatMode(
              x,
              JAGAT_GOALS[x].includes(goal) && x !== "raya" && size !== "raya"
                ? goal
                : JAGAT_GOALS[x][0],
            ),
          )
        }
      />
      <Choice
        legend="Target"
        name="jagat-goal"
        options={[...JAGAT_GOALS[size]]
          .sort((a, b) => a - b)
          .map((n) => ({
            id: `${n}`,
            name: `${n} poin`,
            about:
              n === JAGAT_GOALS[size][0]
                ? "Target yang pas untuk ukuran ini."
                : n < JAGAT_GOALS[size][0]
                  ? "Lebih singkat."
                  : "Jelajah sampai habis. Kalau petanya penuh duluan, poin terbanyak yang menang.",
          }))}
        value={`${goal}`}
        disabled={disabled}
        onPick={(x) => setMode(jagatMode(size, Number(x)))}
      />
    </>
  );
}

/** Jalur Rempah: ukuran peta, dan target poin yang cocok untuk ukuran itu */
function MapPicker({ view, disabled }: { view: RoomView; disabled: boolean }) {
  const { mode } = view,
    { size, goal, extra } = readRempah(mode),
    goals = SIZES[size].goals,
    themes = themesOn(size, extra),
    themed = themes.flatMap((id) => themeRules(id, size)),
    loose = extra.filter((id) => !themed.includes(id)).length;
  const long = SIZES[size].long,
    about = (n: number) =>
      long.includes(n)
        ? n < 36
          ? "Main panjang. Kampung, bandar, jalur, dan kartunya ditambah."
          : n === long.at(-1)
            ? "Jelajah sampai habis. Paling lama, dan kalau petanya penuh duluan, poin terbanyak yang menang."
            : "Jelajah peta. Cukup waktu untuk merintis hampir semua pulau."
        : n === goals[0]
          ? "Target yang pas untuk ukuran ini."
          : n < goals[0]
            ? "Lebih singkat."
            : "Lebih lama, cukup waktu untuk menguasai peta.";
  return (
    <>
      <Choice
        legend="Ukuran peta"
        name="map-size"
        options={SIZE_IDS.map((id) => ({
          id,
          name: SIZES[id].name,
          about: SIZES[id].about,
        }))}
        value={size}
        disabled={disabled}
        onPick={(x) =>
          setMode(
            rempahMode(
              x as SizeId,
              SIZES[x as SizeId].goals[0],
              carry(size, x as SizeId, extra),
            ),
          )
        }
      />
      <Choice
        legend="Target"
        name="map-goal"
        options={[...goals, ...long]
          .sort((a, b) => a - b)
          .map((n) => ({
            id: `${n}`,
            name: `${n} poin`,
            about: extra.includes("tim")
              ? `Tim berdua butuh ${teamGoal(n, 2)} poin${SIZES[size].seats > 4 ? `, tim bertiga ${teamGoal(n, 3)} poin` : ""}.`
              : about(n),
          }))}
        value={`${goal}`}
        disabled={disabled}
        onPick={(x) => setMode(rempahMode(size, Number(x), extra))}
      />
      <RuleTiles
        tight
        legend="Tema"
        disabled={disabled}
        state={
          themes.length
            ? `${themes.length} tema${loose ? `, ${loose} tambahan` : ""}`
            : loose
              ? "Racikan sendiri"
              : "Mode normal"
        }
        hint="Tema menyalakan beberapa aturan sekaligus, dan boleh digabung. Isinya bisa diubah di bawah."
        onFlip={(id) =>
          setMode(
            rempahMode(size, goal, flipTheme(size, extra, id as MapTheme)),
          )
        }
        rules={themesOf(size).map((id) => ({
          id,
          ...themeArt(id),
          name: MAP_THEMES[id].name,
          about: `${MAP_THEMES[id].about} Isinya: ${themeRules(id, size)
            .map((r) => ruleText(r).name)
            .join(", ")}.`,
          on: themes.includes(id),
        }))}
      />
      <RuleGroups
        legend="Aturan tambahan"
        none="Mode normal"
        disabled={disabled}
        onSet={(ids, on) =>
          setMode(
            rempahMode(
              size,
              goal,
              on
                ? [...extra, ...(ids as MapRule[])]
                : extra.filter((id) => !ids.includes(id)),
            ),
          )
        }
        rules={mapRules(size).map((id) => ({
          id,
          ...ruleText(id),
          ...ruleArt(id),
          on: extra.includes(id),
          ...(extra.includes("iklim") && SEASON_CLASH.includes(id as never)
            ? {
                off: "Sedang digantikan Empat musim, supaya panennya tidak bertabrakan. Matikan Empat musim kalau mau memakainya.",
              }
            : {}),
          group: GROUPS[groupOf(id)],
        }))}
      />
      {extra.includes("tim") && <Pairs view={view} disabled={disabled} mix />}
    </>
  );
}

/** Perang Kapal: mode, dan senjata khusus yang boleh dipakai */
function FleetPicker({ mode, disabled }: { mode: string; disabled: boolean }) {
  const k = readKapal(mode),
    g = GAMES.find((x) => x.id === "kapal")!;
  return (
    <>
      <Choice
        legend={g.modeLabel!}
        name="mode"
        options={g.modes!}
        value={k.mode}
        disabled={disabled}
        onPick={(x) => setMode(kapalMode(x as typeof k.mode, k.arms))}
      />
      <RuleTiles
        legend="Senjata khusus"
        disabled={disabled}
        onFlip={(id) =>
          setMode(
            kapalMode(
              k.mode,
              ARMS.map((a) => a.id).filter(
                (a) => k.arms.includes(a) !== (a === id),
              ),
            ),
          )
        }
        rules={ARMS.map((a) => ({
          id: a.id,
          name: a.name,
          on: k.arms.includes(a.id),
          ...ARM_ART[a.id],
          about: `${a.about} Sekali pakai untuk tiap pemain.`,
        }))}
      />
    </>
  );
}

const RACKS: Option[] = [
  {
    id: "8",
    name: "8-Ball",
    about: "Habiskan tujuh bola kelompokmu, lalu masukkan bola 8.",
  },
  {
    id: "9",
    name: "9-Ball",
    about:
      "Lebih cepat. Selalu kena angka terkecil duluan, dan siapa pun yang memasukkan bola 9 menang.",
  },
];
const SETS: Option[] = BEST.map((n) => ({
  id: `${n}`,
  name: n === 1 ? "Satu babak" : `Best of ${n}`,
  about:
    n === 1
      ? "Sekali main, langsung ketahuan pemenangnya."
      : `Duluan menang ${(n + 1) / 2} babak.`,
}));
function PoolPicker({ mode, disabled }: { mode: string; disabled: boolean }) {
  const now = readPool(mode),
    pick = (x: Partial<typeof now>) => setMode(poolMode({ ...now, ...x })),
    [guide, setGuide] = useState(false);
  return (
    <>
      <Choice
        legend="Permainan"
        name="rack"
        options={RACKS}
        value={now.nine ? "9" : "8"}
        disabled={disabled}
        onPick={(x) => pick({ nine: x === "9" })}
      />
      <Choice
        legend="Babak"
        name="sets"
        options={SETS}
        value={`${now.bestOf}`}
        disabled={disabled}
        onPick={(x) => pick({ bestOf: Number(x) })}
      />
      <RuleTiles
        legend="Aturan tambahan"
        disabled={disabled}
        onFlip={() => pick({ magic: !now.magic })}
        rules={[
          {
            id: "magic",
            name: "Bola kacau",
            on: now.magic,
            ...POOL_ART,
            about:
              "Beberapa bola punya efek sendiri: ada yang meledak, berat, licin, memantul, pindah sendiri, dan ada yang memberi hadiah.",
          },
        ]}
      />
      <button
        type="button"
        className="link guide-link"
        onClick={() => setGuide(true)}
      >
        Lihat semua bola kacau
      </button>
      {guide && <MagicGuide onClose={() => setGuide(false)} />}
    </>
  );
}
function UlarPicker({ mode, disabled }: { mode: string; disabled: boolean }) {
  const on = mode === "kartu",
    [guide, setGuide] = useState(false);
  return (
    <>
      <RuleTiles
        legend="Aturan tambahan"
        disabled={disabled}
        onFlip={() => setMode(on ? "biasa" : "kartu")}
        rules={[
          {
            id: "kartu",
            name: "Kartu iseng",
            on,
            ...ISENG_ART.tukar,
            about:
              "Tiap pemain pegang kartu untuk menolong diri atau mengerjai lawan, seperti tukar posisi dan pasang ular kecil. Petak kado memberi kartu baru.",
          },
        ]}
      />
      <button
        type="button"
        className="link guide-link"
        onClick={() => setGuide(true)}
      >
        Lihat semua kartu iseng
      </button>
      {guide && <IsengGuide onClose={() => setGuide(false)} />}
    </>
  );
}

/** Game yang sedang dipilih, dan rak untuk menggantinya */
function Picked({
  view,
  disabled,
  art,
}: {
  view: RoomView;
  disabled: boolean;
  art: boolean;
}) {
  const [open, setOpen] = useState(false);
  const g = GAMES.find((x) => x.id === view.gameId)!;
  const people = view.seats.filter((s) => !s.bot).length;
  const [q, setQ] = useState("");
  const found = search(
    GAMES.map((x) => ({ ...x, solo: false, seats: SEATS[x.id] })),
    q,
  );
  return (
    <section className={art ? "picked" : "picked plain"} aria-label="Game">
      {art && <Art id={g.id} />}
      <div>
        <h2>{g.name}</h2>
        <p>{g.about}</p>
        <small>{seatsText(g.id)} pemain</small>
        {!disabled && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setQ("");
              setOpen(true);
            }}
          >
            Ganti game
          </button>
        )}
      </div>
      {open && (
        <Modal
          label="Pilih game"
          className="rack"
          onClose={() => setOpen(false)}
        >
          <header>
            <h2>Pilih game</h2>
            <button
              type="button"
              className="btn"
              onClick={() => setOpen(false)}
            >
              Tutup
            </button>
          </header>
          <SearchBox value={q} onChange={setQ} />
          {!found.length && <p className="none">Tidak ada game yang cocok.</p>}
          <Tiles
            games={found}
            value={g.id}
            people={people}
            onPick={(id) => {
              setOpen(false);
              if (id !== g.id) send("game", id);
            }}
          />
        </Modal>
      )}
    </section>
  );
}

let onMode: ((mode: string) => void) | null = null;
const setMode = (mode: string) => {
  onMode?.(mode);
  send("mode", mode);
};
/** Mode yang baru ditekan langsung berlaku di layar, tanpa menunggu server. Kalau tidak, dua ketukan cepat sama-sama berangkat dari mode lama dan yang pertama hilang */
function useMode(view: RoomView): RoomView {
  const [sent, setSent] = useState<{ game: GameId; mode: string } | null>(null);
  useEffect(() => {
    const f = (mode: string) => setSent({ game: view.gameId, mode });
    onMode = f;
    return () => {
      if (onMode === f) onMode = null;
    };
  }, [view.gameId]);
  useEffect(() => {
    if (sent?.mode === view.mode) setSent(null);
  }, [sent, view.mode]);
  // Server menolak atau pesannya hilang: kembali ke yang sebenarnya
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(null), 2500);
    return () => clearTimeout(t);
  }, [sent]);
  return sent?.game === view.gameId ? { ...view, mode: sent.mode } : view;
}

/** `art`: false kalau gambarnya sudah tampil besar di tempat lain, seperti di lobby */
export function GamePicker({
  view: real,
  art = true,
}: {
  view: RoomView;
  art?: boolean;
}) {
  const view = useMode(real);
  pakai(view.gameId === "jagat" ? readJagat(view.mode).size : null);
  const disabled = view.host !== view.you;
  const g = GAMES.find((x) => x.id === view.gameId)!;
  const [guide, setGuide] = useState(false),
    [how, setHow] = useState(false),
    Lain = LAIN_GUIDES[g.id];
  return (
    <>
      <Picked view={view} disabled={disabled} art={art} />
      {Lain && (
        <button className="link guide-link" onClick={() => setHow(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {Lain && how && <Lain mode={view.mode} onClose={() => setHow(false)} />}
      {g.id === "mahjong" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Buka panduan mahjong
        </button>
      )}
      {g.id === "bom" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {(g.id === "pasar" || g.id === "bohong" || g.id === "receh") && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "pasar" && (
        <PasarGuide onClose={() => setGuide(false)} />
      )}
      {guide && g.id === "bohong" && (
        <BohongGuide onClose={() => setGuide(false)} />
      )}
      {guide && g.id === "receh" && (
        <RecehGuide onClose={() => setGuide(false)} />
      )}
      {g.id === "receh" && (
        <p className="muted bot-note">
          Paling seru dengan sesama orang. Bot memilih kartunya asal, dan juri
          bot ikut yang paling banyak ditertawakan.
        </p>
      )}
      {guide && g.id === "bom" && <BomGuide onClose={() => setGuide(false)} />}
      {g.id === "duel" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "duel" && (
        <DuelGuide onClose={() => setGuide(false)} />
      )}
      {g.id === "permata" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "permata" && (
        <PermataGuide onClose={() => setGuide(false)} />
      )}
      {g.id === "jagat" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "jagat" && (
        <JagatGuide {...readJagat(view.mode)} onClose={() => setGuide(false)} />
      )}
      {g.id === "jagat" && <JagatPicker view={view} disabled={disabled} />}
      {g.id === "rempah" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {(g.id === "truf" || g.id === "empatsatu") && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "truf" && (
        <TrufGuide onClose={() => setGuide(false)} />
      )}
      {guide && g.id === "empatsatu" && (
        <EmpatSatuGuide onClose={() => setGuide(false)} />
      )}
      {g.id === "truf" && <Pairs view={view} disabled={disabled} />}
      {g.id === "kampung" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "kampung" && (
        <KampungGuide mode={view.mode} onClose={() => setGuide(false)} />
      )}
      {(g.id === "catur" ||
        g.id === "kapal" ||
        g.id === "halma" ||
        g.id === "macanan" ||
        g.id === "surakarta") && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Buka panduan {g.name}
        </button>
      )}
      {guide && g.id === "catur" && (
        <CaturGuide onClose={() => setGuide(false)} />
      )}
      {guide && g.id === "kapal" && (
        <KapalGuide onClose={() => setGuide(false)} />
      )}
      {guide && g.id === "halma" && (
        <HalmaGuide
          men={Number(view.mode) || 6}
          onClose={() => setGuide(false)}
        />
      )}
      {guide && g.id === "macanan" && (
        <MacananGuide onClose={() => setGuide(false)} />
      )}
      {guide && g.id === "surakarta" && (
        <SurakartaGuide onClose={() => setGuide(false)} />
      )}
      {(g.id === "labirin" || g.id === "balik") && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "labirin" && (
        <LabirinGuide mode={view.mode} onClose={() => setGuide(false)} />
      )}
      {guide && g.id === "balik" && (
        <BalikGuide onClose={() => setGuide(false)} />
      )}
      {g.id === "padang" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "padang" && (
        <PadangGuide onClose={() => setGuide(false)} />
      )}
      {g.id === "nelayan" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "nelayan" && (
        <NelayanGuide mode={view.mode} onClose={() => setGuide(false)} />
      )}
      {g.id === "kereta" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "kereta" && (
        <KeretaGuide onClose={() => setGuide(false)} />
      )}
      {g.id === "front" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Baru pertama main? Buka panduannya
        </button>
      )}
      {guide && g.id === "front" && (
        <FrontGuide onClose={() => setGuide(false)} />
      )}
      <BotPicker view={view} disabled={disabled} />
      {g.id === "macanan" &&
        (({ tigers, role }) => (
          <>
            <Choice
              legend="Macan"
              name="tigers"
              options={g.modes!}
              value={`${tigers}`}
              disabled={disabled}
              onPick={(x) => setMode(`${x}-${role}`)}
            />
            <Choice
              legend="Peran host"
              name="role"
              options={ROLES}
              value={role}
              disabled={disabled}
              onPick={(x) => setMode(`${tigers}-${x}`)}
            />
          </>
        ))(readMacanan(view.mode))}
      {g.id === "catur" && (
        <Choice
          legend="Waktu"
          name="pace"
          options={PACES}
          value={view.mode}
          disabled={disabled}
          onPick={(x) => setMode(x)}
        />
      )}
      {guide && g.id === "rempah" && (
        <RempahGuide
          {...readRempah(view.mode)}
          onClose={() => setGuide(false)}
        />
      )}
      {g.id === "rempah" && <MapPicker view={view} disabled={disabled} />}
      {g.id === "juragan" && (
        <button className="link guide-link" onClick={() => setGuide(true)}>
          Lihat semua kartu dan efeknya
        </button>
      )}
      {guide && g.id === "juragan" && (
        <CardGuide
          theme={view.mode.split("-")[0] as ThemeId}
          onClose={() => setGuide(false)}
        />
      )}
      {guide && g.id === "mahjong" && (
        <MahjongGuide onClose={() => setGuide(false)} />
      )}
      {g.id === "juragan" &&
        (([theme, end]) => (
          <>
            <Choice
              legend="Tema"
              name="theme"
              options={FAMILIES}
              value={siblings(theme as ThemeId)[0].id}
              disabled={disabled}
              onPick={(x) => setMode(`${x}-${end}`)}
            />
            {THEMES[theme as ThemeId].family && (
              <Choice
                legend="Mode"
                name="theme-mode"
                options={siblings(theme as ThemeId).map((t) => ({
                  id: t.id,
                  name: t.mode!,
                  about: t.about,
                }))}
                value={theme}
                disabled={disabled}
                onPick={(x) => setMode(`${x}-${end}`)}
              />
            )}
            <Choice
              legend="Selesai"
              name="end"
              options={ENDS}
              value={end}
              disabled={disabled}
              onPick={(x) => setMode(`${theme}-${x}`)}
            />
          </>
        ))(view.mode.split("-"))}
      {g.id === "werewolf" &&
        (([set, talk]) => (
          <>
            <button className="link guide-link" onClick={() => setGuide(true)}>
              Baru pertama main? Buka panduannya
            </button>
            {guide && (
              <WerewolfGuide
                deck={deckOf(Math.max(view.minSeats, view.seats.length), set)}
                onClose={() => setGuide(false)}
              />
            )}
            <Choice
              legend="Peran"
              name="deck"
              options={DECKS}
              value={set}
              disabled={disabled}
              onPick={(x) => setMode(`${x}-${talk}`)}
            />
            <Choice
              legend="Waktu ngobrol tiap siang"
              name="talk"
              options={TALKS}
              value={talk}
              disabled={disabled}
              onPick={(x) => setMode(`${set}-${x}`)}
            />
            <p className="muted bot-note">
              Paling seru dengan sesama orang. Bot bisa ikut mengisi kursi, tapi
              tidak bisa membaca obrolan.
            </p>
          </>
        ))(view.mode.split("-"))}
      {g.id === "gambar" &&
        (({ rounds, seconds, dares }) => (
          <>
            <button className="link guide-link" onClick={() => setGuide(true)}>
              Baru pertama main? Buka panduannya
            </button>
            {guide && <GambarGuide onClose={() => setGuide(false)} />}
            <Choice
              legend="Lama main"
              name="rounds"
              options={DRAWS}
              value={`${rounds}`}
              disabled={disabled}
              onPick={(x) => setMode(gambarMode(x, seconds, dares))}
            />
            <Choice
              legend="Waktu menggambar"
              name="seconds"
              options={PENS}
              value={`${seconds}`}
              disabled={disabled}
              onPick={(x) => setMode(gambarMode(rounds, x, dares))}
            />
            <RuleTiles
              legend="Tantangan acak"
              disabled={disabled}
              rules={DARE_IDS.map((id) => ({
                id,
                on: dares.includes(id),
                ...DARES[id],
              }))}
              onFlip={(id) =>
                setMode(
                  gambarMode(
                    rounds,
                    seconds,
                    dares.includes(id as DareId)
                      ? dares.filter((d) => d !== id)
                      : [...dares, id as DareId],
                  ),
                )
              }
            />
            {dares.length > 0 && (
              <p className="muted bot-note">
                {dares.length > 1
                  ? "Tiap gambar dapat salah satu tantangan yang menyala, diundi sebelum memilih kata."
                  : "Tantangan ini berlaku untuk semua gambar."}
              </p>
            )}
            <p className="muted bot-note">
              Paling seru dengan sesama orang. Bot menggambar dari koleksi yang
              sudah jadi, dan menebak dari jumlah huruf.
            </p>
          </>
        ))(readGambar(view.mode))}
      {g.id === "satu" && <UnoPicker mode={view.mode} disabled={disabled} />}
      {g.id === "pool" && <PoolPicker mode={view.mode} disabled={disabled} />}
      {g.id === "ular" && <UlarPicker mode={view.mode} disabled={disabled} />}
      {g.id === "bola" && <MatchPicker mode={view.mode} disabled={disabled} />}
      {g.id === "kapal" && <FleetPicker mode={view.mode} disabled={disabled} />}
      {g.modes && g.id !== "kapal" && g.id !== "macanan" && (
        <Choice
          legend={g.modeLabel!}
          name="mode"
          options={g.modes}
          value={view.mode}
          disabled={disabled}
          onPick={(x) => setMode(x)}
        />
      )}
    </>
  );
}
