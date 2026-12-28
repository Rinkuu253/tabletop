// Asal poin seorang pemain di Jalur Rempah dan Jagat Rempah: tiap sumber jadi kartu stempel, tiap perolehan satu cap.
import type { CSSProperties, ReactNode } from "react";
import { MISSION_POINTS, MISSIONS } from "../../server/src/jagat-armada";
import type {
  PointSource,
  RempahView,
  RoomView,
} from "../../server/src/protocol";
import { GUARD_MIN, LONG_MIN } from "../../server/src/rempah-map";
import { MISSION_ART } from "./JagatArmada";
import { Modal } from "./Modal";
import { nameIn } from "./parts";
import { Mist, Town } from "./rempahart";
import { scene, type Pemandangan } from "./RempahGelar";
import { CardPic } from "./RempahKabar";
import { SEA_ART } from "./RempahLaut";
import "./rempah.css";

interface Cap {
  points: number;
  /** Nama capnya, kalau tiap cap punya cerita sendiri */ name?: string;
  art?: ReactNode;
}
const Bangunan = ({
  seat,
  ...rest
}: { seat: number } & Pick<
  Parameters<typeof Town>[0],
  "big" | "top" | "job" | "famed"
>) => (
  <svg viewBox="-.72 -.95 1.44 1.44">
    <Town x={0} y={0} seat={seat} {...rest} />
  </svg>
);
const Adegan = ({ id, seat }: { id: Pemandangan; seat: number }) => (
  <svg viewBox="0 0 160 130" preserveAspectRatio="xMidYMid slice">
    {scene(id, seat)}
  </svg>
);
const Laut = ({ id }: { id: keyof typeof SEA_ART }) => (
  <svg viewBox="-6 -6 60 60">{SEA_ART[id]}</svg>
);

/** Gambar cap dan cara mendapatkannya, dibaca dari awal nama sumbernya */
const SUMBER: [string, string, (seat: number) => ReactNode][] = [
  ["Kampung", "Tiap kampung yang berdiri", (s) => <Bangunan seat={s} />],
  ["Bandar", "Kampung yang sudah dinaikkan", (s) => <Bangunan seat={s} big />],
  [
    "Keraton",
    "Bandar yang jadi pusat kerajaan",
    (s) => <Bangunan seat={s} big top />,
  ],
  [
    "Bengkel",
    "Poinnya sebesar levelnya",
    (s) => <Bangunan seat={s} job="bengkel" />,
  ],
  [
    "Benteng",
    "Kampung yang dijadikan benteng",
    (s) => <Bangunan seat={s} job="benteng" />,
  ],
  [
    "Pulau baru dirintis",
    "Kampung pertamamu di pulau lain",
    (s) => <Adegan id="pulau" seat={s} />,
  ],
  [
    "Penemu pulau",
    "Orang pertama yang tinggal di pulau itu",
    (s) => <Adegan id="pulau" seat={s} />,
  ],
  [
    "Jalur terpanjang",
    `Jalur terpanjang di meja, paling sedikit ${LONG_MIN}. Bisa direbut`,
    (s) => <Adegan id="jalur" seat={s} />,
  ],
  [
    "Laksamana",
    `Kapal Jaga terbanyak, paling sedikit ${GUARD_MIN}. Bisa direbut`,
    (s) => <Adegan id="laksamana" seat={s} />,
  ],
  [
    "Pesanan kota",
    "Barang jadi yang diminta kota, diantar karavan",
    (s) => <Adegan id="pesanan" seat={s} />,
  ],
  [
    "Permintaan pasar",
    "Barang yang dicari pasar, diantar karavan",
    (s) => <Adegan id="pesanan" seat={s} />,
  ],
  [
    "Pesanan raja",
    "Pesanan yang dipenuhi paling dulu",
    (s) => <Adegan id="pesanan" seat={s} />,
  ],
  ["Misi", "Misi yang sudah tuntas", (s) => <Adegan id="misi" seat={s} />],
  [
    "Pembela Pantai",
    "Penyumbang terbesar waktu armada dipukul mundur",
    (s) => <Adegan id="pembela" seat={s} />,
  ],
  [
    "Membuka kabut",
    "Petak kabut yang disingkap jalur, kapal, atau Teropong",
    () => (
      <svg viewBox="-.8 -.8 1.6 1.6">
        <Mist x={0} y={0} />
      </svg>
    ),
  ],
  ["Mutiara", "Mutiara yang ditemukan di laut", () => <Laut id="harta" />],
  [
    "Kartu Pusaka",
    "Kartu rahasia, dibuka waktu ronde selesai",
    () => <CardPic id="pusaka" />,
  ],
];
const sumber = (name: string) =>
  SUMBER.find(([x]) => name.startsWith(x)) ?? [
    name,
    "",
    (s: number) => <Adegan id="misi" seat={s} />,
  ];

