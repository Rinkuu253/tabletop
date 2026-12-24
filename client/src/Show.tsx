// Yang muncul sebentar di atas meja: dadu pembuka dan teriakan (PON!, RON!, ALL-IN!, dan seterusnya).
import { useEffect, useRef, useState } from "react";
import type { GameEvent, RoomView } from "../../server/src/protocol";
import { Die } from "./Die";
import { calm, nameIn } from "./parts";
import { play, type SoundId } from "./sound";

interface Shout { word: string; who: string; tone: string; n: number }
let show: ((s: Shout) => void) | null = null;
let count = 0;

/** Kalimat server yang pantas diteriakkan */
const LOUD: [RegExp, string, string][] = [
  [/ RON /, "Ron!", "red"], [/ TSUMO/, "Tsumo!", "red"], [/ RIICHI/, "Riichi!", "violet"],
  [/ PON /, "Pon!", "blue"], [/ CHI /, "Chi!", "green"], [/ KAN\b/, "Kan!", "gold"],
  [/ TUTUP/, "Tutup!", "red"], [/ all-in/, "All-in!", "red"], [/ double$/, "Double!", "gold"], [/ split$/, "Split!", "blue"],
  [/ bangkrut/, "Bangkrut!", "red"], [/ angka kembar/, "Kembar!", "gold"], [/ makan pion/, "Makan!", "red"],
  [/ pion sampai/, "Sampai!", "green"], [/ menang babak/, "Babak!", "gold"], [/ bunuh diri/, "Bunuh diri!", "violet"], [/ GOL,/, "Gol!", "red"], [/ naik tangga/, "Naik!", "green"], [/ digigit ular/, "Digigit!", "red"],
  [/ cangkul \d/, "Cangkul!", "gold"], [/ kartu di meja/, "Angkut!", "red"], [/ pelanggaran:/, "Pelanggaran!", "red"], [/ masukkan bola 8/, "Bola 8!", "gold"], [/ masukkan \d bola/, "Masuk!", "green"],
  [/ pinjam,/, "Pinjam!", "red"], [/ ambil alih /, "Ambil alih!", "violet"], [/ sepakat tukar /, "Sepakat!", "green"], [/ bangun (?!\d).* di /, "Landmark!", "gold"], [/ sewanya dobel/, "Sewa dobel!", "gold"], [/ untung \d/, "Cuan!", "green"], [/ rugi \d/, "Boncos!", "red"], [/ tukar tempat/, "Tukar tempat!", "blue"], [/ MENOLAK /, "Ditolak!", "red"], [/ palak \d/, "Dipalak!", "red"], [/ gusur satu /, "Digusur!", "red"], [/ pakai kartu /, "Pakai kartu!", "violet"], [/^Putaran terakhir/, "Putaran terakhir!", "gold"], [/^Gaji berhenti/, "Sewa 2x!", "red"], [/^Sewa naik jadi/, "Sewa naik!", "red"],
  [/ jalan lagi/, "Jalan lagi!", "blue"], [/ dapat 6 tiga kali/, "Hangus!", "red"],
];
const COMBO: Record<string, string> = { straight: "Straight!", flush: "Flush!", fullhouse: "Full house!", four: "Four of a kind!", straightflush: "Straight flush!" };

function shoutOf(e: GameEvent): [string, string, string] | null {
  switch (e.t) {
    case "log": { const hit = LOUD.find(([re]) => re.test(e.text)); return hit ? [hit[1], hit[2], e.p] : null; }
    case "call": return ["Satu!", "red", e.p];
    case "catch": return ["Tangkap!", "violet", e.p];
    case "bounce": return ["Pantul!", "blue", e.p];
    case "draw": return e.why !== "ambil" && e.n > 1 ? [`+${e.n}`, "gold", e.p] : null;
    case "combo": return COMBO[e.type] ? [COMBO[e.type], e.type === "four" || e.type === "straightflush" ? "red" : "blue", e.p] : null;
    default: return null;
  }
}
const NOISE: Partial<Record<GameEvent["t"], SoundId>> = { roll: "dice", die: "dice", play: "card", combo: "card", toss: "card", discard: "card", draw: "card", card: "flip", news: "news", pay: "coin", kick: "hit", shot: "hit", call: "shout", catch: "shout", bounce: "shout" };
const soundOf = (e: GameEvent, view: RoomView): SoundId | undefined => {
  if (e.t === "win") return e.p === view.you ? "win" : "lose";
  if (e.t === "log") return / bangkrut| pinjam,| gusur | digigit | kehilangan /.test(e.text) ? "bad" : / bangun .* di /.test(e.text) ? "build" : / menang \d| ambil \d+$| ambil \d+,/.test(e.text) ? "coin" : / main \d-\d/.test(e.text) ? "card" : LOUD.some(([re]) => re.test(e.text)) ? "shout" : undefined;
  return NOISE[e.t];
};

