// Panduan Kereta Nusantara. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import { DECK_TAKE, KEEP, KERETA, LAST_REL, LINE_POINTS, LOOK, MASINIS, MUATAN, NUMPANG, PERON_MAX, WILAYAH, WILAYAH_POINTS } from "../../server/src/kereta-map";
import { Gerbong } from "./keretaart";
import { Book } from "./Papan";
import "./kereta.css";

export const KeretaGuide = (p: { onClose: () => void; alert?: string }) => <Book {...p} title="Panduan Kereta Nusantara" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <p>Kumpulkan kartu muatan, bangun jalur antar kota, dan sambungkan rute rahasiamu. <b>Poin terbanyak di akhir menang.</b></p>
    <h3>Tiap giliran, pilih satu</h3>
    <ol>
      <li><b>Ambil satu peron.</b> Semua kartu di situ jadi punyamu, lalu tiap peron bertambah satu, paling banyak {PERON_MAX}.</li>
      <li><b>Ambil {DECK_TAKE} kartu tertutup.</b> Lawan tidak tahu isinya.</li>
      <li><b>Bangun satu jalur.</b> Ketuk jalurnya di peta, pilih bayarannya, lalu tekan Bangun.</li>
      <li><b>Ambil rute baru.</b> Lihat {LOOK}, simpan paling sedikit satu.</li>
    </ol>
    <p>Di awal semua memilih rute rahasia, paling sedikit {KEEP}.</p>
  </> },
  { id: "jalur", name: "Jalur", body: <>
    <p>Jumlah petaknya sama dengan jumlah kartu dan rel yang dipakai.</p>
    <ul className="kt-kinds">
      <li><Swatch c={MUATAN[2].c} /><div><b>Berwarna</b><span>Bayar dengan muatan sewarna.</span></div></li>
      <li><Swatch c="#7c8494" /><div><b>Abu-abu</b><span>Muatan apa saja, asal semuanya sejenis.</span></div></li>
      <li><Swatch c="#1c6478" sea /><div><b>Laut, garis putus-putus</b><span>Boleh campur muatan, tapi satu kartu lebih banyak.</span></div></li>
    </ul>
    <h3>Poin menurut panjangnya</h3>
    <table className="kt-table"><tbody><tr><th>Petak</th>{LINE_POINTS.slice(1).map((_, i) => <td key={i}>{i + 1}</td>)}</tr><tr><th>Poin</th>{LINE_POINTS.slice(1).map((n, i) => <td key={i}><b>{n}</b></td>)}</tr></tbody></table>
    <h3>Jalur yang sudah dipakai</h3>
    <p>Bertiga atau kurang, satu jalur cuma untuk satu pemain. Berempat atau berlima muat dua, dan yang kedua membayar satu kartu lebih.</p>
  </> },
  { id: "kartu", name: "Muatan", body: <>
    <ul className="kt-cars">{MUATAN.map((m, k) => <li key={m.name}><Gerbong k={k} /><b>{m.name}</b></li>)}</ul>
    <p><b>{MUATAN[MASINIS].name}</b> bisa menggantikan muatan apa pun.</p>
    <p>Saat membayar, ketuk gerbong di rangkaianmu untuk mengganti kartu yang dipakai.</p>
  </> },
  { id: "rute", name: "Rute", body: <>
    <h3>Rute rahasia</h3>
    <p>Kalau kedua kotanya tersambung oleh jalurmu di akhir permainan, kamu dapat poinnya. Kalau tidak, poinnya <b>dikurangi</b> sebanyak itu. Ketuk rutenya untuk melihat jalan terdekat di peta.</p>
    <h3>Pesanan kilat</h3>
    <p>Dua pesanan terbuka untuk semua orang. Yang <b>duluan</b> menyambung kedua kotanya langsung dapat poinnya, lalu pesanan baru muncul. Gagal tidak mengurangi poin.</p>
    <h3>Numpang</h3>
    <p>Rute yang cuma kurang satu jalur tetap jadi kalau jalur itu punya lawan. Biayanya {NUMPANG} poin tiap rute, untuk pemilik jalurnya. Ini dihitung sendiri di akhir.</p>
  </> },
  { id: "akhir", name: "Akhir", body: <>
    <p>Begitu rel seseorang tinggal {LAST_REL} atau kurang, <b>peluit terakhir</b> berbunyi. Putaran itu diselesaikan, lalu semua dapat satu giliran lagi.</p>
    <h3>Keliling wilayah</h3>
    <p>Jaringan tersambungmu yang paling luas dapat poin menurut banyaknya wilayah yang disinggahi: {Object.values(WILAYAH).join(", ")}.</p>
    <table className="kt-table"><tbody><tr><th>Wilayah</th>{WILAYAH_POINTS.slice(2).map((_, i) => <td key={i}>{i + 2}</td>)}</tr><tr><th>Poin</th>{WILAYAH_POINTS.slice(2).map((n, i) => <td key={i}><b>{n}</b></td>)}</tr></tbody></table>
    <h3>Tips</h3>
    <ul>
      <li>Pilih rute yang searah, supaya satu jalur terpakai dua kali.</li>
      <li>Jalur pendek di Jawa dan sekitarnya cepat habis. Ambil duluan.</li>
      <li>Kartu yang tidak terpakai cocok untuk jalur laut.</li>
      <li>Relmu {KERETA.normal.rel[2]} kalau berdua dan {KERETA.normal.rel[5]} kalau berlima. Jangan sampai habis sebelum rutemu jadi.</li>
    </ul>
  </> },
]} />;
const Swatch = ({ c, sea = false }: { c: string; sea?: boolean }) => <svg viewBox="0 0 96 28" width="96" height="28" aria-hidden="true">{[0, 1, 2].map((i) => <rect key={i} x={3 + i * 32} y="5" width="26" height="18" rx="5" fill={sea ? "#d9f0f0" : "#fffaf0"} stroke={c} strokeWidth={sea ? 3 : 5} strokeDasharray={sea ? "6 4" : undefined} />)}</svg>;
