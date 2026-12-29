// Panduan QiuQiu dan Ceme.
import { HANDS } from "../../server/src/qiuqiu";
import { KURS } from "../../server/src/taruhan-data";
import { point, qiuHand } from "../../server/src/qiuqiu-rules";
import { cemeName } from "../../server/src/ceme";
import { Stone } from "./domino";
import type { GuideProps } from "./LainKartuGuides";
import {
  Book,
  Box,
  Goal,
  Grid,
  More,
  Quiz,
  Slide,
  Steps,
  Tips,
} from "./panduan";
import "./domino.css";

type Pair = [number, number];
const tile = ([a, b]: Pair) => ({ id: `${a}-${b}`, a, b });
const Row = ({ tiles, pairs }: { tiles: Pair[]; pairs?: boolean }) => (
  <span className={`dg-row${pairs ? " pairs" : ""}`}>
    {tiles.map(([a, b]) => (
      <span
        key={`${a}-${b}`}
        role="img"
        aria-label={`Batu ${a}-${b}`}
        className="dg-stone"
      >
        <Stone a={a} b={b} />
      </span>
    ))}
  </span>
);

const EXAMPLE: Pair[] = [
  [4, 5],
  [3, 6],
  [1, 2],
  [0, 4],
];
const TRY: Pair[] = [
  [2, 5],
  [3, 6],
  [4, 4],
  [6, 6],
];

export const QiuqiuGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan QiuQiu"
    color="#5a3a1e"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Kejar angka 9",
        body: (
          <>
            <Goal
              art={<Row tiles={[[4, 5]]} />}
              top={`${HANDS} tangan taruhan.`}
              big="Kumpulkan chip terbanyak"
            />
            <Box title="Cara menghitung" tint="sun">
              <p>
                Jumlahkan titik <b>dua batu</b>, ambil angka belakangnya saja.
              </p>
              <Quiz
                questions={(
                  [
                    [
                      [4, 5],
                      [2, 3],
                    ],
                    [
                      [6, 6],
                      [3, 4],
                    ],
                  ] as [Pair, Pair][]
                ).map(([x, y]) => {
                  const total = x[0] + x[1] + y[0] + y[1],
                    right = point(tile(x), tile(y));
                  return {
                    art: <Row tiles={[x, y]} />,
                    ask: `Totalnya ${total}. Nilainya?`,
                    options: [...new Set([right, (right + 5) % 10, total])].map(
                      (n) => ({
                        name: `${n}`,
                        ok: n === right,
                        why:
                          n === right
                            ? `${total} dibaca angka belakangnya: ${right}.`
                            : "Ambil angka belakang dari jumlah titik.",
                      }),
                    ),
                  };
                })}
              />
            </Box>
          </>
        ),
      },
      {
        id: "main",
        name: "Jalannya",
        line: "Satu tangan",
        body: (
          <>
            <Steps
              items={[
                ["coin", "Pasang awal", "Semua menaruh chip yang sama ke pot."],
                ["cards", "Tiga batu", "Lalu putaran taruhan pertama."],
                ["cards", "Batu keempat", "Lalu putaran taruhan kedua."],
                ["trophy", "Buka", "Yang tangannya paling kuat mengambil pot."],
              ]}
            />
            <Tips
              items={[
                ["yes", "Cek / Ikut", "Samakan taruhan dan lanjut."],
                ["attack", "Naik", "Taruh lebih banyak, bisa buat menggertak."],
                ["no", "Tutup", "Menyerah di tangan ini, chip di pot hangus."],
              ]}
            />
          </>
        ),
      },
      {
        id: "poin",
        name: "Nilai",
        line: "Dua pasang",
        body: (
          <>
            <Box title="Disusun otomatis" tint="sea">
              <p>
                Empat batu dibagi jadi dua pasang. Komputer memilih susunan
                terbaik.
              </p>
              <Row
                tiles={
                  qiuHand(EXAMPLE.map(tile)).tiles.map((d) => [
                    d.a,
                    d.b,
                  ]) as Pair[]
                }
                pairs
              />
              <p>
                Pasangan tinggi dibandingkan dulu: <b>9 dan 3</b> mengalahkan{" "}
                <b>8 dan 8</b>.
              </p>
            </Box>
            <Box title="Coba tambah batu" tint="leaf">
              <Slide
                label={(n) => `${n} batu di tangan`}
                min={2}
                max={4}
                start={3}
              >
                {(n) => (
                  <>
                    <Row tiles={TRY.slice(0, n)} />
                    <p>
                      <b>{qiuHand(TRY.slice(0, n).map(tile)).name}</b>
                    </p>
                  </>
                )}
              </Slide>
            </Box>
          </>
        ),
      },
      {
        id: "bonus",
        name: "Spesial",
        line: "Tangan spesial",
        body: (
          <>
            <p>Dari yang paling kuat. Semuanya mengalahkan QiuQiu.</p>
            <Grid
              wide
              items={[
                {
                  art: (
                    <Row
                      tiles={[
                        [1, 1],
                        [3, 3],
                        [4, 4],
                        [6, 6],
                      ]}
                    />
                  ),
                  name: "Empat Balak",
                  about: "Keempat batunya kembar.",
                },
                {
                  art: (
                    <Row
                      tiles={[
                        [6, 6],
                        [5, 6],
                        [5, 5],
                        [4, 6],
                      ]}
                    />
                  ),
                  name: "Murni Besar",
                  about: "Jumlah semua titik 39 ke atas.",
                },
                {
                  art: (
                    <Row
                      tiles={[
                        [0, 1],
                        [0, 2],
                        [1, 1],
                        [0, 3],
                      ]}
                    />
                  ),
                  name: "Murni Kecil",
                  about: "Jumlah semua titik 9 ke bawah.",
                },
                {
                  art: (
                    <Row
                      tiles={[
                        [1, 2],
                        [0, 6],
                        [3, 5],
                        [0, 1],
                      ]}
                    />
                  ),
                  name: "QiuQiu",
                  about: "Dua pasangnya sama-sama 9.",
                },
              ]}
            />
            <More>
              <li>
                Nilai sama persis: yang punya batu tertinggi menang, jadi tidak
                pernah seri.
              </li>
              <li>Pasang awal naik dua kali lipat tiap 4 tangan.</li>
              <li>
                Waktu habis: cek kalau gratis, kalau harus bayar dianggap tutup.
              </li>
              <li>
                Casual: chip gratis, poin koleksimu tidak pernah berkurang.
              </li>
              <li>
                Hardcore (dipilih host di lobby, tanpa bot): chipnya ditukar
                dari poinmu, 1 poin = {KURS} chip, dan sisanya kembali jadi
                poin.
              </li>
            </More>
          </>
        ),
      },
    ]}
  />
);

