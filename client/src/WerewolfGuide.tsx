// Panduan Werewolf. Perannya diambil dari server/src/werewolf-data.ts supaya tidak pernah beda dengan aturannya.
import { useState, type ReactNode } from "react";
import { deckOf, ROLES, WOLVES, type Role } from "../../server/src/werewolf-data";
import { Modal } from "./Modal";
import { RoleArt } from "./wolfart";
import "./werewolf.css";

const TABS: { id: string; name: string; body: (deck: Role[]) => ReactNode }[] = [
  { id: "dasar", name: "Dasar", body: () => <>
    <h3>Tujuan</h3>
    <p>Di antara warga kampung ada serigala yang menyamar. <b>Warga</b> menang kalau semua serigala sudah pergi. <b>Serigala</b> menang kalau jumlahnya sudah sama dengan sisa warga.</p>
    <h3>Jalannya permainan</h3>
    <ol>
      <li><b>Malam.</b> Semua orang memilih satu nama di HP masing-masing. Serigala memilih mangsa, peran khusus memakai kekuatannya, dan warga menebak siapa serigalanya. Tebakan warga tidak berpengaruh, jadi tidak ada yang kelihatan menganggur.</li>
      <li><b>Pagi.</b> Moderator mengumumkan siapa yang gugur, beserta perannya.</li>
      <li><b>Siang.</b> Waktunya ngobrol, menuduh, dan membela diri. Kalau semua sudah yakin, tekan <b>Langsung memilih</b>.</li>
      <li><b>Pemungutan suara.</b> Suara terbanyak diusir dan perannya dibuka. Imbang berarti tidak ada yang pergi.</li>
    </ol>
    <h3>Setelah gugur</h3>
    <p>Kamu tetap bisa menonton dan ngobrol dengan sesama yang gugur, tapi yang masih hidup tidak bisa membacanya. Kalau pihakmu menang, kamu ikut menang.</p>
  </> },
  { id: "peran", name: "Peran", body: (deck) => <>
    <ul className="ww-roles">{(Object.keys(ROLES) as Role[]).map((r) => { const n = deck.filter((x) => x === r).length; return <li key={r}><RoleArt role={r} /><div><b>{ROLES[r].name}</b><small>{n ? `${n} orang di meja ini` : "Tidak ada di meja ini"}</small><p>{ROLES[r].about}</p></div></li>; })}</ul>
  </> },
  { id: "meja", name: "Susunan", body: () => <>
    <p>Pemburu dan Dukun cuma ada di susunan <b>Rame</b>. Sisanya selalu ada.</p>
    <table className="ww-table"><thead><tr><th>Pemain</th><th>Serigala</th><th>Peran khusus di Rame</th></tr></thead><tbody>
      {[6, 7, 8, 9, 10, 11, 12].map((n) => <tr key={n}><td>{n}</td><td>{WOLVES(n)}</td><td>{deckOf(n, "rame").filter((r) => r !== "serigala" && r !== "warga").length}</td></tr>)}
    </tbody></table>
    <h3>Main dengan bot</h3>
    <p>Bot tidak bisa membaca obrolan. Yang mereka perhatikan: siapa yang ditunjuk lewat tombol <b>Curigai</b>, siapa yang <b>mengaku penerawang</b>, dan siapa yang dulu ikut mengusir warga. Permainan ini paling seru kalau kebanyakan pemainnya orang.</p>
  </> },
  { id: "tips", name: "Tips", body: () => <ul>
    <li>Ketuk seseorang di siang hari, lalu <b>Curigai</b>. Semua orang melihat siapa menunjuk siapa.</li>
    <li>Penerawang yang buru-buru mengaku biasanya jadi mangsa malam berikutnya. Penjaga, ini saatnya kamu bekerja.</li>
    <li>Serigala boleh ikut mengaku penerawang. Kalau ada dua yang mengaku, salah satunya pasti bohong.</li>
    <li>Ingat siapa yang memilih siapa. Yang rajin mengusir warga patut ditanya.</li>
    <li>Main di satu ruangan? Obrolannya langsung saja, dan jaga layarmu jangan sampai terlihat.</li>
  </ul> },
];

export function WerewolfGuide({ deck, onClose }: { deck: Role[]; onClose: () => void }) {
  const [tab, setTab] = useState(TABS[0].id);
  return (
    <Modal label="Panduan Werewolf" onClose={onClose} className="guide">
      <header>
        <h2>Panduan Werewolf</h2>
        <div className="chips" role="group" aria-label="Bab">{TABS.map((t) => <button key={t.id} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.name}</button>)}</div>
      </header>
      <div className="g-body" key={tab} tabIndex={0}>{TABS.find((t) => t.id === tab)!.body(deck)}</div>
      <footer><button className="btn" onClick={onClose}>Tutup</button></footer>
    </Modal>
  );
}
