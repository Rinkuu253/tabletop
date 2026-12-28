// Panduan Truf dan Empat Satu.
import { useState, type ReactNode } from "react";
import {
  Book,
  Box,
  Goal,
  Ic,
  More,
  Quiz,
  Steps,
  Tips,
  type Chapter,
} from "./panduan";
import { play } from "./sound";
import { bidOf, EXACT } from "../../server/src/truf-rules";
import { tally } from "../../server/src/empatsatu-rules";
import type { PCard } from "../../server/src/protocol";
import { Face, name } from "./faces";
import "./kartumeja.css";

const pc = (rank: number, suit: number) =>
  ({ id: `${rank}-${suit}`, rank, suit }) as PCard;
const Row = ({
  cards,
  note,
  best,
}: {
  cards: PCard[];
  note?: (c: PCard) => ReactNode;
  best?: number;
}) => (
  <div className="km-row">
    {cards.map((c, i) => (
      <figure key={c.id} className={best === i ? "best" : ""}>
        <div className="card" role="img" aria-label={name(c)}>
          <Face card={c} />
        </div>
        {note && <figcaption>{note(c)}</figcaption>}
      </figure>
    ))}
  </div>
);

/** Tekan kartu untuk menebak pemenang trik */
function Trick({
  cards,
  win,
  why,
}: {
  cards: PCard[];
  win: number;
  why: string;
}) {
  const [got, setGot] = useState<number | null>(null);
  return (
    <div className="rg-play">
      <div className="km-row">
        {cards.map((c, i) => (
          <figure
            key={c.id}
            className={got !== null && i === win ? "best" : ""}
          >
            <button
              type="button"
              className="card"
              aria-label={name(c)}
              onClick={() => {
                setGot(i);
                play(i === win ? "coin" : "bad");
              }}
            >
              <Face card={c} />
            </button>
          </figure>
        ))}
      </div>
      <p className="rg-say" aria-live="polite">
        {got === null ? (
          "Ketuk kartu yang menurutmu menang."
        ) : (
          <>
            <b>{got === win ? "Betul!" : "Bukan itu."}</b> {why}
          </>
        )}
      </p>
    </div>
  );
}

