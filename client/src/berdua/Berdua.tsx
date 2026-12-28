// Kotak-kotak game berdua di halaman depan, dan halaman yang membuka satu game.
import {
  lazy,
  Suspense,
  useEffect,
  type ComponentType,
  type CSSProperties,
} from "react";
import { setSong, songNamed } from "../music";
import { useWake } from "../Tiles";
import { closeDuo, openDuo } from "../sendiri/route";
import { duelOf, DUELS, type Duel as Entry } from "./list";

const Lokal = lazy(() => import("./Lokal"));
const LIVE: Record<string, ComponentType<{ duel: Entry }>> = {
  hoki: lazy(() => import("./langsung/hoki")),
  tank: lazy(() => import("./langsung/tank")),
  cepat: lazy(() => import("./langsung/cepat")),
};

export function DuoTiles() {
  const ref = useWake();
  return (
    <ul className="gboxes" ref={ref}>
      {DUELS.map(({ id, name, about, g, b, t, Draw }) => (
        <li key={id}>
          <button
            type="button"
            className="gbox"
            style={{ "--b": b, "--t": t } as CSSProperties}
            onClick={() => openDuo(id)}
          >
            <svg
              className="gart"
              viewBox="0 0 200 200"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              style={{ background: g }}
            >
              <Draw />
            </svg>
            <span>
              <b>{name}</b>
              <small>{about}</small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Duo({ id }: { id: string }) {
  const duel = duelOf(id);
  useEffect(() => {
    if (!duel) {
      closeDuo();
      return;
    }
    setSong(songNamed(id));
    document.title = `${duel.name} | Meja`;
    return () => {
      setSong(null);
      document.title = "Meja";
    };
  }, [id, duel]);
  if (!duel) return null;
  const Game = duel.live ? LIVE[id] : Lokal;
  return (
    <Suspense fallback={<main className="dd-setup" />}>
      <Game duel={duel} />
    </Suspense>
  );
}
