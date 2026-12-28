import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ARMS,
  armCells,
  armSpot,
  cellName,
  cellsOf,
  fits,
  FLEET,
  randomFleet,
  SIZE,
  type Ship,
} from "../../server/src/kapal-map";
import type {
  Arm,
  GameEvent,
  KapalView,
  RoomView,
} from "../../server/src/protocol";
import {
  ArmIcon,
  ArmShow,
  ArmsLeft,
  Blip,
  Hit,
  Miss,
  Roster,
  Sea,
  Vessel,
} from "./kapalart";
import { act, oops } from "./net";
import { Papan, usePick } from "./Papan";
import { KapalGuide } from "./PapanGuides";
import { lastLine, nameIn, useQueue, wait } from "./parts";
import { play as sound } from "./sound";

/** Petak laut di bawah jari */
const cellUnder = (el: SVGSVGElement, e: PointerEvent): [number, number] => {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    el.getScreenCTM()!.inverse(),
  );
  return [p.x, p.y];
};
const inSea = (x: number, y: number) =>
  x >= 0 && y >= 0 && x < SIZE && y < SIZE;
/** Letak sah terdekat dari yang diminta */
function nearest(
  ships: Ship[],
  k: number,
  x: number,
  y: number,
  down: boolean,
): Ship | null {
  let best: Ship | null = null,
    d = Infinity;
  for (let at = 0; at < SIZE * SIZE; at++) {
    const far = Math.hypot((at % SIZE) - x, Math.floor(at / SIZE) - y);
    if (far < d && fits(ships, k, { at, down })) {
      best = { at, down };
      d = far;
    }
  }
  return best;
}

