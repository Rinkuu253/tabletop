// Panduan Juragan Pasar, Bohong Dong, dan Kartu Receh. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import {
  BEKAL_KINDS,
  boxOf,
  MAX_PLAY,
  WILDS,
} from "../../server/src/bohong-cards";
import {
  DEAL,
  GOODS,
  GOODS_IDS,
  HAND_MAX,
  LOCK_RENT,
  PASAR,
  PASAR_KINDS,
  PLAYS,
} from "../../server/src/pasar-cards";
import { ANSWERS, PROMPTS, RECEH_HAND } from "../../server/src/receh-cards";
import { BekalFace } from "./bohongart";
import { useState } from "react";
import {
  Book,
  Box,
  Goal,
  Grid,
  Ic,
  More,
  Pick,
  Quiz,
  Steps,
  Story,
  Tips,
} from "./panduan";
import { play } from "./sound";
import { PasarFace, Thing } from "./pasarart";
import "./bohong.css";
import "./pasar.css";
import "./guides.css";

type Props = { onClose: () => void; alert?: string };

/** Tekan barang untuk menambah isi lapak, lihat tagihannya naik */
function Stall() {
  const [g, setG] = useState(GOODS_IDS[0]),
    [n, setN] = useState(1),
    x = GOODS[g],
    full = n === x.rent.length;
  return (
    <div className="rg-play">
      <div className="rg-seg many" role="group" aria-label="Barang">
        {GOODS_IDS.map((id) => (
          <button
            type="button"
            key={id}
            aria-pressed={id === g}
            onClick={() => {
              setG(id);
              setN(1);
            }}
          >
            {GOODS[id].name}
          </button>
        ))}
      </div>
      <ul className="gd-goods">
        <li>
          <i style={{ background: x.c }}>
            <Thing g={g} />
          </i>
          <b>
            {n} dari {x.rent.length}
          </b>
          <span>
            {x.rent.map((r, i) => (
              <u
                key={i}
                className={i === n - 1 ? "full" : ""}
                style={i === n - 1 ? { background: x.c } : undefined}
              >
                {r}
              </u>
            ))}
          </span>
        </li>
      </ul>
      <p className="rg-say" aria-live="polite">
        {full ? (
          <>
            <b>Lapak lengkap!</b> Tagihannya {x.rent[n - 1]}.
          </>
        ) : (
          <>
            Tagihannya sekarang <b>{x.rent[n - 1]}</b>.
          </>
        )}
      </p>
      <button
        type="button"
        className="btn"
        onClick={() => {
          setN(full ? 1 : n + 1);
          play(full ? "card" : "coin");
        }}
      >
        {full ? "Ulangi" : "Gelar satu lagi"}
      </button>
    </div>
  );
}

