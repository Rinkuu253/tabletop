// Babak, istirahat, dan kabar besar di Jagat Rempah
import { kata } from "./rasa";
import type { ReactNode } from "react";
import {
  ACTS,
  opensAt,
  type News,
  type NewsKind,
} from "../../server/src/jagat-alam";
import type { RempahView, RoomView } from "../../server/src/protocol";
import { ORE } from "../../server/src/rempah-map";
import { Modal } from "./Modal";
import { chartOf, FOUNDER } from "../../server/src/jagat-peta";
import { act, leave, send } from "./net";
import { nameIn } from "./parts";
import { CityTile } from "./JagatDagang";
import { Kata } from "./JagatKata";
import { FleetArt } from "./JagatArmada";
import { SeasonPic } from "./RempahMusim";
import { LumbungArt } from "./LumbungArt";
import { HamaPic } from "./hama";
import { Cracks, RainArt, ClearArt, StormArt } from "./JagatAlam";
import { Tile } from "./rempahart";
import "./rempah.css";

const Tilt = ({ children }: { children: ReactNode }) => (
  <svg viewBox="-1 -1 2 2" aria-hidden="true">
    {children}
  </svg>
);
const PICS: Record<NewsKind, ReactNode> = {
  musim: <SeasonPic id="semi" />,
  inflasi: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#b3261e" />
      <path
        d="M12 18V7M7 11.500L12 6.500 17 11.500"
        stroke="#fff"
        strokeWidth="2.600"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  pasar: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#1f5c55" />
      <path
        d="M8.500 17V8M5.500 11l3-3.200 3 3.200"
        stroke="#ffd34d"
        strokeWidth="2.200"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.500 7v9M12.500 13l3 3.200 3-3.200"
        stroke="#9fe3b4"
        strokeWidth="2.200"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  festival: <LumbungArt />,
  babak: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6 22V3"
        stroke="#7a4522"
        strokeWidth="2.400"
        strokeLinecap="round"
      />
      <path d="M7 3.500H20L16.500 8 20 12.500H7z" fill="#5b45b8" />
    </svg>
  ),
  tambang: (
    <Tilt>
      <Tile x={0} y={0} good={ORE} num={8} bare />
    </Tilt>
  ),
  bazaar: (
    <Tilt>
      <CityTile x={0} y={0} />
    </Tilt>
  ),
  permintaan: (
    <Tilt>
      <CityTile x={0} y={0} />
    </Tilt>
  ),
  hama: <HamaPic />,
  alam: (
    <Tilt>
      <Tile x={0} y={0} good={0} num={5} bare />
      <Cracks x={0} y={0} />
    </Tilt>
  ),
  berkah: (
    <Tilt>
      <RainArt />
    </Tilt>
  ),
  badai: (
    <Tilt>
      <StormArt />
    </Tilt>
  ),
  cerah: (
    <Tilt>
      <ClearArt />
    </Tilt>
  ),
  armada: (
    <svg viewBox="-1.05 -1.1 2.1 2" aria-hidden="true">
      <FleetArt />
    </svg>
  ),
  pulau: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path
        d="M4 9l13-5 14 5 13-5v35l-13 5-14-5-13 5z"
        fill="#e9cf94"
        stroke="#7a4522"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M17 4v35M31 9v35" stroke="#b98d52" strokeWidth="1.500" />
      <path
        d="M10 30c4-9 9-4 13-9s8-3 13-9"
        fill="none"
        stroke="#a5231a"
        strokeWidth="2"
        strokeDasharray="3 3"
      />
      <path
        d="M33 8l6 7M39 8l-6 7"
        stroke="#a5231a"
        strokeWidth="2.600"
        strokeLinecap="round"
      />
    </svg>
  ),
};
const TAGS: Record<NewsKind, string> = {
  festival: "Festival",
  inflasi: "Harga bangunan",
  pasar: "Harga pasar",
  babak: "Babak baru",
  tambang: "Tambang",
  bazaar: "Kota dagang",
  permintaan: "Permintaan pasar",
  hama: "Hama",
  alam: "Alam",
  berkah: "Berkah",
  badai: "Badai",
  cerah: "Langit cerah",
  pulau: "Pulau baru",
  armada: "Armada",
  musim: "Musim",
};
const picOf = (x: News) =>
  x.season ? <SeasonPic id={x.season} /> : PICS[x.kind];

const HEADS: Partial<Record<NewsKind, string>> = {
  bazaar: "Surat dari pelabuhan",
  permintaan: "Papan pasar",
  hama: "Jejak di ladang",
  alam: "Maklumat",
  inflasi: "Papan harga",
  pasar: "Papan harga",
  festival: "Halaman Lumbung",
  berkah: "Berkah dari langit",
  badai: "Peringatan",
  cerah: "Ramalan langit",
  pulau: "Peta harta",
  armada: "Lonceng pantai berbunyi",
  musim: "Almanak",
};

/** Tiap jenis kabar punya bentuknya sendiri: papan harga, surat pelabuhan, lempeng batu, maklumat, dan prasasti dewa untuk cuaca. Cuma memudar masuk, tidak bergerak */
const NewsCard = ({ x }: { x: News }) => (
  <div
    className={`jg-kabar ${x.kind}${x.season ? ` ${x.season}` : ""}`}
    role="status"
  >
    {x.kind !== "inflasi" && picOf(x)}
    <div>
      <small>{HEADS[x.kind] ?? TAGS[x.kind]}</small>
      <b>{kata(x.title)}</b>
      {x.prices && (
        <span className="harga">
          <s>{x.prices[0] ? `+${x.prices[0]}` : "biasa"}</s>
          <i aria-hidden="true">→</i>
          <strong>+{x.prices[1]}</strong>
          <em>barang</em>
        </span>
      )}
      <p>
        <Kata text={x.about} />
      </p>
    </div>
  </div>
);

