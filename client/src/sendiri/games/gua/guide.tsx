// Panduan Turun Gua. Angka dan kalimat kartunya diambil dari data.ts dan rules.ts.
import type { Chapter } from "../../kit";
import { Hero, Icon, Monster } from "./art";
import { KartuMuka } from "./Kartu";
import { LANTAI, TOKOH, type TokohId } from "./data";

export const STATUS: { k: string; name: string; about: string }[] = [
  { k: "tameng", name: "Tameng", about: "Menahan luka duluan. Hilang di awal giliran pemiliknya." },
  { k: "otot", name: "Otot", about: "Tiap pukulan bertambah segitu, sampai pertarungan selesai." },
  { k: "racun", name: "Racun", about: "Tiap giliran mengurangi darah sebanyak angkanya, menembus tameng, lalu berkurang 1." },
  { k: "rapuh", name: "Rapuh", about: "Terkena pukulan 50% lebih sakit. Berkurang 1 tiap giliran." },
  { k: "lemah", name: "Lemah", about: "Pukulannya 25% lebih pelan. Berkurang 1 tiap giliran." },
  { k: "duri", name: "Duri", about: "Tiap kali kamu dipukul, pemukulnya ikut terluka segitu." },
];
export const GUIDE: Chapter[] = [
  { id: "main", name: "Cara main", body: <>
    <p>Turun {LANTAI} lantai gua dan kalahkan raja di dasarnya. Mati berarti ulang dari atas, dengan gua dan kartu yang berbeda.</p>
    <ul className="tg-rows">
      <li><Icon isi="minyak" /><p>Ketuk petak di sebelah yang sudah terbuka untuk melangkah. Tiap petak baru membakar <b>1 minyak</b>. Kalau habis, tiap langkah melukaimu.</p></li>
      <li><Icon isi="lawan" /><p>Bertemu musuh? Kamu punya <b>3 tenaga</b> tiap giliran untuk memainkan kartu. Ketuk kartunya, lalu ketuk musuhnya.</p></li>
      <li><Icon isi="tangga" /><p>Cari <b>tangga</b> untuk turun. Selalu ada yang menjaga, dan di lantai genap penjaganya <b>raja gua</b>.</p></li>
    </ul>
    <p>Tiap menang kamu memilih kartu baru. Tidak harus diambil: dek yang ramping lebih sering memberi kartu yang kamu mau.</p>
  </> },
  { id: "tarung", name: "Bertarung", body: <>
    <p>Di atas tiap musuh tertulis yang akan ia lakukan. Tangkis kalau ia mau memukul, serang kalau tidak.</p>
    <h3>Siapa yang di depan</h3>
    <div className="tg-demo" aria-hidden="true"><Hero k="tambang" /><span><Monster k="tikus" /><b>Terdepan</b></span><span><Monster k="payung" /><b>Belakang</b></span></div>
    <p>Lorongnya sempit. Musuh yang menyerang dari dekat <b>cuma bisa memukul kalau paling depan</b>. Yang lain tertahan di belakang.</p>
    <p>Kartu <b>dorong</b> memindahkan yang terdepan ke belakang, jadi serangannya bisa batal. Kalau ia sendirian, ia <b>terbentur</b> dinding dan terluka.</p>
    <h3>Istilah</h3>
    <ul>{STATUS.map((x) => <li key={x.k}><b>{x.name}</b>: {x.about}</li>)}<li><b>Habis</b>: kartunya cuma bisa dipakai sekali tiap pertarungan.</li></ul>
  </> },
  { id: "gua", name: "Isi gua", body: <ul className="tg-rows">
    <li><Icon isi="besar" /><p><b>Penjaga besar</b>: jauh lebih kuat, tapi menjatuhkan jimat.</p></li>
    <li><Icon isi="harta" /><p><b>Harta</b>: jimat dan koin. Jimat bekerja sendiri sampai permainan selesai.</p></li>
    <li><Icon isi="unggun" /><p><b>Api unggun</b>: tidur untuk menyembuhkan luka, atau asah satu kartu supaya lebih kuat.</p></li>
    <li><Icon isi="warung" /><p><b>Warung</b>: beli kartu, jimat, ramuan, minyak, atau buang kartu yang mengganggu. Bisa didatangi lagi selama kamu masih di lantai itu.</p></li>
    <li><Icon isi="acara" /><p><b>Kejadian</b>: baca, lalu pilih. Akibatnya selalu ditulis.</p></li>
    <li><Icon isi="koin" /><p><b>Koin</b> dan <b>kaleng minyak</b>: langsung diambil.</p></li>
  </ul> },
  { id: "tokoh", name: "Tokoh", body: <ul className="tg-heroes">{(Object.keys(TOKOH) as TokohId[]).map((k) => <li key={k}><Hero k={k} /><div><b>{TOKOH[k].name}</b><p>{TOKOH[k].about}</p></div></li>)}</ul> },
  { id: "tips", name: "Tips", body: <>
    <div className="tg-few"><KartuMuka c={{ k: "tendang" }} /><KartuMuka c={{ k: "sorot" }} /><KartuMuka c={{ k: "tangkis" }} /></div>
    <ul>
      <li>Pilih satu arah dan bangun dekmu ke sana: racun, tameng, dorongan, api, atau gelap.</li>
      <li>Rapuh dulu, baru pukul. Lampu Sorot tidak memakan tenaga.</li>
      <li>Musuh yang mau mengeras atau memanggil kawan adalah saat terbaik menyerang habis-habisan.</li>
      <li>Sisakan minyak 3 atau 4 untuk mencari tangga.</li>
      <li>Ramuan dibuat untuk diminum. Penjaga besar dan raja adalah waktunya.</li>
      <li>Buang Pukul dan Tangkis di warung begitu dekmu punya yang lebih bagus.</li>
    </ul>
  </> },
];
