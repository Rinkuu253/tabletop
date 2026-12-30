// Yang muncul sebentar di atas meja: dadu pembuka dan teriakan (PON!, RON!, ALL-IN!, dan seterusnya).
import { useEffect, useState } from "react";
import type { GameEvent, RoomView } from "../../server/src/protocol";
import { part } from "./part";
import { nameIn } from "./parts";
import { play, type SoundId } from "./sound";

interface Shout {
  word: string;
  who: string;
  tone: string;
  n: number;
}
let show: ((s: Shout) => void) | null = null;
let count = 0;

/** Kalimat server yang pantas diteriakkan */
const LOUD: [RegExp, string, string][] = [
  [/ RON /, "Ron!", "red"],
  [/ TSUMO/, "Tsumo!", "red"],
  [/ RIICHI/, "Riichi!", "violet"],
  [/ PON /, "Pon!", "blue"],
  [/ CHI /, "Chi!", "green"],
  [/ KAN\b/, "Kan!", "gold"],
  [/ TUTUP/, "Tutup!", "red"],
  [/ all-in/, "All-in!", "red"],
  [/QiuQiu!/, "QiuQiu!", "gold"],
  [/Balak kembar/, "Balak kembar!", "violet"],
  [/ double$/, "Double!", "gold"],
  [/ split$/, "Split!", "blue"],
  [/ bangkrut/, "Bangkrut!", "red"],
  [/ angka kembar/, "Kembar!", "gold"],
  [/ makan pion/, "Makan!", "red"],
  [/ pion sampai/, "Sampai!", "green"],
  [/ menang babak/, "Babak!", "gold"],
  [/ bunuh diri/, "Bunuh diri!", "violet"],
  [/ GOL,/, "Gol!", "red"],
  [/ naik tangga/, "Naik!", "green"],
  [/ digigit ular/, "Digigit!", "red"],
  [/ kebal, ularnya/, "Kebal!", "gold"],
  [/ ketiduran,/, "Ketiduran!", "violet"],
  [/ maju dobel,/, "Dobel!", "gold"],
  [/ cangkul \d/, "Cangkul!", "gold"],
  [/ kartu di meja/, "Angkut!", "red"],
  [/ pelanggaran:/, "Pelanggaran!", "red"],
  [/ masukkan bola 8/, "Bola 8!", "gold"],
  [/ masukkan bola 9/, "Bola 9!", "gold"],
  [/^Bom di bola/, "Duar!", "red"],
  [/ dapat bola emas/, "Bola emas!", "gold"],
  [/ masukkan \d bola/, "Masuk!", "green"],
  [/ pinjam,/, "Pinjam!", "red"],
  [/ ambil alih /, "Ambil alih!", "violet"],
  [/ sepakat tukar /, "Sepakat!", "green"],
  [/ bangun (?!\d).* di /, "Landmark!", "gold"],
  [/ sewanya dobel/, "Sewa dobel!", "gold"],
  [/ untung \d/, "Cuan!", "green"],
  [/ rugi \d/, "Boncos!", "red"],
  [/ tukar tempat/, "Tukar tempat!", "blue"],
  [/ MENOLAK /, "Ditolak!", "red"],
  [/ palak \d/, "Dipalak!", "red"],
  [/ gusur satu /, "Digusur!", "red"],
  [/ pakai kartu /, "Pakai kartu!", "violet"],
  [/ dapat kartu kabar dari /, "Kartu gratis!", "gold"],
  [/ menyingkap kabut/, "Tersingkap!", "blue"],
  [/^Putaran terakhir/, "Putaran terakhir!", "gold"],
  [/^Gaji berhenti/, "Sewa 2x!", "red"],
  [/^Sewa naik jadi/, "Sewa naik!", "red"],
  [/, perompak datang/, "Perompak!", "red"],
  [/ sepakat barter/, "Sepakat!", "green"],
  [/ panen raya/, "Panen raya!", "green"],
  [/ terima upeti/, "Upeti!", "violet"],
  [/ diusir dari kampung/, "Diusir!", "red"],
  [/ tidak bangun pagi/, "Gugur!", "red"],
  [/^Panah terakhir/, "Kena panah!", "red"],
  [/ mengaku penerawang/, "Penerawang?", "violet"],
  [/ berhasil menebak!/, "Benar!", "green"],
  [/ skakmat$/, "Skakmat!", "red"],
  [/ skak$/, "Skak!", "gold"],
  [/ promosi jadi /, "Promosi!", "green"],
  [/ rokade$/, "Rokade!", "blue"],
  [/ menyerah$/, "Menyerah!", "violet"],
  [/ menenggelamkan /, "Tenggelam!", "red"],
  [/ menyalakan radar /, "Radar!", "green"],
  [/ menjatuhkan bom area /, "Bom area!", "red"],
  [/ meluncurkan torpedo /, "Torpedo!", "gold"],
  [/ lompat (?:[4-9]|\d\d) kali/, "Lompat jauh!", "green"],
  [/ dapat (?:1[2-9]|[2-9]\d) dari (?:kampung|jalan|balai)/, "Panen!", "gold"],
  [/ memotong dengan truf/, "Motong!", "red"],
  [/ pas menebak$/, "Pas!", "green"],
  [/ MENUTUP ronde/, "Tutup!", "red"],
  [/ 41 pas!/, "41!", "gold"],
  [/ membuka bom/, "Bom!", "red"],
  [/ menjinakkan bom/, "Jinak!", "green"],
  [/ meledak!/, "Duar!", "red"],
  [/ meretur kartu/, "Retur!", "violet"],
  [/ oper shift,/, "Oper shift!", "gold"],
  [/ bilang OGAH /, "Ogah!", "violet"],
  [/ melengkapi lapak/, "Lengkap!", "gold"],
  [/ memborong lapak /, "Diborong!", "red"],
  [/ harta hanyut: mutiara/, "Mutiara!", "gold"],
  [/ menemukan harta hanyut/, "Harta!", "gold"],
  [/^Gurita raksasa muncul/, "Gurita!", "red"],
  [/ menumbangkan gurita/, "Tumbang!", "gold"],
  [/^Gunung meletus/, "Meletus!", "red"],
  [/ menang taruhan/, "Tebakan jitu!", "gold"],
  [/ raja demam /, "Raja demam!", "gold"],
  [/ menang lelang /, "Terjual!", "gold"],
  [/ memenuhi pesanan/, "Pesanan!", "gold"],
  [/ memenuhi permintaan pasar/, "Terpenuhi!", "gold"],
  [/ memotong siasat /, "Potong!", "red"],
  [/ menahan serangan /, "Tahan!", "blue"],
  [/ menembus tangkisan /, "Tembus!", "violet"],
  [/ merebut pesanan kilat/, "Kilat!", "gold"],
  [/^Peluit terakhir/, "Peluit terakhir!", "red"],
  [/ salah tuduh/, "Salah tuduh!", "violet"],
  [/ jalan lagi/, "Jalan lagi!", "blue"],
  [/ dapat 6 tiga kali/, "Hangus!", "red"],
];
const COMBO: Record<string, string> = {
  straight: "Straight!",
  flush: "Flush!",
  fullhouse: "Full house!",
  four: "Four of a kind!",
  straightflush: "Straight flush!",
};

