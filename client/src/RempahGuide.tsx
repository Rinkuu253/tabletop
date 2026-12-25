// Panduan Jalur Rempah. Angkanya diambil dari server/src/rempah-map.ts supaya tidak pernah beda dengan aturannya.
import { useState, type ReactNode } from "react";
import { cardCount, CARDS, chance, COIN_MAX, COIN_PRICE, COST, GIFTS, GIFT_TEXT, ORDER_LAST, ORDER_SIZE, cardChance, hapChance, HAPS, RARITY, GOODS, GUARD_MIN, HAP_EVERY, HAP_POOL, hapAbout, hapName, LONG_MIN, PLAIN, SEND_MAX, teamGoal, QUEST_POINTS, questGoal, QUESTS, questsOf, SAFE, SIZE_IDS, SIZES, type Build, type CardId, type Extra, type SizeId } from "../../server/src/rempah-map";
import { Modal } from "./Modal";
import { Pic } from "./RempahKabar";
import { GoodIcon, hex, Kepeng, Pile, Pirate, Route, Tile, Token, Town } from "./rempahart";

const H = Math.sqrt(3) / 2;
export const BUILDS: { id: Build; name: string; gain: string }[] = [
  { id: "jalur", name: "Jalur", gain: "Membuka jalan ke titik baru untuk kampung" },
  { id: "kampung", name: "Kampung", gain: "1 poin, dan 1 barang tiap kali petaknya panen" },
  { id: "bandar", name: "Bandar", gain: "Menggantikan kampung. Jadi 2 poin, dan panennya 2 barang" },
  { id: "kartu", name: "Kartu kabar", gain: "Satu kartu rahasia dari tumpukan" },
];
export const CostTable = () => (
  <ul className="rp-costs">{BUILDS.map((b) => <li key={b.id}><b>{b.name}</b><Pile goods={COST[b.id]} /><small>{b.gain}</small></li>)}</ul>
);
const Sample = ({ children, w, h, label }: { children: ReactNode; w: number; h: number; label: string }) => <svg className="rp-sample" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}><rect width={w} height={h} rx=".3" className="rp-sea" />{children}</svg>;
const Point = ({ n, children }: { n: number; children: ReactNode }) => <tr><td>{children}</td><td>{n}</td></tr>;

