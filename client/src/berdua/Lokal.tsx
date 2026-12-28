// Game meja yang dimainkan berdua di satu HP: pilih nama dan mode, lalu layar game yang biasa dengan aturan yang jalan di sini (meja.ts).
import { useEffect, useRef, useState } from "react";
import { Balik as BalikGame } from "../../../server/src/balik";
import { Bola as BolaGame } from "../../../server/src/bola";
import { Catur as CaturGame, CATUR_MODES } from "../../../server/src/catur";
import { Congklak as CongklakGame } from "../../../server/src/congklak";
import type { Game, Rng } from "../../../server/src/game";
import { Gundu as GunduGame } from "../../../server/src/gundu";
import { Halma as HalmaGame } from "../../../server/src/halma";
import { Labirin as LabirinGame } from "../../../server/src/labirin";
import { Macanan as MacananGame } from "../../../server/src/macanan";
import { matchMode, readMode } from "../../../server/src/pitch";
import { Pool as PoolGame } from "../../../server/src/pool";
import { poolMode, readPool } from "../../../server/src/pool-modes";
import type { RoomView, XoxMode } from "../../../server/src/protocol";
import { Surakarta as SurakartaGame } from "../../../server/src/surakarta";
import { Xox as XoxGame } from "../../../server/src/xox";
import { Balik } from "../Balik";
import { Bola } from "../Bola";
import { Catur } from "../Catur";
import { Congklak } from "../Congklak";
import { GAMES } from "../GamePicker";
import { Gundu } from "../Gundu";
import { Halma } from "../Halma";
import { Labirin } from "../Labirin";
import { Macanan } from "../Macanan";
import { calm, useNewEvents, useTurnSound } from "../parts";
import { Pool } from "../Pool";
import { announce, Shouts } from "../Show";
import { Surakarta } from "../Surakarta";
import { Xox } from "../Xox";
import { closeDuo } from "../sendiri/route";
import { IDS, useMeja } from "./meja";
import { Setup, Winner, useNames } from "./layar";
import type { Duel } from "./list";

export type TableId =
  | "pool"
  | "bola"
  | "catur"
  | "gundu"
  | "xox"
  | "congklak"
  | "balik"
  | "macanan"
  | "surakarta"
  | "labirin"
  | "halma";

interface Option {
  id: string;
  name: string;
}
const own = (id: TableId): Option[] =>
  GAMES.find((g) => g.id === id)?.modes ?? [];
const TABLES: Record<
  TableId,
  { modes: Option[]; make: (mode: string, first: number, rng: Rng) => Game }
> = {
  pool: {
    modes: [
      { id: "8", name: "8-Ball" },
      { id: "9", name: "9-Ball" },
      { id: "8k", name: "8-Ball bola kacau" },
      { id: "9k", name: "9-Ball bola kacau" },
    ].map((m) => ({
      ...m,
      id: poolMode({
        nine: m.id[0] === "9",
        magic: m.id.endsWith("k"),
        bestOf: 1,
      }),
    })),
    make: (mode, first, rng) => {
      const { bestOf, nine, magic } = readPool(mode);
      return new PoolGame(IDS, first, rng, bestOf, nine, magic);
    },
  },
  bola: {
    modes: [3, 2, 5].map((n) => ({
      id: matchMode(1, n),
      name: `Duluan ${n} gol`,
    })),
    make: (mode, first, rng) =>
      new BolaGame(IDS, readMode(mode).firstTo, first, rng),
  },
  catur: {
    modes: [],
    make: (_, first, rng) => new CaturGame(IDS, CATUR_MODES[0], first, rng),
  },
  gundu: {
    modes: own("gundu"),
    make: (mode, first, rng) => new GunduGame(IDS, mode, first, rng),
  },
  xox: {
    modes: own("xox"),
    make: (mode, first, rng) => new XoxGame(IDS, mode as XoxMode, first, rng),
  },
  congklak: {
    modes: [],
    make: (_, first, rng) => new CongklakGame(IDS, first, rng),
  },
  balik: {
    modes: own("balik"),
    make: (mode, first, rng) => new BalikGame(IDS, mode, first, rng),
  },
  macanan: {
    modes: own("macanan"),
    make: (mode, first, rng) =>
      new MacananGame(IDS, `${mode}-acak`, first, rng),
  },
  surakarta: {
    modes: [],
    make: (_, first, rng) => new SurakartaGame(IDS, first, rng),
  },
  labirin: {
    modes: own("labirin"),
    make: (mode, first, rng) => new LabirinGame(IDS, mode, first, rng),
  },
  halma: {
    modes: own("halma"),
    make: (mode, first, rng) =>
      new HalmaGame(IDS, Number(mode) || 6, first, rng),
  },
};