function shoutOf(e: GameEvent): [string, string, string] | null {
  switch (e.t) {
    case "log": {
      const hit = LOUD.find(([re]) => re.test(e.text));
      return hit ? [hit[1], hit[2], e.p] : null;
    }
    case "call":
      return ["SIKAT!", "red", e.p];
    case "dare":
      return e.ok ? ["Ketahuan!", "red", e.q] : ["Salah tuduh!", "violet", e.p];
    case "flip":
      return [
        e.dark ? "Sisi gelap!" : "Sisi terang!",
        e.dark ? "violet" : "gold",
        e.p,
      ];
    case "jump":
      return ["Serobot!", "gold", e.p];
    case "catch":
      return ["Tangkap!", "violet", e.p];
    case "out":
      return ["Tersingkir!", "red", e.p];
    case "purge":
      return ["Buang semua!", "gold", e.p];
    case "bounce":
      return ["Pantul!", "blue", e.p];
    case "combo":
      return COMBO[e.type]
        ? [
            COMBO[e.type],
            e.type === "four" || e.type === "straightflush" ? "red" : "blue",
            e.p,
          ]
        : null;
    default:
      return null;
  }
}
const NOISE: Partial<Record<GameEvent["t"], SoundId>> = {
  roll: "dice",
  die: "dice",
  play: "card",
  combo: "card",
  toss: "card",
  discard: "card",
  draw: "card",
  card: "flip",
  ubin: "step",
  panen: "coin",
  news: "news",
  pay: "coin",
  kick: "hit",
  call: "shout",
  catch: "shout",
  bounce: "shout",
  dare: "shout",
  jump: "shout",
  swap: "flip",
  shift: "flip",
  flip: "news",
  skip: "hit",
  purge: "flip",
  out: "bad",
  points: "coin",
  yield: "coin",
  leap: "step",
  iseng: "flip",
  geser: "flip",
  kado: "coin",
};
const BOM_NOISE: Record<Extract<GameEvent, { t: "bom" }>["do"], SoundId> = {
  play: "card",
  retur: "shout",
  open: "flip",
  tick: "tick",
  safe: "build",
  hide: "card",
  boom: "boom",
  take: "flip",
  mix: "dice",
  event: "news",
};
const PERMATA_NOISE: Record<
  Extract<GameEvent, { t: "permata" }>["do"],
  SoundId | undefined