const TRUF: Chapter[] = [
  {
    id: "dasar",
    name: "Dasar",
    line: "Tebak, lalu buktikan",
    body: (
      <>
        <Goal
          art={<Ic n="goal" />}
          top="Ambil trik"
          big="persis"
          bottom="sebanyak tebakan timmu"
        />
        <Box title="Apa itu trik?" tint="sea">
          <p>
            Tiap orang keluarkan satu kartu. Yang paling kuat ambil keempatnya.
            Itu satu trik, dan satu ronde ada 13.
          </p>
          <Trick
            cards={[pc(9, 2), pc(13, 2), pc(4, 2), pc(6, 2)]}
            win={1}
            why="Semua hati, jadi K paling tinggi. As di atas K, 2 paling rendah."
          />
        </Box>
        <Box title="Satu ronde">
          <Steps
            items={[
              ["people", "Semua menebak", "Bersamaan."],
              ["star", "Tebakan dibuka", "Truf ditentukan."],
              ["cards", "Main 13 trik", "Lalu poin dihitung."],
            ]}
          />
        </Box>
        <p>
          Empat orang, dua tim. <b>Teman setimmu duduk di seberang.</b>
        </p>
      </>
    ),
  },
  {
    id: "tebak",
    name: "Menebak",
    line: "Satu kartu, dua pesan",
    art: <Ic n="chat" />,
    body: (
      <>
        <Box title="Taruh satu kartu" tint="sun">
          <p>
            <b>Angkanya</b> = trik yang kamu kira bisa kamu ambil.{" "}
            <b>Lambangnya</b> = usul truf. Kartunya kembali ke tanganmu.
          </p>
          <Row
            cards={[pc(5, 3), pc(15, 0), pc(14, 2), pc(12, 1)]}
            note={(c) => `Tebak ${bidOf(c)}`}
          />
          <p>As dihitung 1. J, Q, K dihitung 0.</p>
        </Box>
        <Box title="Main atas atau bawah?" tint="leaf">
          <Quiz
            questions={[
              {
                art: <Ic n="bolt" />,
                ask: "Jumlah tebakan berempat: 15.",
                options: [
                  {
                    name: "Main atas",
                    ok: true,
                    why: "Di atas 13 berarti triknya kurang, jadi semua berebut.",
                  },
                  { name: "Main bawah", why: "Itu kalau di bawah 13." },
                ],
              },
              {
                art: <Ic n="shield" />,
                ask: "Jumlahnya cuma 10.",
                options: [
                  { name: "Main atas", why: "Itu kalau di atas 13." },
                  {
                    name: "Main bawah",
                    ok: true,
                    why: "Triknya lebih, jadi semua menghindar.",
                  },
                ],
              },
            ]}
          />
        </Box>
        <More>
          <li>
            Tebakanmu dan temanmu <b>dijumlahkan</b> jadi tebakan tim.
          </li>
          <li>
            Tebakan tertinggi menentukan truf, dan orangnya membuka trik
            pertama. Kalau angkanya sama: sekop, hati, keriting, lalu wajik.
          </li>
          <li>
            Kalau jumlahnya pas 13, penebak tertinggi harus menaikkan atau
            menurunkan tebakannya satu.
          </li>
        </More>
        <p>
          Bingung? Tekan <b>Saran</b>.
        </p>
      </>
    ),
  },
  {
    id: "main",
    name: "Main",
    line: "Ikut lambang, atau potong",
    art: <Ic n="cards" />,
    body: (
      <>
        <Box title="Sekarang ada truf" tint="clove">
          <p>
            Trufnya <b>sekop</b>. Kartu pertama yang keluar As keriting.
          </p>
          <Trick
            cards={[pc(14, 1), pc(9, 1), pc(3, 3), pc(12, 1)]}
            win={2}
            why="3 sekop itu truf, jadi mengalahkan As keriting."
          />
        </Box>
        <Tips
          items={[
            ["yes", "Wajib ikut lambang", "Lambang yang membuka trik."],
            [
              "attack",
              "Lambang habis?",
              "Buang apa saja, atau potong dengan truf.",
            ],
            [
              "lock",
              "Membuka pakai truf",
              "Baru boleh setelah truf pernah keluar, kecuali tanganmu tinggal truf.",
            ],
            [
              "turn",
              "Pemenang lanjut",
              "Pengambil trik membuka trik berikutnya.",
            ],
          ]}
        />
      </>
    ),
  },
  {
    id: "poin",
    name: "Poin",
    line: "Pas itu harga mati",
    body: (
      <>
        <Box title="Coba hitung" tint="sun">
          <Quiz
            questions={[
              {
                art: <Ic n="goal" />,
                ask: "Timmu tebak 7, dapat 7.",
                options: [
                  {
                    name: `+${EXACT + 7}`,
                    ok: true,
                    why: `Pas: ${EXACT} ditambah tebakan tim.`,
                  },
                  { name: "+7", why: `Ada bonus ${EXACT} kalau pas.` },
                ],
              },
              {
                art: <Ic n="warn" />,
                ask: "Tebak 7, dapat 9.",
                options: [
                  { name: "+9", why: "Kelebihan juga dianggap meleset." },
                  {
                    name: "−2",
                    ok: true,
                    why: "Meleset: minus selisihnya, kurang maupun lebih.",
                  },
                ],
              },
            ]}
          />
        </Box>
        <p>
          Setelah semua ronde, poin terbanyak menang. Seri? Tambah satu ronde.
        </p>
        <Box title="Kerja sama tanpa bicara" tint="leaf">
          <Tips
            items={[
              [
                "people",
                "Teman pegang trik",
                "Buang kartu kecil, jangan diambil dari dia.",
              ],
              [
                "trash",
                "Sudah pas?",
                "Buang kartu tinggi saat orang lain menang.",
              ],
              [
                "eye",
                "Ingat kartu tebakan",
                "Sudah terlihat semua, jadi kamu tahu siapa pemegangnya.",
              ],
              ["no", "Timmu mustahil pas?", "Gagalkan tebakan lawan."],
            ]}
          />
        </Box>
      </>
    ),
  },
];
export const TrufGuide = ({ onClose }: { onClose: () => void }) => (
  <Book
    title="Panduan Truf"
    color="#263a5e"
    className="km-guide"
    onClose={onClose}
    chapters={TRUF}
  />
);

const GOOD = [pc(14, 2), pc(13, 2), pc(11, 2), pc(10, 2)],
  MIXED = [pc(13, 3), pc(9, 3), pc(7, 0), pc(15, 1)];
const SAME = [pc(9, 1), pc(8, 1), pc(6, 1), pc(5, 1)];

