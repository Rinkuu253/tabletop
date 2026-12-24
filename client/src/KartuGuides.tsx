// Panduan Truf dan Empat Satu.
import { useState, type ReactNode } from "react";
import { bidOf, EXACT } from "../../server/src/truf-rules";
import { tally } from "../../server/src/empatsatu-rules";
import type { PCard } from "../../server/src/protocol";
import { Face, name } from "./faces";
import { Modal } from "./Modal";
import "./kartumeja.css";

interface Tab { id: string; name: string; body: ReactNode }
const pc = (rank: number, suit: number) => ({ id: `${rank}-${suit}`, rank, suit }) as PCard;
const Row = ({ cards, note, best }: { cards: PCard[]; note?: (c: PCard) => ReactNode; best?: number }) => (
  <div className="km-row">{cards.map((c, i) => <figure key={c.id} className={best === i ? "best" : ""}><div className="card" role="img" aria-label={name(c)}><Face card={c} /></div>{note && <figcaption>{note(c)}</figcaption>}</figure>)}</div>
);

function Guide({ title, tabs, onClose }: { title: string; tabs: Tab[]; onClose: () => void }) {
  const [tab, setTab] = useState(tabs[0].id);
  return (
    <Modal label={`Panduan ${title}`} onClose={onClose} className="guide km-guide">
      <header><h2>Panduan {title}</h2><div className="chips" role="group" aria-label="Bab">{tabs.map((t) => <button key={t.id} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.name}</button>)}</div></header>
      <div className="g-body" key={tab} tabIndex={0}>{tabs.find((t) => t.id === tab)!.body}</div>
      <footer><button className="btn" onClick={onClose}>Tutup</button></footer>
    </Modal>
  );
}

const TRUF: Tab[] = [
  { id: "dasar", name: "Dasar", body: <>
    <p>Empat orang, dua tim. <b>Teman setimmu duduk di seberang.</b> Tiap ronde kalian menebak berapa trik yang akan diambil, lalu berusaha supaya hasilnya <b>persis</b> sebanyak itu.</p>
    <h3>Apa itu trik?</h3>
    <p>Tiap orang mengeluarkan satu kartu bergantian. Yang paling kuat mengambil keempatnya, dan itu dihitung satu trik. Satu ronde ada 13 trik.</p>
    <Row cards={[pc(9, 2), pc(13, 2), pc(4, 2), pc(6, 2)]} best={1} />
    <p>Lambang yang dibuka hati, jadi semua mengikuti hati. K paling tinggi dan mengambil triknya. As di atas K, dan 2 paling rendah.</p>
    <h3>Jalannya ronde</h3>
    <ol><li>Semua menebak bersamaan.</li><li>Tebakan dibuka, truf ditentukan.</li><li>Main 13 trik, lalu poin dihitung.</li></ol>
  </> },
  { id: "tebak", name: "Menebak", body: <>
    <p>Taruh satu kartu dari tanganmu. <b>Angkanya</b> jumlah trik yang kamu kira bisa kamu ambil sendiri. <b>Lambangnya</b> usulmu untuk truf. Kartunya kembali ke tanganmu setelah dibuka.</p>
    <Row cards={[pc(5, 3), pc(15, 0), pc(14, 2), pc(12, 1)]} note={(c) => `Tebak ${bidOf(c)}`} />
    <p>As dihitung 1. J, Q, dan K dihitung 0.</p>
    <ul>
      <li>Tebakanmu dan temanmu <b>dijumlahkan</b> jadi tebakan tim.</li>
      <li>Tebakan tertinggi menentukan truf, dan orangnya membuka trik pertama. Kalau angkanya sama: sekop, hati, keriting, lalu wajik.</li>
      <li>Jumlah tebakan keempat pemain di atas 13 berarti <b>main atas</b>: triknya kurang, jadi semua berebut. Di bawah 13 berarti <b>main bawah</b>: triknya lebih, jadi semua menghindar.</li>
      <li>Kalau pas 13, penebak tertinggi harus menaikkan atau menurunkan tebakannya satu.</li>
    </ul>
    <p>Bingung? Tekan <b>Saran</b>.</p>
  </> },
  { id: "main", name: "Main", body: <>
    <ul>
      <li>Wajib mengikuti lambang yang membuka trik.</li>
      <li>Kalau lambangnya habis, boleh buang apa saja atau <b>memotong</b> dengan truf. Truf mengalahkan semua lambang lain.</li>
      <li>Truf baru boleh dipakai membuka trik setelah pernah keluar, kecuali tanganmu tinggal truf.</li>
      <li>Pengambil trik membuka trik berikutnya.</li>
    </ul>
    <Row cards={[pc(14, 1), pc(9, 1), pc(3, 3), pc(12, 1)]} best={2} />
    <p>Truf sekop: 3 sekop mengalahkan As keriting.</p>
  </> },
  { id: "poin", name: "Poin", body: <>
    <dl>
      <div className="g-row"><dt>Pas</dt><dd>{EXACT} + tebakan tim. Tebak 7 dan dapat 7 berarti {EXACT + 7} poin.</dd></div>
      <div className="g-row"><dt>Meleset</dt><dd>Minus selisihnya, baik kurang maupun lebih. Tebak 7 dan dapat 9 berarti −2.</dd></div>
    </dl>
    <p>Setelah semua ronde, tim dengan poin terbanyak menang. Kalau seri, tambah satu ronde.</p>
    <h3>Kerja sama tanpa bicara</h3>
    <ul>
      <li>Kalau temanmu sudah memegang trik, buang kartu kecil. Jangan mengambilnya dari dia.</li>
      <li>Tebakan tim sudah pas? Buang kartu tinggi saat orang lain yang menang, supaya nanti tidak terpaksa mengambil trik.</li>
      <li>Kartu tebakan semua orang sudah terlihat, jadi kamu tahu pasti siapa yang memegangnya.</li>
      <li>Kalau timmu tidak mungkin pas lagi, gagalkan tebakan lawan.</li>
    </ul>
  </> },
];
export const TrufGuide = ({ onClose }: { onClose: () => void }) => <Guide title="Truf" tabs={TRUF} onClose={onClose} />;

