// Penjelasan singkat yang muncul sekali saja, saat pemain pertama kali bertemu pilihan itu di Tuan Tanah.
import { useEffect, useState } from "react";
import { JAIL, OPEN_TAKE, type Theme } from "../../server/src/juragan-data";
import type { JuraganView, RoomView } from "../../server/src/protocol";

const KEY = "meja.tips";
const read = (): string[] => {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(x) ? x.map(String) : [];
  } catch {
    return [];
  }
};
export const forgetTips = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* mode privat */
  }
};

const TIPS = {
  beli: (t: Theme) => [
    "Petak kosong",
    `Kalau kamu beli, lawan yang berhenti di sini bayar sewa ke kamu. Punya satu warna lengkap bikin sewanya dobel. ${t.house[0].toUpperCase()}${t.house.slice(1)} baru bisa dibangun waktu kamu singgah lagi.`,
  ],
  bangun: (t: Theme) => [
    "Petakmu sendiri",
    `Tiap singgah boleh naik satu tingkat: 1, 2, 3 ${t.house}, lalu ${t.landmark}. Makin tinggi, makin mahal sewanya dan makin susah diambil alih.`,
  ],
  ambil: (t: Theme) => [
    "Ambil alih",
    `Habis bayar sewa, petak ini boleh kamu ambil dengan 1,5x sewanya, bangunannya ikut. Cuma berlaku sampai ${OPEN_TAKE} ${t.house}.`,
  ],
  mulai: (t: Theme) => [
    `Pas di ${t.tiles[0]}`,
    "Bonusnya: pilih satu petakmu yang mana saja untuk naik satu tingkat.",
  ],
  kartu: () => [
    "Kartu aksi siap dipakai",
    "Kartu yang menyala bisa dipakai sekarang, sebelum lempar dadu. Kamu cuma boleh menyimpan satu.",
  ],
  tukar: () => [
    "Bisa tukar petak",
    "Sebelum lempar dadu, kamu boleh menawar petak lawan dengan petakmu, uang, atau dua-duanya. Paling banyak 2 tawaran tiap giliran.",
  ],
  penjara: (t: Theme) => [
    t.tiles[JAIL],
    `Kamu tertahan. Dapat angka kembar langsung bebas, atau tunggu ${t.term} giliran.`,
  ],
} satisfies Record<string, (t: Theme) => string[]>;
type TipId = keyof typeof TIPS;

function moment(view: RoomView, game: JuraganView, theme: Theme): TipId | null {
  if (game.turn !== view.you || game.winner || game.trade || game.debt)
    return null;
  const o = game.offer,
    me = game.players.find((p) => p.id === view.you)!;
  if (o && theme.board[o.tile].t === "shop") return null;
  if (o)
    return o.sites.length
      ? "mulai"
      : o.build
        ? "bangun"
        : o.from
          ? "ambil"
          : "beli";
  if (!game.canRoll) return null;
  return me.jailed
    ? "penjara"
    : game.canPlay
      ? "kartu"
      : game.canTrade && game.round >= 3
        ? "tukar"
        : null;
}

export function Tip({
  view,
  game,
  theme,
  busy,
}: {
  view: RoomView;
  game: JuraganView;
  theme: Theme;
  busy: boolean;
}) {
  const [seen, setSeen] = useState(read);
  const [open, setOpen] = useState<TipId | null>(null);
  const now = busy ? null : moment(view, game, theme);
  useEffect(() => {
    if (!now || seen.includes(now)) {
      setOpen(null);
      return;
    }
    setOpen(now);
    const next = [...seen, now];
    setSeen(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* mode privat */
    }
  }, [now]);
  if (!open) return null;
  const [title, text] = TIPS[open](theme);
  return (
    <div className="first-tip" role="status">
      <b>{title}</b>
      <p>{text}</p>
      <button className="btn small" onClick={() => setOpen(null)}>
        Oke
      </button>
    </div>
  );
}
