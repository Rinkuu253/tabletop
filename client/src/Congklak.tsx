import { useEffect, useState } from "react";
import type {
  CongklakView,
  GameEvent,
  RoomView,
} from "../../server/src/protocol";
import { beatMs, beats } from "../../server/src/congklak";
import type { CgStage, Spot } from "./congklak3d";
import { act, oops } from "./net";
import { useStage } from "./useStage";
import {
  away,
  calm,
  facing,
  sameDevice,
  Frame,
  lastLine,
  Timer,
  TopBar,
  useQueue,
  useViewport,
  schedule,
} from "./parts";
import { play as sound } from "./sound";
import "./congklak.css";

/** Titik biji yang tersebar rapi (pola bunga matahari), jumlahnya dibatasi supaya tetap terbaca */
const seeds = (n: number, max: number) =>
  Array.from({ length: Math.min(n, max) }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / Math.max(8, Math.min(n, max))) * 36,
      a = i * 2.4;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
  });

/** Papan untuk HP tegak dan layar lebar bentuknya beda, jadi dipasang ulang saat layar diputar. */
export function Congklak(p: { view: RoomView; game: CongklakView }) {
  const { w, h } = useViewport();
  return <Board key={String(h > w)} {...p} portrait={h > w} short={h < 480} />;
}

function Board({
  view,
  game,
  portrait,
  short,
}: {
  view: RoomView;
  game: CongklakView;
  portrait: boolean;
  short: boolean;
}) {
  const [pits, setPits] = useState(game.pits);
  const [hot, setHot] = useState<number | null>(null);
  const [spots, setSpots] = useState<Spot[]>([]);
  const { canvas, stage, flat } = useStage<CgStage>(() =>
    import("./congklak3d").then(
      (m) => (el, giveUp) =>
        m.congklak3d(
          el,
          facing(view, game.side),
          portrait,
          calm(),
          setSpots,
          giveUp,
        ),
    ),
  );
  const busy = useQueue(
    view,
    async (e: GameEvent) => {
      if (e.t !== "sow") return;
      const ms = beatMs(e.steps);
      const beat = schedule();
      for (const [i, n] of e.steps) {
        setPits((x) => x.map((v, k) => (k === i ? n : v)));
        setHot(i);
        stage.current?.step(i, n, ms * beats(n));
        sound("step");
        await beat(ms * beats(n));
      }
    },
    () => {
      setPits(game.pits);
      setHot(null);
      stage.current?.sync(game.pits);
    },
  );

  const me = facing(view, game.side),
    foe = 1 - me,
    turnSide = game.side;
  const mine = game.turn === view.you && !game.winner;
  const seat = (p: number) => view.seats.find((s) => s.id === game.ids[p]);
  const holes = (p: number) => [0, 1, 2, 3, 4, 5, 6].map((k) => p * 8 + k);
  // Biji berjalan searah jarum jam, dan lumbungmu di ujung barisanmu
  const top = holes(foe),
    bottom = holes(me).reverse();
  const can = mine && !busy ? holes(turnSide).filter((i) => pits[i]) : [];
  const ready = !!stage.current;
  useEffect(() => {
    if (ready) stage.current?.sync(pits);
  }, [ready]);
  useEffect(() => stage.current?.mark(can, hot), [can.join(), hot, ready]);
  const click = (i: number) => {
    if (busy) return;
    if (!mine) return oops("Belum giliran kamu");
    if (!game.options.includes(i)) return oops("Lubang itu kosong");
    act({ t: "sow", pit: i });
  };
  const pit = (i: number) => {
    const own = i >= turnSide * 8 && i < turnSide * 8 + 7;
    return (
      <button
        key={i}
        className={`pit${own ? " own" : ""}${hot === i ? " hot" : ""}${own && mine && !busy && pits[i] ? " can" : ""}`}
        disabled={!own}
        onClick={() => click(i)}
        aria-label={`${own ? "Lubangmu" : "Lubang lawan"}, ${pits[i]} biji`}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {seeds(pits[i], 24).map(([x, y], k) => (
            <circle key={k} cx={x} cy={y} r="8" className={`sd${k % 3}`} />
          ))}
        </svg>
        <b>{pits[i]}</b>
      </button>
    );
  };
  const barn = (p: number, side: string) => (
    <div
      className={`barn ${side}${hot === p * 8 + 7 ? " hot" : ""}`}
      aria-label={`Lumbung ${p === me ? "kamu" : seat(p)?.name}, ${pits[p * 8 + 7]} biji`}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {seeds(pits[p * 8 + 7], 50).map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r="5" className={`sd${k % 3}`} />
        ))}
      </svg>
      <b>{pits[p * 8 + 7]}</b>
    </div>
  );
  const plate = (p: number) => {
    const active = game.turn === game.ids[p] && !game.winner;
    return (
      <div className={active ? "active" : ""} data-seat={seat(p)?.id}>
        <div className="plate">
          <span className="who">
            {seat(p)?.name}
            {p === me && !sameDevice(view) ? " (kamu)" : ""}
            {away(seat(p))}
          </span>
          <b>{pits[p * 8 + 7]}</b>
          {active && <Timer game={game} />}
        </div>
      </div>
    );
  };
  const status = game.winner
    ? "Permainan selesai"
    : busy
      ? "Biji berjalan"
      : mine
        ? "Pilih lubangmu"
        : `Giliran ${seat(foe)?.name}`;
  return (
    <Frame portrait={portrait} short={short} cardW={80} room="navy">
      <div className="congklak">
        <TopBar view={view} />
        {plate(foe)}
        {!flat && (
          <div className="cg-stage">
            <canvas ref={canvas} aria-hidden="true" />
            {spots.map((s, i) => {
              const own = i >= turnSide * 8 && i < turnSide * 8 + 7,
                store = i % 8 === 7,
                whose = i < 8 === (me === 0);
              const label = store
                ? `Lumbung ${whose ? "kamu" : seat(foe)?.name}, ${pits[i]} biji`
                : `${own ? "Lubangmu" : "Lubang lawan"}, ${pits[i]} biji`;
              return (
                <div key={i}>
                  {own ? (
                    <button
                      className={can.includes(i) ? "can" : ""}
                      style={{
                        left: s.x - s.rx * 1.08,
                        top: s.y - s.ry * 1.08,
                        width: s.rx * 2.16,
                        height: s.ry * 2.16,
                      }}
                      aria-label={label}
                      onClick={() => click(i)}
                    />
                  ) : (
                    <span className="sr" role="img" aria-label={label} />
                  )}
                  <b
                    aria-hidden="true"
                    className={`${store ? "store" : ""}${hot === i ? " now-pit" : ""}`}
                    style={{ left: s.tx, top: s.ty }}
                  >
                    {pits[i]}
                  </b>
                </div>
              );
            })}
          </div>
        )}
        {flat && (
          <div className="cg-board">
            {barn(me, "west")}
            <div className="cg-pits">
              {top.map(pit)}
              {bottom.map(pit)}
            </div>
            {barn(foe, "east")}
          </div>
        )}
        {plate(me)}
        <div className="say" aria-live="polite">
          <strong>{status}</strong>
          <span>{busy ? "" : lastLine(view)}</span>
        </div>
      </div>
    </Frame>
  );
}
