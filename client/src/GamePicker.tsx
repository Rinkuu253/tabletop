import { useState } from "react";
import { BEST_OF, FIRST_TO, matchMode, readMode } from "../../server/src/pitch";
import { THEMES } from "../../server/src/juragan-data";
import type { GameId, RoomView } from "../../server/src/protocol";
import { MODES } from "./cards";
import { MahjongGuide } from "./Guide";
import { send } from "./net";

interface Option { id: string; name: string; about: string }
const GAMES: (Option & { id: GameId; modes?: Option[]; modeLabel?: string })[] = [
  { id: "satu", name: "Satu!", about: "2-6 pemain. Cocokkan warna atau angka, habiskan kartu.", modes: MODES, modeLabel: "Mode" },
  { id: "capsa", name: "Capsa", about: "2-4 pemain. Capsa banting, 3 wajik jalan duluan." },
  { id: "blackjack", name: "Blackjack", about: "1-6 pemain lawan bandar. 8 tangan, chip terbanyak menang." },
  { id: "juragan", name: "Monopoly", about: "2-6 pemain. Beli petak, tagih sewa, 20 putaran.", modes: Object.values(THEMES), modeLabel: "Tema" },
  { id: "mahjong", name: "Mahjong", about: "4 pemain, kursi kosong diisi bot. Aturan sederhana." },
  { id: "gaple", name: "Gaple", about: "2-4 pemain. Domino, 7 batu, yang tidak punya otomatis lewat." },
  { id: "remi", name: "Remi", about: "2-4 pemain. Susun 7 kartu jadi seri atau kembar, lalu tutup." },
  { id: "cangkul", name: "Cangkulan", about: "2-5 pemain. Ikuti lambangnya; tidak punya, cangkul sampai dapat. Kartu habis duluan menang." },
  { id: "poker", name: "Poker", about: "2-6 pemain. Texas Hold'em, 12 tangan, chip virtual." },
  { id: "ludo", name: "Ludo", about: "2-4 pemain. Pulangkan semua pion duluan.", modeLabel: "Pion", modes: [
    { id: "cepat", name: "Cepat", about: "2 pion per orang, sekitar 5-10 menit." }, { id: "normal", name: "Normal", about: "4 pion per orang, bisa lebih dari 15 menit." }] },
  { id: "congklak", name: "Congklak", about: "2 pemain, atau sendirian lawan bot." },
  { id: "xox", name: "XOX", about: "2 pemain, atau sendirian lawan bot.", modeLabel: "Mode", modes: [
    { id: "normal", name: "Normal", about: "Papan 3x3 biasa, 3 berjajar dapat poin. Duluan 3 poin menang, paling banyak 9 papan." },
    { id: "hilang", name: "Tanda hilang", about: "Papan 3x3, maksimal 3 tanda per orang. Begitu menaruh yang ke-4, tandamu yang paling lama hilang. Duluan 3 poin menang." },
    { id: "luas", name: "Unlimited 5 row", about: "Papan tumbuh terus tanpa batas. 5 berjajar menang." }] },
  { id: "ular", name: "Ular Tangga", about: "2-6 pemain. Jumlah, letak, dan arah ular serta tangga diacak tiap ronde." },
  { id: "pool", name: "Billiard 8-Ball", about: "2 pemain, atau sendirian lawan bot. Habiskan bolamu, lalu masukkan bola 8.", modeLabel: "Babak", modes: [
    { id: "bo1", name: "Satu babak", about: "Sekali main, langsung ketahuan pemenangnya." }, { id: "bo3", name: "Best of 3", about: "Duluan menang 2 babak." }, { id: "bo5", name: "Best of 5", about: "Duluan menang 3 babak." }] },
  { id: "bola", name: "Mini Soccer", about: "2 pemain, atau sendirian lawan bot. Tarik pion, lepas, dan bidik bola ke gawang." },
];

export const gameTitle = (v: RoomView) => {
  const g = GAMES.find((x) => x.id === (v.game?.kind ?? v.gameId))!;
  if (g.id === "bola") {
    const { bestOf, firstTo } = v.game?.kind === "bola" ? { bestOf: v.game.bestOf, firstTo: v.game.target } : readMode(v.mode);
    return `${g.name} · ${bestOf > 1 ? `Bo${bestOf} Ft${firstTo}` : `First to ${firstTo}`}`;
  }
  const mode = v.game?.kind === "juragan" ? v.game.theme : v.game?.kind === "xox" ? v.game.mode : v.game?.kind === "pool" ? (v.game.bestOf > 1 ? `bo${v.game.bestOf}` : "") : g.id === v.gameId ? v.mode : "";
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

function Stepper({ label, unit, options, value, onPick, disabled }: { label: string; unit: string; options: number[]; value: number; onPick: (n: number) => void; disabled: boolean }) {
  const i = options.indexOf(value);
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" aria-label={`Kurangi ${label}`} disabled={disabled || i <= 0} onClick={() => onPick(options[i - 1])}>−</button>
      <b aria-live="polite">{value}</b>
      <button type="button" aria-label={`Tambah ${label}`} disabled={disabled || i >= options.length - 1} onClick={() => onPick(options[i + 1])}>+</button>
      <small>{unit}</small>
    </div>
  );
}

function MatchPicker({ mode, disabled }: { mode: string; disabled: boolean }) {
  const { bestOf, firstTo } = readMode(mode);
  return (
    <div className="match">
      <Stepper label="Best of" unit="babak" options={BEST_OF} value={bestOf} disabled={disabled} onPick={(n) => send("mode", matchMode(n, firstTo))} />
      <Stepper label="First to" unit="gol" options={FIRST_TO} value={firstTo} disabled={disabled} onPick={(n) => send("mode", matchMode(bestOf, n))} />
      <p>{bestOf > 1 ? `Menang ${(bestOf + 1) / 2} babak dari ${bestOf}. Tiap babak ` : "Satu babak, "}{firstTo === 1 ? "gol pertama menang." : `duluan ${firstTo} gol menang.`}</p>
    </div>
  );
}

export function GamePicker({ view }: { view: RoomView }) {
  const disabled = view.host !== view.you;
  const g = GAMES.find((x) => x.id === view.gameId)!;
  const [guide, setGuide] = useState(false);
  return (
    <>
      <Choice legend="Game" name="game" options={GAMES} value={view.gameId} disabled={disabled} onPick={(x) => send("game", x)} />
      {g.id === "mahjong" && <button className="link guide-link" onClick={() => setGuide(true)}>Buka panduan mahjong</button>}
      {guide && <MahjongGuide onClose={() => setGuide(false)} />}
      {g.id === "bola" && <MatchPicker mode={view.mode} disabled={disabled} />}
      {g.modes && <Choice legend={g.modeLabel!} name="mode" options={g.modes} value={view.mode} disabled={disabled} onPick={(x) => send("mode", x)} />}
    </>
  );
}
