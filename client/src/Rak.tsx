// Rak game di halaman depan: kolom cari yang selalu kelihatan, lalu baris geser per jenis di HP atau kotak besar dengan saringan di laptop.
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { SEATS } from "../../server/src/seats";
import type { GameId } from "../../server/src/protocol";
import { GROUPS, recent, search, type Seek } from "./cari";
import { GAMES } from "./games";
import { SearchBox } from "./SearchBox";
import { infoOf, KINDS, SOLO } from "./sendiri/list";
import { SoloTiles } from "./sendiri/Sendiri";
import { Tiles } from "./Tiles";

const TOGETHER: (Seek & { id: GameId })[] = GAMES.map(
  ({ id, name, about }) => ({ id, name, about, solo: false, seats: SEATS[id] }),
);
const ALONE: Seek[] = SOLO.map(({ id, name, about }) => ({
  id,
  name,
  about,
  solo: true,
}));

const wide = matchMedia("(min-width: 900px)");
const useWide = () =>
  useSyncExternalStore(
    (f) => {
      wide.addEventListener("change", f);
      return () => wide.removeEventListener("change", f);
    },
    () => wide.matches,
  );

/** Satu baris yang digeser ke samping, bisa dibuka jadi kotak-kotak */
function Lane({
  name,
  count,
  children,
}: {
  name: string;
  count: number;
  children: (cls: string) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="lane" aria-label={name}>
      <header>
        <h3>{name}</h3>
        {count > 3 && (
          <button
            type="button"
            className="link"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? "Ringkas" : `Semua (${count})`}
          </button>
        )}
      </header>
      {children(open ? "dense" : "glide")}
    </section>
  );
}

export function Rak({
  solo,
  busy,
  disabled,
  onPlay,
  promo,
}: {
  solo: boolean;
  busy: GameId | null;
  disabled: boolean;
  onPlay: (id: GameId) => void;
  /** Spanduk di atas baris game papan (HP saja) */
  promo?: ReactNode;
}) {
  const big = useWide(),
    top = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState(""),
    [only, setOnly] = useState("");
  const asking = !!q.trim();
  const last = useMemo(
    () => ({ bareng: recent(TOGETHER, false), sendiri: recent(ALONE, true) }),
    [],
  );
  useEffect(() => {
    setQ("");
  }, [solo]);
  // Mulai mengetik: kolomnya naik ke atas layar, supaya hasilnya tidak tertutup keyboard HP
  useEffect(() => {
    if (asking && !big && top.current) scrollTo({ top: top.current.offsetTop });
  }, [asking, big]);

  const show = (list: Seek[], cls: string) =>
    list[0]?.solo ? (
      <SoloTiles only={list.map((g) => g.id)} className={cls} />
    ) : (
      <Tiles
        games={list as typeof TOGETHER}
        className={cls}
        busy={busy}
        disabled={disabled}
        onPick={onPlay}
      />
    );
  const rows = GROUPS.map((g) => ({
    ...g,
    list: TOGETHER.filter(g.has),
  })).filter((g) => g.list.length);
  const kinds = KINDS.map(([id, name]) => ({
    id: id as string,
    name,
    list: ALONE.filter((g) => infoOf(g.id)?.kind === id),
  }));
  const plain = big ? "" : "dense";

  let body: ReactNode;
  if (asking) {
    const both = [
      search(solo ? ALONE : TOGETHER, q),
      search(solo ? TOGETHER : ALONE, q),
    ];
    body = (
      <div className="found">
        <p className="sr" role="status">
          {both[0].length + both[1].length} game ketemu
        </p>
        {both.map(
          (list, i) =>
            list.length > 0 && (
              <section key={i}>
                {(i > 0 || !both[0].length) && (
                  <h3>{list[0].solo ? "Main sendiri" : "Bareng teman"}</h3>
                )}
                {show(list, plain)}
              </section>
            ),
        )}
        {!both[0].length && !both[1].length && (
          <p className="none">
            Tidak ada game yang cocok dengan “{q.trim()}”.{" "}
            <button type="button" className="link" onClick={() => setQ("")}>
              Lihat semua game
            </button>
          </p>
        )}
      </div>
    );
  } else if (big) {
    const list = solo ? ALONE : TOGETHER,
      mine = solo ? last.sendiri : last.bareng;
    body = show(
      only === "baru" && mine.length
        ? mine
        : (solo ? kinds : rows).find((r) => r.id === only)?.list || list,
      "",
    );
  } else {
    const mine = solo ? last.sendiri : last.bareng;
    body = (
      <div className="lanes">
        {mine.length > 0 && (
          <Lane name="Terakhir dimainkan" count={0}>
            {(c) => show(mine, c)}
          </Lane>
        )}
        {solo
          ? kinds.map((r) => (
              <section key={r.id} className="lane" aria-label={r.name}>
                <header>
                  <h3>{r.name}</h3>
                </header>
                {show(r.list, "dense")}
              </section>
            ))
          : rows.map((r) => (
              <Fragment key={r.id}>
                {r.id === "papan" && promo}
                <Lane name={r.name} count={r.list.length}>
                  {(c) => show(r.list, c)}
                </Lane>
              </Fragment>
            ))}
      </div>
    );
  }
  const mine = solo ? last.sendiri : last.bareng;
  const chips = [
    { id: "", name: "Semua" },
    ...(mine.length ? [{ id: "baru", name: "Terakhir dimainkan" }] : []),
    ...(solo ? kinds : rows),
  ];
  return (
    <div className="rak" ref={top}>
      <div className="rak-bar">
        <SearchBox value={q} onChange={setQ} />
        {big && !asking && chips.length > 1 && (
          <div className="sift" role="group" aria-label="Jenis game">
            {chips.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={
                  (chips.some((x) => x.id === only) ? only : "") === c.id
                }
                onClick={() => setOnly(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>
      {body}
    </div>
  );
}
