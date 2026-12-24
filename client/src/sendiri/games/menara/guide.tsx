// Panduan Menara Kartu. Angkanya diambil dari data.ts supaya tidak pernah beda dengan hitungannya.
import type { Chapter } from "../../kit";
import { Face, FLOOR, Icon } from "./art";
import { COMBOS, KOKOH, MATS, type Mat, type Suit } from "./data";

type X = [number, Suit];
const Cards = ({ c }: { c: X[] }) => <span className="mk-few" aria-hidden="true">{c.map(([r, s], i) => <Face key={i} r={r} s={s} />)}</span>;
const SAMPLE: X[][] = [
  [[14, 0]], [[9, 1], [9, 2]], [[12, 0], [12, 1], [5, 2], [5, 3]], [[7, 0], [7, 1], [7, 3]], [[5, 0], [6, 1], [7, 2], [8, 3], [9, 0]], [[2, 1], [6, 1], [9, 1], [11, 1], [13, 1]],
  [[13, 0], [13, 1], [13, 2], [4, 1], [4, 3]], [[8, 0], [8, 1], [8, 2], [8, 3]], [[6, 2], [7, 2], [8, 2], [9, 2], [10, 2]],
];
export const GUIDE: Chapter[] = [
  { id: "main", name: "Cara main", body: <>
    <p>Pilih <b>1 sampai 5 kartu</b> yang membentuk kombinasi poker, lalu tekan <b>Susun</b>. Tiap susunan jadi satu lantai menara.</p>
    <Cards c={SAMPLE[1]} />
    <p>Tingginya <b className="mk-p">poin</b> × <b className="mk-k">kali</b>. Pair 9 di atas: poin 20 + 9 + 9 = <b className="mk-p">38</b>, kali <b className="mk-k">2</b>, jadi 76.</p>
    <p>Capai <b>target</b> sebelum jatah susunmu habis. Kartunya jelek? <b>Tukar</b> yang tidak perlu.</p>
    <p>Lolos babak berarti dapat koin untuk belanja <b>kartu sakti</b>, yang membuat menaramu makin tinggi. Ada 6 tingkat, dan tiap babak ketiga datang <b>badai</b>.</p>
  </> },
  { id: "kokoh", name: "Kokoh", body: <>
    <p>Lantai yang kombinasinya <b>sama atau lebih kecil</b> dari lantai di bawahnya berdiri <b>kokoh</b>. Tiap kokoh beruntun menambah {KOKOH} kali lagi: +{KOKOH}, +{KOKOH * 2}, +{KOKOH * 3}.</p>
    <div className="mk-demo" aria-hidden="true">
      <div>{[[1, "Pair +4"], [2, "Dua Pair +2"], [5, "Flush"]].map(([c, t]) => <span key={t} style={{ background: FLOOR[c as number] }}>{t}</span>)}<b>Kokoh</b></div>
      <div>{[[5, "Flush"], [1, "Pair"]].map(([c, t]) => <span key={t} className={c === 5 ? "lean" : ""} style={{ background: FLOOR[c as number] }}>{t}</span>)}<b>Goyah</b></div>
    </div>
    <p>Kombinasi yang <b>lebih besar</b> di atas yang kecil membuatnya <b>goyah</b>. Lantainya tetap dihitung, tapi bonusnya mulai dari nol lagi.</p>
    <p>Jadi mulailah dari yang besar, lalu mengecil. Atau cari kartu sakti yang justru suka menara goyah.</p>
  </> },
  { id: "kombinasi", name: "Kombinasi", body: <>
    <p>Dari yang terkecil. Angka di kanan: poin × kali di tingkat 1, sebelum nilai kartunya ditambahkan.</p>
    <ul className="mk-combos">{COMBOS.slice(0, 9).map((c, i) => <li key={c.name}><div><b>{c.name}</b><small>{c.need}</small></div><em>{c.poin} × {c.kali}</em><Cards c={SAMPLE[i]} /></li>)}</ul>
    <p>Nilai kartu: angka sesuai angkanya, J 11, Q 12, K 13, As 15. As bisa dipakai di bawah 2 atau di atas K.</p>
  </> },
  { id: "pasar", name: "Pasar", body: <>
    <ul className="mk-rows">
      <li><Icon sakti="mandor" /><p><b>Kartu sakti</b> bekerja sendiri tiap kamu menyusun. Dihitung dari kiri ke kanan, jadi taruh yang mengalikan di kanan. Ketuk untuk menggeser atau menjual.</p></li>
      <li><Icon denah={0} /><p><b>Denah</b> menaikkan tingkat satu kombinasi untuk seterusnya.</p></li>
      <li><Icon alat="palu" /><p><b>Alat</b> disimpan di tas dan dipakai sekali. Banyak yang mengubah kartu: pilih dulu kartunya di tangan, lalu ketuk alatnya.</p></li>
      <li><Icon izin="slot" /><p><b>Izin</b> muncul sesudah badai dan berlaku sampai permainan selesai.</p></li>
    </ul>
    <h3>Koin</h3><p>Tiap 5 koin yang kamu simpan berbunga 1 koin di akhir babak, paling banyak 5. Sisa susun juga dibayar 1 koin.</p>
    <h3>Bahan kartu</h3>
    <ul className="mk-mats">{(Object.keys(MATS) as Mat[]).map((m) => <li key={m}><Face r={8} s={0} m={m} /><p><b>{MATS[m].name}</b>: {MATS[m].about}.</p></li>)}</ul>
  </> },
  { id: "tips", name: "Tips", body: <ul>
    <li>Pilih satu atau dua kombinasi andalan, lalu belanja untuk itu. Denah dan kartu sakti yang searah jauh lebih kuat.</li>
    <li>Menambah kali lebih berharga kalau poinmu sudah besar, dan sebaliknya. Yang <b>mengalikan</b> kali paling berharga di tingkat akhir.</li>
    <li>Tukar kartu sebelum menyusun, bukan sesudahnya. Susunan yang tersisa jadi koin, tukar yang tersisa tidak.</li>
    <li>Dek tipis lebih gampang ditebak. Palu Godam membuang kartu kecil untuk seterusnya.</li>
    <li>Lihat <b>Dek</b> untuk tahu kartu apa yang belum keluar.</li>
    <li>Badai datang berpasangan. Pilih yang paling tidak mengganggu susunan andalanmu.</li>
  </ul> },
];
