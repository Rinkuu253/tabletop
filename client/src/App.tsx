import { useEffect, useRef, useState } from "react";
import { LEVEL_NAME, levelsOf } from "../../server/src/bots";
import type { GameId, RoomView } from "../../server/src/protocol";
import { GAMES } from "./games";
import { jagatMode, LEARNING } from "../../server/src/jagat-data";
import { WORLDS } from "../../server/src/rempah-map";
import { Invite, usePeek } from "./Invite";
import { Dress } from "./Dress";
import { Kick, Kicked } from "./Kick";
import { AkunDoor, ProfilDoor } from "./Akun";
import { useKoleksi } from "./koleksi";
import { StakePicker, stakeWait } from "./Taruhan";
import { KoleksiDoor, PoinMeja } from "./Koleksi";
import { Modal } from "./Modal";
import {
  activeCodes,
  heldCodes,
  codeFromUrl,
  create,
  join,
  lastTable,
  peek,
  setActive,
  leave,
  oops,
  saveName,
  savedName,
  send,
  useNet,
} from "./net";
import { useNotices } from "./notices";
import { RoundTable, Stage } from "./RoundTable";
import { setSong, songOf } from "./music";
import { SoundButton, StickerButton, Stickers } from "./Stickers";
import { played } from "./cari";
import { Rak } from "./Rak";
import { part } from "./part";
import type { Peek } from "../../server/src/protocol";
import { Settings } from "./Settings";
import { QrButton, share, ShareModal } from "./Share";
import { useAwake, useTitle } from "./awake";
import { BackGuard } from "./parts";
import { Tiles } from "./Tiles";
import {
  duoOf,
  isLatihan,
  isLearning,
  isMancing,
  questOf,
  showTab,
  soloOf,
  usePath,
  type Side,
} from "./sendiri/route";
import { Duo, DuoTiles } from "./berdua/Berdua";
import { LatihanDoor, MancingDoor, QuestDoor } from "./QuestDoor";
import { Bidak, IkonBareng, IkonSendiri } from "./Hiasan";
import { kata, pakai } from "./rasa";
import { Solo } from "./sendiri/Sendiri";

const Belajar = part(
  () => import("./quest/Belajar").then((m) => m.Belajar),
  "page",
);
const Latihan = part(
  () => import("./latihan/Latihan").then((m) => m.Latihan),
  "page",
);
const Mancing = part(
  () => import("./mancing/Mancing").then((m) => m.Mancing),
  "page",
);
const Table = part(() => import("./Table").then((m) => m.Table), "page");
const GamePicker = part(() => import("./GamePicker").then((m) => m.GamePicker));

export function App() {
  const net = useNet();
  const notice = useNotices(net.view);
  const path = usePath(),
    solo = soloOf(path),
    duo = duoOf(path),
    quest = questOf(path),
    latihan = isLatihan(path),
    mancing = isMancing(path);
  useAwake(!!net.view || !!duo || !!quest || latihan || mancing);
  useTitle(net.view);
  if (!net.view) pakai(null);
  const song = songOf(net.view);
  // Di game sendirian, lagunya diatur halamannya sendiri
  useEffect(() => {
    if (net.view || (!solo && !duo && !latihan)) setSong(song);
  }, [song, net.view, solo, duo, latihan]);
  // Untuk baris "Terakhir dimainkan" di halaman depan
  const now = net.view?.phase === "playing" ? net.view.gameId : null;
  useEffect(() => {
    if (now) played(now, false);
  }, [now]);
  useEffect(() => {
    if (!net.view && solo) played(solo, true);
  }, [net.view, solo]);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!net.oops) return;
    setToast(net.oops.msg);
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [net.oops]);

  return (
    <>
      {!net.view ? (
        solo ? (
          <Solo id={solo} />
        ) : duo ? (
          <Duo key={duo} id={duo} />
        ) : quest !== undefined ? (
          <Belajar id={quest} />
        ) : latihan ? (
          <Latihan />
        ) : mancing ? (
          <Mancing />
        ) : (
          <Front />
        )
      ) : net.view.phase === "lobby" ? (
        <Lobby view={net.view} />
      ) : (
        <Table view={net.view} />
      )}
      {net.view && <Dress view={net.view} />}
      {net.view && <Stickers view={net.view} />}
      {net.view && <BackGuard view={net.view} />}
      {net.status === "reconnecting" && (
        <div className={net.updating ? "banner calm" : "banner"} role="status">
          {net.updating
            ? "Server lagi diperbarui, mejamu sebentar lagi lanjut…"
            : "Koneksi putus, menyambung lagi…"}
        </div>
      )}
      {net.status === "on" && net.view?.resuming && (
        <div className="banner calm" role="status">
          Meja dilanjutkan, menunggu yang lain kembali…
        </div>
      )}
      <div className="notices" role="status">
        {notice && !toast && <div className="toast">{notice}</div>}
      </div>
      {toast && (
        <div className="toast" role="alert">
          {kata(toast)}
        </div>
      )}
    </>
  );
}

