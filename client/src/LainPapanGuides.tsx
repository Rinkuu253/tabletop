// Panduan Ludo, Tuan Tanah, Ular Tangga, Congklak, XOX, Billiard, Mini Soccer, dan Gundu.
import { useState, type ReactNode } from "react";
import { GOAL, FORMS, L, readMode, W } from "../../server/src/pitch";
import {
  DRY,
  LANDMARK,
  OPEN_TAKE,
  rentOf,
  THEMES,
  type ThemeId,
} from "../../server/src/juragan-data";
import { MAGIC, readPool } from "../../server/src/pool-modes";
import type { MagicId } from "../../server/src/protocol";
import { GIFTS, HOLD, ISENG, START } from "../../server/src/ular-kartu";
import { Die } from "./Die";
import { MagicPic } from "./PoolBar";
import {
  Book,
  Box,
  Goal,
  Grid,
  Ic,
  More,
  Pick,
  Quiz,
  Slide,
  Steps,
  Story,
  Tips,
} from "./panduan";
import { play } from "./sound";
import type { GuideProps } from "./LainKartuGuides";
import { IsengPic } from "./ularkartu";

const INK = "#1b1512";
const Dot = ({
  x,
  y,
  c,
  r = 9,
}: {
  x: number;
  y: number;
  c: string;
  r?: number;
}) => <circle cx={x} cy={y} r={r} fill={c} stroke={INK} strokeWidth="2" />;

// ---------- Ludo ----------

/** Potongan jalur 7 petak; pion = [petak, warna] */
const Track = ({
  pawns,
  stars = [],
  label,
}: {
  pawns: [number, string][];
  stars?: number[];
  label: string;
}) => (
  <svg
    className="g-pic ln-pic"
    viewBox="0 0 210 30"
    role="img"
    aria-label={label}
  >
    {Array.from({ length: 7 }, (_, i) => (
      <g key={i}>
        <rect
          x={i * 30 + 1}
          y="1"
          width="28"
          height="28"
          rx="5"
          fill="#fffdf7"
          stroke={INK}
          strokeWidth="1.500"
        />
        {stars.includes(i) && (
          <path
            d={`M${i * 30 + 15} 6l3 6 6 1-4.500 4 1 6-5.500-3-5.500 3 1-6-4.500-4 6-1z`}
            fill="#ffd34d"
          />
        )}
      </g>
    ))}
    {pawns.map(([i, c], k) => (
      <Dot key={k} x={i * 30 + 15} y={15} c={c} />
    ))}
  </svg>
);
const RED = "#d9412f",
  BLUE = "#2f6fd0";

