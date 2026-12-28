import { useEffect, useRef, useState } from "react";
import type { GameId, GameView, RoomView } from "../../server/src/protocol";
import { part } from "./part";
import { Finished } from "./Finished";
import { Modal } from "./Modal";
import { leave, quit, send } from "./net";
import { calm, useNewEvents, useTurnSound } from "./parts";
import { announce, Opening, Shouts } from "./Show";

const Blackjack = part(
  () => import("./Blackjack").then((m) => m.Blackjack),
  "page",
);
const Bola = part(() => import("./Bola").then((m) => m.Bola), "page");
const KartuBom = part(
  () => import("./KartuBom").then((m) => m.KartuBom),
  "page",
);
const Cangkul = part(() => import("./Cangkul").then((m) => m.Cangkul), "page");
const Bohong = part(() => import("./Bohong").then((m) => m.Bohong), "page");
const Padang = part(() => import("./Padang").then((m) => m.Padang), "page");
const Pasar = part(() => import("./Pasar").then((m) => m.Pasar), "page");
const Receh = part(() => import("./Receh").then((m) => m.Receh), "page");
const Capsa = part(() => import("./Capsa").then((m) => m.Capsa), "page");
const Catur = part(() => import("./Catur").then((m) => m.Catur), "page");
const Congklak = part(
  () => import("./Congklak").then((m) => m.Congklak),
  "page",
);
const Gallery = part(() => import("./Gambar").then((m) => m.Gallery));
const Gambar = part(() => import("./Gambar").then((m) => m.Gambar), "page");
const Gaple = part(() => import("./Gaple").then((m) => m.Gaple), "page");
const EmpatSatu = part(
  () => import("./EmpatSatu").then((m) => m.EmpatSatu),
  "page",
);
const Hands = part(() => import("./EmpatSatu").then((m) => m.Hands));
const Front = part(() => import("./Front").then((m) => m.Front), "page");
const Halma = part(() => import("./Halma").then((m) => m.Halma), "page");
const Macanan = part(() => import("./Macanan").then((m) => m.Macanan), "page");
const Surakarta = part(
  () => import("./Surakarta").then((m) => m.Surakarta),
  "page",
);
const Balik = part(() => import("./Balik").then((m) => m.Balik), "page");
const Labirin = part(() => import("./Labirin").then((m) => m.Labirin), "page");
const Juragan = part(() => import("./Juragan").then((m) => m.Juragan), "page");
const Kampung = part(() => import("./Kampung").then((m) => m.Kampung), "page");
const Kapal = part(() => import("./Kapal").then((m) => m.Kapal), "page");
const Kereta = part(() => import("./Kereta").then((m) => m.Kereta), "page");
const RuteStory = part(() => import("./Kereta").then((m) => m.RuteStory));
const Ludo = part(() => import("./Ludo").then((m) => m.Ludo), "page");
const Mahjong = part(() => import("./Mahjong").then((m) => m.Mahjong), "page");
const WinningHand = part(() => import("./Mahjong").then((m) => m.WinningHand));
const Permata = part(() => import("./Permata").then((m) => m.Permata), "page");
const Petasan = part(() => import("./Petasan").then((m) => m.Petasan), "page");
const Nelayan = part(() => import("./Nelayan").then((m) => m.Nelayan), "page");
const Duel = part(() => import("./Duel").then((m) => m.Duel), "page");
const Poker = part(() => import("./Poker").then((m) => m.Poker), "page");
const Pool = part(() => import("./Pool").then((m) => m.Pool), "page");
const Gundu = part(() => import("./Gundu").then((m) => m.Gundu), "page");
const Golf = part(() => import("./Golf").then((m) => m.Golf), "page");
const Boling = part(() => import("./Boling").then((m) => m.Boling), "page");
const Remi = part(() => import("./Remi").then((m) => m.Remi), "page");
const Reveal = part(() => import("./Remi").then((m) => m.Reveal));
const Rempah = part(() => import("./Rempah").then((m) => m.Rempah), "page");
const Uno = part(() => import("./Uno").then((m) => m.Uno), "page");
const Truf = part(() => import("./Truf").then((m) => m.Truf), "page");
const TrufStory = part(() => import("./Truf").then((m) => m.TrufStory));
const Ular = part(() => import("./Ular").then((m) => m.Ular), "page");
const Werewolf = part(
  () => import("./Werewolf").then((m) => m.Werewolf),
  "page",
);
const WolfStory = part(() => import("./Werewolf").then((m) => m.WolfStory));
const Xox = part(() => import("./Xox").then((m) => m.Xox), "page");
const SCREENS: Record<GameView["kind"], { preload: () => void }> = {
  satu: Uno,
  capsa: Capsa,
  blackjack: Blackjack,
  juragan: Juragan,
  rempah: Rempah,
  mahjong: Mahjong,
  gaple: Gaple,
  remi: Remi,
  cangkul: Cangkul,
  bom: KartuBom,
  truf: Truf,
  empatsatu: EmpatSatu,
  pasar: Pasar,
  bohong: Bohong,
  receh: Receh,
  padang: Padang,
  duel: Duel,
  permata: Permata,
  nelayan: Nelayan,
  kereta: Kereta,
  front: Front,
  poker: Poker,
  werewolf: Werewolf,
  gambar: Gambar,
  ludo: Ludo,
  congklak: Congklak,
  xox: Xox,
  ular: Ular,
  pool: Pool,
  gundu: Gundu,
  golf: Golf,
  boling: Boling,
  bola: Bola,
  catur: Catur,
  kapal: Kapal,
  kampung: Kampung,
  halma: Halma,
  macanan: Macanan,
  surakarta: Surakarta,
  labirin: Labirin,
  balik: Balik,
  petasan: Petasan,
};

