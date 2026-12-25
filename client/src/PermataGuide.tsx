// Panduan Juragan Permata. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import { BOX, CARDS, CHEST, FIRST, GEMS, goalOfPermata, KINDS, LATER, orderText, ORDERS, PERKS, REFILL, SALE_MAX, TRAY_MAX, type Perk } from "../../server/src/permata-cards";
import { Book } from "./Papan";
import { CardArt, Gem, PerkIcon } from "./permataart";
import "./permata.css";

const jewel = CARDS.find((c) => c.row === 1 && c.points === 5)!, crew = CARDS.find((c) => c.row === 0 && c.gem === 1)!;
export const PermataGuide = ({ onClose, alert }: { onClose: () => void; alert?: string }) => <Book onClose={onClose} alert={alert} title="Panduan Juragan Permata" chapters={[
  { id: "dasar", name: "Dasar", body: <>
    <p>Kumpulkan permata, pekerjakan perajin supaya semuanya makin murah, lalu buat perhiasan yang bernilai poin. Begitu ada yang sampai <b>{goalOfPermata("normal")} poin</b> ({goalOfPermata("kilat")} di permainan singkat), putaran itu diselesaikan dan <b>poin terbanyak menang</b>.</p>
    <h3>Giliranmu, pilih satu</h3>
    <ol>
      <li><b>Ambil satu nampan.</b> Semua permata di atasnya jadi milikmu.</li>
      <li><b>Beli satu kartu</b>, perajin atau perhiasan, dengan permatamu.</li>
    </ol>
    <h3>Permata</h3>
    <div className="pg-gems">{KINDS.map((g) => <span key={g}><Gem g={g} />{GEMS[g].name}</span>)}</div>
    <p>Kotakmu muat {BOX} butir. Kalau lebih, kembalikan sisanya.</p>
  </> },
  { id: "nampan", name: "Nampan", body: <ul>
    <li>Nampan yang baru diambil langsung diisi {REFILL} butir acak.</li>
    <li>Tiap giliran berakhir, nampan yang <b>paling lama ditinggal</b> dapat 1 butir lagi, sampai {TRAY_MAX}.</li>
    <li>Jadi nampan yang tidak dilirik lama-lama jadi rebutan. Tunggu terlalu lama, dan lawan yang mengambilnya.</li>
  </ul> },
  { id: "kartu", name: "Kartu", body: <>
    <div className="pg-card"><i style={{ background: GEMS[crew.gem].c }}><CardArt id={crew.id} /></i><p><b>Perajin</b> membuat satu jenis permata 1 butir lebih murah di semua pembelianmu berikutnya. Dua perajin permata yang sama berarti 2 butir lebih murah.</p></div>
    <div className="pg-card"><i style={{ background: GEMS[jewel.gem].c }}><CardArt id={jewel.id} /></i><p><b>Perhiasan</b> memberi poin, dan jenisnya dihitung untuk pesanan.</p></div>
    <p>Angka di kartu adalah harganya <b>untukmu</b>, sudah dikurangi potongan perajinmu.</p>
    <h3>Permata kurang?</h3>
    <p>Tiap butir yang kurang boleh diganti <b>2 butir apa saja</b>.</p>
    <h3>Obral</h3>
    <p>Kartu paling kanan di tiap baris 1 butir lebih murah. Tiap satu putaran belum laku, potongannya naik, sampai {SALE_MAX} butir.</p>
  </> },
  { id: "ahli", name: "Keahlian", body: <>
    <p>Beberapa kartu di baris perajin tidak memotong harga, tapi memberi keahlian. Tiap keahlian cukup dimiliki sekali.</p>
    {(Object.keys(PERKS) as Perk[]).map((k) => <div key={k} className="pg-card"><i style={{ background: "#e8d6b8" }}><PerkIcon perk={k} /></i><p><b>{PERKS[k].name}.</b> {PERKS[k].about}{PERKS[k].points > 0 && ` Nilainya ${PERKS[k].points} poin.`}</p></div>)}
  </> },
  { id: "pesanan", name: "Pesanan", body: <>
    <p>Ada tiga pesanan terbuka. Yang pertama memenuhinya dapat <b>{FIRST} poin</b>, yang menyusul {LATER} poin. Kartunya tetap milikmu dan boleh dipakai untuk beberapa pesanan.</p>
    <p>Kamu juga memegang satu <b>pesanan rahasia</b> senilai {FIRST} poin. Lawan baru melihatnya setelah terpenuhi.</p>
    <table><tbody>{ORDERS.map((o) => <tr key={o.name}><td><b>{o.name}</b></td><td className="pg-need">{orderText(o)}</td></tr>)}</tbody></table>
  </> },
  { id: "tips", name: "Tips", body: <ul>
    <li>Pekerjakan 2 atau 3 perajin di awal. Belakangan, potongannya tidak sempat balik modal.</li>
    <li>Pilih perhiasan yang permatanya cocok dengan perajinmu.</li>
    <li>Lihat isi kotak lawan sebelum menunggu obral. Kalau dia sudah mampu, belum tentu kartunya masih ada di giliranmu berikutnya.</li>
    <li>Dengan Peti Jati kotakmu memuat {BOX + CHEST} butir, pas untuk mengejar perhiasan 7 poin.</li>
  </ul> },
]} />;