const GOOD = [pc(14, 2), pc(13, 2), pc(11, 2), pc(10, 2)], MIXED = [pc(13, 3), pc(9, 3), pc(7, 0), pc(15, 1)];
const SAME = [pc(9, 1), pc(8, 1), pc(6, 1), pc(5, 1)];
const ES: Tab[] = [
  { id: "dasar", name: "Dasar", body: <>
    <p>Pegang empat kartu, dan kumpulkan <b>satu lambang</b> dengan nilai setinggi mungkin. Nilai sempurnanya 41.</p>
    <Row cards={GOOD} />
    <p>As 11, ditambah tiga kartu bernilai 10: pas {tally(GOOD).value}.</p>
    <h3>Giliranmu</h3>
    <ol><li><b>Ambil satu</b>: dari tumpukan, atau buangan terakhir pemain sebelum kamu.</li><li><b>Buang satu.</b> Pemain setelah kamu boleh mengambilnya.</li></ol>
    <p>Kartu yang baru diambil dari buangan tidak boleh langsung dibuang.</p>
  </> },
  { id: "nilai", name: "Nilai", body: <>
    <dl>
      <div className="g-row"><dt>As</dt><dd>11</dd></div><div className="g-row"><dt>K, Q, J, 10</dt><dd>10</dd></div><div className="g-row"><dt>2 sampai 9</dt><dd>Sesuai angkanya</dd></div>
    </dl>
    <p>Hanya satu lambang yang dihitung. <b>Kartu lambang lain mengurangi nilaimu.</b></p>
    <Row cards={MIXED} note={(c) => `${c.suit === 3 ? "+" : "−"}${c.rank === 15 ? 2 : Math.min(10, c.rank)}`} />
    <p>Tangan ini nilainya {tally(MIXED).value}. Lambang terbaiknya dipilih otomatis, dan nilaimu selalu tertulis di layar.</p>
  </> },
  { id: "selesai", name: "Selesai", body: <>
    <p>Ronde berakhir kalau salah satu terjadi:</p>
    <ul>
      <li><b>Ada yang menutup.</b> Di awal giliran, kalau empat kartumu selambang, tombol TUTUP muncul. Semua kartu langsung dibuka.</li>
      <li><b>Ada yang dapat 41.</b> Rondenya langsung selesai.</li>
      <li><b>Tumpukan habis.</b> Pemain di giliran itu boleh mengambil buangan terakhir, atau membuka kartu.</li>
    </ul>
    <p>Nilai tertinggi menang, jadi yang menutup bisa saja kalah. Kalau nilainya sama, yang kartu terkecilnya lebih besar menang.</p>
    <p>Main beberapa ronde: nilai tanganmu tiap ronde dijumlahkan, termasuk yang minus. Pemenang ronde jalan duluan di ronde berikutnya.</p>
  </> },
  { id: "tips", name: "Tips", body: <>
    <Row cards={SAME} />
    <ul>
      <li>Selambang belum tentu bagus. Tangan ini cuma {tally(SAME).value}. Tukar yang kecil dulu sebelum menutup.</li>
      <li>Buang dulu kartu besar yang beda lambang, karena itu yang paling banyak mengurangi.</li>
      <li>Perhatikan yang diambil pemain setelahmu. Kalau dia mengumpulkan hati, jangan buang hati besar.</li>
      <li>Menutup cepat dengan nilai sedang bisa menang, karena tangan lawan masih campur.</li>
    </ul>
  </> },
];
export const EmpatSatuGuide = ({ onClose }: { onClose: () => void }) => <Guide title="Empat Satu" tabs={ES} onClose={onClose} />;