/** Link undangan ke meja yang masih ada dapat halamannya sendiri; selain itu halaman depan */
function Front() {
  const [code] = useState(codeFromUrl);
  const table = usePeek(code);
  return code && table !== null ? (
    <Invite code={code} table={table} />
  ) : (
    <Home gone={code} />
  );
}

/** Kode dari teks yang ditempel: link undangan, "Kode meja ABCD", atau kodenya saja */
export const codeIn = (text: string) =>
  (/\/r\/([a-z0-9]{4})\b/i.exec(text) ??
    /kode meja:?\s+([a-z0-9]{4})\b/i.exec(text) ??
    /^\s*([a-z0-9]{4})\s*$/i.exec(text))?.[1].toUpperCase() ?? null;

/** `gone`: kode meja dari link yang ternyata sudah bubar */
function Home({ gone }: { gone: string }) {
  const net = useNet();
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState("");
  const busy = net.status === "connecting";
  const [back, setBack] = useState<string | null>(null);
  // Baru masuk akun di HP yang belum pernah diberi nama: pakai nama akunnya
  const akun = useKoleksi()?.akun;
  useEffect(() => {
    if (akun && !savedName()) {
      saveName(akun);
      setName((n) => n || akun);
    }
  }, [akun]);
  /** Kotak yang ditekan */
  const [game, setGame] = useState<GameId | null>(null);
  /** Popup nama, dan yang dilakukan setelah namanya ada */
  const [ask, setAsk] = useState<{
    title: string;
    yes: string;
    then: (name: string) => void;
  } | null>(null);
  /** Meja Jagat Rempah yang masih kamu pegang */
  const [mine, setMine] = useState<{ code: string; table: Peek }[]>([]);
  useEffect(() => {
    let on = true;
    const found = heldCodes().map(async (c) => {
      const table = await peek(c).catch(() => null);
      if (table?.phase !== "playing" || !(table.paused || table.rests))
        return null;
      setActive(c, true);
      return { code: c, table };
    });
    void Promise.all([
      ...activeCodes().map(async (c) => {
        // Server tidak terjangkau: biarkan di daftar, dicoba lagi nanti
        const table = await peek(c).catch(() => undefined);
        if (table === null || (table && table.phase !== "playing"))
          setActive(c, false);
        return table?.phase === "playing" ? { code: c, table } : null;
      }),
      ...found,
    ]).then((xs) => {
      if (on) setMine(xs.filter((x) => x !== null));
    });
    void lastTable().then((c) => {
      if (on) setBack(c);
    });
    return () => {
      on = false;
    };
  }, [net.error]);
  // Rondenya sedang jalan: halaman undangannya bisa menunggu sampai selesai
  const tried = useRef("");
  useEffect(() => {
    if (tried.current && /sedang berjalan/.test(net.error ?? ""))
      location.assign(`/r/${tried.current}`);
  }, [net.error]);
  // Kotaknya bisa jauh di bawah, sedangkan pesan salahnya di atas
  useEffect(() => {
    if (net.error) scrollTo(0, 0);
  }, [net.error]);

  const go = (title: string, yes: string, then: (name: string) => void) => {
    const n = name.trim();
    if (!n) return setAsk({ title, yes, then });
    saveName(n);
    then(n);
  };
  const play = (id: GameId) =>
    go(`Main ${GAMES.find((g) => g.id === id)!.name}`, "Buat meja", (n) => {
      setGame(id);
      void create(n, id);
    });
  const learn = () =>
    go("Main Jagat Rempah Beta", "Buat meja", (n) => {
      setGame("jagat");
      void create(n, "jagat", jagatMode(WORLDS[0]) + LEARNING);
    });
  const enter = (c: string) =>
    go(`Masuk ke meja ${c}`, "Masuk", (n) => {
      setGame(null);
      tried.current = c;
      void join(n, c);
    });
  const joining = code.length === 4;
  const here = usePath(),
    side: Side =
      soloOf(here) !== undefined
        ? "sendiri"
        : duoOf(here) !== undefined
          ? "berdua"
          : "bareng",
    solo = side === "sendiri";

  return (
    <main className="home">
      <div className="corner-end">
        <ProfilDoor
          name={name}
          onName={(n) => {
            saveName(n);
            setName(n);
          }}
        />
      </div>
      <div className="door">
        <a
          className="lockup"
          href="https://satuinti.my.id"
          target="_blank"
          rel="noopener"
        >
          <img src="/logo.png" alt="" width="52" height="52" />
          <span>
            SATU <b>INTI</b>
          </span>
        </a>
        <h1>
          Meja
          <Bidak />
        </h1>
        <p className="lead">
          {solo
            ? "Main sendiri, di mana saja. Bisa juga tanpa internet."
            : "Main game meja bareng, langsung dari browser."}
        </p>
        <div className="sides" role="group" aria-label="Cara main">
          <button
            type="button"
            aria-pressed={!solo}
            onClick={() => showTab("bareng")}
          >
            <IkonBareng />
            Bareng teman
          </button>
          <button
            type="button"
            aria-pressed={solo}
            onClick={() => showTab("sendiri")}
          >
            <IkonSendiri />
            Main sendiri
          </button>
        </div>
        {isLearning(here) && (
          <section className="learning-door">
            <h2>Jagat Rempah Beta</h2>
            <p>
              Jagat Rempah dengan harga yang mengikuti keadaan meja. Masih
              percobaan, jadi aturannya bisa berubah. Bisa juga dinyalakan dari
              lobby Jagat Rempah.
            </p>
            <button type="button" className="btn primary" onClick={learn}>
              Buat meja
            </button>
          </section>
        )}
        {(net.error || gone) && (
          <p className="error" role="alert">
            {net.error ??
              `Meja ${gone} sudah bubar. Minta link baru, atau buka meja sendiri di sini.`}
          </p>
        )}
        {mine.length > 0 && (
          <section className="active-tables" aria-label="Meja aktif">
            <h2>
              Meja aktif <small>{mine.length} dari 3</small>
            </h2>
            {mine.map(({ code: c, table }) => (
              <button
                key={c}
                className="btn primary"
                disabled={busy}
                onClick={() => enter(c)}
              >
                {GAMES.find((g) => g.id === table.gameId)?.name} · {c}
                <small>
                  {table.paused
                    ? "dijeda"
                    : table.rests
                      ? "istirahat"
                      : "sedang jalan"}
                </small>
              </button>
            ))}
          </section>
        )}
        {back && !mine.some((x) => x.code === back) && (
          <button
            className="btn primary"
            disabled={busy}
            onClick={() => enter(back)}
          >
            Kembali ke meja {back}
          </button>
        )}
        {solo && <MancingDoor />}
        {!solo && (
          <div className="gate">
            <div className="pemain wide-only">
              <span className="me-face" aria-hidden="true">
                {name.trim() ? [...name.trim()][0].toUpperCase() : "?"}
              </span>
              <label htmlFor="name" className="sr">
                Nama kamu
              </label>
              <input
                id="name"
                value={name}
                maxLength={14}
                placeholder="Tulis namamu"
                autoComplete="nickname"
                onChange={(e) => setName(e.target.value)}
              />
              <AkunDoor />
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joining) enter(code);
              }}
            >
              <label htmlFor="code" className="sr">
                Punya kode meja?
              </label>
              <div className="code-row">
                <input
                  id="code"
                  className="code-input"
                  value={code}
                  maxLength={4}
                  placeholder="Kode meja"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  onPaste={(e) => {
                    const c = codeIn(e.clipboardData.getData("text"));
                    if (c) {
                      e.preventDefault();
                      setCode(c);
                    }
                  }}
                  onChange={(e) =>
                    setCode(
                      e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                    )
                  }
                />
                <button
                  className={back ? "btn" : "btn primary"}
                  disabled={busy || !joining}
                  aria-label={busy && !game ? "Menyambung" : "Masuk ke meja"}
                >
                  <span className="wide-only">
                    {busy && !game ? "Menyambung…" : "Masuk"}
                  </span>
                  <svg
                    className="phone-only"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </form>
            <div className="doors">
              <KoleksiDoor />
              <QuestDoor short />
              <LatihanDoor short />
              <MancingDoor short />
            </div>
          </div>
        )}
      </div>
      <section className="shelf" aria-labelledby="shelf">
        <h2 id="shelf">Mau main apa?</h2>
        <p className="muted">
          {solo
            ? "Langsung main tanpa meja. Progres dan rekormu tersimpan di perangkat ini."
            : side === "berdua"
              ? "Pilih satu untuk dimainkan berdua di layar ini."
              : "Pilih satu, mejanya langsung dibuat. Ajak teman atau isi dengan bot."}
        </p>
        {!solo && (
          <>
            <div
              className="sides play-mode"
              role="group"
              aria-label="Main di mana"
            >
              <button
                type="button"
                aria-pressed={side === "bareng"}
                onClick={() => showTab("bareng")}
              >
                Main online
              </button>
              <button
                type="button"
                aria-pressed={side === "berdua"}
                onClick={() => showTab("berdua")}
              >
                Main satu layar
              </button>
            </div>
            {side === "berdua" && (
              <div className="mode-hint">
                Berdua di satu HP, tanpa meja dan tanpa kode. Taruh di antara
                kalian atau oper bergantian. Bisa juga tanpa internet.
              </div>
            )}
          </>
        )}
        {side === "berdua" ? (
          <DuoTiles />
        ) : (
          <Rak
            solo={solo}
            busy={busy ? game : null}
            disabled={busy}
            onPlay={play}
          />
        )}
      </section>
      {ask && (
        <Modal label="Nama kamu" className="ask" onClose={() => setAsk(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              setAsk(null);
              go(ask.title, ask.yes, ask.then);
            }}
          >
            <h2>{ask.title}</h2>
            <p>
              <label htmlFor="ask-name">
                Teman semeja melihat kamu dengan nama apa?
              </label>
            </p>
            <input
              id="ask-name"
              autoFocus
              value={name}
              maxLength={14}
              autoComplete="nickname"
              onChange={(e) => setName(e.target.value)}
            />
            <div className="choices">
              <button
                type="button"
                className="btn"
                onClick={() => setAsk(null)}
              >
                Batal
              </button>
              <button className="btn primary" disabled={!name.trim()}>
                {ask.yes}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}

function Lobby({ view }: { view: RoomView }) {
  const [linking, setLinking] = useState(false);
  useEffect(() => {
    scrollTo(0, 0);
  }, []); // halaman depan bisa sedang tergulung jauh ke bawah
  // Selagi menunggu di lobby, layar mejanya sudah diunduh: begitu dimulai langsung tampil
  useEffect(() => {
    Table.preload();
    void import("./Table").then((m) => m.preloadScreen(view.gameId));
  }, [view.gameId]);
  const host = view.host === view.you;
  // Game dengan jumlah kursi tetap mengisi kursi kosong dengan bot
  const short =
    view.seats.length < view.minSeats && view.minSeats < view.maxSeats;
  const full = view.seats.length >= view.maxSeats;
  const hostName = view.seats.find((s) => s.id === view.host)?.name;
  return (
    <main className="room2">
      <Stage id={view.gameId}>
        <header>
          <div>
            <p>Kode meja</p>
            <h1 className="code">{view.code}</h1>
          </div>
          <span className="top-end">
            <StickerButton />
            <SoundButton />
            <Settings />
          </span>
        </header>
        <div className="invite-row">
          <button
            className="btn"
            onClick={async () => {
              if (!(await share(view))) setLinking(true);
            }}
          >
            Bagikan link
          </button>
          <QrButton view={view} />
          <span>
            {view.seats.length} dari {view.maxSeats} kursi terisi
          </span>
        </div>
        {linking && (
          <ShareModal view={view} onClose={() => setLinking(false)} />
        )}
        <RoundTable
          id={view.gameId}
          max={view.maxSeats}
          me={view.seats.findIndex((s) => s.id === view.you)}
          seats={view.seats.map((s) => ({
            id: s.id,
            name: s.name,
            bot: s.bot,
            off: !s.online,
            note:
              s.id === view.host
                ? s.id === view.you
                  ? "Kamu, host"
                  : "Host"
                : s.id === view.you
                  ? "Kamu"
                  : !s.online
                    ? "Terputus"
                    : s.bot
                      ? levelsOf(view.gameId, view.mode).length
                        ? `Bot ${LEVEL_NAME[view.level]}`
                        : "Bot"
                      : s.wins
                        ? `${s.wins} kali menang`
                        : "",
            tool:
              !host || s.id === view.you ? null : s.bot ? (
                <button
                  className="link"
                  onClick={() => send("removeBot", s.id)}
                  aria-label={`Keluarkan ${s.name}`}
                >
                  Keluarkan
                </button>
              ) : (
                <Kick seat={s} />
              ),
          }))}
          onEmpty={
            host && !full && !view.stake?.on ? () => send("addBot") : undefined
          }
        />
      </Stage>
      <div className="desk">
        <div className="desk-body">
          <StakePicker view={view} />
          <GamePicker view={view} art={false} />
          {host && <Kicked view={view} />}
          {host && (
            <section className="others">
              <h2>Ganti game</h2>
              <Tiles
                games={GAMES}
                value={view.gameId}
                people={view.seats.filter((s) => !s.bot).length}
                onPick={(id) => {
                  if (id !== view.gameId) send("game", id);
                }}
              />
            </section>
          )}
        </div>
        <footer>
          <PoinMeja view={view} />
          {host ? (
            <button
              className="btn primary"
              disabled={short || !!stakeWait(view)}
              onClick={() => send("start")}
            >
              {!short && stakeWait(view)
                ? stakeWait(view)
                : short
                  ? `Butuh ${view.minSeats - view.seats.length} pemain lagi`
                  : view.seats.length < view.minSeats
                    ? "Mulai, sisanya diisi bot"
                    : "Mulai main"}
            </button>
          ) : (
            <p>Menunggu {hostName ?? "host"} memulai.</p>
          )}
          <button className="link" onClick={leave}>
            Keluar dari meja
          </button>
        </footer>
      </div>
    </main>
  );
}