export const LudoGuide = ({ mode, ...p }: GuideProps) => {
  const pawns = mode === "normal" ? 4 : 2;
  return (
    <Book
      {...p}
      title="Panduan Ludo"
      color="#1d5fae"
      chapters={[
        {
          id: "dasar",
          name: "Dasar",
          line: "Antar pionmu pulang",
          body: (
            <>
              <Goal
                art={<Ic n="flag" />}
                top="Bawa sampai rumah"
                big={`${pawns} pion`}
                bottom="duluan"
              />
              <Box title="Satu giliran" tint="sea">
                <Steps
                  items={[
                    ["dice", "Lempar dadu", "Ketuk tombolnya."],
                    [
                      "move",
                      "Pilih pion",
                      "Kalau pilihannya cuma satu, jalan sendiri.",
                    ],
                    [
                      "gift",
                      "Jalan lagi",
                      "Kalau dapat 6, memakan lawan, atau satu pion sampai.",
                    ],
                  ]}
                />
              </Box>
              <p>
                Satu pionmu sudah keluar sejak awal. Yang lain perlu{" "}
                <b>angka 6</b> untuk keluar kandang.
              </p>
            </>
          ),
        },
        {
          id: "makan",
          name: "Makan",
          line: "Injak, lalu pulangkan",
          art: <Ic n="attack" />,
          body: (
            <>
              <Box title="Coba lihat" tint="sun">
                <Story
                  steps={[
                    {
                      art: (
                        <>
                          <Die n={3} rolling={false} />
                          <Track
                            label="Pion merah tiga petak di belakang pion biru"
                            pawns={[
                              [1, RED],
                              [4, BLUE],
                            ]}
                          />
                        </>
                      ),
                      say: "Kamu merah. Dadunya 3.",
                      tap: "Jalan",
                    },
                    {
                      art: (
                        <Track
                          label="Pion merah berdiri di petak pion biru tadi"
                          pawns={[[4, RED]]}
                        />
                      ),
                      say: "Pion biru dipulangkan ke kandang, dan kamu jalan lagi.",
                      sound: "bad",
                    },
                  ]}
                />
              </Box>
              <Box title="Petak bintang aman" tint="leaf">
                <Track
                  label="Dua pion berbeda warna di satu petak bintang"
                  stars={[3]}
                  pawns={[
                    [3, RED],
                    [3, BLUE],
                  ]}
                />
                <p>Di bintang dan petak keluar, pion tidak bisa dimakan.</p>
              </Box>
            </>
          ),
        },
        {
          id: "aturan",
          name: "Aturan",
          line: "Yang perlu tahu",
          body: (
            <Tips
              items={[
                ["dice", "Enam tiga kali", "Giliranmu hangus."],
                [
                  "goal",
                  "Harus pas",
                  "Masuk rumah perlu angka yang tidak kelebihan.",
                ],
                ["clock", "Waktu habis", "Dadu dilempar dan pion dipilihkan."],
                [
                  "people",
                  "2 sampai 4 pemain",
                  mode === "normal"
                    ? "Mode normal, 4 pion tiap orang."
                    : "Mode cepat, 2 pion tiap orang.",
                ],
              ]}
            />
          ),
        },
        {
          id: "tips",
          name: "Tips",
          line: "Jangan jadi sasaran",
          body: (
            <Tips
              items={[
                [
                  "eye",
                  "Lihat belakangmu",
                  "Lawan sejauh 1 sampai 6 petak bisa memakanmu.",
                ],
                ["shield", "Parkir di bintang", "Tunggu sampai lawan lewat."],
                ["attack", "Makan kalau bisa", "Dapat jalan lagi."],
                [
                  "people",
                  "Jangan satu pion saja",
                  "Punya cadangan di luar memberi lebih banyak pilihan.",
                ],
              ]}
            />
          ),
        },
      ]}
    />
  );
};

// ---------- Tuan Tanah ----------

