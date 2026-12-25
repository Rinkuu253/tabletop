import { DARE_IDS } from "../../server/src/gambar-data";
import { DarePic, DARES } from "./dares";
import { Modal } from "./Modal";

export function GambarGuide({ onClose }: { onClose: () => void }) {
  return (
    <Modal label="Panduan Tebak Gambar" onClose={onClose} className="guide">
      <header><h2>Panduan Tebak Gambar</h2></header>
      <div className="g-body" tabIndex={0}>
        <h3>Jalannya giliran</h3>
        <ol>
          <li>Satu orang memilih satu dari tiga kata rahasia, lalu menggambarnya.</li>
          <li>Yang lain mengetik tebakan sebanyak-banyaknya. Huruf besar, spasi, dan tanda hubung tidak berpengaruh.</li>
          <li>Garis di atas kanvas menunjukkan jumlah hurufnya. Sebagian huruf dibuka saat waktunya tinggal separuh, lalu seperempat.</li>
          <li>Selesai begitu semua menebak benar atau waktunya habis. Setelah semua orang dapat giliran menggambar, satu putaran selesai.</li>
        </ol>
        <h3>Poin</h3>
        <table><thead><tr><th>Yang dilakukan</th><th>Poin</th></tr></thead><tbody>
          <tr><td>Menebak benar, makin cepat makin besar</td><td>40-100</td></tr>
          <tr><td>Jadi yang pertama benar</td><td>+20</td></tr>
          <tr><td>Menggambar: rata-rata poin semua penebak, yang tidak berhasil dihitung nol</td><td>0-120</td></tr>
        </tbody></table>
        <h3>Tantangan acak</h3>
        <p>Pilihan tambahan di lobby. Tiap gambar dapat satu dari tantangan yang dinyalakan, dan semua orang bisa melihat tantangannya.</p>
        <ul className="tg-dares">{DARE_IDS.map((id) => <li key={id}><DarePic id={id} /><div><b>{DARES[id].name}</b><p>{DARES[id].about}</p></div></li>)}</ul>
        <h3>Etika menggambar</h3>
        <ul>
          <li>Jangan menulis huruf atau angka di kanvas.</li>
          <li>Yang sudah menebak benar tidak bisa mengetik sampai gilirannya selesai, jadi jawabannya aman.</li>
          <li>Kalau kanvasnya masih kosong setelah 25 detik, gilirannya dilewati.</li>
        </ul>
        <h3>Main dengan bot</h3>
        <p>Bot menggambar dari koleksi gambar yang sudah disiapkan, dan menebak dari jumlah huruf serta huruf yang sudah terbuka. Bot tidak benar-benar melihat gambarmu, jadi permainan ini paling seru dengan sesama orang.</p>
      </div>
      <footer><button className="btn" onClick={onClose}>Tutup</button></footer>
    </Modal>
  );
}