export function announce(e: GameEvent, view: RoomView) {
  const noise = soundOf(e, view);
  if (noise) play(noise);
  // Ambil alih cuma diteriakkan ke yang kehilangan petaknya; yang lain cukup lihat di log
  if (e.t === "log" && / ambil alih /.test(e.text) && e.q !== view.you) return;
  if (e.t === "log" && / sepakat tukar /.test(e.text) && e.p !== view.you && e.q !== view.you) return;
  const s = shoutOf(e);
  if (s) show?.({ word: s[0], tone: s[1], who: nameIn(view, s[2]), n: ++count });
}

export function Shouts() {
  const [s, set] = useState<Shout | null>(null);
  useEffect(() => { show = set; return () => { show = null; }; }, []);
  useEffect(() => {
    if (!s) return;
    const t = setTimeout(() => set(null), 1200);
    return () => clearTimeout(t);
  }, [s]);
  return s && <div key={s.n} className={`shout-band ${s.tone}`} aria-hidden="true"><span>{s.who}</span><strong>{s.word}</strong></div>;
}

/** Koin dua sisi, satu sisi per pemain; mendarat di sisi pemenang */
function Coin({ names, side }: { names: string[]; side: number }) {
  return (
    <div className="flip-box" aria-hidden="true">
      <div className={`flip side${side}`}>
        {[-4, -2, 0, 2, 4].map((z) => <i key={z} className="edge" style={{ transform: `translateZ(${z}px)` }} />)}
        {names.map((n, k) => <div key={k} className={`flip-face f${k}`}><b>{n[0]?.toUpperCase()}</b><span>{n}</span></div>)}
      </div>
    </div>
  );
}

/** Dua dadu, atau koin kalau cuma berdua, menunjuk siapa yang mulai. Hanya tampil di awal ronde, sebelum ada yang jalan. */
export function Opening({ view }: { view: RoomView }) {
  const last = view.events.at(-1);
  const game = view.game!;
  const fresh = last?.e.t === "opener" && game.remainingMs > game.totalMs ? last : null;
  const [open, setOpen] = useState(fresh);
  const [rolling, setRolling] = useState(!calm());
  const n = useRef(open?.n);
  // "Main lagi" memakai layar yang sama, jadi ronde baru dikenali dari nomor event
  if (fresh && fresh.n !== n.current) { n.current = fresh.n; setOpen(fresh); setRolling(!calm()); }
  useEffect(() => {
    if (!open) return;
    const a = setTimeout(() => setRolling(false), 1000), b = setTimeout(() => setOpen(null), 2700);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [open]);
  const e = open?.e;
  if (e?.t !== "opener") return null;
  const i = view.seats.findIndex((s) => s.id === e.p);
  return (
    <div className="opening" role="status">
      {e.dice ? <div className="opening-dice">{e.dice.map((d, k) => <Die key={k} n={d} rolling={rolling} />)}</div>
        : <Coin key={open!.n} names={view.seats.map((s) => nameIn(view, s.id))} side={i} />}
      <ol>{view.seats.map((s, k) => <li key={s.id} className={!rolling && k === i ? "on" : ""}>{nameIn(view, s.id)}</li>)}</ol>
      <strong>{rolling ? (e.dice ? "Kocok dadu…" : "Lempar koin…") : `${nameIn(view, e.p)} ${e.role}`}</strong>
      <small>{rolling || !e.dice ? "\u00a0" : `Jumlah ${e.dice[0] + e.dice[1]}, dihitung berurutan mulai dari ${nameIn(view, view.seats[0].id)}`}</small>
    </div>
  );
}
