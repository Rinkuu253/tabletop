// Halaman latihan (/latihan): Jagat Rempah dimainkan sendirian di browser ini, dengan sakelar cheat.
import { useEffect, useRef, useState } from "react";
import { RuleError } from "../../../server/src/game";
import {
  JAGAT_GOALS,
  jagatMode,
  WARE_MAX,
  type JagatSize,
} from "../../../server/src/jagat-data";
import type { RoomView } from "../../../server/src/protocol";
import {
  METALS,
  ORE,
  SIZES,
  WARE,
  WARE_NAMES,
} from "../../../server/src/rempah-map";
import { DuniaPicker } from "../JagatDunia";
import { setSong, songNamed } from "../music";
import { oops, savedName, setLocal } from "../net";
import { useNewEvents, useTurnSound } from "../parts";
import { DERET, goodName, pakai } from "../rasa";
import { GoodIcon, Koin } from "../rempahart";
import { Rempah } from "../Rempah";
import { closeLatihan } from "../sendiri/route";
import { Shouts } from "../Show";
import { KEJADIAN, Latihan as Meja, YOU, type Kejadian } from "./meja";
import { muat, simpan } from "./simpan";
import "../quest/quest.css";
import "./latihan.css";

const NAMA: Record<Kejadian, string> = {
  hujan: "Hujan",
  badai: "Badai",
  cerah: "Langit cerah",
  gempa: "Gempa",
  pancaroba: "Pancaroba",
  armada: "Armada",
  musim: "Ganti musim",
  kabut: "Buka kabut",
};

export function Latihan() {
  const [meja, setMeja] = useState<Meja | null>(null);
  /** undefined = masih dibaca */
  const [lama, setLama] = useState<Meja | null>();
  const [size, setSize] = useState<JagatSize>("segara");
  useEffect(() => {
    document.title = "Latihan Jagat Rempah | Meja";
    return () => {
      document.title = "Meja";
    };
  }, []);
  useEffect(() => {
    if (meja) return;
    muat().then((x) => {
      try {
        setLama(x ? Meja.lanjut(x) : null);
      } catch {
        setLama(null); // simpanan dari versi yang sudah tidak terbaca
      }
    });
  }, [meja]);
  if (meja)
    return (
      <Main
        meja={meja}
        onUlang={() => {
          const baru = new Meja(meja.size);
          baru.cheat = meja.cheat;
          setMeja(baru);
        }}
        onKeluar={() => setMeja(null)}
        key={mejaKe(meja)}
      />
    );
  return (
    <main className="latihan">
      <header>
        <h1>Latihan</h1>
        <button type="button" className="btn" onClick={closeLatihan}>
          ← Menu
        </button>
      </header>
      <p>
        Main <b>Jagat Rempah</b> sendirian: tanpa bot, tanpa batas waktu, dan
        aturannya sama dengan mode beta mati. Nyalakan <b>Cheat</b> di dalam
        kalau mau mencoba sesuatu tanpa menunggu.
      </p>
      <p>
        Latihan juga tidak ditutup karena petanya penuh atau poinmu lama tidak
        naik. Targetnya {JAGAT_GOALS[size][0]} poin di peta ini, dan sesudahnya
        masih bisa diteruskan.
      </p>
      <p className="muted">Latihan tidak memberi poin koleksi.</p>
      {lama && (
        <button
          type="button"
          className="btn primary"
          onClick={() => setMeja(lama)}
        >
          Lanjutkan: {SIZES[lama.size].name}, putaran {lama.g.round}
        </button>
      )}
      <DuniaPicker size={size} disabled={false} onPick={setSize} />
      <button
        type="button"
        className={lama ? "btn" : "btn primary"}
        disabled={lama === undefined}
        onClick={() => setMeja(new Meja(size))}
      >
        {lama ? "Mulai baru, yang lama diganti" : "Mulai latihan"}
      </button>
    </main>
  );
}

/** Nomor tiap meja, supaya layarnya dibuat ulang waktu mejanya diganti */
const nomor = new WeakMap<Meja, number>();
let terakhir = 0;
const mejaKe = (m: Meja) => {
  if (!nomor.has(m)) nomor.set(m, ++terakhir);
  return nomor.get(m);
};

/** Tampilan meja seperti yang dikirim server */
const viewOf = (m: Meja): RoomView => ({
  code: "",
  phase: "playing",
  gameId: "jagat",
  mode: jagatMode(m.size),
  level: "sedang",
  you: YOU,
  host: null,
  minSeats: 1,
  maxSeats: 1,
  seats: [
    {
      id: YOU,
      name: savedName() || "Kamu",
      bot: false,
      online: true,
      autopilot: false,
      auto: false,
      wins: 0,
      worn: {},
      ...m.g.seat(YOU),
    },
  ],
  game: { ...m.g.view(YOU), remainingMs: 0, totalMs: 0 },
  kicked: [],
  events: m.events,
  opening: null,
  resuming: false,
  paused: false,
  recap: null,
  again: [],
  prize: null,
  stake: null,
  payout: null,
});

