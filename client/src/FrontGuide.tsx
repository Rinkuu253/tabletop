// Panduan Garis Depan. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import { DOMINATE, NATIONS, ROCKET, UNITS, VP } from "../../server/src/front-map";
import { UnitIcon } from "./frontart";
import { Book } from "./Papan";
import "./front.css";

export const FrontGuide = (p: { onClose: () => void; alert?: string }) => <Book {...p} title="Panduan Garis Depan" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <p>Enam negara berebut satu benua. <b>Menang</b> kalau menguasai {Math.round(DOMINATE * 100)}% poin peta atau 4 ibu kota, atau poinnya terbanyak di giliran terakhir.</p>
    <h3>Satu giliran</h3>
    <ol>
      <li><b>Susun perintah.</b> Semua orang bersamaan dan rahasia: buat pasukan, gerakkan, dan bom.</li>
      <li><b>Kirim.</b> Begitu semua mengirim (atau waktu habis), semua perintah dibuka serentak.</li>
      <li><b>Baca laporan</b>, lalu tekan Lanjut.</li>
    </ol>
    <h3>Cara memberi perintah</h3>
    <p>Ketuk wilayahmu, atur jumlah pasukannya, tekan Gerakkan, lalu ketuk petak tujuan. Peta bisa dicubit dan digeser.</p>
    <p>Poin: ibu kota {VP.ibukota}, Benteng Pusat {VP.benteng}, kota {VP.kota}, ladang minyak {VP.minyak}, wilayah lain {VP.dataran}.</p>
  </> },
  { id: "pasukan", name: "Pasukan", body: <>
    <ul className="fr-kinds">{UNITS.map((u, k) => <li key={u.name}><UnitIcon k={k} /><div><b>{u.name}</b> <em>{u.cost} industri{u.oil ? ` + ${u.oil} minyak` : ""} · serang {u.atk}/6 · bertahan {u.def}/6 · babak {u.act}</em><span>{u.about}</span></div></li>)}</ul>
    <p><b>Roket</b> (babak 3): {ROCKET.cost} industri, menghancurkan sampai {ROCKET.kills} pasukan, sejauh {ROCKET.range} petak dari kota atau ibu kotamu.</p>
  </> },
  { id: "perang", name: "Perang", body: <>
    <p>Tiap pasukan melempar dadu; angka serang atau bertahan adalah peluang kenanya. Paling lama 4 putaran, yang murah gugur duluan. Kalau penjaganya belum habis, penyerang mundur.</p>
    <ul>
      <li>Bertahan lebih kuat di hutan, pegunungan, kota, dan terutama ibu kota.</li>
      <li>Meriam menembak sekali lebih dulu.</li>
      <li>Menyeberang laut (ke petak berjarak 2 di seberang air) butuh minyak, dan menyerang dari laut lebih lemah.</li>
      <li><b>Terkepung:</b> wilayah yang tidak tersambung ke ibu kotamu tidak menghasilkan apa-apa, dan pasukannya berkurang sepertiga tiap giliran.</li>
    </ul>
  </> },
  { id: "diplomasi", name: "Diplomasi", body: <>
    <p>Tekan <b>Diplomasi</b> (atau nama negara) untuk menawarkan pakta dan mengirim pesan rahasia. Sekutu paling banyak 2.</p>
    <p>Kamu boleh <b>berkhianat</b> kapan saja, tapi beberapa giliran dicap pengkhianat: industri berkurang dan tidak bisa membuat pakta. Mengakhiri pakta baik-baik baru berlaku giliran depan.</p>
    <p>Kalau semua wilayahmu jatuh, kamu belum selesai: pilih wilayah tanpa penjaga untuk <b>memberontak</b>.</p>
  </> },
  { id: "negara", name: "Negara", body: <>
    <p>Negaramu dibagikan acak di awal.</p>
    <ul>{NATIONS.map((n) => <li key={n.name}><b>{n.name}.</b> {n.perk}</li>)}</ul>
  </> },
  { id: "lama", name: "Jeda", body: <>
    <p>Perang ini panjang. Tekan <b>Jeda</b> (di bawah) untuk menghentikan waktu, lalu main yang lain. Kembali lewat <b>Meja aktif</b> di halaman depan. Paling banyak 3 meja aktif, dan meja yang dijeda disimpan 3 hari.</p>
    <p>Kalau keluar tanpa menjeda, kursimu dimainkan bot sampai kamu kembali.</p>
  </> },
]} />;