const TABS: { id: string; name: string; body: (goal: number, size: SizeId, extra: Extra) => ReactNode }[] = [
  { id: "dasar", name: "Dasar", body: (goal, _, extra) => <>
    <h3>Tujuan</h3>
    <p>Kamu pedagang yang membangun jaringan kampung di tanah rempah. Yang duluan mencapai <b>{goal} poin</b> di gilirannya sendiri menang.{extra.team && " Di mode tim, poin satu tim digabung dan targetnya lebih tinggi. Lihat bab Tambahan."}</p>
    <h3>Dari mana barang datang</h3>
    <Sample w={5.2} h={3.5} label="Tiga petak dengan satu kampung di titik pertemuannya">
      <polygon points={hex(1.7, 1.15, 1)} className="rp-sand" /><polygon points={hex(1.7 + H * 2, 1.15, 1)} className="rp-sand" />
      <Tile x={1.7} y={1.15} good={0} num={8} /><Tile x={1.7 + H * 2} y={1.15} good={3} num={5} />
      <Town x={1.7 + H} y={1.65} seat={1} />
      <text className="cap" x="2.600" y="3">Dadu 8: dapat kayu. Dadu 5: dapat cengkih.</text>
    </Sample>
    <p>Tiap petak menghasilkan satu jenis barang dan punya satu angka. Di awal giliran, dua dadu dilempar. Semua petak dengan angka itu panen, dan <b>semua pemain</b> yang punya kampung di sudutnya dapat barang, bukan cuma yang melempar.</p>
    <ul className="rp-legend">{GOODS.map((n, g) => <li key={n}><GoodIcon g={g} />{n}</li>)}</ul>
    <h3>Jalannya giliran</h3>
    <ol>
      <li><b>Lempar dadu.</b> Barang hasil panen langsung masuk ke tangan.</li>
      <li><b>Dagang dan bangun</b> sebanyak yang kamu sanggup, urutannya bebas.</li>
      <li><b>Tekan Selesai.</b> Pemain berikutnya jalan.</li>
    </ol>
    <h3>Awal permainan</h3>
    <p>Semua orang menaruh dua kampung, masing-masing dengan satu jalur, tanpa bayar. Urutannya maju lalu mundur, jadi yang terakhir memilih langsung menaruh dua kali. Kampung kedua langsung memberi satu barang dari tiap petak di sekitarnya.</p>
    <h3>Kepeng</h3>
    <p className="rp-inline"><Kepeng /> Tiap ada lemparan dan kamu tidak panen apa-apa, kamu dapat 1 kepeng (angka 7 tidak dihitung). {COIN_PRICE} kepeng bisa dibelikan satu barang apa saja. Paling banyak menyimpan {COIN_MAX}.</p>
  </> },
  { id: "peta", name: "Peta", body: (_, size) => <>
    <p>Petanya diacak tiap ronde, tapi ada aturannya. Yang berubah cuma letaknya; <b>jumlahnya selalu sama</b> untuk satu ukuran, jadi tidak ada barang yang tiba-tiba langka.</p>
    <table className="rp-sizes"><thead><tr><th>Ukuran</th><th>Petak tiap barang</th><th>Pelabuhan</th><th>Pemain</th><th>Poin</th></tr></thead><tbody>
      {SIZE_IDS.map((id) => { const z = SIZES[id]; return <tr key={id} className={id === size ? "on" : ""}><td><b>{z.name}</b><span>{z.shapes[0].isles.length > 1 ? "Kepulauan" : "Satu daratan"}, {z.per * GOODS.length} petak</span></td><td>{z.per}</td><td>{z.own * GOODS.length + z.any}</td><td>2-{z.seats}</td><td>{z.goals[0]}</td></tr>; })}
    </tbody></table>
    <h3>Aturan pengacakan</h3>
    <ul>
      <li>Angka 6 dan 8 tidak pernah bersebelahan, begitu juga dua angka yang sama.</li>
      <li>Barang yang sama paling banyak dua petak yang menyambung.</li>
      <li>Peluang panen kelima barang dibuat hampir seimbang.</li>
    </ul>
    <h3>Jatah bangunan</h3>
    <p>Di ukuran {SIZES[size].name}, tiap pemain paling banyak punya {SIZES[size].stock.jalur} jalur, {SIZES[size].stock.kampung} kampung, dan {SIZES[size].stock.bandar} bandar. Kampung yang naik jadi bandar mengembalikan jatah kampungnya.</p>
    <h3>Kepulauan</h3>
    <p>Di peta Besar dan Kerajaan, jalur bisa menyeberang laut, dan kampung pertamamu di pulau baru dapat bonus 1 poin. Di Kecil dan Sedang jalur hanya mengikuti sisi petak darat.</p>
    <h3>Melihat papan</h3>
    <p>Cubit atau pakai tombol + dan − untuk memperbesar, geser untuk berpindah. Papan mendekat sendiri saat kamu memilih tempat membangun.</p>
  </> },
  { id: "bangun", name: "Bangun", body: () => <>
    <h3>Daftar harga</h3>
    <CostTable />
    <h3>Aturan tempat</h3>
    <Sample w={6} h={3.3} label="Jalur darat dan jalur laut menyambung dua kampung">
      <polygon points={hex(1.3, 1.4, 1)} className="rp-sand" /><Tile x={1.3} y={1.4} good={2} num={9} />
      <polygon points={hex(1.3 + H * 4, 1.4, 1)} className="rp-sand" /><Tile x={1.3 + H * 4} y={1.4} good={4} num={4} />
      <Route a={{ x: 1.3, y: 2.4 }} b={{ x: 1.3 + H, y: 1.9 }} seat={1} sea={false} />
      <Route a={{ x: 1.3 + H, y: 1.9 }} b={{ x: 1.3 + H * 2, y: 2.4 }} seat={1} sea boat />
      <Route a={{ x: 1.3 + H * 2, y: 2.4 }} b={{ x: 1.3 + H * 3, y: 1.9 }} seat={1} sea boat />
      <Town x={1.3} y={2.4} seat={1} /><Town x={1.3 + H * 3} y={1.9} seat={1} />
      <text className="cap" x="3" y="3.050">Peta kepulauan: jalur menyeberang laut</text>
    </Sample>
    <ul>
      <li>Jalur harus menyambung ke jalur, kampung, atau bandarmu. Jalur tidak bisa menembus kampung lawan.</li>
      <li>Kampung baru harus di ujung jalurmu, di darat, dan <b>berjarak minimal dua sisi</b> dari kampung mana pun.</li>
      <li>Bandar selalu dibangun di atas kampungmu sendiri.</li>
    </ul>
    <h3>Semua sumber poin</h3>
    <table><thead><tr><th>Yang dipunya</th><th>Poin</th></tr></thead><tbody>
      <Point n={1}><b>Kampung</b></Point><Point n={2}><b>Bandar</b></Point>
      <Point n={1}><b>Perintis</b><span>Kampung pertamamu di pulau yang belum pernah kamu tinggali, setelah penempatan awal. Hanya di peta kepulauan</span></Point>
      <Point n={2}><b>Jalur terpanjang</b><span>Minimal {LONG_MIN} ruas tanpa terputus. Pindah kalau ada yang lebih panjang</span></Point>
      <Point n={2}><b>Laksamana</b><span>Paling banyak memakai Kapal Jaga, minimal {GUARD_MIN}</span></Point>
      <Point n={1}><b>Pesanan raja</b><span>Tiap pesanan yang kamu penuhi, kalau dinyalakan di lobby</span></Point>
      <Point n={QUEST_POINTS}><b>Misi rahasia</b><span>Kalau dinyalakan di lobby. Lihat bab Tambahan</span></Point>
      <Point n={1}><b>Kartu Pusaka</b><span>Rahasia, cuma kamu yang tahu</span></Point>
    </tbody></table>
  </> },
  { id: "dagang", name: "Dagang", body: () => <>
    <p>Tidak ada yang punya semua barang. Tekan <b>Tukar</b> setelah lempar dadu untuk dua cara ini.</p>
    <h3>Ke pasar</h3>
    <p>Selalu bisa, tanpa menunggu siapa pun: <b>4 barang sejenis</b> jadi 1 barang pilihanmu.</p>
    <p>Kampung atau bandar di ujung dermaga pelabuhan membuatnya lebih murah. Papan <b>3:1</b> berlaku untuk semua barang, dan papan <b>2:1</b> hanya untuk barang yang gambarnya ada di situ.</p>
    <h3>Ke pemain lain</h3>
    <ol>
      <li>Isi barang yang kamu beri dan yang kamu minta, lalu kirim.</li>
      <li>Semua lawan menjawab mau atau tidak.</li>
      <li>Kalau lebih dari satu yang mau, kamu yang memilih.</li>
    </ol>
    <p>Paling banyak 3 tawaran tiap giliran, dan cuma pemain yang sedang jalan yang boleh menawar.</p>
  </> },
  { id: "bahaya", name: "7 & kartu", body: (_, size) => <>
    <h3>Dadu 7: perompak</h3>
    <Sample w={5.2} h={2.4} label="Perompak menutup satu petak">
      <polygon points={hex(2.6, 1.2, 1)} className="rp-sand" /><Tile x={2.6} y={1.2} good={1} num={6} /><Pirate x={2.6} y={0.75} />
    </Sample>
    <ol>
      <li>Yang memegang <b>lebih dari {SAFE} barang</b> membuang separuhnya.</li>
      <li>Pelempar memindahkan perompak ke petak lain. Petak itu <b>berhenti panen</b> selama perompaknya di sana.</li>
      <li>Pelempar merampas 1 barang acak dari satu pemain di petak itu.</li>
    </ol>
    <h3>Kartu kabar</h3>
    <p>Satu kartu tiap giliran, boleh sebelum atau sesudah lempar dadu. Kartu yang baru dibeli menunggu giliranmu berikutnya.</p>
    <p>Selain dibeli, di peta {SIZES[size].name} kartu gratis bisa didapat dari:</p>
    <ul>{GIFTS[size].map((g) => <li key={g}>{GIFT_TEXT[g]}</li>)}</ul>
    <dl>{(Object.keys(CARDS) as CardId[]).filter((c) => cardCount(c, size) > 0).map((c) => <div className="g-row" key={c}><dt>{CARDS[c].name}</dt><dd>{CARDS[c].about} <small className={`rp-rare ${CARDS[c].rarity}`}>{RARITY[CARDS[c].rarity].name}, {Math.round(cardChance(c, size) * 100)}%</small></dd></div>)}</dl>
  </> },
  { id: "tambahan", name: "Tambahan", body: (_, size, extra) => <>
    <p>Lima aturan ini bisa dinyalakan host di lobby. Yang menyala di meja ini: <b>{[extra.fog && "kabut", extra.orders && "pesanan raja", extra.team && "mode tim", extra.events && "peristiwa", extra.quests && "misi rahasia"].filter(Boolean).join(", ") || "tidak ada"}</b>.</p>
    <h3>Kabut</h3>
    <p>Hampir separuh peta tertutup kabut, jadi barang dan angkanya belum kelihatan. Petaknya terbuka begitu ada jalur atau kampung yang menyentuhnya, dan penemunya langsung dapat 1 barang dari petak itu. Kampung awal hanya di daerah yang sudah terbuka, dan perompak tidak bisa masuk kabut.</p>
    <h3>Pesanan raja</h3>
    <p>Selalu ada satu pesanan untuk semua orang, isinya {ORDER_SIZE[size]} barang dari dua jenis. Yang duluan menyetor di gilirannya dapat 1 poin yang tidak bisa hilang. Pesanan berikutnya datang di awal putaran. Kalau {ORDER_LAST} putaran tidak ada yang sanggup, pesanannya diganti.</p>
    <h3>Mode tim</h3>
    <p>Berempat jadi 2 lawan 2, berenam jadi 3 lawan 3. Teman setim duduk selang-seling, jadi gilirannya bergantian dengan lawan.</p>
    <ul>
      <li>Poin satu tim digabung. Di peta {SIZES[size].name} dengan target biasa, 2 lawan 2 butuh {teamGoal(SIZES[size].goals[0], 2)} poin{SIZES[size].seats > 4 && ` dan 3 lawan 3 butuh ${teamGoal(SIZES[size].goals[0], 3)} poin`}.</li>
      <li>Tim menang di giliran salah satu anggotanya.</li>
      <li>Sekali tiap giliran kamu boleh mengirim sampai {SEND_MAX} barang ke teman, gratis. Tekan <b>Tukar</b>, lalu <b>Kirim ke teman</b>.</li>
      <li>Kalian saling melihat isi tangan, kartu, dan misi. Tekan <b>Timmu</b> di atas papan.</li>
      <li>Perompak dan Upeti tidak merampas teman, dan kampung teman tidak memutus jalurmu.</li>
    </ul>
    <h3>Peristiwa</h3>
    <p>Mulai putaran ke-{HAP_EVERY}, tiap {HAP_EVERY} putaran ada satu kejadian yang berlaku untuk semua orang selama satu putaran penuh. Diumumkan satu putaran sebelumnya, jadi kamu bisa bersiap.</p>
    <p>Kejadian di tiap ukuran peta berbeda. Ini yang bisa muncul di peta {SIZES[size].name}:</p>
    <ul className="rp-kabar-list">{HAP_POOL[size].map((id) => { const h = { id, good: id === "musim" ? 3 : id === "kemarau" ? 2 : -1 }; return <li key={id}><Pic hap={id} /><div><b>{hapName(h)} <small className={`rp-rare ${HAPS[id].rarity}`}>{RARITY[HAPS[id].rarity].name}, {Math.round(hapChance(id, size) * 100)}%</small></b><p>{hapAbout(h)}{h.good >= 0 && " Barangnya diacak."}</p></div></li>; })}</ul>
    <h3>Misi rahasia</h3>
    <p>Tiap pemain dapat satu misi yang berbeda di awal. Menuntaskannya memberi {QUEST_POINTS} poin yang tidak bisa hilang. Lawan baru tahu misimu setelah tuntas. Ini daftarnya untuk peta {SIZES[size].name}:</p>
    <ul className="rp-kabar-list">{questsOf(size).map((id) => <li key={id}><Pic quest={id} /><div><b>{QUESTS[id].name}</b><p>{QUESTS[id].about(questGoal(id, size))}</p></div></li>)}</ul>
  </> },
  { id: "tips", name: "Tips", body: () => <>
    <h3>Angka mana yang sering keluar</h3>
    <div className="rp-odds">{[2, 3, 4, 5, 6, 8, 9, 10, 11, 12].map((n) => <span key={n}><svg viewBox="-.4 -.32 .8 .68" aria-hidden="true"><Token x={0} y={0} n={n} /></svg><small>{chance(n)} dari 36</small></span>)}</div>
    <p>Makin banyak batang di bawah angkanya, makin sering panen. Angka merah, 6 dan 8, yang paling sering.</p>
    <ul>
      <li>Untuk kampung awal, cari titik yang dikelilingi tiga petak dengan barang berbeda dan angka yang ramai.</li>
      <li>Waktu di papan berganti tiap 4 giliran: pagi, siang, senja, malam. Cuma suasana, tidak mengubah aturan.</li>
      <li>Tepi papan menyala jingga berarti ada yang tinggal 2 poin lagi.</li>
      <li>Kayu, garam, dan padi penting di awal untuk jalur dan kampung. Cengkih dan pala baru terasa saat membangun bandar.</li>
      <li>Kalau satu barangmu melimpah, kejar pelabuhan 2:1 barang itu.</li>
      <li>Di peta kepulauan, pulau yang masih kosong bernilai lebih: kampung pertama di sana dihitung 2 poin.</li>
      <li>Jangan menimbun. Lebih dari {SAFE} barang saat angka 7 keluar berarti hilang separuh.</li>
      <li>Perhatikan poin lawan sebelum setuju barter. Barang yang kamu beri bisa jadi bandar terakhirnya.</li>
    </ul>
  </> },
];

/** `alert`: meja sedang menunggu pemain, padahal panduan menutupi papannya */
export function RempahGuide({ goal, size, extra = PLAIN, onClose, alert = "" }: { goal: number; size: SizeId; extra?: Extra; onClose: () => void; alert?: string }) {
  const [tab, setTab] = useState(TABS[0].id);
  return (
    <Modal label="Panduan Jalur Rempah" onClose={onClose} className="guide">
      <header>
        <h2>Panduan Jalur Rempah</h2>
        <div className="chips" role="group" aria-label="Bab">{TABS.map((t) => <button key={t.id} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.name}</button>)}</div>
      </header>
      <div className="g-body" key={tab} tabIndex={0}>{TABS.find((t) => t.id === tab)!.body(goal, size, extra)}</div>
      <footer><button className={`btn${alert ? " primary" : ""}`} onClick={onClose}>{alert ? `${alert} Kembali ke meja` : "Tutup"}</button></footer>
    </Modal>
  );
}