/** Mengunduh layar satu game lebih dulu. Jagat Rempah memakai layar Jalur Rempah */
export const preloadScreen = (id: GameId) =>
  SCREENS[id === "jagat" ? "rempah" : id].preload();

function Screen({ view }: { view: RoomView }) {
  const game = view.game!;
  switch (game.kind) {
    case "satu":
      return <Uno view={view} game={game} />;
    case "capsa":
      return <Capsa view={view} game={game} />;
    case "blackjack":
      return <Blackjack view={view} game={game} />;
    case "juragan":
      return <Juragan view={view} game={game} />;
    case "rempah":
      return <Rempah view={view} game={game} />;
    case "mahjong":
      return <Mahjong view={view} game={game} />;
    case "gaple":
      return <Gaple view={view} game={game} />;
    case "remi":
      return <Remi view={view} game={game} />;
    case "cangkul":
      return <Cangkul view={view} game={game} />;
    case "bom":
      return <KartuBom view={view} game={game} />;
    case "truf":
      return <Truf view={view} game={game} />;
    case "empatsatu":
      return <EmpatSatu view={view} game={game} />;
    case "pasar":
      return <Pasar view={view} game={game} />;
    case "bohong":
      return <Bohong view={view} game={game} />;
    case "receh":
      return <Receh view={view} game={game} />;
    case "padang":
      return <Padang view={view} game={game} />;
    case "duel":
      return <Duel view={view} game={game} />;
    case "permata":
      return <Permata view={view} game={game} />;
    case "nelayan":
      return <Nelayan view={view} game={game} />;
    case "kereta":
      return <Kereta view={view} game={game} />;
    case "front":
      return <Front view={view} game={game} />;
    case "poker":
      return <Poker view={view} game={game} />;
    case "werewolf":
      return <Werewolf view={view} game={game} />;
    case "gambar":
      return <Gambar view={view} game={game} />;
    case "ludo":
      return <Ludo view={view} game={game} />;
    case "congklak":
      return <Congklak view={view} game={game} />;
    case "xox":
      return <Xox view={view} game={game} />;
    case "ular":
      return <Ular view={view} game={game} />;
    case "pool":
      return <Pool view={view} game={game} />;
    case "gundu":
      return <Gundu view={view} game={game} />;
    case "golf":
      return <Golf view={view} game={game} />;
    case "boling":
      return <Boling view={view} game={game} />;
    case "bola":
      return <Bola view={view} game={game} />;
    case "catur":
      return <Catur view={view} game={game} />;
    case "kapal":
      return <Kapal view={view} game={game} />;
    case "kampung":
      return <Kampung view={view} game={game} />;
    case "halma":
      return <Halma view={view} game={game} />;
    case "macanan":
      return <Macanan view={view} game={game} />;
    case "surakarta":
      return <Surakarta view={view} game={game} />;
    case "labirin":
      return <Labirin view={view} game={game} />;
    case "balik":
      return <Balik view={view} game={game} />;
    case "petasan":
      return <Petasan view={view} game={game} />;
  }
}

