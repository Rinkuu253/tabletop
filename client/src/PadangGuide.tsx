// Panduan Nasi Padang. Angkanya diambil dari server supaya tidak pernah beda dengan hitungannya.
import { billOf, DISH_IDS, DISHES, DRY, ESTEH, HOT_COST, HOT_OK, KAKAP_SHARED, PER_RICE, SAMBAL_PLUS, STACK, TRAY, VEG, type Dish } from "../../server/src/padang-cards";
import { Mine } from "./Padang";
import { Book } from "./Papan";
import { DishFace } from "./padangart";
import "./guides.css";
import "./padang.css";

/** Satu kalimat untuk tiap hidangan; dipakai juga di meja */
export function tell(k: Dish): string {
  const d = DISHES[k], hot = d.hot > 0 ? ` ${d.hot} cabai.` : "";
  if (k === "nasi") return `Tempat untuk ${PER_RICE} lauk lagi.`;
  if (k === "kakap") return `${d.v} poin kalau cuma kamu yang punya, ${KAKAP_SHARED} kalau ada yang lain. Butuh nasi.${hot}`;
  if (d.sort === "lauk") return `${d.v} poin kalau kebagian nasi, ${DRY} kalau tidak.${hot}`;
  if (d.sort === "sayur") return `Kumpulkan sayur yang beda: ${VEG.slice(1).join(", ")} poin untuk 1, 2, 3 macam.`;
  if (k === "sambal") return `+${SAMBAL_PLUS} poin untuk tiap lauk yang kebagian nasi.${hot}`;
  if (k === "esteh") return `${ESTEH} poin, dan menghapus ${-d.hot} cabai.`;
  if (k === "perkedel") return `${STACK.slice(1).join(", ")} poin untuk 1, 2, 3 perkedel. Yang keempat mulai dari awal lagi.`;
  return "1 poin untuk tiap macam lauk yang kebagian nasi.";
}
const SAMPLE: Dish[] = ["rendang", "ayam", "nasi", "dendeng", "sambal", "singkong", "timun", "kerupuk"];

export const PadangGuide = (p: { onClose: () => void; alert?: string }) => <Book {...p} title="Panduan Nasi Padang" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <p>Isi piringmu dengan kombinasi hidangan yang paling mantap. <b>Poin terbanyak setelah semua babak menang.</b></p>
    <h3>Jalannya babak</h3>
    <ol>
      <li><b>Semua orang memegang satu baki</b> berisi {Math.min(...Object.values(TRAY))} sampai {Math.max(...Object.values(TRAY))} hidangan.</li>
      <li><b>Pilih satu, semuanya bersamaan.</b> Selama masih ada yang memilih, pilihanmu boleh diganti.</li>
      <li><b>Pilihan dibuka</b> dan masuk ke piring masing-masing. Sisa bakinya digeser ke sebelah.</li>
      <li>Begitu baki habis, piringnya dihitung lalu dikosongkan untuk babak berikutnya.</li>
    </ol>
    <p>Angka di pojok kartu adalah tambahan poinnya kalau kamu ambil sekarang.</p>
    <h3>Tambuah</h3>
    <p>Sekali sepanjang permainan, tekan Tambuah untuk mengambil dua hidangan sekaligus.</p>
    <h3>Kalau seri</h3>
    <p>Yang cabainya paling sedikit menang, lalu yang nilai babak terakhirnya paling tinggi.</p>
  </> },
  { id: "nasi", name: "Nasi dan pedas", body: <>
    <h3>Lauk butuh nasi</h3>
    <p>Satu nasi cukup untuk {PER_RICE} lauk, dan semua orang mulai dengan satu nasi. Lauk yang tidak kebagian cuma bernilai {DRY}. Nasinya otomatis dipakai lauk yang paling mahal.</p>
    <div className="pd-sample"><Mine p={{ plate: SAMPLE.map((kind, i) => ({ id: `${i}`, kind })), bill: billOf(SAMPLE, false) }} fresh={0} /></div>
    <p>Piring ini bernilai {billOf(SAMPLE, false).total} poin.</p>
    <h3>Kepedasan</h3>
    <p>Kamu kuat sampai {HOT_OK} cabai. Tiap cabai lebihnya mengurangi {HOT_COST} poin. Es teh menghapus {-DISHES.esteh.hot} cabai.</p>
  </> },
  { id: "menu", name: "Hidangan", body: <ul className="gd-list">{DISH_IDS.map((k) => <li key={k}><DishFace kind={k} /><div><b>{DISHES[k].name}</b><span>{tell(k)}</span><small className="muted">{DISHES[k].n} kartu</small></div></li>)}</ul> },
]} />;
