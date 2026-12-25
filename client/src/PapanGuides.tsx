// Panduan Catur, Perang Kapal, dan Halma. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import type { ReactNode } from "react";
import { HOLES, NEXT } from "../../server/src/halma-board";
import { ARMS, FLEET, type Ship } from "../../server/src/kapal-map";
import { Man, ManIcon, PIECE } from "./caturart";
import { Marble, Paints, place } from "./halmaart";
import { ArmIcon, Blip, Hit, Miss, Vessel } from "./kapalart";
import { Book } from "./Papan";

type Props = { onClose: () => void; alert?: string };

/** Potongan papan: men = [buah, sisi, x, y], go = titik tujuan, eat = yang bisa dimakan */
function Board({ w = 5, h = 5, men, go = [], eat = [], label }: { w?: number; h?: number; men: [number, 0 | 1, number, number][]; go?: [number, number][]; eat?: [number, number][]; label: string }) {
  return (
    <svg className="ct-board g-pic" viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w * 38 }} role="img" aria-label={label}>
      {Array.from({ length: w * h }, (_, i) => <rect key={i} x={i % w} y={Math.floor(i / w)} width="1.004" height="1.004" className={(i % w + Math.floor(i / w)) % 2 ? "dark" : "light"} />)}
      {men.map(([k, s, x, y], i) => <g key={i} transform={`translate(${x + 0.06} ${y + 0.05}) scale(.0088)`}><Man k={k} side={s} /></g>)}
      {go.map(([x, y]) => <circle key={`${x}${y}`} cx={x + 0.5} cy={y + 0.5} r=".16" className="aim" />)}
      {eat.map(([x, y]) => <circle key={`e${x}${y}`} cx={x + 0.5} cy={y + 0.5} r=".44" className="eat" />)}
    </svg>
  );
}
const all = Array.from({ length: 25 }, (_, i): [number, number] => [i % 5, Math.floor(i / 5)]).filter(([x, y]) => x !== 2 || y !== 2);
const straight = all.filter(([x, y]) => x === 2 || y === 2), slant = all.filter(([x, y]) => Math.abs(x - 2) === Math.abs(y - 2));
const Row = ({ k, go, eat, children, men = [] }: { k: number; go: [number, number][]; eat?: [number, number][]; men?: [number, 0 | 1, number, number][]; children: ReactNode }) => (
  <div className="g-move"><Board men={[[k, 0, 2, 2], ...men]} go={go} eat={eat} label={`Jalannya ${PIECE[k]}`} /><div><b>{PIECE[k]}</b><p>{children}</p></div></div>
);