> = { take: "coin", buy: "build", drop: "card", order: undefined };
const soundOf = (e: GameEvent, view: RoomView): SoundId | undefined => {
  // Panen Jalur Rempah punya bunyi sendiri per barang (Rempah.tsx)
  if (e.t === "yield" && view.game?.kind === "rempah") return;
  if (e.t === "win" && view.game?.kind === "werewolf")
    return view.game.winners.includes(view.you) ? "win" : "lose";
  if (
    e.t === "win" &&
    (view.game?.kind === "truf" || view.game?.kind === "rempah")
  )
    return view.game.winners.includes(view.you) ? "win" : "lose";
  if (e.t === "win") return e.p === view.you ? "win" : "lose";
  if (e.t === "duel") return e.do === "reveal" ? "hit" : "flip";
  if (e.t === "permata") return PERMATA_NOISE[e.do];
  if (e.t === "bom") return BOM_NOISE[e.do];
  if (
    e.t === "log" &&
    view.game?.kind === "rempah" &&
    /^(?:Hujan berkah|Badai)!/.test(e.text)
  )
    return "splash";
  if (
    e.t === "log" &&
    view.game?.kind === "rempah" &&
    /^(?:Hama gudang|\S+ gagal panen)!/.test(e.text)
  )
    return "bad";
  if (
    e.t === "log" &&
    view.game?.kind === "rempah" &&
    /^(?:Pasar malam|Festival bandar|Rezeki nomplok|Musim \S+)!/.test(e.text)
  )
    return "news";
  if (e.t === "log")
    return / bangkrut| pinjam,| diusir | tidak bangun |^Panah| gusur | digigit | kehilangan | rampas |^Gurita merenggut/.test(
      e.text,
    )
      ? "bad"
      : / bangun .* di | bangun (?:kampung|bandar)| buka jalur/.test(e.text)
        ? "build"
        : / menang \d| ambil \d+$| ambil \d+,/.test(e.text)
          ? "coin"
          : / main \d-\d/.test(e.text)
            ? "card"
            : LOUD.some(([re]) => re.test(e.text))
              ? "shout"
              : undefined;
  if (e.t === "place") return e.take ? "hit" : "step";
  return NOISE[e.t];
};

export function announce(e: GameEvent, view: RoomView) {
  const noise = soundOf(e, view);
  if (noise) play(noise);
  // Ambil alih cuma diteriakkan ke yang kehilangan petaknya; yang lain cukup lihat di log
  if (e.t === "log" && / ambil alih /.test(e.text) && e.q !== view.you) return;
  if (
    e.t === "log" &&
    / sepakat tukar /.test(e.text) &&
    e.p !== view.you &&
    e.q !== view.you
  )
    return;
  // Jalur Rempah dan Jagat Rempah tidak memakai pita: kejadiannya jadi kartu kabar (RempahKabar.tsx)
  if (view.game?.kind === "rempah") return;
  const s = shoutOf(e);
  if (s)
    show?.({ word: s[0], tone: s[1], who: nameIn(view, s[2]), n: ++count });
}

export function Shouts() {
  const [s, set] = useState<Shout | null>(null);
  useEffect(() => {
    show = set;
    return () => {
      show = null;
    };
  }, []);
  useEffect(() => {
    if (!s) return;
    const t = setTimeout(() => set(null), 1200);
    return () => clearTimeout(t);
  }, [s]);
  return (
    s && (
      <div key={s.n} className={`shout-band ${s.tone}`} aria-hidden="true">
        <span>{s.who}</span>
        <strong>{s.word}</strong>
      </div>
    )
  );
}

/**
 * Layar pembuka tiap ronde (GameIntro.tsx). Permainannya sendiri baru jalan setelah waktunya habis atau semua orang
 * menekan siap; itu diatur server.
 */
export function Opening({ view }: { view: RoomView }) {
  return (
    view.opening && (
      <GameIntro key={view.opening.n} view={view} o={view.opening} />
    )
  );
}
const GameIntro = part(() => import("./GameIntro").then((m) => m.GameIntro));