export const MonopolyGuide = ({ mode, ...p }: GuideProps) => {
  const [themeId, length = "30"] = mode.split("-"),
    t = THEMES[themeId as ThemeId] ?? THEMES.normal,
    price = 200;
  const end =
    length === "x"
      ? "Sampai tinggal satu pemain"
      : `Setelah ${length} putaran, yang paling kaya menang`;
  return (
    <Book
      {...p}
      title="Panduan Tuan Tanah"
      color="#14663f"
      chapters={[
        {
          id: "dasar",
          name: "Dasar",
          line: "Jadi paling kaya",
          body: (
            <>
              <Goal
                art={<Ic n="trophy" />}
                top="Beli, bangun, tagih"
                big="paling kaya"
                bottom={
                  length === "x"
                    ? "atau satu-satunya yang tersisa"
                    : `setelah ${length} putaran`
                }
              />
              <Box title="Satu giliran" tint="sea">
                <Steps
                  items={[
                    [
                      "dice",
                      "Lempar dua dadu",
                      "Angka kembar jalan lagi. Tiga kali kembar, masuk penjara.",
                    ],
                    [
                      "coin",
                      "Urus petaknya",
                      "Beli, bayar sewa, atau ambil kartu.",
                    ],
                    ["turn", "Lewat Start", `Dapat gaji ${t.salary}.`],
                  ]}
                />
              </Box>
              <p>
                Modal {t.start} {t.unit}. {end}.
              </p>
            </>
          ),
        },
        {
          id: "bangun",
          name: "Bangun",
          line: "Sewa naik tiap tingkat",
          art: <Ic n="grid" />,
          body: (
            <>
              <Box title={`Petak seharga ${price}`} tint="leaf">
                <Slide
                  label={(n) => (
                    <>
                      <b>
                        {n === 0
                          ? "Lahan kosong"
                          : n === LANDMARK
                            ? t.landmark
                            : `${n} ${t.house}`}
                      </b>
                    </>
                  )}
                  min={0}
                  max={LANDMARK}
                  start={1}
                >
                  {(n) => (
                    <p className="rg-say">
                      Sewanya <b>{rentOf(price, n, false)}</b>. Kalau satu warna
                      lengkap: <b>{rentOf(price, n, true)}</b>.
                    </p>
                  )}
                </Slide>
              </Box>
              <Tips
                items={[
                  [
                    "coin",
                    "Beli dulu",
                    "Lahan kosong yang kamu injak boleh dibeli.",
                  ],
                  [
                    "clock",
                    "Satu tingkat per giliran",
                    "Saat berhenti di petakmu sendiri atau pas di Start. Yang baru dibeli belum boleh.",
                  ],
                  [
                    "swap",
                    "Tukar petak",
                    "Tawar ke lawan untuk melengkapi warna.",
                  ],
                ]}
              />
            </>
          ),
        },
        {
          id: "sewa",
          name: "Sewa",
          line: "Kena tagih",
          art: <Ic n="coin" />,
          body: (
            <>
              <Box title="Ambil alih" tint="sun">
                <p>
                  Setelah bayar sewa, petak lawan sampai {OPEN_TAKE} {t.house}{" "}
                  boleh kamu beli paksa seharga <b>1,5× sewanya</b>.
                </p>
              </Box>
              <Box title="Uang kurang?" tint="clove">
                <Tips
                  items={[
                    ["trash", "Jual petakmu", "Laku 0,8× sewanya."],
                    [
                      "gift",
                      "Pinjaman",
                      "Sekali seumur permainan, tagihannya dianggap lunas.",
                    ],
                    ["no", "Masih kurang", "Bangkrut."],
                  ]}
                />
              </Box>
              <More>
                <li>
                  Di penjara: lempar angka kembar untuk bebas, atau tunggu{" "}
                  {t.term} giliran.
                </li>
                <li>
                  Uang pajak dan denda masuk kas, diambil yang berhenti di
                  Parkir Gratis.
                </li>
                {length === "x" && (
                  <li>
                    Mulai putaran {DRY} gaji berhenti dan sewa terus naik.
                  </li>
                )}
              </More>
            </>
          ),
        },
        {
          id: "kartu",
          name: "Kartu",
          line: "Senjata rahasia",
          body: (
            <>
              <p>
                Petak <b>{t.chance}</b> memberi kejadian, atau kartu aksi yang
                disimpan. Cuma boleh pegang satu, dan isinya rahasia.
              </p>
              <Box title="Contohnya" tint="sea">
                <Tips
                  items={[
                    ["shield", "Tolak!", "Batalkan serangan ke kamu."],
                    ["gift", "Bebas Sewa", "Lewat tanpa bayar sekali."],
                    ["attack", "Gusur", "Robohkan satu rumah lawan."],
                  ]}
                />
              </Box>
              <p>
                Daftar semua kartu ada di lobby, atau lewat kartu di tanganmu.
              </p>
            </>
          ),
        },
        {
          id: "tema",
          name: "Tema",
          line: t.name,
          art: <Ic n="map" />,
          body: (
            <>
              <Box tint="sun">
                <p>{t.about}</p>
              </Box>
              <p>
                Tiap beberapa putaran ada kabar papan yang mengenai semua orang.
              </p>
            </>
          ),
        },
      ]}
    />
  );
};

// ---------- Ular Tangga ----------

