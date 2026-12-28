// Panduan Kartu Bom. Isi dan jumlah kartunya diambil dari server/src/bom-cards.ts supaya tidak pernah beda dengan aturannya.
import { useState } from "react";
import {
  BOM_CARDS,
  BOM_EVENTS,
  BOM_KINDS,
  DEAL,
  EVENT_IDS,
  isItem,
  ITEMS,
  pileOf,
} from "../../server/src/bom-cards";
import { BomFace, EventIcon } from "./bomart";
import {
  Book,
  Box,
  Goal,
  Grid,
  Ic,
  Slide,
  Steps,
  Story,
  Tips,
  type Chapter,
} from "./panduan";
import { play } from "./sound";
import "./bom.css";

/** Buka paket sampai ketemu bom */
function Open() {
  const [bomb, setBomb] = useState(() => Math.floor(Math.random() * 5)),
    [open, setOpen] = useState<number[]>([]);
  const dead = open.includes(bomb);
  const tap = (i: number) => {
    if (dead || open.includes(i)) return;
    setOpen([...open, i]);
    play(i === bomb ? "bad" : "card");
  };
  return (
    <div className="rg-play">
      <div className="rg-answers">
        {Array.from({ length: 5 }, (_, i) => (
          <button
            type="button"
            key={i}
            className={open.includes(i) ? (i === bomb ? "no" : "yes") : ""}
            onClick={() => tap(i)}
          >
            {open.includes(i) ? (i === bomb ? "BOM!" : "Aman") : "Paket"}
          </button>
        ))}
      </div>
      <p className="rg-say" aria-live="polite">
        {dead ? (
          <>
            <b>Duar!</b> Untung cuma latihan.
          </>
        ) : (
          <>
            Peluang bom paket berikutnya: <b>1 dari {5 - open.length}</b>.
          </>
        )}
      </p>
      {(dead || open.length === 4) && (
        <button
          type="button"
          className="btn"
          onClick={() => {
            setBomb(Math.floor(Math.random() * 5));
            setOpen([]);
          }}
        >
          Kocok lagi
        </button>
      )}
    </div>
  );
}