export const CaturGuide = (p: Props) => <Book {...p} title="Panduan Catur" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <h3>Tujuan</h3>
    <p>Buat raja lawan <b>skakmat</b>: diserang, dan tidak ada langkah apa pun yang bisa menyelamatkannya.</p>
    <Board w={5} h={4} men={[[6, 1, 3, 0], [1, 1, 2, 1], [1, 1, 3, 1], [1, 1, 4, 1], [4, 0, 0, 0], [6, 0, 1, 3]]} label="Benteng putih skakmat di baris belakang" />
    <p>Benteng putih menyerang sepanjang baris. Raja hitam terkurung pionnya sendiri, jadi ini skakmat.</p>
    <h3>Jalannya giliran</h3>
    <ol>
      <li>Yang memegang <b>putih</b> ditentukan lempar koin, dan putih jalan duluan.</li>
      <li>Ketuk buahmu, lalu ketuk petak yang bertitik. Bisa juga diseret.</li>
      <li>Petak yang dilingkari berisi buah lawan yang bisa kamu makan.</li>
      <li>Kalau rajamu <b>diskak</b>, kamu wajib menolongnya: pindahkan rajanya, tutup jalannya, atau makan penyerangnya.</li>
    </ol>
    <p>Kalau waktunya habis, langkahmu dipilihkan otomatis.</p>
  </> },
  { id: "jalan", name: "Jalannya buah", body: <>
    <Row k={1} go={[[2, 1]]} eat={[[1, 1], [3, 1]]} men={[[1, 1, 1, 1], [1, 1, 3, 1]]}>Maju satu petak, atau dua dari tempat awalnya. Makannya serong ke depan, dan tidak pernah mundur.</Row>
    <Row k={2} go={all.filter(([x, y]) => Math.abs(x - 2) * Math.abs(y - 2) === 2)}>Bentuk L: dua petak lurus lalu satu ke samping. Satu-satunya yang boleh melompati buah lain.</Row>
    <Row k={3} go={slant}>Serong sejauh apa pun, jadi selamanya di warna petak yang sama.</Row>
    <Row k={4} go={straight}>Lurus sejauh apa pun, mendatar atau tegak.</Row>
    <Row k={5} go={[...straight, ...slant]}>Gabungan benteng dan gajah. Buah terkuat, sayang kalau hilang.</Row>
    <Row k={6} go={all.filter(([x, y]) => Math.max(Math.abs(x - 2), Math.abs(y - 2)) === 1)}>Satu petak ke segala arah, asal tidak ke petak yang diserang lawan.</Row>
  </> },
  { id: "khusus", name: "Langkah khusus", body: <>
    <h3>Rokade</h3>
    <Board w={8} h={1} men={[[4, 0, 0, 0], [6, 0, 4, 0], [4, 0, 7, 0]]} go={[[2, 0], [6, 0]]} label="Raja bisa rokade ke dua arah" />
    <p>Raja bergeser dua petak ke arah benteng, dan bentengnya melompat ke sisi sebelahnya. Ketuk raja lalu petak dua langkah di sampingnya.</p>
    <ul><li>Raja dan benteng itu belum pernah jalan.</li><li>Tidak ada buah di antara keduanya.</li><li>Raja tidak sedang diskak, dan tidak melewati petak yang diserang.</li></ul>
    <h3>Promosi</h3>
    <p>Pion yang sampai di ujung papan berubah jadi menteri, benteng, gajah, atau kuda. Kamu yang memilih.</p>
    <h3>En passant</h3>
    <Board w={3} h={3} men={[[1, 0, 1, 1], [1, 1, 2, 1]]} go={[[2, 0]]} label="Pion putih memakan pion hitam sambil lewat" />
    <p>Pion lawan maju dua petak dan berhenti tepat di samping pionmu? Kamu boleh memakannya seolah ia cuma maju satu. Hanya bisa di langkah berikutnya.</p>
  </> },
  { id: "seri", name: "Seri & notasi", body: <>
    <h3>Kapan seri</h3>
    <ul>
      <li><b>Pat</b>: yang jalan tidak punya langkah sah, padahal rajanya tidak diskak.</li>
      <li>Posisi yang sama muncul tiga kali.</li><li>50 langkah tanpa ada yang makan dan tanpa pion jalan.</li>
      <li>Buah yang tersisa tidak cukup untuk skakmat.</li><li>Kedua pemain sepakat lewat tombol <b>Tawar seri</b>.</li>
    </ul>
    <h3>Nilai buah</h3>
    <ul className="g-worth">{[1, 2, 3, 4, 5].map((k) => <li key={k}><ManIcon k={k} side={0} /><span>{PIECE[k]}</span><b>{[0, 1, 3, 3, 5, 9][k]}</b></li>)}</ul>
    <p>Angka <b>+3</b> di samping nama berarti pemain itu unggul senilai 3 pion.</p>
    <h3>Membaca catatan langkah</h3>
    <p>K kuda, G gajah, B benteng, M menteri, R raja, dan pion tanpa huruf. <b>Kxe5</b> berarti kuda memakan di e5, tanda + berarti skak, dan # berarti skakmat.</p>
  </> },
  { id: "tips", name: "Tips", body: <ul>
    <li>Sebelum jalan, tanya dulu: buah mana yang bisa dimakan lawan setelah ini?</li>
    <li>Di awal, majukan pion tengah, keluarkan kuda dan gajah, lalu rokade supaya rajamu aman.</li>
    <li>Jangan menjalankan menteri terlalu cepat. Ia gampang dikejar.</li>
    <li>Unggul buah? Tukar buah yang senilai. Makin sepi papannya, makin terasa unggulnya.</li>
    <li>Di akhir permainan, bawa rajamu maju dan antar pion sampai ujung.</li>
  </ul> },
]} />;

