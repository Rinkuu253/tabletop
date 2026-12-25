// Panduan Macanan dan Surakarta.
import type { ReactNode } from "react";
import { QUIET as MC_QUIET } from "../../server/src/macanan";
import { at, SETUP } from "../../server/src/macanan-board";
import { TRACKS } from "../../server/src/surakarta-board";
import { Batu, Macan, MacananLines, Orang, SurakartaLines, trace } from "./jawaart";
import { Book } from "./Papan";
import "./jawa.css";

type Props = { onClose: () => void; alert?: string };
const xy = (x: number, y: number) => `translate(${x} ${y})`;

const Board = ({ label, children }: { label: string; children: ReactNode }) => (
  <svg className="mc-board g-pic" viewBox="-.6 -2.6 5.200 9.200" style={{ maxWidth: 190 }} role="img" aria-label={label}><rect x="-.55" y="-2.55" width="5.100" height="9.100" rx=".3" className="jw-slab" /><MacananLines />{children}</svg>
);

export const MacananGuide = (p: Props) => <Book {...p} title="Panduan Macanan" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <p>Macanan adalah permainan papan dari Jawa. Satu pemain memegang <b>macan</b>, satu lagi memimpin <b>orang-orang</b> yang mengepungnya.</p>
    <Board label="Susunan awal dengan satu macan">
      {[1, 2, 3].flatMap((y) => [1, 2, 3].map((x) => <g key={`${x}${y}`} transform={xy(x, y)}><Orang /></g>))}<g transform={xy(2, -1)}><Macan /></g>
    </Board>
    <h3>Tujuan</h3>
    <ul>
      <li><b>Orang</b> menang kalau semua macan terkepung dan tidak bisa bergerak maupun menerkam.</li>
      <li><b>Macan</b> menang kalau orangnya tinggal terlalu sedikit untuk mengepung.</li>
    </ul>
    <h3>Jalannya giliran</h3>
    <ol>
      <li>Macan mulai dengan menaruh bidaknya di titik kosong mana saja.</li>
      <li>Orang menurunkan satu orang tiap giliran. Setelah semuanya turun, baru boleh menggeser satu orang.</li>
      <li>Semua bidak bergeser satu titik mengikuti garis.</li>
    </ol>
  </> },
  { id: "terkam", name: "Menerkam", body: <>
    <p>Hanya macan yang bisa makan. Ia melompati deretan orang dalam satu garis lurus, lalu mendarat di titik kosong tepat sesudahnya. Semua yang dilompati keluar.</p>
    <Board label="Macan melompati tiga orang sekaligus">
      {[1, 2, 3].map((x) => <g key={x} transform={xy(x, 2)}><Orang /></g>)}<g transform={xy(0, 2)}><Macan /></g>
      <path d="M0 2Q2 .4 4 2" className="jw-route" /><circle cx="4" cy="2" r=".22" className="jw-aim" />
    </Board>
    <ul>
      <li>Dengan <b>1 macan</b>, deretannya harus <b>ganjil</b>: 1, 3, atau 5 orang. Dua berjejer aman.</li>
      <li>Dengan <b>2 macan</b>, deretannya harus <b>genap</b>: 2 atau 4 orang. Satu orang sendirian aman.</li>
    </ul>
    <p>Satu giliran cuma satu terkaman.</p>
  </> },
  { id: "mode", name: "Dua cara main", body: <>
    <h3>1 macan lawan {SETUP[1].men} orang</h3>
    <p>Sembilan orang sudah berkumpul di tengah, sisanya turun satu-satu. Macan menang kalau orangnya tinggal {SETUP[1].low} atau kurang.</p>
    <h3>2 macan lawan {SETUP[2].men} orang</h3>
    <p>Papan mulai kosong, dan kedua pihak bergantian menaruh bidak. Macan menang kalau orangnya tinggal {SETUP[2].low}.</p>
    <p>Kalau semua orang sudah turun dan {MC_QUIET / 2} giliran berlalu tanpa terkaman, hasilnya seri.</p>
  </> },
  { id: "tips", name: "Tips", body: <ul>
    <li><b>Orang:</b> maju rapat. Jangan biarkan deretan yang bisa dilompati dengan titik kosong di belakangnya.</li>
    <li><b>Orang:</b> giring macan ke segitiga atau sudut, di sana jalannya sedikit.</li>
    <li><b>Macan:</b> bertahan di tengah, garisnya paling banyak di sana.</li>
    <li><b>Macan:</b> cari posisi yang mengancam dua terkaman sekaligus.</li>
  </ul> },
]} />;

