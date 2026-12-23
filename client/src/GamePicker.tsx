import { THEMES } from "../../server/src/juragan-data";
import type { GameId, RoomView } from "../../server/src/protocol";
import { MODES } from "./cards";
import { send } from "./net";

interface Option { id: string; name: string; about: string }
const GAMES: (Option & { id: GameId; modes?: Option[]; modeLabel?: string })[] = [
  { id: "satu", name: "Satu!", about: "2-6 pemain. Cocokkan warna atau angka, habiskan kartu.", modes: MODES, modeLabel: "Mode" },
  { id: "capsa", name: "Capsa", about: "2-4 pemain. Capsa banting, 3 wajik jalan duluan." },
  { id: "blackjack", name: "Blackjack", about: "1-6 pemain lawan bandar. 8 tangan, chip terbanyak menang." },
  { id: "juragan", name: "Juragan", about: "2-6 pemain. Beli petak, tagih sewa, 20 putaran.", modes: Object.values(THEMES), modeLabel: "Tema" },
  { id: "mahjong", name: "Mahjong", about: "4 pemain, kursi kosong diisi bot. Aturan sederhana." },
];

export const gameTitle = (v: RoomView) => {
  const g = GAMES.find((x) => x.id === (v.game?.kind ?? v.gameId))!;
  const mode = v.game?.kind === "juragan" ? v.game.theme : g.id === v.gameId ? v.mode : "";
  return [g.name, g.modes?.find((m) => m.id === mode)?.name].filter(Boolean).join(" · ");
};

function Choice({ legend, name, options, value, onPick, disabled }: {
  legend: string; name: string; options: Option[]; value: string; onPick: (x: string) => void; disabled: boolean;
}) {
  return (
    <fieldset className="modes" disabled={disabled}>
      <legend>{legend}</legend>
      <div className="chips">
        {options.map((o) => (
          <label key={o.id} className={o.id === value ? "on" : ""}>
            <input type="radio" name={name} checked={o.id === value} onChange={() => onPick(o.id)} />{o.name}
          </label>
        ))}
      </div>
      <p>{options.find((o) => o.id === value)?.about}</p>
    </fieldset>
  );
}

export function GamePicker({ view }: { view: RoomView }) {
  const disabled = view.host !== view.you;
  const g = GAMES.find((x) => x.id === view.gameId)!;
  return (
    <>
      <Choice legend="Game" name="game" options={GAMES} value={view.gameId} disabled={disabled} onPick={(x) => send("game", x)} />
      {g.modes && <Choice legend={g.modeLabel!} name="mode" options={g.modes} value={view.mode} disabled={disabled} onPick={(x) => send("mode", x)} />}
    </>
  );
}