/** Ganti-ganti kartu keempat, lihat nilai tangannya */
function Swap() {
  const [k, setK] = useState(0),
    options = [pc(10, 2), pc(5, 2), pc(14, 1), pc(13, 0)],
    hand = [...GOOD.slice(0, 3), options[k]];
  return (
    <div className="rg-play">
      <Row cards={hand} best={3} />
      <div className="rg-facts wide">
        <span>
          <b>{tally(hand).value}</b>nilai tanganmu
        </span>
      </div>
      <button
        type="button"
        className="btn"
        onClick={() => {
          setK((k + 1) % options.length);
          play("card");
        }}
      >
        Tukar kartu keempat
      </button>
    </div>
  );
}

const ES: Chapter[] = [
  {
    id: "dasar",
    name: "Dasar",
    line: "Kejar 41",
    body: (
      <>
        <Goal
          art={<Ic n="goal" />}
          top="Kumpulkan satu lambang,"
          big="sampai 41"
          bottom="atau setinggi mungkin"
        />
        <Box title="Tangan sempurna" tint="leaf">
          <Row cards={GOOD} />
          <p>
            As 11, ditambah tiga kartu bernilai 10: pas {tally(GOOD).value}.
          </p>
        </Box>
        <Box title="Satu giliran">
          <Steps
            items={[
              [
                "cards",
                "Ambil satu",
                "Dari tumpukan, atau buangan terakhir pemain sebelum kamu.",
              ],
              [
                "trash",
                "Buang satu",
                "Pemain setelah kamu boleh mengambilnya.",
              ],
            ]}
          />
          <p>
            Kartu yang baru diambil dari buangan tidak boleh langsung dibuang.
          </p>
        </Box>
      </>
    ),
  },
  {
    id: "nilai",
    name: "Nilai",
    line: "Lambang lain itu beban",
    art: <Ic n="coin" />,
    body: (
      <>
        <div className="rg-facts wide">
          <span>
            <b>11</b>As
          </span>
          <span>
            <b>10</b>K, Q, J, 10
          </span>
          <span>
            <b>2-9</b>sesuai angka
          </span>
        </div>
        <Box title="Lihat bedanya" tint="sun">
          <Swap />
        </Box>
        <Box title="Kartu lambang lain mengurangi" tint="clove">
          <Row
            cards={MIXED}
            note={(c) =>
              `${c.suit === 3 ? "+" : "−"}${c.rank === 15 ? 2 : Math.min(10, c.rank)}`
            }
          />
          <p>
            Nilainya {tally(MIXED).value}. Lambang terbaik dipilih otomatis dan
            nilaimu selalu tertulis di layar.
          </p>
        </Box>
      </>
    ),
  },
  {
    id: "selesai",
    name: "Selesai",
    line: "Kapan rondenya habis",
    art: <Ic n="flag" />,
    body: (
      <>
        <Tips
          items={[
            [
              "lock",
              "Ada yang menutup",
              "Di awal giliran, kalau empat kartumu selambang, tombol TUTUP muncul.",
            ],
            ["star", "Ada yang dapat 41", "Rondenya langsung selesai."],
            [
              "cards",
              "Tumpukan habis",
              "Pemain di giliran itu boleh ambil buangan terakhir, atau membuka kartu.",
            ],
          ]}
        />
        <Box tint="clove">
          <p>
            Nilai tertinggi menang, jadi <b>yang menutup bisa saja kalah</b>.
            Nilai sama: yang kartu terkecilnya lebih besar menang.
          </p>
        </Box>
        <More title="Main beberapa ronde">
          <li>
            Nilai tanganmu tiap ronde dijumlahkan, termasuk yang minus. Pemenang
            ronde jalan duluan di ronde berikutnya.
          </li>
        </More>
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Jangan buru-buru tutup",
    body: (
      <>
        <Box title="Selambang belum tentu bagus" tint="sea">
          <Row cards={SAME} />
          <p>Tangan ini cuma {tally(SAME).value}. Tukar yang kecil dulu.</p>
        </Box>
        <Tips
          items={[
            [
              "trash",
              "Buang yang besar",
              "Kartu besar beda lambang paling banyak mengurangi.",
            ],
            [
              "eye",
              "Intai tetangga",
              "Kalau pemain setelahmu mengumpulkan hati, jangan buang hati besar.",
            ],
            [
              "bolt",
              "Tutup cepat",
              "Nilai sedang bisa menang, karena tangan lawan masih campur.",
            ],
          ]}
        />
      </>
    ),
  },
];
export const EmpatSatuGuide = ({ onClose }: { onClose: () => void }) => (
  <Book
    title="Panduan Empat Satu"
    color="#5b2f7a"
    className="km-guide"
    onClose={onClose}
    chapters={ES}
  />
);