function Main({
  meja,
  onUlang,
  onKeluar,
}: {
  meja: Meja;
  onUlang: () => void;
  onKeluar: () => void;
}) {
  const [view, setView] = useState(() => viewOf(meja));
  /** Menjalankan satu langkah, lalu menggambar dan menyimpan mejanya */
  const buat = (f: () => void) => {
    try {
      f();
    } catch (e) {
      if (!(e instanceof RuleError)) throw e;
      return oops(e.message);
    }
    setView(viewOf(meja));
    void simpan(meja.simpan());
  };
  useEffect(() => {
    setLocal((type, payload) => {
      if (type === "leave") return void simpan(meja.simpan()).then(onKeluar);
      if (type === "action") buat(() => meja.act(payload as { t: string }));
    });
    setSong(songNamed("jagat"));
    void simpan(meja.simpan());
    return () => {
      setLocal(null);
      setSong(null);
    };
  }, []);
  useNewEvents(view, () => {});
  useTurnSound(view, true);
  pakai(meja.size);
  return (
    <div className="q-meja lt-meja">
      <Rempah view={view} game={view.game as never} />
      <Shouts />
      <Alat meja={meja} buat={buat} onUlang={onUlang} />
      {meja.g.winner && (
        <div className="q-end" role="dialog" aria-label="Target tercapai">
          <div>
            <h2>Target tercapai!</h2>
            <p>
              {meja.g.open(0)} poin dalam {meja.g.round} putaran.
            </p>
            <button
              type="button"
              className="btn primary"
              onClick={() => buat(() => meja.terus())}
            >
              Lanjut main, target +50
            </button>
            <button type="button" className="btn" onClick={onUlang}>
              Mulai dari awal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Alat({
  meja,
  buat,
  onUlang,
}: {
  meja: Meja;
  buat: (f: () => void) => void;
  onUlang: () => void;
}) {
  const [kecil, setKecil] = useState(false),
    [yakin, setYakin] = useState(false),
    timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const { cheat, dadu, g } = meja,
    me = g.players[0],
    kit = g.kits[0];
  const barang = (id: number, n: number, penuh = false) => (
    <button
      key={id}
      type="button"
      disabled={penuh}
      aria-label={`Tambah 1 ${goodName(id)}, sekarang ${n}`}
      title={goodName(id)}
      onClick={() => buat(() => meja.beri(id))}
    >
      <GoodIcon g={id} />
      {n}
    </button>
  );
  return (
    <aside className={`q-coach lt-alat${kecil ? " small" : ""}`}>
      <header>
        <b>Latihan</b>
        <button
          type="button"
          className="lt-saklar"
          role="switch"
          aria-checked={cheat}
          onClick={() => {
            buat(() => {
              meja.cheat = !cheat;
            });
            setKecil(false);
          }}
        >
          <i aria-hidden="true" />
          Cheat {cheat ? "aktif" : "mati"}
        </button>
        <button
          type="button"
          className="link"
          aria-expanded={!kecil}
          onClick={() => setKecil(!kecil)}
        >
          {kecil ? "Buka" : "Kecilkan"}
        </button>
      </header>
      {!kecil && cheat && (
        <>
          <section>
            <h3>Tambah barang</h3>
            <div className="lt-barang">
              {DERET.map((i) => barang(i, me.goods[i]))}
              {METALS.map((_, i) => barang(ORE + i, kit.metals[i]))}
              {WARE_NAMES.map((_, i) =>
                barang(WARE + i, kit.wares[i], kit.wares[i] >= WARE_MAX),
              )}
              <button
                type="button"
                aria-label={`Tambah 5 koin, sekarang ${me.coins}`}
                title="5 koin"
                onClick={() => buat(() => meja.beri("koin", 5))}
              >
                <Koin />
                {me.coins}
              </button>
            </div>
            <button
              type="button"
              className="btn"
              onClick={() => buat(() => meja.penuh())}
            >
              Isi semua sampai 10
            </button>
          </section>
          <section>
            <h3>Hasil dadu</h3>
            <div className="lt-dadu" role="group" aria-label="Hasil dadu">
              {[0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={dadu === n}
                  onClick={() =>
                    buat(() => {
                      meja.dadu = n;
                    })
                  }
                >
                  {n || "Acak"}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3>Munculkan kejadian</h3>
            <div className="lt-kejadian">
              {KEJADIAN.map((id) => {
                const no = meja.halang(id);
                return (
                  <button
                    key={id}
                    type="button"
                    className={no ? "lack" : ""}
                    title={no ?? undefined}
                    onClick={() => buat(() => meja.munculkan(id))}
                  >
                    {NAMA[id]}
                  </button>
                );
              })}
            </div>
          </section>
          <button
            type="button"
            className="btn"
            disabled={!meja.bisaUrung}
            onClick={() => buat(() => meja.urung())}
          >
            Urungkan langkah terakhir
          </button>
        </>
      )}
      {!kecil && (
        <button
          type="button"
          className="link"
          onClick={() => {
            if (yakin) return onUlang();
            setYakin(true);
            timer.current = setTimeout(() => setYakin(false), 4000);
          }}
        >
          {yakin ? "Tekan sekali lagi untuk mengulang" : "Mulai dari awal"}
        </button>
      )}
    </aside>
  );
}