export function Table({ view }: { view: RoomView }) {
  const game = view.game!;
  // Ronde baru = layar baru, supaya posisi pion dan pilihan dari ronde lama tidak terbawa
  const round = useRef(0);
  round.current =
    view.events.findLast((x) => x.e.t === "start")?.n ?? round.current;
  // Game dengan antrean animasi (useQueue) berteriak sendiri tepat saat animasinya sampai
  const queued = [
    "juragan",
    "ludo",
    "congklak",
    "ular",
    "bola",
    "pool",
    "rempah",
    "kapal",
    "gundu",
    "golf",
    "boling",
  ].includes(game.kind);
  useNewEvents(view, (e) => {
    if (!queued) announce(e, view);
  });
  useTurnSound(view, queued);
  // Langkah terakhir dan teriakannya sempat terlihat dulu, baru pindah ke halaman hasil
  const over = view.phase === "over";
  const [page, setPage] = useState<"table" | "result">(
    over ? "result" : "table",
  );
  useEffect(() => {
    if (!over) return setPage("table");
    const t = setTimeout(
      () => setPage("result"),
      calm()
        ? 0
        : ["mahjong", "remi", "kapal", "bom"].includes(game.kind)
          ? 2200
          : ["truf", "empatsatu", "kampung", "front"].includes(game.kind)
            ? 4500
            : game.kind === "padang"
              ? 300
              : 1300,
    );
    return () => clearTimeout(t);
  }, [over, round.current]);
  if (over && page === "result")
    return (
      <Finished
        key={round.current}
        view={view}
        onTable={() => setPage("table")}
      >
        {game.kind === "mahjong" && game.result && (
          <WinningHand result={game.result} view={view} />
        )}
        {game.kind === "werewolf" && <WolfStory view={view} game={game} />}
        {game.kind === "truf" && <TrufStory view={view} game={game} />}
        {game.kind === "empatsatu" && game.result && (
          <Hands view={view} game={game} />
        )}
        {game.kind === "kereta" && <RuteStory view={view} game={game} />}
        {game.kind === "gambar" && <Gallery />}
        {game.kind === "remi" && game.reveal && <Reveal game={game} />}
      </Finished>
    );
  return (
    <>
      <Screen key={round.current} view={view} />
      {view.paused && !over && <Paused />}
      <Shouts />
      <Opening view={view} />
      {over && (
        <button
          className="btn primary to-result"
          onClick={() => setPage("result")}
        >
          Lihat hasil
        </button>
      )}
    </>
  );
}

/** Meja yang dijeda: lanjut, pindah main dulu, atau lepas kursinya */
function Paused() {
  const [sure, setSure] = useState(false);
  return (
    <Modal label="Meja dijeda" onClose={() => {}} className="ask">
      <h2>Meja dijeda</h2>
      <p>
        {sure
          ? "Kursimu dimainkan bot sampai selesai. Kalau tidak ada teman lain, mejanya bubar."
          : 'Waktunya berhenti. Kamu bisa main yang lain, lalu kembali lewat "Meja aktif" di halaman depan. Mejanya disimpan 7 hari sejak orang terakhir keluar.'}
      </p>
      {sure ? (
        <div className="choices">
          <button className="btn" onClick={() => setSure(false)}>
            Batal
          </button>
          <button className="btn danger" onClick={quit}>
            Lepas kursi
          </button>
        </div>
      ) : (
        <>
          <div className="choices">
            <button className="btn" onClick={leave}>
              Main game lain
            </button>
            <button
              className="btn primary"
              onClick={() => send("pause", false)}
            >
              Lanjutkan
            </button>
          </div>
          <button className="link" onClick={() => setSure(true)}>
            Lepas kursiku di meja ini
          </button>
        </>
      )}
    </Modal>
  );
}