export const PasarGuide = (p: Props) => (
  <Book
    {...p}
    title="Panduan Juragan Pasar"
    color="#1f6e3b"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Lengkapi lapakmu",
        body: (
          <>
            <Goal
              art={<Ic n="trophy" />}
              top="Yang duluan punya"
              big="3 lapak lengkap"
              bottom="menang di gilirannya (2 lapak di permainan singkat)"
            />
            <Box title="Satu giliran">
              <Steps
                items={[
                  [
                    "cards",
                    "Ambil 2 kartu",
                    "Otomatis. Tanganmu kosong? Ambil 5.",
                  ],
                  [
                    "star",
                    `Mainkan sampai ${PLAYS}`,
                    "Jadi barang, jadi uang, atau pakai aksinya.",
                  ],
                  [
                    "yes",
                    "Selesai",
                    `Lebih dari ${HAND_MAX} kartu? Buang sisanya.`,
                  ],
                ]}
              />
            </Box>
            <Box title="Satu kartu, mau jadi apa?" tint="sun">
              <Pick
                label="Cara memakai kartu"
                items={[
                  {
                    name: "Barang",
                    art: (
                      <div className="gd-row">
                        <PasarFace kind="kopi-akik" />
                      </div>
                    ),
                    say: "Digelar di lapak, di depan semua orang.",
                  },
                  {
                    name: "Uang",
                    art: <Ic n="coin" />,
                    say: "Disimpan di laci untuk membayar tagihan. Semua kartu aksi bisa jadi uang, senilai angka di pojoknya.",
                  },
                  {
                    name: "Aksi",
                    art: (
                      <div className="gd-row">
                        <PasarFace kind="ogah" />
                      </div>
                    ),
                    say: "Dipakai aksinya: menagih, mencomot, menukar, atau menolak.",
                  },
                ]}
              />
            </Box>
            <p>
              Semua orang mulai dengan {DEAL} kartu. Isi tangan rahasia, lapak
              dan laci terlihat semua.
            </p>
          </>
        ),
      },
      {
        id: "lapak",
        name: "Lapak",
        line: "Makin penuh, makin mahal",
        art: <Ic n="grid" />,
        body: (
          <>
            <Box title="Coba gelar" tint="leaf">
              <Stall />
            </Box>
            <Box title="Titipan" tint="sea">
              <div className="gd-row">
                <PasarFace kind="kopi-akik" />
                <PasarFace kind="serba" />
              </div>
              <p>
                Boleh dianggap salah satu barang yang tertulis. Di giliranmu,
                ketuk lapaknya untuk memindahkannya. Tidak memakan jatah main.
              </p>
            </Box>
          </>
        ),
      },
      {
        id: "bayar",
        name: "Bayar",
        line: "Ditagih? Tenang",
        art: <Ic n="coin" />,
        body: (
          <>
            <Box title="Berapa yang hilang?" tint="sun">
              <Quiz
                questions={[
                  {
                    art: <Ic n="coin" />,
                    ask: "Ditagih 3, di lacimu cuma ada selembar 5.",
                    options: [
                      {
                        name: "Bayar 3",
                        why: "Tidak ada kembalian di pasar ini.",
                      },
                      {
                        name: "Hilang 5",
                        ok: true,
                        why: "Tidak ada kembalian. Makanya uang receh berharga.",
                      },
                    ],
                  },
                  {
                    art: <Ic n="warn" />,
                    ask: "Ditagih 8, punyamu cuma 4.",
                    options: [
                      {
                        name: "Lunas dengan 4",
                        ok: true,
                        why: "Serahkan semua yang ada, sisanya dianggap lunas.",
                      },
                      {
                        name: "Utang 4",
                        why: "Tidak ada utang. Sisanya hangus.",
                      },
                    ],
                  },
                ]}
              />
            </Box>
            <Tips
              items={[
                [
                  "coin",
                  "Bayar dari laci atau lapak",
                  "Bukan dari kartu di tangan.",
                ],
                [
                  "swap",
                  "Bayar pakai barang",
                  "Barangnya pindah ke lapak penagih. Kalau sudah penuh, masuk lacinya.",
                ],
              ]}
            />
            <Box title="Ogah!" tint="clove">
              <div className="gd-row">
                <PasarFace kind="ogah" />
              </div>
              <Story
                steps={[
                  {
                    art: <Ic n="attack" />,
                    say: "Lawan menagih kamu.",
                    tap: "Keluarkan Ogah",
                  },
                  {
                    art: <Ic n="shield" />,
                    say: "Tagihannya batal.",
                    tap: "Lawan balas Ogah",
                    sound: "build",
                  },
                  {
                    art: <Ic n="attack" />,
                    say: "Tagihannya hidup lagi. Kamu boleh membalas lagi.",
                    sound: "bad",
                  },
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "kartu",
        name: "Aksi",
        line: "Kartu buat ngerjain",
        body: (
          <Grid
            wide
            items={PASAR_KINDS.filter((k) => PASAR[k].act).map((k) => ({
              art: (
                <span className="gd-row">
                  <PasarFace kind={k} />
                </span>
              ),
              name: PASAR[k].name,
              about: PASAR[k].about,
            }))}
          />
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Jadi juragan licik",
        body: (
          <Tips
            items={[
              [
                "coin",
                "Simpan receh",
                "Tanpa uang, barang di lapakmu yang melayang.",
              ],
              [
                "lock",
                "Gembok lapak lengkap",
                `Lapak lengkap cuma bisa diborong. Gembok membuatnya aman, tagihannya naik ${LOCK_RENT}.`,
              ],
              [
                "bolt",
                "Kombo",
                "Pasar Ramai lalu Tagih Keliling di giliran yang sama menagih semua orang dua kali lipat.",
              ],
              [
                "shield",
                "Simpan satu Ogah",
                "Untuk saat kamu hampir menang. Saat itu semua mengincarmu.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

export const BohongGuide = (p: Props) => (
  <Book
    {...p}
    title="Panduan Bohong Dong"
    color="#8a2f6b"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Jujur boleh, bohong boleh",
        body: (
          <>
            <Goal
              art={<Ic n="hide" />}
              top="Menang kalau"
              big="kartumu habis"
              bottom="duluan"
            />
            <Box title="Coba intip satu kiriman" tint="sun">
              <Story
                steps={[
                  {
                    art: (
                      <div className="gd-row">
                        <BekalFace kind={BEKAL_KINDS[0]} />
                      </div>
                    ),
                    say: "Kotaknya kosong. Kamu bebas memilih mau mengaku apa.",
                    tap: "Kirim 2 kartu",
                  },
                  {
                    art: <Ic n="hide" />,
                    say: (
                      <>
                        Dua kartu masuk tertutup. Kamu bilang: <b>"2 Tempe!"</b>
                      </>
                    ),
                    tap: "Lawan tekan Bohong!",
                  },
                  {
                    art: (
                      <div className="gd-row">
                        <BekalFace kind={BEKAL_KINDS[0]} />
                        <BekalFace kind={BEKAL_KINDS[1]} />
                      </div>
                    ),
                    say: (
                      <>
                        <b>Ketahuan!</b> Satu saja yang beda, seisi kotak kamu
                        angkut.
                      </>
                    ),
                    sound: "bad",
                  },
                ]}
              />
            </Box>
            <Box title="Satu giliran">
              <Steps
                items={[
                  ["cards", `Masukkan 1 sampai ${MAX_PLAY} kartu`, "Tertutup."],
                  [
                    "chat",
                    "Mengaku",
                    "Selama kotaknya belum kosong, semua harus mengaku barang yang sama.",
                  ],
                  ["no", "Atau Lewat", "Tidak mau ambil risiko."],
                ]}
              />
            </Box>
            <More>
              <li>
                Kalau semua yang lain lewat, isi kotaknya disingkirkan dan
                pengirim terakhir memulai lagi dengan pengakuan baru.
              </li>
            </More>
          </>
        ),
      },
      {
        id: "tuduh",
        name: "Menuduh",
        line: "Berani tuduh?",
        art: <Ic n="eye" />,
        body: (
          <>
            <Box title="Siapa yang angkut kotaknya?" tint="clove">
              <Quiz
                questions={[
                  {
                    art: <Ic n="eye" />,
                    ask: "Kamu tuduh, ternyata semua kartunya benar.",
                    options: [
                      { name: "Pengirimnya", why: "Dia jujur, jadi aman." },
                      {
                        name: "Kamu",
                        ok: true,
                        why: "Salah tuduh berarti kamu yang mengangkut seisi kotak.",
                      },
                    ],
                  },
                  {
                    art: <Ic n="hide" />,
                    ask: "Dari 3 kartu, cuma satu yang bukan pengakuannya.",
                    options: [
                      {
                        name: "Pengirimnya",
                        ok: true,
                        why: "Satu saja sudah cukup untuk disebut bohong.",
                      },
                      { name: "Kamu", why: "Tuduhanmu kena." },
                    ],
                  },
                ]}
              />
            </Box>
            <Tips
              items={[
                [
                  "clock",
                  "Ada beberapa detik",
                  "Siapa pun boleh tekan Bohong!, yang paling cepat jadi penuduhnya.",
                ],
                [
                  "yes",
                  "Semua percaya?",
                  "Langsung lanjut, tidak perlu menunggu waktunya habis.",
                ],
                [
                  "warn",
                  "Kiriman terakhir",
                  "Tetap bisa dituduh. Kartumu baru habis kalau kirimannya lolos.",
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "kartu",
        name: "Isi dek",
        line: "Isi bekalnya",
        body: (
          <>
            <div className="gd-row">
              {BEKAL_KINDS.map((k) => (
                <BekalFace key={k} kind={k} />
              ))}
            </div>
            <Facts4 />
            <Box title="Nasi Campur" tint="leaf">
              <div className="gd-row">
                <BekalFace kind="campur" />
              </div>
              <p>
                Ada {WILDS} lembar. Isinya macam-macam, jadi{" "}
                <b>selalu dianggap jujur</b>.
              </p>
            </Box>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Tipu-tipu halus",
        body: (
          <Tips
            items={[
              [
                "eye",
                "Hitung",
                "Kamu pegang 3 Telur, lawan mengaku 4 Telur? Hampir pasti bohong.",
              ],
              ["hide", "Selipkan satu", "Kiriman kecil jarang dituduh."],
              [
                "warn",
                "Kotak penuh",
                "Makin penuh, makin mahal kalau salah tuduh.",
              ],
              [
                "star",
                "Kartu terakhir",
                "Paling sering dituduh, jadi usahakan yang itu jujur.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);
const Facts4 = () => (
  <Box>
    <p>
      Main berempat memakai <b>{boxOf(4, "normal").kinds} jenis</b> makanan,
      masing-masing {boxOf(4, "normal").copies} lembar. Main berenam{" "}
      {boxOf(6, "normal").copies} lembar.
    </p>
  </Box>
);

const JOKES = [
  "bebek yang antre lebih rapi dari manusia",
  "tukang parkir yang muncul dari dimensi lain",
  "mantan yang jualan cilok",
];
function Flyer() {
  const [k, setK] = useState<number | null>(null);
  return (
    <div className="rg-play">
      <p className="gd-flyer">
        Maaf telat, tadi di jalan ada{" "}
        <mark>{k === null ? "______" : JOKES[k]}</mark>.
      </p>
      <div className="rg-answers">
        {JOKES.map((j, i) => (
          <button
            type="button"
            key={j}
            aria-pressed={i === k}
            onClick={() => {
              setK(i);
              play("card");
            }}
          >
            {j}
          </button>
        ))}
      </div>
    </div>
  );
}

export const RecehGuide = (p: Props) => (
  <Book
    {...p}
    title="Panduan Kartu Receh"
    color="#a5481a"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Paling konyol menang",
        body: (
          <>
            <Box title="Coba isi" tint="sun">
              <Flyer />
            </Box>
            <Box title="Satu ronde">
              <Steps
                items={[
                  [
                    "people",
                    "Satu orang jadi juri",
                    "Bergantian tiap ronde, dan tidak ikut mengirim.",
                  ],
                  [
                    "cards",
                    "Yang lain kirim kartu",
                    "Dua tempat kosong butuh dua kartu, sesuai urutan.",
                  ],
                  ["hide", "Muncul tanpa nama", "Jawabannya diacak."],
                  ["trophy", "Juri memilih satu", "Pengirimnya dapat 1 poin."],
                ]}
              />
            </Box>
            <p>Yang duluan sampai target poin menang.</p>
          </>
        ),
      },
      {
        id: "lain",
        name: "Lainnya",
        line: "Yang perlu tahu",
        art: <Ic n="book" />,
        body: (
          <Tips
            items={[
              [
                "cards",
                `Selalu ${RECEH_HAND} kartu`,
                "Yang terpakai langsung diganti.",
              ],
              [
                "turn",
                "Garing semua?",
                "Ganti kartu menukar semuanya, sekali sepanjang permainan.",
              ],
              [
                "heart",
                "Muka ketawa",
                "Ketuk di jawaban orang lain. Tidak menambah poin, tapi yang paling lucu disebut di hasil.",
              ],
              [
                "hide",
                "Rahasia",
                "Juri tidak melihat nama sebelum memilih, dan yang tidak terpilih tetap tanpa nama.",
              ],
              [
                "star",
                "Banyak isinya",
                `${PROMPTS.length} kalimat dan ${ANSWERS.length} jawaban.`,
              ],
            ]}
          />
        ),
      },
    ]}
  />
);