/** Potongan laut */
const Sea = ({ w, h, children, label }: { w: number; h: number; children: ReactNode; label: string }) => (
  <svg className="kp-sea g-pic" viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w * 40 }} role="img" aria-label={label}><rect width={w} height={h} className="water" /><path className="net" d={[...Array.from({ length: w + 1 }, (_, i) => `M${i} 0V${h}`), ...Array.from({ length: h + 1 }, (_, i) => `M0 ${i}H${w}`)].join("")} />{children}</svg>
);
const flat: Ship = { at: 0, down: false };
export const KapalGuide = (p: Props) => <Book {...p} title="Panduan Perang Kapal" chapters={[
  { id: "main", name: "Cara main", body: <>
    <h3>Tujuan</h3>
    <p>Tenggelamkan kelima kapal lawan sebelum kapalmu habis. Kalian tidak bisa melihat letak kapal satu sama lain.</p>
    <h3>1. Susun armada</h3>
    <ul className="kp-list">{FLEET.map((f, k) => <li key={k}><svg viewBox={`0 0 ${f.len} 1`} style={{ width: f.len * 30 }} aria-hidden="true"><Vessel k={k} spot={flat} /></svg><span>{f.name}, {f.len} petak</span></li>)}</ul>
    <p>Seret kapal untuk memindahkannya, ketuk lalu tekan <b>Putar</b> untuk memutarnya, atau tekan <b>Acak</b>. Kapal boleh bersebelahan, tapi tidak boleh bertumpuk. Tekan <b>Siap</b> kalau sudah pas.</p>
    <h3>2. Saling tembak</h3>
    <p>Ketuk satu petak di laut lawan, lalu tekan <b>Tembak</b> atau ketuk sekali lagi.</p>
    <Sea w={5} h={2} label="Contoh tembakan kena dan meleset"><g transform="translate(1.500 .5)"><Hit /></g><g transform="translate(2.500 .5)"><Hit /></g><g transform="translate(3.500 1.500)"><Miss /></g></Sea>
    <ul><li><b>Ledakan merah</b> berarti kena.</li><li><b>Lingkaran putih</b> berarti meleset.</li><li>Begitu semua petaknya kena, kapalnya tenggelam dan bentuknya terlihat.</li></ul>
  </> },
  { id: "mode", name: "Mode", body: <>
    <dl>
      <div className="g-row"><dt>Beruntun</dt><dd>Tembakan yang kena memberimu tembakan lagi. Meleset berarti giliran lawan.</dd></div>
      <div className="g-row"><dt>Klasik</dt><dd>Selalu satu tembakan bergantian, kena atau tidak.</dd></div>
      <div className="g-row"><dt>Salvo</dt><dd>Sekali giliran menembak sebanyak kapalmu yang masih mengapung. Kehilangan kapal berarti kehilangan peluru.</dd></div>
    </dl>
    <p>Kalau waktunya habis, tembakanmu dilepas acak.</p>
  </> },
  { id: "senjata", name: "Senjata", body: <>
    <p>Pembuat meja bisa menyalakan senjata khusus di lobby. Tiap pemain dapat satu untuk masing-masing, dan cuma <b>sekali pakai</b>.</p>
    {ARMS.map((a) => <div key={a.id} className="kp-arm-row"><ArmIcon arm={a.id} /><div><h3>{a.name}</h3><p>{a.about}</p></div></div>)}
    <h3>Cara memakainya</h3>
    <p>Tekan senjatanya, ketuk sasaran di laut lawan, lalu tekan tombol birunya. Berubah pikiran? Tekan senjatanya sekali lagi.</p>
    <Sea w={5} h={3} label="Hasil radar: dua petak berisi kapal, tujuh petak kosong">{Array.from({ length: 9 }, (_, i) => <g key={i} transform={`translate(${(i % 3) + 1.5} ${Math.floor(i / 3) + 0.5})`}><Blip ship={i === 4 || i === 5} /></g>)}</Sea>
    <p>Di hasil radar, <b>tanda kuning</b> berarti ada kapal dan <b>titik kecil</b> berarti kosong. Lawan tahu kamu memakai radar, tapi tidak tahu hasilnya.</p>
    <p>Ikon kecil di samping nama lawan menunjukkan senjata yang masih ia pegang.</p>
  </> },
  { id: "tips", name: "Tips", body: <>
    <Sea w={6} h={4} label="Menembak berselang-seling seperti papan catur">{Array.from({ length: 24 }, (_, i) => (i % 6 + Math.floor(i / 6)) % 2 === 0 && <g key={i} transform={`translate(${(i % 6) + 0.5} ${Math.floor(i / 6) + 0.5})`}><Miss /></g>)}</Sea>
    <ul>
      <li>Saat mencari, tembak berselang-seling seperti warna papan catur. Kapal terkecil pun panjangnya 2, jadi tidak ada yang lolos.</li>
      <li>Begitu kena, coba petak di sebelahnya sampai arahnya ketahuan, lalu habiskan.</li>
      <li>Lihat siluet armada di samping nama lawan. Kalau yang tersisa cuma kapal panjang, celah sempit tidak perlu ditembak.</li>
      <li>Jangan menumpuk semua kapal di satu sisi. Sekali ketemu, semuanya ikut ketahuan.</li>
    </ul>
  </> },
]} />;

