// Panduan Pagar Labirin dan Balik Warna.
import { SIZES, type LabirinMode } from "../../server/src/labirin-board";
import { Keping } from "./balikart";
import { Pagar, Pion } from "./labirinart";
import { Book } from "./Papan";
import "./balik.css";
import "./labirin.css";

interface Props { onClose: () => void; alert?: string; done?: string }

/** Petak kebun kecil untuk contoh */
const Kebun = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <svg className="g-pic pl-board" viewBox="-.3 -.3 3.6 3.6" role="img" aria-label={label}>
    <rect x="-.26" y="-.26" width="3.52" height="3.52" rx=".2" className="soil" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={(i % 3) + 0.06} y={Math.floor(i / 3) + 0.06} width=".88" height=".88" rx=".12" className="bed" />)}
    {children}
  </svg>
);
const Man = ({ x, y, c }: { x: number; y: number; c: number }) => <g transform={`translate(${x + 0.5} ${y + 0.5})`}><Pion c={c} /></g>;
const Dot = ({ x, y }: { x: number; y: number }) => <g className="aim"><circle cx={x + 0.5} cy={y + 0.5} r=".22" fill="#d9381e" /></g>;

export function LabirinGuide({ mode, ...p }: Props & { mode: string }) {
  const size = SIZES[mode as LabirinMode] ?? SIZES.normal;
  return <Book {...p} title="Panduan Pagar Labirin" chapters={[
    { id: "main", name: "Cara main", body: <>
      <h3>Tujuan</h3>
      <p>Sampaikan pionmu ke <b>baris paling seberang</b> sebelum lawan sampai ke baris di sisimu. Baris tujuan diberi warna pemiliknya.</p>
      <h3>Tiap giliran pilih satu</h3>
      <p><b>Melangkah</b> satu petak ke atas, bawah, kiri, atau kanan. Kalau lawan menghadang tepat di depan, pionmu melompatinya.</p>
      <Kebun label="Pion merah melompati pion biru"><Man x={1} y={2} c={0} /><Man x={1} y={1} c={1} /><Dot x={1} y={0} /><Dot x={0} y={2} /><Dot x={2} y={2} /></Kebun>
      <p><b>Memasang pagar</b> sepanjang dua petak untuk memaksa lawan memutar. Ketuk sela di antara petak, putar kalau perlu, lalu tekan Pasang.</p>
      <Kebun label="Pagar melintang menutup jalan pion biru"><Man x={1} y={0} c={1} /><Man x={1} y={2} c={0} /><g transform="translate(1 1)"><Pagar h c={0} /></g></Kebun>
    </> },
    { id: "aturan", name: "Aturan lain", body: <ul>
      <li>Tiap orang punya <b>{size.fences} pagar</b> di papan {size.n}×{size.n}. Pagar yang sudah dipasang tidak bisa dipindah.</li>
      <li>Pagar tidak boleh menimpa atau menyilang pagar lain.</li>
      <li>Jalan ke seberang tidak boleh ditutup total, untuk kamu maupun lawan. Selalu harus ada satu jalan.</li>
      <li>Kalau lompatanmu terhalang pagar atau tepi papan, pionmu boleh menyerong ke samping lawan.</li>
      <li>Kalau sudah 80 giliran tiap orang belum ada yang sampai, yang paling dekat menang.</li>
      <li>Kalau waktunya habis, pionmu melangkah sendiri.</li>
    </ul> },
    { id: "tips", name: "Tips", body: <ul>
      <li>Angka <b>langkah lagi</b> di daftar pemain menunjukkan siapa yang sedang unggul.</li>
      <li>Jangan boros di awal. Satu pagar yang membuat lawan memutar jauh lebih berharga daripada tiga yang menambah satu langkah.</li>
      <li>Simpan satu dua pagar untuk saat lawan hampir sampai.</li>
      <li>Pagar juga bisa menjadi pelindung: pasang supaya lawan tidak bisa menutup jalanmu.</li>
    </ul> },
  ]} />;
}

const Jepit = ({ row, label }: { row: (number | null)[]; label: string }) => (
  <svg className="g-pic bw-board" viewBox={`-.2 -.2 ${row.length + 0.4} 1.4`} role="img" aria-label={label}>
    <rect x="-.18" y="-.18" width={row.length + 0.36} height="1.36" rx=".2" className="bw-frame" />
    {row.map((c, i) => <g key={i} transform={`translate(${i + 0.5} .5)`}><rect x="-.47" y="-.47" width=".94" height=".94" rx=".08" className="bw-sq" />{c !== null && <Keping c={c} />}</g>)}
  </svg>
);

export const BalikGuide = (p: Props) => <Book {...p} title="Panduan Balik Warna" chapters={[
  { id: "main", name: "Cara main", body: <>
    <h3>Tujuan</h3>
    <p>Punya keping <b>paling banyak</b> sewarnamu saat permainan berakhir.</p>
    <h3>Menjepit</h3>
    <p>Taruh keping sehingga keping lawan terapit di antara keping barumu dan kepingmu yang lain.</p>
    <Jepit label="Kunyit, dua nila, lalu petak kosong" row={[0, 1, 1, null]} />
    <p>Semua yang terjepit <b>berbalik menjadi warnamu</b>.</p>
    <Jepit label="Empat-empatnya jadi kunyit" row={[0, 0, 0, 0]} />
    <p>Jepitan berlaku mendatar, tegak, dan menyilang, bisa ke banyak arah sekaligus.</p>
  </> },
  { id: "aturan", name: "Aturan lain", body: <ul>
    <li>Kamu hanya boleh menaruh di petak yang menjepit minimal satu keping. Petaknya ditandai titik.</li>
    <li>Kalau tidak ada petak seperti itu, giliranmu dilewati otomatis.</li>
    <li>Permainan berakhir saat tidak ada yang bisa jalan, biasanya ketika papan penuh. Sama banyak berarti seri.</li>
    <li>Kalau waktunya habis, kepingmu ditaruhkan di petak acak yang sah.</li>
  </ul> },
  { id: "tips", name: "Tips", body: <ul>
    <li><b>Pojok</b> tidak bisa dibalik lagi. Rebut kalau ada kesempatan.</li>
    <li>Hati-hati menaruh di petak sebelah pojok yang masih kosong, itu membuka jalan lawan ke pojok.</li>
    <li>Di awal jangan rakus. Keping sedikit memberi lawan lebih sedikit pilihan.</li>
    <li>Jumlah keping baru penting di akhir, dan bisa berbalik di langkah terakhir.</li>
  </ul> },
]} />;
