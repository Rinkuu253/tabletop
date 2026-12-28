// Babak, istirahat, dan kabar besar di Jagat Rempah
import type { ReactNode } from "react";
import { ACTS, type News, type NewsKind } from "../../server/src/jagat-alam";
import type { RempahView, RoomView } from "../../server/src/protocol";
import { ORE } from "../../server/src/rempah-map";
import { Modal } from "./Modal";
import { act, send } from "./net";
import { nameIn } from "./parts";
import { CityTile } from "./JagatDagang";
import { Cracks, RainArt, StormArt } from "./JagatAlam";
import { Tile } from "./rempahart";

const Tilt = ({ children }: { children: ReactNode }) => <svg viewBox="-1 -1 2 2" aria-hidden="true">{children}</svg>;
const PICS: Record<NewsKind, ReactNode> = {
  inflasi: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#b3261e" /><path d="M12 18V7M7 11.500L12 6.500 17 11.500" stroke="#fff" strokeWidth="2.600" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  babak: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 22V3" stroke="#7a4522" strokeWidth="2.400" strokeLinecap="round" /><path d="M7 3.500H20L16.500 8 20 12.500H7z" fill="#5b45b8" /></svg>,
  tambang: <Tilt><Tile x={0} y={0} good={ORE} num={8} bare /></Tilt>,
  bazaar: <Tilt><CityTile x={0} y={0} /></Tilt>,
  alam: <Tilt><Tile x={0} y={0} good={0} num={5} bare /><Cracks x={0} y={0} /></Tilt>,
  berkah: <Tilt><RainArt /></Tilt>,
  badai: <Tilt><StormArt /></Tilt>,
};
const TAGS: Record<NewsKind, string> = { inflasi: "Harga bangunan", babak: "Babak baru", tambang: "Tambang", bazaar: "Kota dagang", alam: "Alam", berkah: "Berkah", badai: "Badai" };

const HEADS: Partial<Record<NewsKind, string>> = { bazaar: "Surat dari pelabuhan", alam: "Maklumat", inflasi: "Papan harga", berkah: "Berkah dari langit", badai: "Peringatan" };

/** Tiap jenis kabar punya bentuknya sendiri: papan harga, surat pelabuhan, lempeng batu, maklumat, dan prasasti dewa untuk cuaca. Cuma memudar masuk, tidak bergerak */
const NewsCard = ({ x }: { x: News }) => <div className={`jg-kabar ${x.kind}`} role="status">
  {x.kind !== "inflasi" && PICS[x.kind]}
  <div><small>{HEADS[x.kind] ?? TAGS[x.kind]}</small><b>{x.title}</b>
    {x.prices && <span className="harga"><s>{x.prices[0] ? `+${x.prices[0]}` : "biasa"}</s><i aria-hidden="true">→</i><strong>+{x.prices[1]}</strong><em>barang</em></span>}
    <p>{x.about}</p></div>
</div>;

/** Kabar besar untuk pengumuman di tengah papan. Babak baru sudah punya layar istirahatnya sendiri */
export const newsCards = (game: RempahView) => (game.jagat?.news ?? []).filter((x) => x.kind !== "babak").map((x) => ({ key: `kabar${x.n}`, pic: PICS[x.kind], tag: TAGS[x.kind], title: x.title, about: x.about, node: <NewsCard x={x} /> }));

export function NewsSheet({ game, onClose }: { game: RempahView; onClose: () => void }) {
  const { news, act: now } = game.jagat!;
  return (
    <Modal label="Kabar" onClose={onClose} className="info rp-sheet">
      <h2>Kabar</h2>
      <p className="muted">Sekarang putaran {game.round}, babak {now}: {ACTS[now - 1].name}.</p>
      {news.length ? <ul className="rp-kabar-list jg-news">{[...news].reverse().map((x) => <li key={x.n}>{PICS[x.kind]}<div><small>{TAGS[x.kind]}, putaran {x.round}</small><b>{x.title}</b><p>{x.about}</p></div></li>)}</ul> : <p>Belum ada kabar besar.</p>}
      <button className="btn" onClick={onClose}>Tutup</button>
    </Modal>
  );
}

/** Istirahat antar babak: papan skor, yang baru dibuka, lalu lanjut atau jeda */
export function RestSheet({ view, game }: { view: RoomView; game: RempahView }) {
  const { act: now, waits } = game.jagat!, mine = waits.includes(view.you), rank = [...game.players].sort((a, b) => b.points - a.points);
  const big = (p: string) => game.towns.filter((t) => t.p === p && t.big).length, small = (p: string) => game.towns.filter((t) => t.p === p && !t.big).length;
  return (
    <Modal label="Istirahat" onClose={() => {}} className="info rp-sheet jg-rest">
      <p className="muted">Istirahat dulu. Putaran {game.round}, target {game.goal} poin</p>
      <h2>Babak {now}: {ACTS[now - 1].name}</h2>
      <p className="jg-note"><b>Yang baru:</b> {ACTS[now - 1].opens}</p>
      <ol>{rank.map((p) => <li key={p.id} className={p.id === view.you ? "you" : ""}><b>{p.id === view.you ? "Kamu" : nameIn(view, p.id)}</b><small>{small(p.id)} kampung, {big(p.id)} bandar, jalur {p.length}</small><i><u style={{ width: `${Math.min(100, (p.points / game.goal) * 100)}%` }} /></i><strong>{p.points}</strong></li>)}</ol>
      <p className="muted" aria-live="polite">{mine ? "Lanjut otomatis setelah waktunya habis." : `Menunggu ${waits.map((id) => nameIn(view, id)).join(", ")}`}</p>
      <div className="rp-row"><button className="btn" onClick={() => send("pause", true)}>Jeda dulu</button><button className="btn primary" disabled={!mine} onClick={() => act({ t: "lanjut" })}>{mine ? "Lanjut main" : "Menunggu yang lain"}</button></div>
    </Modal>
  );
}
