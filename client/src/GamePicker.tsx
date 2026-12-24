import { useState } from "react";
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
  { id: "juragan", name: "Juragan", about: "2-6 pemain. Beli petak, tagih sewa, 20 putaran.", modes: Object.values(THEMES), modeLabel: "Tema" },
  { id: "mahjong", name: "Mahjong", about: "4 pemain, kursi kosong diisi bot. Aturan sederhana." },
  { id: "gaple", name: "Gaple", about: "2-4 pemain. Domino, 7 batu, yang tidak punya otomatis lewat." },
  { id: "remi", name: "Remi", about: "2-4 pemain. Susun 7 kartu jadi seri atau kembar, lalu tutup." },
  { id: "poker", name: "Poker", about: "2-6 pemain. Texas Hold'em, 12 tangan, chip virtual." },
  { id: "ludo", name: "Ludo", about: "2-4 pemain. Pulangkan semua pion duluan.", modeLabel: "Pion", modes: [
    { id: "cepat", name: "Cepat", about: "2 pion per orang, sekitar 5-10 menit." }, { id: "normal", name: "Normal", about: "4 pion per orang, bisa lebih dari 15 menit." }] },
  { id: "congklak", name: "Congklak", about: "2 pemain, atau sendirian lawan bot." },
  { id: "xox", name: "Unlimited XOX", about: "2 pemain, atau sendirian lawan bot.", modeLabel: "Mode", modes: [
    { id: "hilang", name: "Tanda hilang", about: "Papan 3x3, cuma 3 tanda. Yang ke-4 menghapus yang paling lama. Sampai 3 poin." },
    { id: "luas", name: "Tanpa batas", about: "Papan tumbuh terus. 5 berjajar menang." }] },
  { id: "ular", name: "Ular Tangga", about: "2-6 pemain. Jumlah, letak, dan arah ular serta tangga diacak tiap ronde." },
  { id: "bola", name: "Mini Soccer", about: "2 pemain, atau sendirian lawan bot. Tarik pion, lepas, dan bidik bola ke gawang.", modeLabel: "Menang kalau", modes: [
    { id: "tiga", name: "3 gol", about: "Duluan 3 gol, sekitar 10 menit." }, { id: "satu", name: "Gol pertama", about: "Satu gol langsung menang." }] },
];

export const gameTitle = (v: RoomView) => {
  const g = GAMES.find((x) => x.id === (v.game?.kind ?? v.gameId))!;
  const mode = v.game?.kind === "juragan" ? v.game.theme : v.game?.kind === "xox" ? v.game.mode : g.id === v.gameId ? v.mode : "";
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
  const [guide, setGuide] = useState(false);
  return (
    <>
      <Choice legend="Game" name="game" options={GAMES} value={view.gameId} disabled={disabled} onPick={(x) => send("game", x)} />
      {g.id === "mahjong" && <button className="link guide-link" onClick={() => setGuide(true)}>Buka panduan mahjong</button>}
      {guide && <MahjongGuide onClose={() => setGuide(false)} />}
      {g.modes && <Choice legend={g.modeLabel!} name="mode" options={g.modes} value={view.mode} disabled={disabled} onPick={(x) => send("mode", x)} />}
    </>
  );
}
