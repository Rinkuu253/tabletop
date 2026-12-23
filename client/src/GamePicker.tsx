import type { GameId, RoomView } from "../../server/src/protocol";
import { MODES } from "./cards";
import { send } from "./net";

const GAMES: { id: GameId; name: string; about: string }[] = [
  { id: "satu", name: "Satu!", about: "2-6 pemain. Cocokkan warna atau angka." },
  { id: "capsa", name: "Capsa", about: "2-4 pemain. Capsa banting, 3 wajik jalan duluan." },
];

export const gameTitle = (v: RoomView) => {
  const kind = v.game?.kind ?? v.gameId;
  return kind === "satu" ? `Satu! ${MODES.find((m) => m.id === v.mode)!.name}` : GAMES.find((g) => g.id === kind)!.name;
};

function Choice<T extends string>({ legend, name, options, value, onPick, disabled }: {
  legend: string; name: string; options: { id: T; name: string; about: string }[]; value: T; onPick: (x: T) => void; disabled: boolean;
}) {
  return (
    <fieldset className="modes" disabled={disabled}>
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o.id} className={o.id === value ? "on" : ""}>
          <input type="radio" name={name} checked={o.id === value} onChange={() => onPick(o.id)} />
          <b>{o.name}</b><span>{o.about}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function GamePicker({ view }: { view: RoomView }) {
  const disabled = view.host !== view.you;
  return (
    <>
      <Choice legend="Game" name="game" options={GAMES} value={view.gameId} disabled={disabled} onPick={(g) => send("game", g)} />
      {view.gameId === "satu" && <Choice legend="Mode" name="mode" options={MODES} value={view.mode} disabled={disabled} onPick={(m) => send("mode", m)} />}
    </>
  );
}