function Setup({
  ships,
  sel,
  locked,
  onSel,
  onChange,
}: {
  ships: Ship[];
  sel: number;
  locked: boolean;
  onSel: (k: number) => void;
  onChange: (s: Ship[]) => void;
}) {
  const sea = useRef<SVGSVGElement>(null),
    grab = useRef<{ k: number; dx: number; dy: number; moved: boolean } | null>(
      null,
    );
  const [ghost, setGhost] = useState<Ship | null>(null);
  const down = (e: PointerEvent) => {
    if (locked || e.button) return;
    const [x, y] = cellUnder(sea.current!, e);
    if (!inSea(x, y)) return;
    const c = Math.floor(y) * SIZE + Math.floor(x),
      k = ships.findIndex((s, i) => cellsOf(s, FLEET[i].len).includes(c));
    if (k < 0) {
      // petak kosong: kapal terpilih pindah ke situ
      const s = nearest(
        ships,
        sel,
        Math.floor(x),
        Math.floor(y),
        ships[sel].down,
      );
      if (s) {
        sound("step");
        onChange(ships.map((o, i) => (i === sel ? s : o)));
      }
      return;
    }
    onSel(k);
    grab.current = {
      k,
      dx: x - (ships[k].at % SIZE),
      dy: y - Math.floor(ships[k].at / SIZE),
      moved: false,
    };
    sea.current!.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const [x, y] = cellUnder(sea.current!, e),
      s = nearest(
        ships,
        g.k,
        Math.round(x - g.dx),
        Math.round(y - g.dy),
        ships[g.k].down,
      );
    if (s && (g.moved || s.at !== ships[g.k].at)) {
      g.moved = true;
      setGhost(s);
    }
  };
  const drop = () => {
    const g = grab.current;
    grab.current = null;
    if (g?.moved && ghost) {
      sound("step");
      onChange(ships.map((o, i) => (i === g.k ? ghost : o)));
    }
    setGhost(null);
  };
  const keys = (e: React.KeyboardEvent, k: number) => {
    const d = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[e.key],
      s = ships[k];
    if (!d || locked) return;
    e.preventDefault();
    onSel(k);
    const x = (s.at % SIZE) + d[0],
      y = Math.floor(s.at / SIZE) + d[1],
      n = { at: y * SIZE + x, down: s.down };
    if (inSea(x, y) && fits(ships, k, n))
      onChange(ships.map((o, i) => (i === k ? n : o)));
  };
  return (
    <Sea
      ref={sea}
      label="Lautmu, susun kapalnya"
      className={`mine${locked ? "" : " edit"}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {ships.map((s, k) => {
        const spot = ghost && grab.current?.k === k ? ghost : s,
          cells = cellsOf(spot, FLEET[k].len),
          on = k === sel && !locked;
        return (
          <g
            key={k}
            {...(locked
              ? {}
              : {
                  role: "button",
                  tabIndex: 0,
                  "aria-pressed": on,
                  "aria-label": `${FLEET[k].name}, ${cellName(s.at)}, ${s.down ? "tegak" : "mendatar"}. Panah untuk memindahkan`,
                  onKeyDown: (e: React.KeyboardEvent) => keys(e, k),
                  onFocus: () => {
                    if (!grab.current) onSel(k);
                  },
                })}
          >
            {on && (
              <rect
                x={(cells[0] % SIZE) + 0.03}
                y={Math.floor(cells[0] / SIZE) + 0.03}
                width={(spot.down ? 1 : FLEET[k].len) - 0.06}
                height={(spot.down ? FLEET[k].len : 1) - 0.06}
                rx=".2"
                className="kp-sel"
              />
            )}
            <Vessel k={k} spot={spot} />
          </g>
        );
      })}
    </Sea>
  );
}

/** Lamanya senjata khusus bergerak sebelum hasilnya terlihat; animasinya di papan.css memakai waktu yang sama */
const ARM_MS: Record<Arm, number> = { radar: 1300, bom: 520, torpedo: 1000 };
const ARM_GO: Record<Arm, string> = {
  radar: "Nyalakan radar",
  bom: "Jatuhkan bom",
  torpedo: "Luncurkan torpedo",
};

export function Kapal({ view, game }: { view: RoomView; game: KapalView }) {
  const me = game.players.find((p) => p.id === view.you) ?? game.players[0],
    foe = game.players.find((p) => p !== me)!;
  const real = () => ({ [me.id]: me.shots.length, [foe.id]: foe.shots.length });
  /** Tembakan yang sudah jatuh di layar */
  const [shown, setShown] = useState<Record<string, number>>(real);
  const [shell, setShell] = useState<{ sea: string; at: number } | null>(null);
  const [show, setShow] = useState<{
    sea: string;
    arm: Arm;
    spot: number;
  } | null>(null);
  /** Banyaknya petak hasil radar yang sudah boleh terlihat; menunggu sapuannya selesai */
  const [swept, setSwept] = useState(game.seen.length);
  const busy = useQueue(
    view,
    async (e: GameEvent) => {
      if (e.t === "arm") {
        const sea = e.p === me.id ? foe.id : me.id;
        setShow({ sea, arm: e.arm, spot: e.spot });
        sound(e.arm === "radar" ? "sonar" : "splash");
        await wait(ARM_MS[e.arm]);
        setShow(null);
        if (e.arm === "radar") {
          if (e.p === me.id) setSwept(armCells(e.arm, e.spot).length);
          return;
        }
        sound(e.at.some((x) => x.hit) ? "cannon" : "splash");
        setShown((s) => ({ ...s, [sea]: s[sea] + e.at.length }));
        await wait(450);
        return;
      }
      if (e.t !== "fire") return;
      const sea = e.p === me.id ? foe.id : me.id;
      setShell({ sea, at: e.at });
      await wait(360);
      sound(e.hit ? "cannon" : "splash");
      setShell(null);
      setShown((s) => ({ ...s, [sea]: s[sea] + 1 }));
      await wait(80);
    },
    () => {
      setShell(null);
      setShow(null);
      setShown(real());
      setSwept(game.seen.length);
    },
  );

  const setup = game.phase === "setup" && !game.winner,
    mine = game.phase === "fire" && game.turn === view.you && !game.winner,
    ready = mine && !busy;
  const [ships, setShips] = useState<Ship[]>(() =>
      me.ships.map((s) => s.spot!),
    ),
    [sel, setSel] = useState(0);
  const lay = (s: Ship[]) => {
    setShips(s);
    act({ t: "lay", ships: s });
  };
  const turnShip = () => {
    const s = ships[sel],
      half = (FLEET[sel].len - 1) / 2,
      x = (s.at % SIZE) + (s.down ? -half : half),
      y = Math.floor(s.at / SIZE) + (s.down ? half : -half);
    const n = nearest(ships, sel, Math.round(x), Math.round(y), !s.down);
    if (n) {
      sound("step");
      lay(ships.map((o, i) => (i === sel ? n : o)));
    }
  };
  useEffect(() => {
    if (me.ready) setShips(me.ships.map((s) => s.spot!));
  }, [me.ready]);

  const [aim, setAim] = usePick<number[]>(
    `${game.turn}${foe.shots.length}`,
    [],
  );
  const fire = (at = aim) => {
    if (ready && at.length === game.rounds) {
      act({ t: "fire", at });
      setAim([]);
    }
  };
  const tried = new Set(foe.shots.map((s) => s.at));
  const [arm, setArm] = usePick<Arm | null>(
      `${game.turn}${foe.shots.length}`,
      null,
    ),
    [spot, setSpot] = usePick<number | null>(
      `${arm}${game.turn}${foe.shots.length}`,
      null,
    );
  const zone = arm && spot !== null ? armCells(arm, spot) : [];
  const launch = () => {
    if (ready && arm && spot !== null) {
      act({ t: "arm", arm, at: spot });
      setArm(null);
    }
  };
  const target = (c: number) => {
    if (!mine) {
      if (!game.winner) oops("Belum giliran kamu");
      return;
    }
    if (busy) return;
    if (arm) {
      const s = armSpot(arm, c);
      if (armCells(arm, s).every((x) => tried.has(x)))
        return oops("Semua petak di situ sudah ditembak");
      if (s === spot) launch();
      else setSpot(s);
      return;
    }
    if (tried.has(c)) return oops("Petak itu sudah ditembak");
    if (aim.includes(c)) {
      if (game.rounds === 1) fire([c]);
      else setAim(aim.filter((x) => x !== c));
      return;
    }
    setAim(game.rounds === 1 ? [c] : [...aim, c].slice(-game.rounds));
  };

  const water = (p: KapalView["players"][number], enemy: boolean) => {
    const shots = p.shots.slice(0, shown[p.id]),
      last = shots.at(-1);
    const falls = new Set(shots.map((s) => s.at));
    return (
      <>
        {enemy &&
          !game.winner &&
          game.seen.slice(0, swept).map(
            (s) =>
              !falls.has(s.at) && (
                <g
                  key={s.at}
                  transform={`translate(${(s.at % SIZE) + 0.5} ${Math.floor(s.at / SIZE) + 0.5})`}
                >
                  <Blip ship={s.ship} />
                </g>
              ),
          )}
        {p.ships.map(
          (s, k) =>
            s.spot &&
            (!enemy ||
              game.winner ||
              cellsOf(s.spot, FLEET[k].len).every((c) => falls.has(c))) && (
              <Vessel
                key={k}
                k={k}
                spot={s.spot}
                className={
                  s.sunk &&
                  cellsOf(s.spot, FLEET[k].len).every((c) => falls.has(c))
                    ? "kp-sunk"
                    : enemy
                      ? "kp-left"
                      : ""
                }
              />
            ),
        )}
        {last && (
          <rect
            x={last.at % SIZE}
            y={Math.floor(last.at / SIZE)}
            width="1"
            height="1"
            className="kp-last"
          />
        )}
        {shots.map((s) => (
          <g
            key={s.at}
            transform={`translate(${(s.at % SIZE) + 0.5} ${Math.floor(s.at / SIZE) + 0.5})`}
          >
            {s.hit ? <Hit /> : <Miss />}
          </g>
        ))}
        {show?.sea === p.id && (
          <g
            transform={`translate(${(show.spot % SIZE) + 0.5} ${Math.floor(show.spot / SIZE) + 0.5})`}
          >
            <ArmShow arm={show.arm} />
          </g>
        )}
        {shell?.sea === p.id && (
          <g
            transform={`translate(${(shell.at % SIZE) + 0.5} ${Math.floor(shell.at / SIZE) + 0.5})`}
          >
            <g className="kp-shell">
              <circle r=".3" />
            </g>
          </g>
        )}
      </>
    );
  };
  const radar = useRef<SVGSVGElement>(null);
  const seas = setup ? (
    <div className="kp-seas one">
      <Setup
        ships={ships}
        sel={sel}
        locked={me.ready}
        onSel={setSel}
        onChange={lay}
      />
    </div>
  ) : (
    <div className="kp-seas">
      <figure className={mine ? "on" : ""}>
        <Sea
          ref={radar}
          label={`Laut ${nameIn(view, foe.id)}`}
          className={`foe${mine ? " can" : ""}`}
          onPointerUp={(e) => {
            const [x, y] = cellUnder(radar.current!, e);
            if (inSea(x, y)) target(Math.floor(y) * SIZE + Math.floor(x));
          }}
        >
          {water(foe, true)}
          {ready &&
            Array.from(
              { length: SIZE * SIZE },
              (_, c) =>
                (arm || !tried.has(c)) && (
                  <rect
                    key={c}
                    x={c % SIZE}
                    y={Math.floor(c / SIZE)}
                    width="1"
                    height="1"
                    className="kp-cell"
                    role="button"
                    tabIndex={
                      c === (aim[0] ?? 0) ||
                      (tried.has(0) &&
                        c === [...Array(100).keys()].find((x) => !tried.has(x)))
                        ? 0
                        : -1
                    }
                    aria-pressed={arm ? zone.includes(c) : aim.includes(c)}
                    aria-label={cellName(c)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        target(c);
                      }
                      const d = {
                        ArrowLeft: -1,
                        ArrowRight: 1,
                        ArrowUp: -SIZE,
                        ArrowDown: SIZE,
                      }[e.key];
                      if (!d) return;
                      e.preventDefault();
                      for (
                        let n = c + d;
                        n >= 0 &&
                        n < 100 &&
                        (Math.abs(d) > 1 ||
                          Math.floor(n / SIZE) === Math.floor(c / SIZE));
                        n += d
                      ) {
                        const el = radar.current!.querySelector<SVGElement>(
                          `[aria-label="${cellName(n)}"]`,
                        );
                        if (el) {
                          el.focus();
                          break;
                        }
                      }
                    }}
                  />
                ),
            )}
          {arm && spot !== null && (
            <rect
              x={(zone[0] % SIZE) + 0.05}
              y={Math.floor(zone[0] / SIZE) + 0.05}
              width={(arm === "torpedo" ? SIZE : 3) - 0.1}
              height={(arm === "torpedo" ? 1 : 3) - 0.1}
              rx=".2"
              className={`kp-zone ${arm}`}
            />
          )}
          {!arm &&
            aim.map((c) => (
              <g
                key={c}
                className="kp-aim"
                transform={`translate(${(c % SIZE) + 0.5} ${Math.floor(c / SIZE) + 0.5})`}
              >
                <circle r=".36" />
                <path d="M0-.55V-.2M0 .55V.2M-.55 0H-.2M.55 0H.2" />
              </g>
            ))}
        </Sea>
        <figcaption>Laut {nameIn(view, foe.id)}</figcaption>
      </figure>
      <figure className={!mine && !game.winner ? "on" : ""}>
        <Sea label="Lautmu" className="mine">
          {water(me, false)}
        </Sea>
        <figcaption>Lautmu</figcaption>
      </figure>
    </div>
  );

  const fleetSeen = (p: KapalView["players"][number]) => {
    const falls = new Set(p.shots.slice(0, shown[p.id]).map((s) => s.at));
    return p.ships.map((s, k) => ({
      sunk:
        s.sunk &&
        (!s.spot || cellsOf(s.spot, FLEET[k].len).every((c) => falls.has(c))),
    }));
  };
  const rows = [foe, me].map((p) => ({
    id: p.id,
    chip: (
      <svg viewBox="-.1 -.1 2.200 1.200">
        <Vessel k={4} spot={{ at: 0, down: false }} />
      </svg>
    ),
    info: setup ? (
      p.ready ? (
        "Siap berlayar"
      ) : (
        "Menyusun armada"
      )
    ) : (
      <>
        <Roster ships={fleetSeen(p)} />
        {game.arms.length > 0 && <ArmsLeft arms={p.arms} />}
      </>
    ),
    score: setup ? undefined : fleetSeen(p).filter((s) => !s.sunk).length,
  }));
  const who = nameIn(view, game.turn);
  const title = game.winner
    ? "Pertempuran selesai"
    : setup
      ? me.ready
        ? "Armadamu siap"
        : "Susun armadamu"
      : mine
        ? arm
          ? ARMS.find((a) => a.id === arm)!.name
          : game.rounds > 1
            ? `Pilih ${game.rounds} sasaran`
            : "Giliran kamu menembak"
        : `${who} membidik`;
  const hint = setup
    ? me.ready
      ? `Menunggu ${nameIn(view, foe.id)}`
      : `${FLEET[sel].name}, ${FLEET[sel].len} petak. Geser kapalnya di laut`
    : arm
      ? spot === null
        ? arm === "torpedo"
          ? "Ketuk baris yang mau disapu"
          : "Ketuk titik tengahnya di laut lawan"
        : arm === "torpedo"
          ? `Baris ${Math.floor(spot / SIZE) + 1}, giliranmu habis setelahnya`
          : arm === "radar"
            ? `Sekitar ${cellName(spot)}, kamu masih boleh menembak`
            : `Sekitar ${cellName(spot)}, giliranmu habis setelahnya`
      : aim.length
        ? game.rounds > 1
          ? `${aim.length} dari ${game.rounds} dipilih: ${aim.map(cellName).join(", ")}`
          : `Sasaran ${cellName(aim[0])}`
        : lastLine(view);
  const tools = game.arms.length > 0 && !setup && !game.winner && (
    <div
      className="kp-arms"
      role="group"
      aria-label="Senjata khusus, masing-masing sekali pakai"
    >
      {ARMS.filter((a) => game.arms.includes(a.id)).map((a) => {
        const left = me.arms.includes(a.id);
        return (
          <button
            key={a.id}
            type="button"
            className={left ? "" : "used"}
            disabled={!ready || !left}
            aria-pressed={arm === a.id}
            title={a.about}
            onClick={() => {
              sound("flip");
              setArm(arm === a.id ? null : a.id);
            }}
          >
            <ArmIcon arm={a.id} />
            <span>{left ? a.name : "Terpakai"}</span>
          </button>
        );
      })}
    </div>
  );
  return (
    <Papan
      view={view}
      game={setup ? { ...game, turn: me.ready ? foe.id : me.id } : game}
      room="kp-room"
      rows={rows}
      board={seas}
      title={title}
      hint={hint}
      tools={tools}
      guide={(close, alert) => (
        <KapalGuide
          onClose={close}
          alert={setup ? (me.ready ? "" : "Armadamu belum siap.") : alert}
        />
      )}
    >
      {setup && !me.ready && (
        <>
          <button className="btn" onClick={turnShip}>
            Putar
          </button>
          <button
            className="btn"
            onClick={() => {
              sound("dice");
              lay(randomFleet(Math.random));
            }}
          >
            Acak
          </button>
          <button className="btn primary" onClick={() => act({ t: "ready" })}>
            Siap
          </button>
        </>
      )}
      {!setup && !game.winner && arm && (
        <button
          className="btn primary"
          disabled={!ready || spot === null}
          onClick={launch}
        >
          {spot === null ? "Pilih sasaran" : ARM_GO[arm]}
        </button>
      )}
      {!setup && !game.winner && !arm && (
        <button
          className="btn primary"
          disabled={!ready || aim.length < game.rounds}
          onClick={() => fire()}
        >
          {!mine
            ? `Tunggu ${who}`
            : aim.length < game.rounds
              ? "Pilih petak di laut lawan"
              : aim.length > 1
                ? `Tembak ${aim.length} petak`
                : `Tembak ${cellName(aim[0])}`}
        </button>
      )}
    </Papan>
  );
}
