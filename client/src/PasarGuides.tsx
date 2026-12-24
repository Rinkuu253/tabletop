// Panduan Juragan Pasar, Bohong Dong, dan Kartu Receh. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import { BEKAL_KINDS, boxOf, MAX_PLAY, WILDS } from "../../server/src/bohong-cards";
import { DEAL, GOODS, GOODS_IDS, HAND_MAX, LOCK_RENT, PASAR, PASAR_KINDS, PLAYS } from "../../server/src/pasar-cards";
import { ANSWERS, PROMPTS, RECEH_HAND } from "../../server/src/receh-cards";
import { BekalFace } from "./bohongart";
import { Book } from "./Papan";
import { PasarFace, Thing } from "./pasarart";
import "./bohong.css";
import "./pasar.css";
import "./guides.css";

type Props = { onClose: () => void; alert?: string };

export const PasarGuide = (p: Props) => <Book {...p} title="Panduan Juragan Pasar" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <p>Kumpulkan barang sejenis sampai lapaknya lengkap. <b>Yang duluan punya 3 lapak lengkap menang</b> (2 lapak di permainan singkat). Menangnya di giliran sendiri.</p>
    <h3>Jalannya giliran</h3>
    <ol>
      <li><b>Ambil 2 kartu</b>, otomatis. Kalau tanganmu kosong, ambil 5.</li>
      <li><b>Mainkan sampai {PLAYS} kartu.</b> Tiap kartu boleh digelar jadi barang, disimpan jadi uang, atau dipakai aksinya.</li>
      <li><b>Tekan Selesai.</b> Kalau kartumu lebih dari {HAND_MAX}, buang sisanya.</li>
    </ol>
    <h3>Awal permainan</h3>
    <p>Semua orang dapat {DEAL} kartu. Isi tangan rahasia, sedangkan lapak dan laci terlihat oleh semua orang.</p>
  </> },
  { id: "lapak", name: "Lapak", body: <>
    <p>Tiap barang butuh jumlah yang berbeda. Angka di bawah adalah tagihannya kalau isinya 1, 2, dan seterusnya.</p>
    <ul className="gd-goods">{GOODS_IDS.map((g) => <li key={g}><i style={{ background: GOODS[g].c }}><Thing g={g} /></i><b>{GOODS[g].name}</b><span>{GOODS[g].rent.map((r, i) => <u key={i} className={i === GOODS[g].rent.length - 1 ? "full" : ""} style={i === GOODS[g].rent.length - 1 ? { background: GOODS[g].c } : undefined}>{r}</u>)}</span></li>)}</ul>
    <h3>Titipan</h3>
    <div className="gd-row"><PasarFace kind="kopi-akik" /><PasarFace kind="serba" /></div>
    <p>Titipan boleh dianggap salah satu barang yang tertulis. Di giliranmu, ketuk lapaknya untuk memindahkan titipan ke lapak lain. Memindah tidak memakan jatah main.</p>
  </> },
  { id: "bayar", name: "Bayar", body: <>
    <ul>
      <li>Kamu membayar dari laci atau dari barang di lapak, bukan dari kartu di tangan.</li>
      <li><b>Tidak ada kembalian.</b> Ditagih 3 dan cuma punya selembar 5? Hilang 5.</li>
      <li>Uangnya kurang? Serahkan semua yang ada, sisanya dianggap lunas.</li>
      <li>Barang yang dipakai membayar pindah ke lapak penagih. Kalau lapaknya sudah penuh, masuk lacinya.</li>
    </ul>
    <h3>Ogah!</h3>
    <div className="gd-row"><PasarFace kind="ogah" /></div>
    <p>Menolak tagihan atau serangan yang kena kamu. Lawan boleh membalas dengan Ogah juga, dan kamu boleh membalas lagi.</p>
  </> },
  { id: "kartu", name: "Kartu aksi", body: <>
    <p>Semua kartu aksi juga bisa disimpan jadi uang, senilai angka di pojoknya.</p>
    <ul className="gd-list">{PASAR_KINDS.filter((k) => PASAR[k].act).map((k) => <li key={k}><PasarFace kind={k} /><div><b>{PASAR[k].name}</b><span>{PASAR[k].about}</span></div></li>)}</ul>
  </> },
  { id: "tips", name: "Tips", body: <ul>
    <li>Simpan uang receh di laci. Tanpa uang, barang di lapakmu yang melayang.</li>
    <li>Lapak lengkap tidak bisa dicomot, cuma bisa diborong. Gembok membuatnya aman dan tagihannya naik {LOCK_RENT}.</li>
    <li>Pasar Ramai, lalu Tagih Keliling di giliran yang sama, menagih semua orang dua kali lipat.</li>
    <li>Simpan satu Ogah untuk saat lapakmu hampir cukup untuk menang. Saat itulah semua orang mengincarmu.</li>
  </ul> },
]} />;

