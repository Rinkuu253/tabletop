// Panduan Bangun Kampung. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import { POIN, TILES, TOTAL, WARGA } from "../../server/src/kampung-tiles";
import type { KampungView } from "../../server/src/protocol";
import { Scrap, Tile } from "./kampungart";
import { Book } from "./Papan";
import "./kampung.css";

const P = POIN;
export function KampungGuide({ game, mode = game?.mode ?? "normal", ...p }: { game?: KampungView; mode?: string; onClose: () => void; alert?: string }) {
  const farm = mode !== "kilat", out = TILES.map((_, k) => (game ? game.tiles.filter((t) => t[0] === k).length + Number(game.now === k) : 0));
  return <Book {...p} title="Panduan Bangun Kampung" chapters={[
    { id: "main", name: "Cara main", body: <>
      <p>Semua orang membangun satu peta yang sama. Poin didapat dari wilayah yang dijaga wargamu.</p>
      <h3>Tiap giliran</h3>
      <ol>
        <li><b>Taruh ubin.</b> Ketuk salah satu kotak kuning, lalu ketuk lagi untuk memutarnya. Tepinya harus nyambung: kampung dengan kampung, jalan dengan jalan, rumput dengan rumput.</li>
        <li><b>Tugaskan satu warga</b> kalau mau, di salah satu wilayah pada ubin itu. Syaratnya, wilayah itu belum dijaga siapa pun.</li>
        <li><b>Pasang.</b> Kalau ada wilayah yang jadi, poinnya langsung dibagi dan warganya pulang.</li>
      </ol>
      <Scrap label="Kampung dua ubin yang sudah jadi, dijaga satu warga" tiles={[[7, 0, 0, 2, 0, 0], [0, 0, 1, 0]]} />
      <p>Kampung di atas sudah tertutup pagar, jadi langsung dapat {2 * P.kampung} poin.</p>
      <p>Kamu punya <b>{WARGA} warga</b>. Kalau semuanya sedang bertugas, tunggu ada wilayah yang jadi. Permainan selesai saat ubinnya habis, dan poin terbanyak menang.</p>
    </> },
    { id: "poin", name: "Poin", body: <>
      <h3>Kampung, dijaga tukang</h3>
      <Scrap label="Kampung tiga ubin dengan sumur" tiles={[[7, 0, 0, 1], [18, 1, 0, 0, 0, 1], [7, 2, 0, 3]]} />
      <p>Jadi kalau pagarnya tertutup semua. <b>{P.kampung} poin</b> tiap ubin, tambah {P.kampung} tiap <b>sumur</b>. Kalau sampai akhir belum jadi, nilainya {P.kampungHalf} tiap ubin dan sumur.</p>
      <h3>Jalan, dijaga pedagang</h3>
      <Scrap label="Jalan tiga ubin dengan warung" tiles={[[5, 0, 0, 3], [24, 1, 0, 1, 0, 2], [2, 2, 0, 1]]} />
      <p>Jadi kalau kedua ujungnya buntu, misalnya di simpang atau balai desa. <b>{P.jalan} poin</b> tiap ubin, tambah {P.warung} tiap <b>warung</b> kalau jalannya jadi.</p>
      <h3>Balai desa, dijaga kepala desa</h3>
      <p>Jadi kalau delapan petak di sekelilingnya terisi. <b>9 poin</b>. Kalau belum penuh, 1 poin tiap ubin yang ada, termasuk balainya.</p>
      <h3>Pohon beringin</h3>
      <Scrap label="Ubin beringin" tiles={[[26, 0, 0, 0]]} />
      <p>Yang menaruhnya langsung dapat <b>{P.beringin} poin</b> tiap ubin yang sudah ada di sekelilingnya. Simpan matamu untuk tempat yang ramai.</p>
      {farm ? <>
        <h3>Sawah, dijaga petani</h3>
        <p>Petani tinggal sampai akhir permainan. Saat itu, tiap <b>kampung yang sudah jadi</b> dan menempel ke sawahnya memberi <b>{P.petani} poin</b>. Jalan membelah sawah jadi dua.</p>
      </> : <p>Di mode Kilat sawah tidak dijaga.</p>}
    </> },
    { id: "rebut", name: "Rebutan", body: <>
      <p>Kamu tidak boleh menugaskan warga ke wilayah yang sudah ada penjaganya. Tapi kamu boleh menjaga potongan di dekatnya, lalu <b>menyambungkannya</b>.</p>
      <Scrap label="Dua kampung yang sebentar lagi tersambung" tiles={[[7, 0, 0, 1, 0, 0], [13, 2, 0, 0, 0, 1], [7, 2, -1, 2]]} />
      <ul>
        <li>Yang penjaganya paling banyak dapat semua poinnya.</li>
        <li>Kalau sama banyak, semuanya dapat poin penuh.</li>
        <li>Yang kalah banyak tidak dapat apa-apa, tapi warganya tetap pulang.</li>
      </ul>
    </> },
    { id: "tips", name: "Tips", body: <ul>
      <li>Sisakan satu atau dua warga. Tanpa warga, wilayah yang langsung jadi pun tidak bisa kamu ambil.</li>
      <li>Kampung kecil yang cepat jadi sering lebih bagus daripada satu kampung raksasa yang tidak pernah tertutup.</li>
      <li>Susah menutup wilayah lawan? Taruh ubin yang bikin lubangnya cuma cocok untuk ubin langka.</li>
      <li>Balai desa enak ditaruh di tempat yang sekelilingnya sudah ramai.</li>
      {farm && <li>Petani tidak pernah pulang, jadi tugaskan kalau di dekatnya ada beberapa kampung.</li>}
    </ul> },
    { id: "ubin", name: "Isi ubin", body: <>
      <p>{game && farm ? "Angkanya ubin yang belum keluar." : farm ? `Semuanya ${TOTAL} ubin.` : `Mode Kilat memakai 36 dari ${TOTAL} ubin ini, dipilih acak.`} {game && "Yang redup sudah habis."}</p>
      <ul className="km-all">{TILES.map((t, k) => { const n = t.n - (game && farm ? out[k] : 0); return <li key={k} className={n ? "" : "gone"}><svg viewBox="0 0 100 100" aria-hidden="true"><Tile k={k} r={0} /></svg><b>{n}</b></li>; })}</ul>
    </> },
  ]} />;
}