/** Contoh makan: dari kolom kiri, lewat lingkaran sudut, ke baris atas */
const demo = () => {
  const t = TRACKS[0], i = t.findIndex((s) => s.p === at6(1, 3));
  return Array.from({ length: 24 }, (_, k) => t[(i + k) % 24]);
};
const at6 = (x: number, y: number) => y * 6 + x;
function sample() {
  const route = demo(), end = route.findIndex((s, k) => k > 0 && s.loop);
  const cut = route.slice(0, end + 3);
  return { route: cut, from: cut[0].p, to: cut[cut.length - 1].p };
}

export const SurakartaGuide = (p: Props) => {
  const s = sample(), pos = (q: number) => xy(q % 6, Math.floor(q / 6));
  return <Book {...p} title="Panduan Surakarta" chapters={[
    { id: "dasar", name: "Dasar", body: <>
      <p>Permainan papan yang dinamai dari kota Surakarta. Tiap pemain punya 12 bidak di dua baris terdekatnya.</p>
      <svg className="sk-board g-pic" viewBox="-2.400 -2.400 9.800 9.800" role="img" aria-label="Susunan awal Surakarta"><rect x="-2.350" y="-2.350" width="9.700" height="9.700" rx=".5" className="jw-slab" /><SurakartaLines />{Array.from({ length: 36 }, (_, q) => (q < 12 || q >= 24) && <g key={q} transform={pos(q)}><Batu side={q < 12 ? 2 : 1} /></g>)}</svg>
      <h3>Tujuan</h3>
      <p>Habiskan bidak lawan.</p>
      <h3>Jalannya giliran</h3>
      <p>Pilih satu: <b>geser</b> bidakmu satu titik ke arah mana pun (lurus atau serong) ke titik kosong, atau <b>makan</b> bidak lawan.</p>
    </> },
    { id: "makan", name: "Cara makan", body: <>
      <p>Bidak yang makan <b>meluncur di sepanjang garis</b>, memutar lewat <b>paling sedikit satu lingkaran sudut</b>, lalu mendarat di bidak lawan.</p>
      <svg className="sk-board g-pic" viewBox="-2.400 -2.400 9.800 9.800" role="img" aria-label="Contoh makan lewat lingkaran sudut"><rect x="-2.350" y="-2.350" width="9.700" height="9.700" rx=".5" className="jw-slab" /><SurakartaLines /><path d={`M${trace(s.route).map((q) => q.join(" ")).join("L")}`} className="jw-route" /><g transform={pos(s.from)}><Batu side={1} /></g><g transform={pos(s.to)}><Batu side={2} /></g><circle cx={s.to % 6} cy={Math.floor(s.to / 6)} r=".46" className="jw-eat" /></svg>
      <ul>
        <li>Jalurnya harus kosong. Tidak boleh melompati bidak siapa pun.</li>
        <li>Boleh meluncur sejauh apa pun, bahkan lewat beberapa lingkaran.</li>
        <li>Tanpa lingkaran, tidak bisa makan, walaupun lawannya bersebelahan.</li>
        <li>Bidak di empat titik pojok tidak bisa makan dan tidak bisa dimakan.</li>
      </ul>
      <p>Saat kamu memilih bidak, jalur makannya digambar putus-putus.</p>
    </> },
    { id: "seri", name: "Kalau buntu", body: <p>Kalau 30 giliran berlalu tanpa ada yang makan, yang bidaknya lebih banyak menang. Kalau sama banyak, seri.</p> },
    { id: "tips", name: "Tips", body: <ul>
      <li>Kuasai dua lintasan: merah untuk lingkaran kecil, biru untuk lingkaran besar.</li>
      <li>Sebelum jalan, telusuri dulu: ada lawan yang bisa meluncur ke titik tujuanmu?</li>
      <li>Titik pojok aman, tapi bidak di sana tidak membantu menyerang.</li>
    </ul> },
  ]} />;
};