export const UlarGuide = ({ mode, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Ular Tangga"
    color="#2f7a3a"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Balapan ke 100",
        body: (
          <>
            <Goal
              art={<Ic n="flag" />}
              top="Duluan sampai"
              big="petak 100"
              bottom="persis"
            />
            <Box title="Coba jalan" tint="leaf">
              <Story
                steps={[
                  {
                    art: <Die n={4} rolling={false} />,
                    say: "Lempar dadu, pionmu maju sendiri.",
                    tap: "Kena tangga",
                  },
                  {
                    art: <Ic n="yes" />,
                    say: "Berhenti di kaki tangga: naik.",
                    tap: "Kena ular",
                    sound: "coin",
                  },
                  {
                    art: <Ic n="warn" />,
                    say: "Berhenti di kepala ular: turun ke ekornya.",
                    sound: "bad",
                  },
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "aturan",
        name: "Aturan",
        line: "Yang perlu tahu",
        body: (
          <Tips
            items={[
              [
                "dice",
                "Dapat 6",
                "Lempar lagi. Paling banyak tiga lemparan berturut-turut.",
              ],
              ["turn", "Kelebihan", "Lewat dari 100, pionmu memantul mundur."],
              ["map", "Papan baru", "Letak ular dan tangga diacak tiap ronde."],
              [
                "people",
                "2 sampai 6 pemain",
                "Murni untung-untungan, kecuali kartu iseng menyala.",
              ],
            ]}
          />
        ),
      },
      ...(mode === "kartu"
        ? [
            {
              id: "kartu",
              name: "Iseng",
              line: "Kartu buat ngisengin",
              body: (
                <>
                  <p>
                    Tiap orang mulai dengan {START} kartu, paling banyak pegang{" "}
                    {HOLD}. Mainkan satu sebelum melempar. Ada {GIFTS} petak
                    kado yang memberi kartu baru.
                  </p>
                  <Grid
                    wide
                    items={Object.values(ISENG).map((c) => ({
                      art: <IsengPic id={c.id} />,
                      name: c.name,
                      about: c.about,
                    }))}
                  />
                </>
              ),
            },
          ]
        : []),
    ]}
  />
);

// ---------- Congklak ----------

/** Satu baris lubang dan lumbung; angka = isi biji */
const Holes = ({
  holes,
  store,
  lit = -1,
  label,
}: {
  holes: number[];
  store: number;
  lit?: number;
  label: string;
}) => (
  <svg
    className="g-pic ln-pic"
    viewBox="0 0 210 40"
    role="img"
    aria-label={label}
  >
    <rect width="210" height="40" rx="20" fill="#8a5a2b" />
    {holes.map((n, i) => (
      <g key={i}>
        <circle
          cx={18 + i * 34}
          cy="20"
          r="14"
          fill={i === lit ? "#ffd34d" : "#5d3a18"}
        />
        <text
          x={18 + i * 34}
          y="25"
          textAnchor="middle"
          fontSize="14"
          fontWeight="800"
          fill={i === lit ? INK : "#fff"}
        >
          {n}
        </text>
      </g>
    ))}
    <rect x="170" y="4" width="34" height="32" rx="14" fill="#5d3a18" />
    <text
      x="187"
      y="26"
      textAnchor="middle"
      fontSize="16"
      fontWeight="800"
      fill="#fff"
    >
      {store}
    </text>
  </svg>
);

export const CongklakGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Congklak"
    color="#6b3f1d"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Penuhi lumbungmu",
        body: (
          <>
            <Goal
              art={<Ic n="coin" />}
              top="Kumpulkan lebih dari"
              big="49 biji"
              bottom="di lumbungmu"
            />
            <Box title="Menabur" tint="sun">
              <Story
                steps={[
                  {
                    art: (
                      <Holes
                        label="Lubang pertama berisi 3 biji"
                        holes={[3, 2, 1, 4, 0]}
                        store={0}
                        lit={0}
                      />
                    ),
                    say: "Pilih satu lubang di barisanmu.",
                    tap: "Tabur",
                  },
                  {
                    art: (
                      <Holes
                        label="Isinya dibagi satu-satu ke lubang berikutnya"
                        holes={[0, 3, 2, 5, 0]}
                        store={0}
                        lit={3}
                      />
                    ),
                    say: "Bijinya dibagi satu per lubang. Yang terakhir jatuh di lubang berisi: ambil semua, lanjut menabur.",
                    sound: "step",
                  },
                ]}
              />
            </Box>
            <p>Lumbungmu ikut diisi, lumbung lawan dilewati.</p>
          </>
        ),
      },
      {
        id: "berhenti",
        name: "Berhenti",
        line: "Biji terakhir jatuh di mana?",
        art: <Ic n="goal" />,
        body: (
          <>
            <Box tint="sea">
              <Pick
                label="Tempat biji terakhir"
                items={[
                  {
                    name: "Lumbungmu",
                    art: (
                      <Holes
                        label="Biji terakhir masuk lumbung"
                        holes={[2, 0, 5, 1, 3]}
                        store={8}
                      />
                    ),
                    say: (
                      <>
                        <b>Jalan lagi.</b> Paling banyak dua tambahan per
                        giliran.
                      </>
                    ),
                  },
                  {
                    name: "Kosongmu",
                    art: (
                      <Holes
                        label="Biji terakhir di lubang kosong milikmu"
                        holes={[0, 0, 1, 4, 3]}
                        store={8}
                        lit={2}
                      />
                    ),
                    say: (
                      <>
                        <b>Nembak.</b> Biji itu dan isi lubang seberangnya masuk
                        lumbungmu.
                      </>
                    ),
                  },
                  {
                    name: "Kosong lawan",
                    art: <Ic n="turn" />,
                    say: "Giliranmu selesai.",
                  },
                ]}
              />
            </Box>
            <More>
              <li>Langkah pembuka kedua pemain tidak dapat jalan tambahan.</li>
              <li>
                Kalau yang mau jalan tidak punya biji, sisa biji jadi milik
                pemilik barisannya, dan yang lumbungnya lebih banyak menang.
              </li>
            </More>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Hitung dulu",
        body: (
          <Tips
            items={[
              [
                "goal",
                "Cari yang pas",
                "Lubang yang bijinya berakhir di lumbung memberi jalan lagi.",
              ],
              ["attack", "Incar tembakan", "Terutama kalau seberangnya penuh."],
              [
                "shield",
                "Jaga seberang",
                "Lubang penuhmu yang berhadapan dengan lubang kosong lawan rawan.",
              ],
              [
                "eye",
                "Lihat balasan",
                "Pikirkan apa yang lawan dapat setelah langkahmu.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

// ---------- XOX ----------

const Xo = ({
  cells,
  n = 3,
  fade = -1,
  label,
}: {
  cells: string;
  n?: number;
  fade?: number;
  label: string;
}) => (
  <svg
    className="g-pic ln-board"
    viewBox={`0 0 ${n * 30} ${Math.ceil(cells.length / n) * 30}`}
    style={{ maxWidth: n * 40 }}
    role="img"
    aria-label={label}
  >
    {[...cells].map((c, i) => (
      <g
        key={i}
        transform={`translate(${(i % n) * 30} ${Math.floor(i / n) * 30})`}
        opacity={i === fade ? 0.3 : 1}
      >
        <rect
          x="1"
          y="1"
          width="28"
          height="28"
          rx="5"
          fill="#fffdf7"
          stroke={INK}
        />
        {c === "x" && (
          <path
            d="M8 8l14 14M22 8L8 22"
            stroke={RED}
            strokeWidth="4.500"
            strokeLinecap="round"
          />
        )}
        {c === "o" && (
          <circle
            cx="15"
            cy="15"
            r="7.500"
            fill="none"
            stroke={BLUE}
            strokeWidth="4.500"
          />
        )}
      </g>
    ))}
  </svg>
);

export const XoxGuide = ({ mode, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan XOX"
    color="#3730a3"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Sejajarkan tandamu",
        body: (
          <>
            <Goal
              art={<Ic n="grid" />}
              top="Buat garis lurus atau serong"
              big={mode === "luas" ? "5 berjajar" : "3 berjajar"}
              bottom={
                mode === "luas" ? "sekali saja cukup" : "duluan 3 poin menang"
              }
            />
            <Box title="Di mana harus menaruh X?" tint="sun">
              <Quiz
                questions={[
                  {
                    art: (
                      <Xo
                        cells="xx.oo...."
                        label="Dua X di baris atas, dua O di baris tengah"
                      />
                    ),
                    ask: "Giliran X.",
                    options: [
                      {
                        name: "Kanan atas",
                        ok: true,
                        why: "Langsung tiga berjajar.",
                      },
                      {
                        name: "Kanan tengah",
                        why: "Itu cuma menahan, padahal kamu bisa menang.",
                      },
                    ],
                  },
                  {
                    art: (
                      <Xo cells="x..oo...x" label="O mengancam baris tengah" />
                    ),
                    ask: "Giliran X.",
                    options: [
                      {
                        name: "Kanan tengah",
                        ok: true,
                        why: "Kalau tidak ditutup, O menang.",
                      },
                      {
                        name: "Atas tengah",
                        why: "O akan melengkapi baris tengah.",
                      },
                    ],
                  },
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "mode",
        name: "Mode",
        line:
          mode === "hilang"
            ? "Meja ini: tanda hilang"
            : mode === "luas"
              ? "Meja ini: papan luas"
              : "Meja ini: klasik",
        art: <Ic n="book" />,
        body: (
          <Box tint="sea">
            <Pick
              label="Mode"
              start={mode === "hilang" ? 1 : mode === "luas" ? 2 : 0}
              items={[
                {
                  name: "Klasik",
                  art: (
                    <Xo cells="xoxxoooxx" label="Papan penuh tanpa pemenang" />
                  ),
                  say: "Papan penuh diulang tanpa poin. Paling banyak 9 papan, lalu poin terbanyak menang.",
                },
                {
                  name: "Hilang",
                  art: (
                    <Xo
                      cells="x.o.x.o.x"
                      fade={0}
                      label="Tanda paling lama memudar"
                    />
                  ),
                  say: "Tiap orang cuma punya 3 tanda. Menaruh yang keempat menghapus yang paling lama, yang tampak pudar.",
                },
                {
                  name: "Luas",
                  art: (
                    <Xo
                      n={5}
                      cells=".....o....xxxxx.o.o......"
                      label="Lima X berjajar"
                    />
                  ),
                  say: "Papannya tumbuh terus. Butuh lima berjajar.",
                },
              ]}
            />
          </Box>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Ancam dua sekaligus",
        body: (
          <Tips
            items={[
              ["goal", "Rebut tengah", "Tengah ikut di garis paling banyak."],
              [
                "attack",
                "Jebakan ganda",
                "Dua ancaman sekaligus tidak bisa ditutup dua-duanya.",
              ],
              ["shield", "Tutup dulu", "Lihat garis lawan sebelum menyerang."],
              [
                "clock",
                "Ingat yang hilang",
                "Di mode Hilang, tanda lamamu akan pergi.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

// ---------- Billiard ----------

export const PoolGuide = ({ mode, ...p }: GuideProps) => {
  const { nine, magic, bestOf } = readPool(mode);
  return (
    <Book
      {...p}
      title="Panduan Billiard"
      color="#0b5d6b"
      chapters={[
        {
          id: "dasar",
          name: "Dasar",
          line: nine ? "Meja ini: 9-Ball" : "Meja ini: 8-Ball",
          body: (
            <>
              {nine ? (
                <>
                  <Goal
                    art={<Ic n="goal" />}
                    top="Masukkan"
                    big="bola 9"
                    bottom="dengan sah, kapan saja"
                  />
                  <Box tint="sun">
                    <p>
                      Selalu kena <b>angka terkecil</b> yang masih ada duluan.
                      Bola lain yang ikut masuk tidak masalah.
                    </p>
                  </Box>
                </>
              ) : (
                <>
                  <Goal
                    art={<Ic n="goal" />}
                    top="Habiskan 7 bolamu, lalu"
                    big="bola 8"
                  />
                  <Box tint="sun">
                    <p>
                      Bola masuk pertama setelah break menentukan milikmu:{" "}
                      <b>polos</b> (1-7) atau <b>belang</b> (9-15).
                    </p>
                  </Box>
                </>
              )}
              <p>
                {bestOf > 1
                  ? `Duluan menang ${(bestOf + 1) / 2} babak.`
                  : "Satu babak saja."}{" "}
                Masuk bolamu sendiri, sodok lagi.
              </p>
            </>
          ),
        },
        {
          id: "sodok",
          name: "Sodok",
          line: "Bidik, tarik, lepas",
          art: <Ic n="move" />,
          body: (
            <>
              <Box tint="sea">
                <Steps
                  items={[
                    [
                      "goal",
                      "Bidik",
                      "Ketuk titik tujuan. Geser di meja untuk memutar pelan.",
                    ],
                    [
                      "move",
                      "Tarik stiknya",
                      "Tarik batang tenaga ke bawah, makin jauh makin kencang.",
                    ],
                    ["bolt", "Lepas", "Bolanya meluncur."],
                  ]}
                />
              </Box>
              <p>
                Ada tombol putaran untuk memilih titik sodok, supaya bola putih
                maju, mundur, atau membelok.
              </p>
            </>
          ),
        },
        {
          id: "aturan",
          name: "Foul",
          line: "Kalau salah",
          art: <Ic n="warn" />,
          body: (
            <>
              <Box title="Pelanggaran atau bukan?" tint="clove">
                <Quiz
                  questions={[
                    {
                      art: <Ic n="warn" />,
                      ask: "Bola putih ikut masuk lubang.",
                      options: [
                        {
                          name: "Pelanggaran",
                          ok: true,
                          why: "Lawan boleh menaruh bola putih di mana saja.",
                        },
                        { name: "Aman", why: "Itu pelanggaran." },
                      ],
                    },
                    {
                      art: <Ic n="no" />,
                      ask: "Bola putih tidak menyentuh apa pun.",
                      options: [
                        {
                          name: "Pelanggaran",
                          ok: true,
                          why: "Harus kena bolamu dulu.",
                        },
                        {
                          name: "Aman",
                          why: "Tidak kena bola juga pelanggaran.",
                        },
                      ],
                    },
                    {
                      art: <Ic n="swap" />,
                      ask: nine
                        ? "Kena bola 5 duluan, padahal bola 3 masih ada."
                        : "Kena bola lawan duluan.",
                      options: [
                        {
                          name: "Pelanggaran",
                          ok: true,
                          why: "Sentuhan pertama harus ke sasaranmu.",
                        },
                        {
                          name: "Aman",
                          why: "Sentuhan pertama yang dihitung.",
                        },
                      ],
                    },
                  ]}
                />
              </Box>
              <More>
                {nine ? (
                  <li>Bola 9 yang masuk sambil pelanggaran ditaruh lagi.</li>
                ) : (
                  <>
                    <li>
                      Bola 8 masuk terlalu cepat atau sambil pelanggaran: kamu
                      kalah babak itu.
                    </li>
                    <li>Bola 8 masuk waktu break ditaruh lagi.</li>
                  </>
                )}
                <li>Kehabisan waktu, giliran pindah ke lawan.</li>
              </More>
            </>
          ),
        },
        ...(magic
          ? [
              {
                id: "kacau",
                name: "Kacau",
                line: "Bola dengan efek",
                art: <Ic n="bolt" />,
                body: (
                  <Grid
                    wide
                    items={(Object.keys(MAGIC) as MagicId[]).map((id) => ({
                      art: <MagicPic id={id} />,
                      name: MAGIC[id].name,
                      about: MAGIC[id].about,
                    }))}
                  />
                ),
              },
            ]
          : []),
      ]}
    />
  );
};

// ---------- Mini Soccer ----------

const Pitch = ({ form, label }: { form: number[]; label: string }) => (
  <svg
    className="g-pic ln-pic"
    viewBox={`-2 -2 ${L + 4} ${W + 4}`}
    role="img"
    aria-label={label}
  >
    <rect
      width={L}
      height={W}
      rx="4"
      fill="#2f8a47"
      stroke="#fff"
      strokeWidth="1.500"
    />
    <path
      d={`M${L / 2} 0V${W}M0 ${GOAL[0]}h4v${GOAL[1] - GOAL[0]}h-4M${L} ${GOAL[0]}h-4v${GOAL[1] - GOAL[0]}h4`}
      fill="none"
      stroke="#fff"
      strokeWidth="1.500"
    />
    <circle
      cx={L / 2}
      cy={W / 2}
      r="14"
      fill="none"
      stroke="#fff"
      strokeWidth="1.500"
    />
    {Array.from({ length: 5 }, (_, i) => (
      <Dot key={i} x={form[i * 2]} y={form[i * 2 + 1]} c={RED} r={5.5} />
    ))}
    <Dot x={L / 2} y={W / 2} c="#fff" r={3} />
  </svg>
);

export const BolaGuide = ({ mode, ...p }: GuideProps) => {
  const { bestOf, firstTo } = readMode(mode);
  return (
    <Book
      {...p}
      title="Panduan Mini Soccer"
      color="#1c6b35"
      chapters={[
        {
          id: "dasar",
          name: "Dasar",
          line: "Sentil sampai gol",
          body: (
            <>
              <Goal
                art={<Ic n="goal" />}
                top="Duluan cetak"
                big={`${firstTo} gol`}
                bottom={
                  bestOf > 1
                    ? `per babak, terbaik dari ${bestOf} babak`
                    : "menang"
                }
              />
              <Box title="Satu giliran" tint="leaf">
                <Steps
                  items={[
                    ["goal", "Sentuh satu pionmu", "Punyamu ada lima."],
                    [
                      "move",
                      "Tarik ke belakang",
                      "Arahnya berlawanan dengan tarikan, seperti ketapel.",
                    ],
                    ["bolt", "Lepas", "Lalu gantian lawan."],
                  ]}
                />
              </Box>
              <p>
                Hati-hati, gol bunuh diri tetap dihitung. Yang kebobolan mulai
                dari tengah.
              </p>
            </>
          ),
        },
        {
          id: "formasi",
          name: "Formasi",
          line: "Susun sekali di awal",
          art: <Ic n="grid" />,
          body: (
            <>
              <Box tint="sea">
                <p>Geser pionmu sesukanya, atau pakai salah satu ini.</p>
                <Pick
                  label="Formasi"
                  items={FORMS.map((f) => ({
                    name: f.name,
                    art: <Pitch form={f.form} label={`Formasi ${f.name}`} />,
                    say: {
                      seimbang: "Dua di belakang, dua di depan.",
                      menyerang: "Banyak pion dekat bola.",
                      bertahan: "Gawang dijaga rapat.",
                      sayap: "Menyisir pinggir lapangan.",
                    }[f.id],
                  }))}
                />
              </Box>
              <More>
                <li>Paling banyak 2 pion di kotak penalti.</li>
                <li>Lingkaran tengah harus kosong.</li>
                <li>Formasi lawan baru kelihatan setelah dua-duanya siap.</li>
              </More>
            </>
          ),
        },
        {
          id: "tips",
          name: "Tips",
          line: "Main posisi",
          body: (
            <Tips
              items={[
                [
                  "shield",
                  "Tinggalkan kiper",
                  "Satu pion di depan gawang menyelamatkan banyak.",
                ],
                [
                  "eye",
                  "Lihat pantulan",
                  "Dinding bisa dipakai untuk memutari lawan.",
                ],
                [
                  "attack",
                  "Geser dulu",
                  "Kalau belum bisa gol, pindahkan bola ke tempat yang susah bagi lawan.",
                ],
                [
                  "clock",
                  "Tendangan dibatasi",
                  "Kalau jatahnya habis, gol terbanyak menang babak itu.",
                ],
              ]}
            />
          ),
        },
      ]}
    />
  );
};

// ---------- Gundu ----------

const Yard = ({
  inside,
  out = [],
  gaco,
  label,
}: {
  inside: [number, number][];
  out?: [number, number][];
  gaco: [number, number];
  label: string;
}) => (
  <svg
    className="g-pic ln-board"
    viewBox="0 0 100 110"
    style={{ maxWidth: 190 }}
    role="img"
    aria-label={label}
  >
    <rect width="100" height="110" rx="8" fill="#c89b63" />
    <circle cx="50" cy="42" r="30" fill="none" stroke="#fff" strokeWidth="2" />
    <path d="M8 94h84" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" />
    {[...inside, ...out].map(([x, y], i) => (
      <Dot key={i} x={x} y={y} c="#4fb8d8" r={4.5} />
    ))}
    <Dot x={gaco[0]} y={gaco[1]} c={RED} r={6} />
  </svg>
);

export const GunduGuide = ({ mode, ...p }: GuideProps) => {
  const n = Number(mode) || 13;
  return (
    <Book
      {...p}
      title="Panduan Gundu"
      color="#8a4b1d"
      chapters={[
        {
          id: "dasar",
          name: "Dasar",
          line: "Keluarkan dari lingkaran",
          body: (
            <>
              <Goal
                art={<Ic n="goal" />}
                top={`Dari ${n} gundu, ambil`}
                big="lebih dari separuh"
              />
              <Box title="Satu sentilan" tint="sun">
                <Story
                  steps={[
                    {
                      art: (
                        <Yard
                          label="Gaco di garis, gundu di dalam lingkaran"
                          inside={[
                            [46, 40],
                            [60, 34],
                            [50, 56],
                          ]}
                          gaco={[50, 94]}
                        />
                      ),
                      say: "Tarik ke belakang lalu lepas. Ketuk garis untuk pindah tempat.",
                      tap: "Sentil",
                    },
                    {
                      art: (
                        <Yard
                          label="Satu gundu terpental keluar lingkaran"
                          inside={[
                            [46, 40],
                            [50, 56],
                          ]}
                          out={[[82, 12]]}
                          gaco={[60, 36]}
                        />
                      ),
                      say: "Gundu yang keluar lingkaran jadi milikmu, dan kamu dapat satu sentilan lagi.",
                      sound: "coin",
                    },
                  ]}
                />
              </Box>
            </>
          ),
        },
        {
          id: "aturan",
          name: "Aturan",
          line: "Gaco juga berisiko",
          body: (
            <Tips
              items={[
                [
                  "attack",
                  "Kena gaco lawan",
                  "Rampas 1 gundunya, sekali per giliran.",
                ],
                [
                  "warn",
                  "Gaco nyangkut",
                  "Meleset dan berhenti di dalam lingkaran: gaco balik ke garis, dan 1 gundumu kembali.",
                ],
                ["turn", "Dua sentilan", "Paling banyak segitu tiap giliran."],
                [
                  "clock",
                  "Selesai",
                  "Saat ada yang pegang lebih dari separuh, atau lingkarannya kosong.",
                ],
              ]}
            />
          ),
        },
        {
          id: "tips",
          name: "Tips",
          line: "Atur tenaga",
          body: (
            <Tips
              items={[
                [
                  "eye",
                  "Incar yang pinggir",
                  "Paling gampang didorong keluar.",
                ],
                [
                  "bolt",
                  "Jangan lemas",
                  "Gaco yang berhenti di dalam lingkaran dihukum.",
                ],
                ["move", "Pindah tempat", "Cari sudut yang lurus dari garis."],
                [
                  "shield",
                  "Jauhi lawan",
                  "Berhenti dekat lawan bikin gacomu gampang disasar.",
                ],
              ]}
            />
          ),
        },
      ]}
    />
  );
};
