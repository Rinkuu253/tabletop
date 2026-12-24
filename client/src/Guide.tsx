// Buku panduan mahjong. Isi pola dan nilainya harus sama dengan fans() di server/src/tiles.ts.
import { useState, type ReactNode } from "react";
import { TileFace, tileName } from "./Mahjong";
import { Modal } from "./Modal";

/** "123m 11z": m karakter, p lingkaran, s bambu, z angin (1-4) lalu naga (5-7) */
function Tiles({ of }: { of: string }) {
  return (
    <span className="g-tiles">
      {of.split(" ").map((g, i) => (
        <span key={i} className="g-set">
          {[...g.slice(0, -1)].map((d, j) => {
            const kind = "mpsz".indexOf(g.at(-1)!) * 9 + Number(d) - 1;
            return <span key={j} className="mj" role="img" aria-label={tileName(kind)}><TileFace kind={kind} /></span>;
          })}
        </span>
      ))}
    </span>
  );
}
const Row = ({ name, of, children }: { name: ReactNode; of?: string; children: ReactNode }) => (
  <div className="g-row"><dt>{name}</dt><dd>{children}{of && <Tiles of={of} />}</dd></div>
);

const TABS: { id: string; name: string; body: ReactNode }[] = [
  { id: "dasar", name: "Dasar", body: <>
    <h3>Tujuan</h3>
    <p>Jadi yang pertama punya 14 ubin berisi <b>4 set dan 1 pasang</b>.</p>
    <Tiles of="123m 456p 777s 555z 11m" />
    <p>Set ada dua macam: <b>urutan</b> tiga angka dari jenis yang sama, atau <b>kembar</b> tiga ubin yang persis sama. Tujuh pasang berbeda juga menang.</p>
    <h3>Ubin</h3>
    <dl>
      <Row name="Karakter" of="123456789m">Angka 1 sampai 9</Row>
      <Row name="Lingkaran" of="123456789p">Angka 1 sampai 9</Row>
      <Row name="Bambu" of="123456789s">Angka 1 sampai 9</Row>
      <Row name="Angin" of="1234z">Timur, Selatan, Barat, Utara. Tidak bisa jadi urutan</Row>
      <Row name="Naga" of="567z">Merah, hijau, putih. Tidak bisa jadi urutan</Row>
    </dl>
    <p>Tiap ubin ada 4 buah, jadi totalnya 136.</p>
    <h3>Jalannya giliran</h3>
    <ol>
      <li>Dua dadu menunjuk bandar. Bandar duduk di Timur dan jalan duluan.</li>
      <li>Giliranmu: satu ubin otomatis diambil, lalu buang satu.</li>
      <li>Kalau buangan orang lain cocok buatmu, pilihannya muncul di tengah meja. Waktunya 10 detik, lalu dianggap Lewat.</li>
      <li>Ubin habis sebelum ada yang menang berarti seri.</li>
    </ol>
  </> },
  { id: "pilihan", name: "Pilihan", body: <>
    <p>Yang diambil dari buangan jadi set terbuka dan dilihat semua orang.</p>
    <dl>
      <Row name={<span className="g-call chi">Chi</span>} of="234p">Buangan melengkapi urutan. Hanya dari pemain di kirimu.</Row>
      <Row name={<span className="g-call pon">Pon</span>} of="888s">Kamu punya dua yang sama. Boleh dari siapa saja.</Row>
      <Row name={<span className="g-call kan">Kan</span>} of="5555m">Empat yang sama, lalu kamu ambil satu ubin pengganti. Bisa dari buangan, dari tangan sendiri, atau menambah Pon.</Row>
      <Row name={<span className="g-call riichi">Riichi</span>}>Tanganmu belum punya set terbuka dan tinggal menunggu satu ubin. Buanganmu direbahkan, tangan terkunci, dan ubin berikutnya dibuang otomatis. Menang dapat 1 fan tambahan. Butuh minimal 4 ubin sisa.</Row>
      <Row name={<span className="g-call win">Ron</span>}>Menang dari buangan orang lain.</Row>
      <Row name={<span className="g-call win">Tsumo</span>}>Menang dari ubin yang kamu ambil sendiri.</Row>
    </dl>
    <p>Kalau beberapa orang mau ubin yang sama: Ron didahulukan, lalu Pon atau Kan, baru Chi. Kalau sama-sama Ron, yang gilirannya lebih dekat setelah pembuang yang dapat.</p>
  </> },
  { id: "nilai", name: "Nilai", body: <>
    <p>Semua tangan yang jadi boleh menang, tidak ada fan minimum. Fan yang cocok dijumlahkan dan hanya dipamerkan di akhir ronde.</p>
    <table>
      <thead><tr><th>Pola</th><th>Fan</th></tr></thead>
      <tbody>
        {([
          ["Menang", "Selalu dapat", 1], ["Riichi", "Menang setelah menyatakan riichi", 1], ["Ambil sendiri", "Menang dengan Tsumo", 1],
          ["Tangan tertutup", "Tanpa set terbuka", 1], ["Naga merah, hijau, putih", "Kembar tiga naga, dihitung masing-masing", 1, "555z"],
          ["Angin kursi", "Kembar tiga angin yang sama dengan huruf di namamu", 1, "111z"],
          ["Semua kembar tiga", "Empat set kembar tanpa urutan", 3, "222m 555p 888s 333z 99m"],
          ["Satu jenis dan huruf", "Satu jenis angka ditambah angin atau naga", 3, "123s 456s 789s 222z 55s"],
          ["Tujuh pasang", "Tujuh pasang berbeda", 4, "11m 44m 22p 77p 33s 99s 66z"],
          ["Satu jenis", "Semua ubin dari satu jenis angka", 6, "123p 345p 678p 999p 55p"],
          ["Semua huruf", "Hanya angin dan naga", 10, "111z 222z 555z 666z 77z"],
        ] as [string, string, number, string?][]).map(([n, about, fan, of]) => <tr key={n}><td><b>{n}</b><span>{about}</span>{of && <Tiles of={of} />}</td><td>{fan}</td></tr>)}
      </tbody>
    </table>
  </> },
  { id: "tips", name: "Tips", body: <>
    <ul>
      <li>Buang dulu angin dan naga yang cuma satu, lalu angka 1 dan 9 yang sendirian.</li>
      <li>Simpan dua angka yang bersebelahan di tengah. 4 dan 5 bisa dilengkapi oleh 3 atau 6. <Tiles of="45p 3p 6p" /></li>
      <li>Jangan ambil semua Chi dan Pon. Begitu tangan terbuka, Riichi dan fan tangan tertutup hilang.</li>
      <li>Ada yang Riichi? Paling aman buang ubin yang baru saja dibuang orang lain dan tidak dia ambil.</li>
      <li>"Nunggu" di kanan atas tanganmu menunjukkan ubin apa saja yang membuatmu menang.</li>
    </ul>
    <h3>Beda dengan Mahjong Soul</h3>
    <ul>
      <li>Tidak ada dora, furiten, dan syarat yaku.</li>
      <li>Satu ronde satu tangan, tanpa poin berjalan.</li>
    </ul>
  </> },
];

/** `alert`: meja sedang menunggu pemain, padahal panduan menutupi pilihannya */
export function MahjongGuide({ onClose, alert = "" }: { onClose: () => void; alert?: string }) {
  const [tab, setTab] = useState(TABS[0].id);
  return (
    <Modal label="Panduan mahjong" onClose={onClose} className="guide">
      <header>
        <h2>Panduan mahjong</h2>
        <div className="chips" role="group" aria-label="Bab">
          {TABS.map((t) => <button key={t.id} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.name}</button>)}
        </div>
      </header>
      <div className="g-body" key={tab} tabIndex={0}>{TABS.find((t) => t.id === tab)!.body}</div>
      <footer><button className={`btn${alert ? " primary" : ""}`} onClick={onClose}>{alert ? `${alert} Kembali ke meja` : "Tutup"}</button></footer>
    </Modal>
  );
}