const CHAPTERS: Chapter[] = [
  {
    id: "dasar",
    name: "Dasar",
    line: "Buka paket, jangan meledak",
    art: <Ic n="gift" />,
    body: (
      <>
        <Goal
          top="Menang kalau jadi"
          big="yang tersisa"
          bottom="terakhir di gudang paket"
        />
        <Box title="Coba buka paketnya" tint="clove">
          <Open />
        </Box>
        <Box title="Satu giliran">
          <Steps
            items={[
              [
                "cards",
                "Main kartu, kalau mau",
                "Boleh banyak, boleh tidak sama sekali.",
              ],
              [
                "gift",
                "Buka satu paket",
                "Isinya masuk tanganmu, giliranmu selesai.",
              ],
            ]}
          />
        </Box>
        <Box title="Kalau isinya bom" tint="sun">
          <Story
            steps={[
              {
                art: (
                  <div className="kb-row">
                    <BomFace kind="bom" />
                  </div>
                ),
                say: "Paketnya berdetak!",
                tap: "Punya gunting",
              },
              {
                art: (
                  <div className="kb-row">
                    <BomFace kind="bom" />
                    <BomFace kind="gunting" />
                  </div>
                ),
                say: "Bomnya jinak, guntingnya terpakai.",
                tap: "Selipkan lagi",
                sound: "build",
              },
              {
                art: <Ic n="hide" />,
                say: "Kamu menyelipkan bom itu ke tumpukan, di urutan mana saja. Lawan tidak tahu letaknya. Tanpa gunting, kamu meledak.",
              },
            ]}
          />
        </Box>
        <p>
          Semua mulai dengan 1 Gunting Kabel dan {DEAL} kartu acak. Main
          berempat berarti {pileOf(4, "normal").bombs} bom. Mode <b>Kilat</b>{" "}
          tumpukannya lebih tipis, bomnya tambah 1.
        </p>
      </>
    ),
  },
  {
    id: "kartu",
    name: "Kartu",
    line: "Senjata dan akal-akalan",
    body: (
      <>
        <p>Ketuk kartu di tanganmu untuk membaca gunanya sebelum dimainkan.</p>
        <Grid
          wide
          items={BOM_KINDS.filter((k) => !isItem(k)).map((k) => ({
            art: (
              <span className="kb-row">
                <BomFace kind={k} />
              </span>
            ),
            name: BOM_CARDS[k].name,
            about: BOM_CARDS[k].about,
          }))}
        />
      </>
    ),
  },
  {
    id: "kembar",
    name: "Kembar",
    line: "Kumpulkan yang sama",
    art: <Ic n="swap" />,
    body: (
      <>
        <p>Barang nyasar tidak ada gunanya sendirian.</p>
        <div className="kb-row">
          {ITEMS.map((k) => (
            <BomFace key={k} kind={k} />
          ))}
        </div>
        <Box title="Berapa yang kamu punya?" tint="leaf">
          <Slide
            label={(n) => (
              <>
                Barang kembar: <b>{n}</b>
              </>
            )}
            min={1}
            max={3}
            start={2}
          >
            {(n) => (
              <>
                <div className="kb-row">
                  {Array.from({ length: n }, (_, i) => (
                    <BomFace key={i} kind={ITEMS[0]} />
                  ))}
                </div>
                <p className="rg-say">
                  {n === 1 ? (
                    "Belum bisa apa-apa."
                  ) : n === 2 ? (
                    <>
                      <b>Curi acak.</b> Pilih satu lawan, ambil satu kartunya
                      secara acak.
                    </>
                  ) : (
                    <>
                      <b>Minta kartu tertentu.</b> Sebut misalnya Gunting Kabel.
                      Kalau dia punya, jadi milikmu. Kalau tidak, kamu tidak
                      dapat apa-apa.
                    </>
                  )}
                </p>
              </>
            )}
          </Slide>
        </Box>
        <Box title="Retur: batalkan!" tint="sea">
          <Story
            steps={[
              {
                art: <Ic n="cards" />,
                say: "Lawan memainkan kartu. Ada jeda sekitar 3 detik.",
                tap: "Retur!",
              },
              {
                art: <Ic n="no" />,
                say: "Kartunya batal. Boleh dilakukan siapa pun, termasuk di luar gilirannya.",
                tap: "Retur dibalas Retur",
                sound: "bad",
              },
              {
                art: <Ic n="yes" />,
                say: "Kartu pertamanya hidup kembali. Bom dan Gunting Kabel tidak bisa diretur.",
                sound: "coin",
              },
            ]}
          />
        </Box>
      </>
    ),
  },
  {
    id: "kejadian",
    name: "Kejadian",
    line: "Gudang lagi kacau",
    art: <Ic n="warn" />,
    body: (
      <>
        <p>
          Tiap beberapa paket dibuka, ada kejadian acak untuk semua orang.
          Hitung mundurnya ada di dekat ban berjalan. Host bisa memilih meja
          tanpa kejadian.
        </p>
        <Grid
          wide
          items={EVENT_IDS.map((k) => ({
            art: (
              <span className="kb-list events">
                <EventIcon id={k} />
              </span>
            ),
            name: BOM_EVENTS[k].name,
            about: BOM_EVENTS[k].about,
          }))}
        />
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Selamat sampai pagi",
    body: (
      <Tips
        items={[
          [
            "eye",
            "Lihat Peluang bom",
            "Angka di ujung ban berjalan sudah memperhitungkan Sinar X-mu.",
          ],
          [
            "swap",
            "Tukar Loker",
            "Paling enak saat tanganmu kosong dan lawan menimbun gunting.",
          ],
          [
            "clock",
            "Simpan penyelamat",
            "Cuti Mendadak dan Oper Shift untuk saat peluangnya tinggi.",
          ],
          [
            "moon",
            "Oper berantai",
            "Kena Oper Shift dua giliran? Oper lagi, pemain berikutnya kena empat.",
          ],
          [
            "shield",
            "Bom di paling atas?",
            "Forklift Oleng dan Pintu Belakang menyelamatkanmu. Rapikan Rak bisa menaruh bom di giliran lawan.",
          ],
          [
            "warn",
            "Selipkan di atas",
            "Kalau pemain berikutnya tak punya gunting. Awas, dia bisa mengoper balik.",
          ],
          [
            "goal",
            "Sasaran empuk",
            "Yang baru memakai gunting. Curi kartu untuk mencari gantinya.",
          ],
        ]}
      />
    ),
  },
];

/** `alert`: meja sedang menunggu pemain, padahal panduan menutupinya */
export const BomGuide = (p: { onClose: () => void; alert?: string }) => (
  <Book
    {...p}
    title="Panduan Kartu Bom"
    color="#9c2f1c"
    className="kb-guide"
    chapters={CHAPTERS}
  />
);
