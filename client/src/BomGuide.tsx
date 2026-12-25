// Panduan Kartu Bom. Isi dan jumlah kartunya diambil dari server/src/bom-cards.ts supaya tidak pernah beda dengan aturannya.
import { useState, type ReactNode } from "react";
import { BOM_CARDS, BOM_EVENTS, BOM_KINDS, DEAL, EVENT_IDS, isItem, ITEMS, pileOf } from "../../server/src/bom-cards";
import { BomFace, EventIcon } from "./bomart";
import { Modal } from "./Modal";
import "./bom.css";

const TABS: { id: string; name: string; body: ReactNode }[] = [
  { id: "dasar", name: "Dasar", body: <>
    <p>Kalian shift malam di gudang paket, dan beberapa paketnya berdetak. Buka paket bergiliran. <b>Yang tersisa terakhir menang.</b></p>
    <h3>Jalannya giliran</h3>
    <ol>
      <li><b>Main kartu, kalau mau.</b> Boleh banyak, boleh tidak sama sekali.</li>
      <li><b>Buka satu paket.</b> Isinya masuk ke tanganmu, lalu giliranmu selesai.</li>
    </ol>
    <h3>Kalau isinya bom</h3>
    <div className="kb-row"><BomFace kind="bom" /><BomFace kind="gunting" /></div>
    <ul>
      <li>Punya <b>Gunting Kabel</b>: bomnya jinak dan guntingnya terpakai. Kamu lalu menyelipkan bom itu lagi ke tumpukan, di urutan mana saja. Lawan tidak tahu letaknya.</li>
      <li>Tidak punya: kamu meledak dan menonton sampai ronde selesai.</li>
    </ul>
    <h3>Awal ronde</h3>
    <p>Semua orang dapat 1 Gunting Kabel dan {DEAL} kartu acak. Jumlah bom selalu cukup untuk menyisakan satu orang: main berempat berarti {pileOf(4, "normal").bombs} bom.</p>
    <p>Mode <b>Kilat</b> memakai tumpukan yang lebih tipis dengan 1 bom tambahan.</p>
  </> },
  { id: "kartu", name: "Kartu", body: <>
    <p>Ketuk kartu di tanganmu untuk membaca gunanya sebelum dimainkan.</p>
    <ul className="kb-list">{BOM_KINDS.filter((k) => !isItem(k)).map((k) => <li key={k}><BomFace kind={k} /><div><b>{BOM_CARDS[k].name}</b><span>{BOM_CARDS[k].about}</span></div></li>)}</ul>
  </> },
  { id: "kembar", name: "Kembar", body: <>
    <p>Barang nyasar tidak ada gunanya sendirian. Kumpulkan yang sama:</p>
    <div className="kb-row">{ITEMS.map((k) => <BomFace key={k} kind={k} />)}</div>
    <h3>2 kembar: curi acak</h3>
    <p>Pilih satu lawan, lalu ambil satu kartunya secara acak.</p>
    <h3>3 kembar: minta kartu tertentu</h3>
    <p>Pilih lawan dan sebut satu kartu, misalnya Gunting Kabel. Kalau dia punya, kartunya jadi milikmu. Kalau tidak, kamu tidak dapat apa-apa.</p>
    <h3>Retur</h3>
    <p>Setiap kartu yang dimainkan menunggu sekitar 3 detik. Selama itu siapa pun boleh membatalkannya dengan <b>Retur</b>, termasuk di luar gilirannya. Retur bisa dibalas Retur lagi, jadi kartu pertamanya hidup kembali.</p>
    <p>Bom dan Gunting Kabel tidak bisa diretur.</p>
  </> },
  { id: "kejadian", name: "Kejadian", body: <>
    <p>Tiap beberapa paket dibuka, ada kejadian acak yang menimpa semua orang. Hitung mundurnya ada di dekat ban berjalan. Host bisa memilih meja tanpa kejadian.</p>
    <ul className="kb-list events">{EVENT_IDS.map((k) => <li key={k}><EventIcon id={k} /><div><b>{BOM_EVENTS[k].name}</b><span>{BOM_EVENTS[k].about}</span></div></li>)}</ul>
  </> },
  { id: "tips", name: "Tips", body: <ul>
    <li>Angka <b>Peluang bom</b> di ujung ban berjalan sudah memperhitungkan yang kamu tahu dari Sinar X.</li>
    <li>Tukar Loker paling enak saat tanganmu kosong dan lawan masih menimbun gunting.</li>
    <li>Rapikan Rak bisa menaruh bom tepat di giliran lawan.</li>
    <li>Simpan Cuti Mendadak dan Oper Shift untuk saat peluangnya tinggi, bukan di awal ronde.</li>
    <li>Selipkan bom di paling atas kalau pemain berikutnya sudah tidak punya gunting. Tapi awas, dia bisa mengoper giliran sampai balik ke kamu.</li>
    <li>Tahu paket teratas itu bom? Forklift Oleng dan Pintu Belakang sama-sama menyelamatkanmu.</li>
    <li>Kena Oper Shift dua giliran? Oper lagi, dan pemain berikutnya kena empat.</li>
    <li>Yang baru memakai gunting biasanya jadi sasaran empuk. Curi kartu untuk mencari gantinya.</li>
  </ul> },
];

/** `alert`: meja sedang menunggu pemain, padahal panduan menutupinya */
export function BomGuide({ onClose, alert = "" }: { onClose: () => void; alert?: string }) {
  const [tab, setTab] = useState(TABS[0].id);
  return (
    <Modal label="Panduan Kartu Bom" onClose={onClose} className="guide kb-guide">
      <header>
        <h2>Panduan Kartu Bom</h2>
        <div className="chips" role="group" aria-label="Bab">{TABS.map((t) => <button key={t.id} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.name}</button>)}</div>
      </header>
      <div className="g-body" key={tab} tabIndex={0}>{TABS.find((t) => t.id === tab)!.body}</div>
      <footer><button className={`btn${alert ? " primary" : ""}`} onClick={onClose}>{alert ? `${alert} Kembali ke meja` : "Tutup"}</button></footer>
    </Modal>
  );
}
