import { useState } from "react";
import type { CongklakView, GameEvent, RoomView } from "../../server/src/protocol";
import { beatMs, beats } from "../../server/src/congklak";
import { act, oops } from "./net";
import { away, Frame, lastLine, Timer, TopBar, useQueue, useViewport, wait } from "./parts";

/** Titik biji yang tersebar rapi (pola bunga matahari), jumlahnya dibatasi supaya tetap terbaca */
const seeds = (n: number, max: number) => Array.from({ length: Math.min(n, max) }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / Math.max(8, Math.min(n, max))) * 36, a = i * 2.400;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
});

export function Congklak({ view, game }: { view: RoomView; game: CongklakView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const [pits, setPits] = useState(game.pits);
  const [hot, setHot] = useState<number | null>(null);
  const busy = useQueue(view, async (e: GameEvent) => {
    if (e.t !== "sow") return;
    const ms = beatMs(e.steps);
    for (const [i, n] of e.steps) {
      setPits((x) => x.map((v, k) => (k === i ? n : v)));
      setHot(i);
      await wait(ms * beats(n));
    }
  }, () => { setPits(game.pits); setHot(null); });

  const me = game.side, foe = 1 - me;
  const mine = game.turn === view.you && !game.winner;
  const seat = (p: number) => view.seats.find((s) => s.id === game.ids[p]);
  const holes = (p: number) => [0, 1, 2, 3, 4, 5, 6].map((k) => p * 8 + k);
  // Biji berjalan searah jarum jam, dan lumbungmu di ujung barisanmu
  const top = portrait ? [] : holes(foe), bottom = portrait ? [] : holes(me).reverse();
  const click = (i: number) => {
    if (busy) return;
    if (!mine) return oops("Belum giliran kamu");
    if (!game.options.includes(i)) return oops("Lubang itu kosong");
    act({ t: "sow", pit: i });
  };
  const pit = (i: number) => {
    const own = i >= me * 8 && i < me * 8 + 7;
    return (
      <button key={i} className={`pit${own ? " own" : ""}${hot === i ? " hot" : ""}${own && mine && !busy && pits[i] ? " can" : ""}`} disabled={!own} onClick={() => click(i)} aria-label={`${own ? "Lubangmu" : "Lubang lawan"}, ${pits[i]} biji`}>
        <svg viewBox="0 0 100 100" aria-hidden="true">{seeds(pits[i], 24).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="8" className={`sd${k % 3}`} />)}</svg><b>{pits[i]}</b>
      </button>
    );
  };
  const barn = (p: number, side: string) => (
    <div className={`barn ${side}${hot === p * 8 + 7 ? " hot" : ""}`} aria-label={`Lumbung ${p === me ? "kamu" : seat(p)?.name}, ${pits[p * 8 + 7]} biji`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">{seeds(pits[p * 8 + 7], 50).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="5" className={`sd${k % 3}`} />)}</svg><b>{pits[p * 8 + 7]}</b>
    </div>
  );
  const plate = (p: number) => {
    const active = game.turn === game.ids[p] && !game.winner;
    return (
      <div className={active ? "active" : ""}><div className="plate"><span className="who">{seat(p)?.name}{p === me ? " (kamu)" : ""}{away(seat(p))}</span><b>{pits[p * 8 + 7]}</b>{active && <Timer game={game} />}</div></div>
    );
  };
  const status = game.winner ? "Permainan selesai" : busy ? "Biji berjalan" : mine ? "Pilih lubangmu" : `Giliran ${seat(foe)?.name}`;
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="congklak">
        <TopBar view={view} />
        {plate(foe)}
        <div className="cg-board">
          {portrait ? <>{barn(foe, "top")}<div className="cg-pits">{holes(me).map((i, k) => [pit(holes(foe)[6 - k]), pit(i)])}</div>{barn(me, "low")}</>
            : <>{barn(me, "west")}<div className="cg-pits">{top.map(pit)}{bottom.map(pit)}</div>{barn(foe, "east")}</>}
        </div>
        {plate(me)}
        <div className="say" aria-live="polite"><strong>{status}</strong><span>{busy ? "" : lastLine(view)}</span></div>
      </div>
    </Frame>
  );
}
