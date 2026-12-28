// Buku panduan mahjong. Isi pola dan nilainya harus sama dengan fans() di server/src/tiles.ts.
import { TileFace, tileName } from "./Mahjong";
import {
  Book,
  Box,
  Goal,
  Ic,
  More,
  Pick,
  Steps,
  Story,
  Tips,
  type Chapter,
} from "./panduan";
import "./mahjong.css";

/** "123m 11z": m karakter, p lingkaran, s bambu, z angin (1-4) lalu naga (5-7) */
function Tiles({ of }: { of: string }) {
  return (
    <span className="g-tiles">
      {of.split(" ").map((g, i) => (
        <span key={i} className="g-set">
          {[...g.slice(0, -1)].map((d, j) => {
            const kind = "mpsz".indexOf(g.at(-1)!) * 9 + Number(d) - 1;
            return (
              <span
                key={j}
                className="mj"
                role="img"
                aria-label={tileName(kind)}
              >
                <TileFace kind={kind} />
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}
const FANS: [string, string, number, string?][] = [
  ["Menang", "Selalu dapat", 1],
  ["Riichi", "Menang setelah menyatakan riichi", 1],
  ["Ambil sendiri", "Menang dengan Tsumo", 1],
  ["Tangan tertutup", "Tanpa set terbuka", 1],
  [
    "Naga merah, hijau, putih",
    "Kembar tiga naga, dihitung masing-masing",
    1,
    "555z",
  ],
  [
    "Angin kursi",
    "Kembar tiga angin yang sama dengan huruf di namamu",
    1,
    "111z",
  ],
  [
    "Semua kembar tiga",
    "Empat set kembar tanpa urutan",
    3,
    "222m 555p 888s 333z 99m",
  ],
  [
    "Satu jenis dan huruf",
    "Satu jenis angka ditambah angin atau naga",
    3,
    "123s 456s 789s 222z 55s",
  ],
  ["Tujuh pasang", "Tujuh pasang berbeda", 4, "11m 44m 22p 77p 33s 99s 66z"],
  [
    "Satu jenis",
    "Semua ubin dari satu jenis angka",
    6,
    "123p 345p 678p 999p 55p",
  ],
  ["Semua huruf", "Hanya angin dan naga", 10, "111z 222z 555z 666z 77z"],
];
const Call = ({ c, children }: { c: string; children: string }) => (
  <span className={`g-call ${c}`}>{children}</span>
);

const CHAPTERS: Chapter[] = [
  {
    id: "dasar",
    name: "Dasar",
    line: "Susun 14 ubin",
    art: (
      <span className="mj">
        <TileFace kind={31} />
      </span>
    ),
    body: (
      <>
        <Goal
          art={<Ic n="trophy" />}
          top="Jadi yang pertama punya"
          big="4 set + 1 pasang"
        />
        <Box title="Rakit tangan menang" tint="leaf">
          <Story
            steps={[
              {
                art: <Tiles of="123m" />,
                say: (
                  <>
                    <b>Urutan:</b> tiga angka berurutan dari jenis yang sama.
                  </>
                ),
                tap: "Tambah satu set",
              },
              {
                art: <Tiles of="123m 555z" />,
                say: (
                  <>
                    <b>Kembar:</b> tiga ubin yang persis sama.
                  </>
                ),
                tap: "Tambah dua set",
              },
              {
                art: <Tiles of="123m 555z 456p 777s" />,
                say: "Sudah empat set.",
                tap: "Tambah pasangan",
              },
              {
                art: <Tiles of="123m 555z 456p 777s 11m" />,
                say: (
                  <>
                    <b>Menang!</b> Tujuh pasang berbeda juga bisa menang.
                  </>
                ),
                sound: "coin",
              },
            ]}
          />
        </Box>
        <Box title="Kenali ubinnya">
          <Pick
            label="Jenis ubin"
            items={[
              {
                name: "Karakter",
                art: <Tiles of="123456789m" />,
                say: "Angka 1 sampai 9.",
              },
              {
                name: "Lingkaran",
                art: <Tiles of="123456789p" />,
                say: "Angka 1 sampai 9.",
              },
              {
                name: "Bambu",
                art: <Tiles of="123456789s" />,
                say: "Angka 1 sampai 9.",
              },
              {
                name: "Angin",
                art: <Tiles of="1234z" />,
                say: "Timur, Selatan, Barat, Utara. Tidak bisa jadi urutan.",
              },
              {
                name: "Naga",
                art: <Tiles of="567z" />,
                say: "Merah, hijau, putih. Tidak bisa jadi urutan.",
              },
            ]}
          />
          <p>Tiap ubin ada 4 buah, totalnya 136.</p>
        </Box>
        <Box title="Satu giliran" tint="sun">
          <Steps
            items={[
              [
                "dice",
                "Bandar ditentukan",
                "Dua dadu menunjuk bandar. Dia di Timur dan jalan duluan.",
              ],
              [
                "cards",
                "Ambil, lalu buang",
                "Satu ubin diambil otomatis, kamu buang satu.",
              ],
              [
                "bolt",
                "Sambar buangan",
                "Kalau cocok, pilihannya muncul di tengah. 10 detik, lalu dianggap Lewat.",
              ],
            ]}
          />
        </Box>
        <More>
          <li>Ubin habis sebelum ada yang menang berarti seri.</li>
        </More>
      </>
    ),
  },
  {
    id: "pilihan",
    name: "Pilihan",
    line: "Chi, Pon, Kan, Riichi",
    art: <Ic n="bolt" />,
    body: (
      <>
        <p>
          Yang diambil dari buangan jadi set terbuka dan dilihat semua orang.
        </p>
        <Pick
          label="Pilihan"
          items={[
            {
              name: <Call c="chi">Chi</Call>,
              art: <Tiles of="234p" />,
              say: "Buangan melengkapi urutan. Hanya dari pemain di kirimu.",
            },
            {
              name: <Call c="pon">Pon</Call>,
              art: <Tiles of="888s" />,
              say: "Kamu punya dua yang sama. Boleh dari siapa saja.",
            },
            {
              name: <Call c="kan">Kan</Call>,
              art: <Tiles of="5555m" />,
              say: "Empat yang sama, lalu ambil satu ubin pengganti. Bisa dari buangan, tangan sendiri, atau menambah Pon.",
            },
            {
              name: <Call c="riichi">Riichi</Call>,
              art: <Ic n="lock" />,
              say: "Tanpa set terbuka dan tinggal menunggu satu ubin. Tangan terkunci, ubin berikutnya dibuang otomatis. Menang dapat 1 fan tambahan. Butuh minimal 4 ubin sisa.",
            },
            {
              name: <Call c="win">Ron</Call>,
              art: <Ic n="trophy" />,
              say: "Menang dari buangan orang lain.",
            },
            {
              name: <Call c="win">Tsumo</Call>,
              art: <Ic n="star" />,
              say: "Menang dari ubin yang kamu ambil sendiri.",
            },
          ]}
        />
        <More title="Kalau rebutan">
          <li>Ron didahulukan, lalu Pon atau Kan, baru Chi.</li>
          <li>
            Sama-sama Ron, yang gilirannya lebih dekat setelah pembuang yang
            dapat.
          </li>
        </More>
      </>
    ),
  },
  {
    id: "nilai",
    name: "Nilai",
    line: "Makin susah, makin mahal",
    art: <Ic n="star" />,
    body: (
      <>
        <p>
          Semua tangan yang jadi boleh menang, tidak ada fan minimum. Fan yang
          cocok dijumlahkan dan dipamerkan di akhir ronde.
        </p>
        <table>
          <thead>
            <tr>
              <th>Pola</th>
              <th>Fan</th>
            </tr>
          </thead>
          <tbody>
            {FANS.map(([n, about, fan, of]) => (
              <tr key={n}>
                <td>
                  <b>{n}</b>
                  <span>{about}</span>
                  {of && <Tiles of={of} />}
                </td>
                <td>{fan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Buang yang benar",
    body: (
      <>
        <Box title="Dua angka bersebelahan di tengah" tint="sea">
          <Tiles of="45p 3p 6p" />
          <p>4 dan 5 bisa dilengkapi oleh 3 atau 6.</p>
        </Box>
        <Tips
          items={[
            [
              "trash",
              "Buang dulu",
              "Angin dan naga yang cuma satu, lalu 1 dan 9 yang sendirian.",
            ],
            [
              "eye",
              "Jangan ambil semua",
              "Begitu tangan terbuka, Riichi dan fan tangan tertutup hilang.",
            ],
            [
              "shield",
              "Ada yang Riichi?",
              "Paling aman buang ubin yang baru dibuang orang lain dan tidak dia ambil.",
            ],
            [
              "goal",
              "Cek Nunggu",
              "Di kanan atas tanganmu: ubin apa saja yang membuatmu menang.",
            ],
          ]}
        />
        <More title="Beda dengan Mahjong Soul">
          <li>Tidak ada dora, furiten, dan syarat yaku.</li>
          <li>Satu ronde satu tangan, tanpa poin berjalan.</li>
        </More>
      </>
    ),
  },
];

/** `alert`: meja sedang menunggu pemain, padahal panduan menutupi pilihannya */
export const MahjongGuide = (p: { onClose: () => void; alert?: string }) => (
  <Book {...p} title="Panduan mahjong" color="#1f5e4a" chapters={CHAPTERS} />
);