/** Kabar besar untuk pengumuman di tengah papan. Babak baru sudah punya layar istirahatnya sendiri */
export const newsCards = (game: RempahView) =>
  (game.jagat?.news ?? [])
    .filter((x) => x.kind !== "babak")
    .map((x) => ({
      key: `kabar${x.n}`,
      pic: picOf(x),
      tag: TAGS[x.kind],
      title: x.title,
      about: x.about,
      node: <NewsCard x={x} />,
    }));

export function NewsSheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  const { news, act: now, kits } = game.jagat!;
  return (
    <Modal label="Kabar" onClose={onClose} className="info rp-sheet">
      <h2>Kabar</h2>
      <p className="muted">
        Sekarang putaran {game.round}, babak {now}: {ACTS[now - 1].name}.
      </p>
      {game.extra.includes("kabut") && (
        <div className="jg-peta">
          <b>Penjelajah</b>
          <small>
            Tiap {chartOf(game.map.size)} petak kabut 1 poin, tiap pulau yang
            ditemukan duluan {FOUNDER} poin tambahan. Masih tertutup:{" "}
            {game.fog.length} petak.
          </small>
          <ul>
            {kits.map((k) => (
              <li key={k.p} className={k.p === view.you ? "you" : ""}>
                <span>{k.p === view.you ? "Kamu" : nameIn(view, k.p)}</span>
                <span>
                  {k.charted} petak{k.found > 0 && `, ${k.found} pulau`}
                </span>
                <b>
                  {Math.floor(k.charted / chartOf(game.map.size)) +
                    k.found * FOUNDER}{" "}
                  poin
                </b>
              </li>
            ))}
          </ul>
        </div>
      )}
      {news.length ? (
        <ul className="rp-kabar-list jg-news">
          {[...news].reverse().map((x) => (
            <li key={x.n}>
              {picOf(x)}
              <div>
                <small>
                  {TAGS[x.kind]}, putaran {x.round}
                </small>
                <b>{kata(x.title)}</b>
                <p>
                  <Kata text={x.about} />
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>Belum ada kabar besar.</p>
      )}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

/** Istirahat antar babak: papan skor, yang baru dibuka, lalu lanjut atau jeda */
export function RestSheet({
  view,
  game,
}: {
  view: RoomView;
  game: RempahView;
}) {
  const { act: now, waits } = game.jagat!,
    mine = waits.includes(view.you),
    rank = [...game.players].sort((a, b) => b.points - a.points);
  const big = (p: string) =>
      game.towns.filter((t) => t.p === p && t.big).length,
    small = (p: string) => game.towns.filter((t) => t.p === p && !t.big).length;
  return (
    <Modal
      label="Istirahat"
      onClose={() => {}}
      className="info rp-sheet jg-rest"
    >
      <p className="muted">
        Istirahat dulu. Putaran {game.round}, target {game.goal} poin
      </p>
      <h2>
        Babak {now}: {ACTS[now - 1].name}
      </h2>
      <p className="jg-note">
        <b>Yang baru:</b> {opensAt(now - 1, !!game.ocean)}
        {now === ACTS.length && !!game.jagat?.risen.length && (
          <>
            {" "}
            <b>
              {game.jagat.risen.length} pulau baru muncul dari laut (bingkai
              emas)
            </b>
            , dan kamu dapat misi rahasia. Lihat di tombol <b>Misi</b>.
          </>
        )}
      </p>
      <ol>
        {rank.map((p) => (
          <li key={p.id} className={p.id === view.you ? "you" : ""}>
            <b>{p.id === view.you ? "Kamu" : nameIn(view, p.id)}</b>
            <small>
              {small(p.id)} kampung, {big(p.id)} bandar, jalur {p.length}
            </small>
            <i>
              <u
                style={{
                  width: `${Math.min(100, (p.points / game.goal) * 100)}%`,
                }}
              />
            </i>
            <strong>{p.points}</strong>
          </li>
        ))}
      </ol>
      <p className="muted" aria-live="polite">
        {waits.length > Number(mine) &&
          `Menunggu ${waits
            .filter((id) => id !== view.you)
            .map((id) => nameIn(view, id))
            .join(", ")}. `}
        Tidak ada batas waktu. Boleh ditinggal: mejanya disimpan 7 hari, dan
        kamu bisa kembali lewat <b>Meja aktif</b> di halaman depan.
      </p>
      <div className="rp-row">
        <button className="btn" onClick={leave}>
          Lanjut nanti
        </button>
        <button
          className="btn primary"
          disabled={!mine}
          onClick={() => act({ t: "lanjut" })}
        >
          {mine ? "Aku siap" : "Menunggu yang lain"}
        </button>
      </div>
      {view.host === view.you && waits.some((id) => id !== view.you) && (
        <button className="link" onClick={() => send("wake", null)}>
          Lanjutkan untuk semua, tanpa menunggu
        </button>
      )}
    </Modal>
  );
}