const mid = HOLES.findIndex(([x, y]) => !x && !y);
/** Baris lubang mendatar dan satu belokan, untuk contoh lompatan */
function Jump({ path, stones, label }: { path: number[]; stones: number[]; label: string }) {
  const at = path.map((h) => place(h));
  return (
    <svg className="hl-board g-pic" viewBox="-2.700 -2.300 7.400 4.600" style={{ maxWidth: 330 }} role="img" aria-label={label}>
      <Paints /><rect x="-2.700" y="-2.300" width="7.400" height="4.600" rx=".5" className="wood" />
      {HOLES.map((_, h) => { const [x, y] = place(h); return x > -2.3 && x < 4.3 && Math.abs(y) < 2 && <circle key={h} cx={x} cy={y} r=".25" className="hole" />; })}
      <polyline points={at.map((p) => p.join(",")).join(" ")} className="trail strong" />
      {stones.map((h) => <g key={h} transform={`translate(${place(h).join(" ")})`}><Marble c={1} /></g>)}
      <g transform={`translate(${at[0].join(" ")})`}><Marble c={0} /></g>
      {at.slice(1).map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".3" className="aim" style={{ fill: "#d9381e" }} />)}
    </svg>
  );
}
const e1 = NEXT[mid][1], e2 = NEXT[e1][1], n1 = NEXT[e2][0], n2 = NEXT[n1][0];
export const HalmaGuide = ({ men, ...p }: Props & { men: number }) => <Book {...p} title="Panduan Halma" chapters={[
  { id: "main", name: "Cara main", body: <>
    <h3>Tujuan</h3>
    <p>Pindahkan semua <b>{men} pionmu</b> dari sudutmu ke sudut <b>tepat di seberang</b>. Sudut tujuanmu diberi garis putus-putus sewarna pionmu.</p>
    <h3>Dua cara jalan</h3>
    <p>Tiap giliran satu pion, pilih salah satu:</p>
    <Jump path={[mid, NEXT[mid][2]]} stones={[]} label="Geser satu lubang" />
    <p><b>Geser</b> ke lubang kosong di sebelahnya, ke enam arah.</p>
    <Jump path={[mid, e2, n2]} stones={[e1, n1]} label="Lompat dua kali beruntun" />
    <p><b>Lompat</b> melewati satu pion yang menempel, punya siapa pun, ke lubang kosong tepat di baliknya. Dari situ boleh lompat lagi dan lagi dalam satu giliran.</p>
    <p>Pion yang dilompati tidak dimakan. Ketuk pionmu dan semua tujuannya langsung menyala, termasuk ujung lompatan beruntun.</p>
  </> },
  { id: "aturan", name: "Aturan lain", body: <ul>
    <li>Dua pion yang berjejer rapat tidak bisa dilompati.</li>
    <li>Boleh lewat dan berhenti di sudut pemain lain.</li>
    <li>Pion yang sudah masuk sudut tujuan tidak boleh keluar lagi, tapi masih boleh bergeser di dalamnya.</li>
    <li>Yang semua pionnya sampai duluan menang.</li>
    <li>Lawan tidak bisa menghalangi dengan bertahan di sudutnya. Mulai putaran 30, kamu tetap menang kalau sudut tujuanmu penuh, walau sebagian masih diisi pion lawan yang belum pernah keluar.</li>
    <li>Tidak ada pion yang bisa jalan berarti giliranmu dilewati. Setelah 200 putaran, yang paling dekat ke tujuannya menang.</li>
    <li>Kalau waktunya habis, langkahmu dipilihkan otomatis.</li>
  </ul> },
  { id: "tips", name: "Tips", body: <ul>
    <li>Bangun <b>tangga</b>: pion berselang satu lubang di jalur tengah, supaya yang di belakang bisa lompat jauh.</li>
    <li>Pion lawan juga batu loncatan. Perhatikan jalur yang mereka buka.</li>
    <li>Jangan tinggalkan pion paling belakang. Sendirian, ia cuma bisa bergeser satu-satu.</li>
    <li>Isi sudut tujuan dari ujung terdalam dulu, supaya pintunya tidak tersumbat pionmu sendiri.</li>
    <li>Sebelum jalan, cek apakah langkahmu malah membuka lompatan panjang untuk lawan.</li>
  </ul> },
]} />;
