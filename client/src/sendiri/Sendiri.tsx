// Kotak-kotak game sendirian di halaman depan, dan halaman yang membuka satu game.
import {
  Component,
  Suspense,
  useEffect,
  type CSSProperties,
  type ReactNode,
} from "react";
import { setSong, songNamed } from "../music";
import { useWake } from "../Tiles";
import { infoOf, MAIN, SOLO } from "./list";
import { closeSolo, openSolo } from "./route";
import { RUN, running, save } from "./save";
import "./sendiri.css";

/** `only`: id yang ditampilkan, sesuai urutannya */
export function SoloTiles({
  only,
  className = "",
}: {
  only?: string[];
  className?: string;
}) {
  const ref = useWake();
  return (
    <ul className={`gboxes ${className}`} ref={ref}>
      {(only ? only.flatMap((id) => infoOf(id) ?? []) : SOLO).map(
        ({ id, name, about, g, b, t, Draw, best }) => (
          <li key={id}>
            <button
              type="button"
              className="gbox"
              style={{ "--b": b, "--t": t } as CSSProperties}
              onClick={() => openSolo(id)}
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
                <small>{running(id) ? "Lanjutkan" : (best?.() ?? about)}</small>
              </span>
            </button>
          </li>
        ),
      )}
    </ul>
  );
}

/** Game yang macet tidak boleh membuat layarnya kosong. Biasanya karena filenya gagal diunduh, atau simpanan yang rusak */
class Guard extends Component<
  { id: string; children: ReactNode },
  { broken: boolean }
> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch(e: unknown) {
    console.error(e);
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="sn sn-broken">
        <h1>Gamenya gagal dibuka</h1>
        <p>
          Cek koneksi, lalu muat ulang. Kalau tetap gagal, coba mulai dari awal.
          Rekormu tidak hilang.
        </p>
        <button className="btn primary" onClick={() => location.reload()}>
          Muat ulang
        </button>
        <button
          className="btn"
          onClick={() => {
            save(this.props.id, RUN, null);
            location.reload();
          }}
        >
          Mulai dari awal
        </button>
        <button className="link" onClick={closeSolo}>
          Pilih game lain
        </button>
      </main>
    );
  }
}

export function Solo({ id }: { id: string }) {
  const info = infoOf(id),
    Main = MAIN[id];
  useEffect(() => {
    if (!info) {
      closeSolo();
      return;
    }
    // Lagunya musik/sendiri-<id>.mp3; yang belum punya tetap hening
    setSong(songNamed(`sendiri-${id}`));
    document.title = `${info.name} | Meja`;
    document.documentElement.classList.add("sn-on");
    return () => {
      setSong(null);
      document.title = "Meja";
      document.documentElement.classList.remove("sn-on");
    };
  }, [id, info]);
  if (!info || !Main) return null;
  return (
    <Guard id={id} key={id}>
      <Suspense
        fallback={
          <main className="sn" style={{ "--g": info.g } as CSSProperties} />
        }
      >
        <Main />
      </Suspense>
    </Guard>
  );
}