export const BohongGuide = (p: Props) => <Book {...p} title="Panduan Bohong Dong" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <p>Masukkan kartu ke kotak bekal dalam keadaan tertutup sambil mengaku isinya apa. Boleh jujur, boleh bohong. <b>Yang kartunya habis duluan menang.</b></p>
    <h3>Jalannya giliran</h3>
    <ol>
      <li>Kotaknya kosong? Pemain pertama bebas memilih mau mengaku apa, misalnya Tempe.</li>
      <li>Masukkan 1 sampai {MAX_PLAY} kartu. Selama kotaknya belum kosong, <b>semua orang harus mengaku Tempe juga</b>.</li>
      <li>Tidak mau ambil risiko? Tekan Lewat.</li>
    </ol>
    <p>Kalau semua yang lain lewat, isi kotaknya disingkirkan dan pengirim terakhir memulai lagi dengan pengakuan baru.</p>
  </> },
  { id: "tuduh", name: "Menuduh", body: <>
    <p>Setelah tiap kiriman ada beberapa detik untuk menekan <b>Bohong!</b> Siapa pun boleh, bukan cuma pemain berikutnya. Yang paling cepat jadi penuduhnya.</p>
    <ul>
      <li><b>Ada satu saja yang bukan pengakuannya:</b> pengirimnya mengangkut seisi kotak.</li>
      <li><b>Semuanya benar:</b> penuduhnya yang mengangkut seisi kotak.</li>
    </ul>
    <p>Yang benar memulai kotak berikutnya. Semua menekan Percaya? Permainan langsung lanjut tanpa menunggu waktunya habis.</p>
    <p>Kiriman terakhir juga boleh dituduh. Kartumu baru dianggap habis kalau kirimannya lolos.</p>
  </> },
  { id: "kartu", name: "Isi dek", body: <>
    <div className="gd-row">{BEKAL_KINDS.map((k) => <BekalFace key={k} kind={k} />)}</div>
    <p>Main berempat memakai {boxOf(4, "normal").kinds} jenis makanan, masing-masing {boxOf(4, "normal").copies} lembar. Main berenam {boxOf(6, "normal").copies} lembar.</p>
    <h3>Nasi Campur</h3>
    <div className="gd-row"><BekalFace kind="campur" /></div>
    <p>Ada {WILDS} lembar. Isinya macam-macam, jadi selalu dianggap jujur.</p>
  </> },
  { id: "tips", name: "Tips", body: <ul>
    <li>Pegang 3 Telur, lalu lawan mengaku 4 Telur? Hampir pasti bohong.</li>
    <li>Selipkan satu kartu nyasar di antara kartu yang jujur. Kiriman kecil jarang dituduh.</li>
    <li>Makin penuh kotaknya, makin mahal kalau salah tuduh.</li>
    <li>Kartu terakhir paling sering dituduh, jadi usahakan yang terakhir itu jujur.</li>
  </ul> },
]} />;

export const RecehGuide = (p: Props) => <Book {...p} title="Panduan Kartu Receh" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <p>Ada kalimat rumpang di brosur. Isi dengan kartu paling konyol di tanganmu, lalu juri memilih yang paling bikin ketawa.</p>
    <p className="gd-flyer">Maaf telat, tadi di jalan ada <mark>bebek yang antre lebih rapi dari manusia</mark>.</p>
    <ol>
      <li>Satu orang jadi <b>juri</b>, bergantian tiap ronde. Dia tidak ikut mengirim.</li>
      <li>Yang lain mengirim satu kartu. Kalimat dengan dua tempat kosong butuh dua kartu, sesuai urutan.</li>
      <li>Semua jawaban muncul <b>diacak dan tanpa nama</b>.</li>
      <li>Juri memilih satu. Pengirimnya dapat 1 poin.</li>
    </ol>
    <p>Yang duluan sampai target poin menang.</p>
  </> },
  { id: "lain", name: "Lainnya", body: <ul>
    <li>Kamu selalu memegang {RECEH_HAND} kartu. Yang terpakai langsung diganti.</li>
    <li>Kartumu garing semua? <b>Ganti kartu</b> menukar semuanya, sekali sepanjang permainan.</li>
    <li>Ketuk <b>muka ketawa</b> di jawaban orang lain. Tidak menambah poin, tapi yang paling lucu disebut di halaman hasil.</li>
    <li>Juri tidak pernah melihat siapa pengirimnya sebelum memilih, dan yang tidak terpilih tetap tanpa nama.</li>
    <li>Isinya {PROMPTS.length} kalimat dan {ANSWERS.length} jawaban.</li>
  </ul> },
]} />;
