import { useEffect, useRef, useState } from "react";
import { angka, buzz, finish, Frame, fx, load, Result, RUN, save, stats, useSwipe, type Dir } from "../../kit";
import { fresh, okRun, slide, spawn, stuck, type Run, type Tile } from "./rules";
import "./style.css";

const ID = "2048";
const Box = ({ t, cls = "" }: { t: Tile; cls?: string }) => (
  <div className={`tk-tile v${Math.min(t.v, 4096)} d${String(t.v).length} ${cls}`} style={{ transform: `translate(${(t.at % 4) * 100}%, ${Math.floor(t.at / 4) * 100}%)` }}><span>{t.v}</span></div>
);

const Demo = ({ tiles }: { tiles: [number, number][] }) => <div className="tk-demo" aria-hidden="true">{[0, 1, 2, 3].map((i) => { const t = tiles.find(([at]) => at === i); return <div key={i} className={t ? `tk-tile v${t[1]}` : ""}>{t && <span>{t[1]}</span>}</div>; })}</div>;
const GUIDE = [
  { id: "main", name: "Cara main", body: <>
    <p>Geser jari ke satu arah, dan <b>semua kotak</b> ikut meluncur ke sana. Dua angka yang sama melebur jadi satu.</p>
    <Demo tiles={[[0, 2], [2, 2], [3, 4]]} /><p>Digeser ke kiri jadi:</p><Demo tiles={[[0, 4], [1, 4]]} />
    <p>Tiap geseran memunculkan kotak baru. Kejar angka <b>2048</b>, lalu lanjut setinggi mungkin. Selesai kalau papan penuh dan tidak ada yang bisa digabung.</p>
  </> },
  { id: "tips", name: "Tips", body: <ul>
    <li>Kunci angka terbesar di satu pojok, dan jangan geser ke arah yang mengeluarkannya.</li>
    <li>Susun angka mengecil menjauh dari pojok itu, supaya gampang beruntun.</li>
    <li>Kepeleset? <b>Batalkan</b> mengembalikan satu langkah. Jatahnya 3 tiap permainan.</li>
    <li>Di laptop pakai tombol panah.</li>
  </ul> },
];

export default function Main() {
  const [run, setRun] = useState<Run>(() => load(ID, RUN, okRun) ?? fresh());
  const [ghosts, setGhosts] = useState<Tile[]>([]);
  const [born, setBorn] = useState<{ made: number[]; fresh: number }>({ made: [], fresh: 0 });
  const [end, setEnd] = useState<{ record: boolean } | null>(null), [cheer, setCheer] = useState(false);
  const [best, setBest] = useState(() => stats(ID).best ?? 0);
  const board = useRef<HTMLDivElement>(null);
  // Permainan yang tersimpan dalam keadaan buntu (aplikasi ditutup tepat di akhir) tetap harus selesai
  const over = stuck(run.tiles);
  useEffect(() => { if (over && !end) { setEnd(finish(ID, { score: run.score })); buzz([20, 60, 40]); } }, [over]);

  const go = (dir: Dir) => {
    if (end || cheer) return;
    const s = slide(run.tiles, dir, run.seq);
    if (!s.moved) return;
    const tiles = spawn(s.tiles, s.seq), top = Math.max(...s.tiles.map((t) => t.v)), won = run.won || top >= 2048;
    const next: Run = { tiles, score: run.score + s.gain, seq: s.seq + 1, won, undo: run.undo, prev: { tiles: run.tiles, score: run.score } };
    setGhosts(s.ghosts); setBorn({ made: s.tiles.filter((t) => t.id >= run.seq).map((t) => t.id), fresh: s.seq });
    setRun(next); save(ID, RUN, next); setBest((b) => Math.max(b, next.score));
    if (won && !run.won) setCheer(true);
    if (s.gain) {
      const f = 220 * 2 ** ((Math.log2(Math.max(...s.tiles.filter((t) => t.id >= run.seq).map((t) => t.v))) * 2) / 12);
      fx((tone, noise) => { noise(0, 1300, .05, .12); tone(.06, f, .14, .2, "triangle", f * 1.5); }); buzz(s.gain >= 128 ? 25 : 10);
    } else fx((_, noise) => noise(0, 1100, .05, .1));
  };
  useSwipe(board, go);

  const again = () => { const r = fresh(); setRun(r); setGhosts([]); setBorn({ made: [], fresh: 0 }); setEnd(null); setCheer(false); setBest(stats(ID).best ?? 0); save(ID, RUN, null); };
  const undo = () => {
    if (!run.prev) return;
    const next = { ...run, ...run.prev, undo: run.undo - 1, prev: null };
    setGhosts([]); setBorn({ made: [], fresh: 0 }); setRun(next); save(ID, RUN, next); setBest(Math.max(stats(ID).best ?? 0, next.score));
  };
  // Urutan elemen tetap menurut id, supaya kotak yang sama tidak digambar ulang dan meluncur mulus
  const all = [...run.tiles].sort((a, b) => a.id - b.id);
  return (
    <Frame id={ID} guide={GUIDE} onNew={again} ask={run.score > 0 && !end} nums={[{ label: "Skor", value: angka(run.score) }, { label: "Terbaik", value: angka(best) }]}
      tools={!end && <button className="btn" disabled={!run.undo || !run.prev} onClick={undo}>Batalkan ({run.undo})</button>}>
      <div className="tk-touch" ref={board}>
        <div className="tk-board" role="img" aria-label={`Papan 2048, angka terbesar ${Math.max(...run.tiles.map((t) => t.v))}`}>
          {Array.from({ length: 16 }, (_, i) => <i key={i} />)}
          <div className="tk-layer">
            {ghosts.map((t) => <Box key={t.id} t={t} cls="ghost" />)}
            {all.map((t) => <Box key={t.id} t={t} cls={born.made.includes(t.id) ? "made" : born.fresh === t.id ? "fresh" : ""} />)}
          </div>
        </div>
      </div>
      {cheer && <Result title="2048! Tembus juga" text="Mau berhenti di sini atau kejar 4096?" score={angka(run.score)} party again="Lanjut main" onAgain={() => setCheer(false)} />}
      {end && !cheer && <Result title="Papannya penuh" score={angka(run.score)} record={end.record} onAgain={again}
        nums={[{ label: "Angka terbesar", value: angka(Math.max(...run.tiles.map((t) => t.v))) }, { label: "Terbaik", value: angka(best) }]} />}
    </Frame>
  );
}
