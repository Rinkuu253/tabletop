// Panduan Duel Pendekar. Angka dan daftar kartunya diambil dari server supaya tidak pernah beda dengan aturannya.
import { CARDS, COPIES, DECK, ENERGY_MAX, ENERGY_START, HAND, HAND_MAX, hpOf, MAX_ROUNDS, REGEN, REST, SCHOOLS } from "../../server/src/duel-cards";
import { Emblem, Face } from "./duelart";
import { Book } from "./Papan";
import "./duel.css";

export const Triangle = () => <p className="dl-tri" aria-label="Serang memotong Siasat, Siasat menembus Tangkis, Tangkis menahan Serang">
  <span className="t0">Serang</span> memotong <span className="t2">Siasat</span> menembus <span className="t1">Tangkis</span> menahan <span className="t0">Serang</span>
</p>;

export const DuelGuide = ({ onClose, alert }: { onClose: () => void; alert?: string }) => <Book onClose={onClose} alert={alert} title="Panduan Duel Pendekar" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <p>Adu jurus satu lawan satu. <b>Habiskan nyawa lawan</b> ({hpOf("normal")}, atau {hpOf("kilat")} di mode kilat).</p>
    <p>Tiap babak kalian berdua memilih <b>satu kartu diam-diam</b>, lalu keduanya dibuka bersamaan.</p>
    <h3>Tiga jenis jurus</h3>
    <Triangle />
    <ul>
      <li><b>Serang</b> melukai lawan. Siasat lawan yang bertemu serangan <b>batal</b>.</li>
      <li><b>Tangkis</b> menahan serangan, kadang membalas. Kalau lawan tidak menyerang, <b>meleset</b>.</li>
      <li><b>Siasat</b> meracuni, memulihkan, menguras tenaga, dan lain-lain. Tangkisan tidak bisa menahannya.</li>
    </ul>
    <p>Jurus yang batal atau meleset tetap memakan tenaga. Jadi tebak baik-baik.</p>
  </> },
  { id: "tenaga", name: "Tenaga", body: <ul>
    <li>Angka di pojok kartu adalah tenaganya. Mulai {ENERGY_START}, bertambah {REGEN} tiap babak, paling banyak {ENERGY_MAX}.</li>
    <li><b>Tarik napas</b>: tidak memainkan kartu, tapi dapat {REST} tenaga tambahan dan 1 kartu.</li>
    <li>Pegang {HAND} kartu, tiap kartu yang dimainkan langsung diganti. Paling banyak {HAND_MAX}.</li>
    <li><b>Racun</b> melukai sebesar angkanya di akhir tiap babak, lalu berkurang 1. Tidak bisa ditahan.</li>
    <li>Kalau dua-duanya tumbang di babak yang sama, yang nyawanya lebih besar menang. Setelah {MAX_ROUNDS} babak duel dihentikan.</li>
  </ul> },
  { id: "dek", name: "Dek", body: <>
    <p>Sebelum duel, pilih satu perguruan lalu susun <b>{DECK} kartu</b> dari jurus perguruan itu dan jurus umum, paling banyak {COPIES} yang sama. Mau cepat? Tekan <b>Isi otomatis</b>.</p>
    {SCHOOLS.map((s) => <div key={s.id} className="dl-school-row"><Emblem school={s.id} /><p><b>{s.name}.</b> {s.style} <i>{s.passive}</i></p></div>)}
  </> },
  { id: "kartu", name: "Jurus", body: <>
    {[-1, 0, 1, 2, 3].map((k) => <div key={k}><h3>{k < 0 ? "Jurus umum" : SCHOOLS[k].name}</h3><div className="dl-grid">{CARDS.filter((c) => c.school === k).map((c) => <span key={c.id} className="dl-card"><Face id={c.id} full /></span>)}</div></div>)}
  </> },
  { id: "tips", name: "Tips", body: <ul>
    <li>Lihat tenaga lawan. Kalau dia cuma punya 0 atau 1, jurus beratnya tidak mungkin keluar.</li>
    <li>Lawan yang tenaganya penuh biasanya mau menghantam. Saat yang bagus untuk Tangkis.</li>
    <li>Lawan yang sering menangkis bisa dihukum dengan Siasat.</li>
    <li>Ketuk nama lawan untuk melihat jurus apa saja yang sudah dia keluarkan.</li>
    <li>Jangan bisa ditebak. Sesekali lakukan yang tidak masuk akal.</li>
  </ul> },
]} />;