function Screen({ view }: { view: RoomView }) {
  const game = view.game!;
  switch (game.kind) {
    case "pool":
      return <Pool view={view} game={game} />;
    case "bola":
      return <Bola view={view} game={game} />;
    case "catur":
      return <Catur view={view} game={game} />;
    case "gundu":
      return <Gundu view={view} game={game} />;
    case "xox":
      return <Xox view={view} game={game} />;
    case "congklak":
      return <Congklak view={view} game={game} />;
    case "balik":
      return <Balik view={view} game={game} />;
    case "macanan":
      return <Macanan view={view} game={game} />;
    case "surakarta":
      return <Surakarta view={view} game={game} />;
    case "labirin":
      return <Labirin view={view} game={game} />;
    case "halma":
      return <Halma view={view} game={game} />;
    default:
      return null;
  }
}

function Table({
  id,
  mode,
  names,
  first,
  onAgain,
  onLeave,
}: {
  id: TableId;
  mode: string;
  names: string[];
  first: number;
  onAgain: () => void;
  onLeave: () => void;
}) {
  const view = useMeja(
    id,
    mode,
    names,
    (rng) => TABLES[id].make(mode, first, rng),
    onLeave,
  );
  return view && <Live view={view} onAgain={onAgain} />;
}
function Live({ view, onAgain }: { view: RoomView; onAgain: () => void }) {
  const game = view.game!;
  // Game dengan antrean animasi berteriak sendiri, sama seperti di Table.tsx
  const queued = ["congklak", "bola", "pool", "gundu"].includes(game.kind);
  useNewEvents(view, (e) => {
    if (!queued) announce(e, view);
  });
  useTurnSound(view, queued);
  // Langkah terakhir sempat terlihat dulu
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (view.phase !== "over") return;
    const t = setTimeout(() => setDone(true), calm() ? 300 : 2400);
    return () => clearTimeout(t);
  }, [view.phase]);
  const winner = view.seats.find((s) => s.id === game.winner);
  return (
    <>
      <Screen view={view} />
      <Shouts />
      {done && (
        <Winner
          title={winner ? `${winner.name} menang!` : "Seri!"}
          party={!!winner}
          onAgain={onAgain}
        />
      )}
    </>
  );
}

export default function Lokal({ duel }: { duel: Duel }) {
  const id = duel.id as TableId,
    { modes } = TABLES[id];
  const [names, setNames] = useNames();
  const [mode, setMode] = useState(modes[0]?.id ?? "");
  const [round, setRound] = useState(0);
  // Yang jalan duluan diundi sekali, lalu bergantian tiap main lagi
  const first = useRef(Math.floor(Math.random() * 2));
  if (!round)
    return (
      <Setup
        duel={duel}
        names={names}
        onNames={setNames}
        modes={modes}
        mode={mode}
        onMode={setMode}
        onStart={() => setRound(1)}
      />
    );
  return (
    <Table
      key={round}
      id={id}
      mode={mode}
      names={names}
      first={(first.current + round) % 2}
      onAgain={() => setRound(round + 1)}
      onLeave={closeDuo}
    />
  );
}
