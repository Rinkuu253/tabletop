import { useEffect, useRef, useState } from "react";
import type { RoomView } from "../../server/src/protocol";
import { Blackjack } from "./Blackjack";
import { Bola } from "./Bola";
import { KartuBom } from "./KartuBom";
import { Cangkul } from "./Cangkul";
import { Bohong } from "./Bohong";
import { Padang } from "./Padang";
import { Pasar } from "./Pasar";
import { Receh } from "./Receh";
import { Capsa } from "./Capsa";
import { Catur } from "./Catur";
import { Congklak } from "./Congklak";
import { Gallery, Gambar } from "./Gambar";
import { Gaple } from "./Gaple";
import { EmpatSatu, Hands } from "./EmpatSatu";
import { Finished } from "./Finished";
import { Modal } from "./Modal";
import { leave, quit, send } from "./net";
import { Front } from "./Front";
import { Halma } from "./Halma";
import { Macanan } from "./Macanan";
import { Surakarta } from "./Surakarta";
import { Balik } from "./Balik";
import { Labirin } from "./Labirin";
import { Juragan } from "./Juragan";
import { Kampung } from "./Kampung";
import { Kapal } from "./Kapal";
import { Kereta, RuteStory } from "./Kereta";
import { Ludo } from "./Ludo";
import { Mahjong, WinningHand } from "./Mahjong";
import { calm, useNewEvents, useTurnSound } from "./parts";
import { Permata } from "./Permata";
import { Petasan } from "./Petasan";
import { Nelayan } from "./Nelayan";
import { Duel } from "./Duel";
import { Poker } from "./Poker";
import { Pool } from "./Pool";
import { Gundu } from "./Gundu";
import { Golf } from "./Golf";
import { Boling } from "./Boling";
import { Remi, Reveal } from "./Remi";
import { Rempah } from "./Rempah";
import { Uno } from "./Uno";
import { announce, Opening, Shouts } from "./Show";
import { Truf, TrufStory } from "./Truf";
import { Ular } from "./Ular";
import { Werewolf, WolfStory } from "./Werewolf";
import { Xox } from "./Xox";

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