export const CemeGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Ceme"
    color="#3a2c52"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Lawan bandar",
        body: (
          <>
            <Goal
              art={<Row tiles={[[3, 6]]} />}
              top="Dua batu saja."
              big="Kalahkan angka bandar"
            />
            <Steps
              items={[
                ["coin", "Pasang", "Semua kecuali bandar memilih taruhan."],
                ["eye", "Buka", "Batu dibuka bersamaan."],
                [
                  "trophy",
                  "Bayar",
                  "Menang dapat sebesar taruhan, kalah membayarnya ke bandar.",
                ],
                [
                  "swap",
                  "Ganti bandar",
                  "Tangan berikutnya orang di sebelahnya yang jadi bandar.",
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "poin",
        name: "Nilai",
        line: "Angka belakang",
        body: (
          <>
            <Box title="Coba hitung" tint="sun">
              <p>
                Jumlah titik kedua batu, ambil angka belakangnya. 9 paling
                tinggi.
              </p>
              <Quiz
                questions={[
                  {
                    art: (
                      <Row
                        tiles={[
                          [5, 6],
                          [2, 4],
                        ]}
                      />
                    ),
                    ask: `Bandar punya 6. Kamu?`,
                    options: [
                      {
                        name: "Menang",
                        ok: true,
                        why: `11 + 6 = 17, nilaimu ${cemeName([tile([5, 6]), tile([2, 4])])}.`,
                      },
                      { name: "Kalah", why: "17 dibaca 7, di atas 6." },
                    ],
                  },
                  {
                    art: (
                      <Row
                        tiles={[
                          [1, 3],
                          [0, 2],
                        ]}
                      />
                    ),
                    ask: "Bandar punya 6. Kamu juga 6.",
                    options: [
                      { name: "Seri, taruhan balik", why: "Tidak ada seri." },
                      {
                        name: "Bandar menang",
                        ok: true,
                        why: "Angka sama selalu milik bandar.",
                      },
                    ],
                  },
                ]}
              />
            </Box>
            <Box title="Balak kembar" tint="clove">
              <Row
                tiles={[
                  [1, 1],
                  [2, 2],
                ]}
              />
              <p>
                Dua batu kembar mengalahkan semua angka. Kalau sama-sama kembar,
                yang titiknya lebih banyak menang.
              </p>
            </Box>
          </>
        ),
      },
      {
        id: "aturan",
        name: "Aturan",
        line: "Taruhan dan giliran",
        body: (
          <>
            <Tips
              items={[
                [
                  "lock",
                  "Batas taruhan",
                  "Dibatasi supaya chip bandar pasti cukup membayar semua orang.",
                ],
                ["clock", "Waktu habis", "Dipasangkan taruhan paling kecil."],
                [
                  "people",
                  "Giliran bandar",
                  "Tiap orang jadi bandar sama banyak, minimal dua kali.",
                ],
                [
                  "trophy",
                  "Selesai",
                  "Chip terbanyak setelah semua giliran bandar.",
                ],
              ]}
            />
            <More>
              <li>
                Casual: chip meja mulai 1000 dan poin koleksimu tidak pernah
                berkurang.
              </li>
              <li>
                Hardcore (dipilih host di lobby, tanpa bot): chipnya ditukar
                dari poinmu, 1 poin = {KURS} chip, dan sisanya kembali jadi
                poin.
              </li>
              <li>Yang chipnya habis menonton sampai ronde selesai.</li>
              <li>Kalau chip bandar tidak cukup, gilirannya dilewati.</li>
            </More>
          </>
        ),
      },
    ]}
  />
);