/** Satu sumber dipecah jadi cap. Misi memakai nama dan gambarnya masing-masing */
function capsOf(x: PointSource, game: RempahView, id: string): Cap[] {
  if (x.name === "Misi penjelajah" && game.jagat) {
    const done = game.jagat.quests.flatMap((q) => {
      const at = q.by.indexOf(id);
      return at < 0
        ? []
        : [
            {
              points: MISSION_POINTS[at],
              name: MISSIONS[q.id].name,
              art: <svg viewBox="-6 -6 60 60">{MISSION_ART[q.id]}</svg>,
            },
          ];
    });
    if (done.reduce((a, c) => a + c.points, 0) === x.points) return done;
  }
  const n = x.name.startsWith("Membuka kabut") ? x.points : (x.n ?? 1);
  return Array.from({ length: n }, () => ({ points: x.points / n }));
}

export function PoinSheet({
  view,
  game,
  id,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  id: string;
  onClose: () => void;
}) {
  const p = game.players.find((x) => x.id === id)!,
    seat = game.players.indexOf(p),
    mine = id === view.you,
    from = [...p.from].sort((a, b) => b.points - a.points),
    team = game.extra.includes("tim");
  return (
    <Modal
      label={`Poin ${nameIn(view, id)}`}
      onClose={onClose}
      className="info rp-sheet rp-asal"
    >
      <h2>
        {nameIn(view, id)}{" "}
        <small>
          {p.points} dari {game.goal} poin
        </small>
      </h2>
      {from.length ? (
        <ul style={{ "--pc": `var(--s${seat})` } as CSSProperties}>
          {from.map((x) => {
            const [, how, art] = sumber(x.name),
              caps = capsOf(x, game, id);
            return (
              <li key={x.name} className={caps.length > 5 ? "lebar" : ""}>
                <header>
                  <b>{x.name}</b>
                  <strong>
                    {x.points} <small>poin</small>
                  </strong>
                </header>
                <p>
                  {caps.length > 1 && !caps[0].name
                    ? `${caps.length} x ${caps[0].points} poin. `
                    : ""}
                  {how}
                </p>
                <div
                  className={caps[0].name ? "bernama" : ""}
                  aria-hidden={!caps[0].name}
                >
                  {caps.map((c, i) => (
                    <figure key={i}>
                      <span
                        className="rp-cap"
                        style={
                          {
                            "--miring": `${((i * 47 + x.name.length * 13) % 21) - 10}deg`,
                          } as CSSProperties
                        }
                      >
                        <i aria-hidden="true">{c.art ?? art(seat)}</i>
                        <em>+{c.points}</em>
                      </span>
                      {c.name && <figcaption>{c.name}</figcaption>}
                    </figure>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">Belum ada cap.</p>
      )}
      {!game.winner &&
        (mine ? (
          game.secret > 0 && (
            <p>
              Ditambah <b>{game.secret} poin rahasia</b> dari kartu Pusaka
              {team && " timmu"}. Lawan belum bisa melihatnya.
            </p>
          )
        ) : (
          <p className="muted">
            Kartu Pusaka tidak tertulis di sini. Isinya rahasia sampai ronde
            selesai.
          </p>
        ))}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
