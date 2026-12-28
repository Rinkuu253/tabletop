// Panduan Bangun Kampung. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import { POIN, TILES, TOTAL, WARGA } from "../../server/src/kampung-tiles";
import type { KampungView } from "../../server/src/protocol";
import { Scrap, Tile } from "./kampungart";
import { Book, Box, Goal, Ic, More, Quiz, Steps, Story, Tips } from "./panduan";
import "./kampung.css";

const P = POIN;
export function KampungGuide({
  game,
  mode = game?.mode ?? "normal",
  ...p
}: {
  game?: KampungView;
  mode?: string;
  onClose: () => void;
  alert?: string;
}) {
  const farm = mode !== "kilat",
    out = TILES.map((_, k) =>
      game
        ? game.tiles.filter((t) => t[0] === k).length + Number(game.now === k)
        : 0,
    );
  return (
    <Book
      {...p}
      title="Panduan Bangun Kampung"
      color="#3f6b2a"
      chapters={[
        {
          id: "main",
          name: "Cara main",
          line: "Satu peta, dibangun bareng",
          art: <Ic n="map" />,
          body: (
            <>
              <Goal
                art={<Ic n="trophy" />}
                top="Jaga wilayah dengan warga,"
                big="poin terbanyak"
                bottom="saat ubinnya habis menang"
              />
              <Box title="Satu giliran" tint="leaf">
                <Steps
                  items={[
                    [
                      "grid",
                      "Taruh ubin",
                      "Ketuk kotak kuning, ketuk lagi untuk memutar. Tepinya harus nyambung.",
                    ],
                    [
                      "people",
                      "Tugaskan warga, kalau mau",
                      "Di wilayah ubin itu yang belum dijaga siapa pun.",
                    ],
                    [
                      "yes",
                      "Pasang",
                      "Wilayah yang jadi langsung dibagi poinnya, warganya pulang.",
                    ],
                  ]}
                />
              </Box>
              <Box title="Contoh wilayah jadi" tint="sun">
                <Scrap
                  label="Kampung dua ubin yang sudah jadi, dijaga satu warga"
                  tiles={[
                    [7, 0, 0, 2, 0, 0],
                    [0, 0, 1, 0],
                  ]}
                />
                <p>
                  Pagarnya sudah tertutup, jadi langsung dapat{" "}
                  <b>{2 * P.kampung} poin</b>.
                </p>
              </Box>
              <p>
                Kamu punya <b>{WARGA} warga</b>. Kalau semuanya bertugas, tunggu
                ada wilayah yang jadi.
              </p>
              <More>
                <li>
                  Kampung harus bertemu kampung, jalan dengan jalan, rumput
                  dengan rumput.
                </li>
              </More>
            </>
          ),
        },
        {
          id: "poin",
          name: "Poin",
          line: "Empat (atau lima) sumber poin",
          body: (
            <>
              <Box title="Kampung, dijaga tukang" tint="clove">
                <Scrap
                  label="Kampung tiga ubin dengan sumur"
                  tiles={[
                    [7, 0, 0, 1],
                    [18, 1, 0, 0, 0, 1],
                    [7, 2, 0, 3],
                  ]}
                />
                <p>
                  Jadi kalau pagarnya tertutup. <b>{P.kampung} poin</b> tiap
                  ubin, tambah {P.kampung} tiap <b>sumur</b>. Belum jadi sampai
                  akhir: {P.kampungHalf} tiap ubin dan sumur.
                </p>
              </Box>
              <Box title="Jalan, dijaga pedagang" tint="sun">
                <Scrap
                  label="Jalan tiga ubin dengan warung"
                  tiles={[
                    [5, 0, 0, 3],
                    [24, 1, 0, 1, 0, 2],
                    [2, 2, 0, 1],
                  ]}
                />
                <p>
                  Jadi kalau kedua ujungnya buntu. <b>{P.jalan} poin</b> tiap
                  ubin, tambah {P.warung} tiap <b>warung</b> kalau jalannya
                  jadi.
                </p>
              </Box>
              <Box title="Balai desa, dijaga kepala desa" tint="sea">
                <p>
                  Jadi kalau delapan petak di sekelilingnya terisi:{" "}
                  <b>9 poin</b>. Belum penuh, 1 poin tiap ubin yang ada,
                  termasuk balainya.
                </p>
              </Box>
              <Box title="Pohon beringin" tint="leaf">
                <Scrap label="Ubin beringin" tiles={[[26, 0, 0, 0]]} />
                <p>
                  Yang menaruhnya langsung dapat <b>{P.beringin} poin</b> tiap
                  ubin di sekelilingnya.
                </p>
              </Box>
              {farm ? (
                <Box title="Sawah, dijaga petani">
                  <p>
                    Petani tinggal sampai akhir. Tiap <b>kampung jadi</b> yang
                    menempel ke sawahnya memberi <b>{P.petani} poin</b>. Jalan
                    membelah sawah jadi dua.
                  </p>
                </Box>
              ) : (
                <p>Di mode Kilat sawah tidak dijaga.</p>
              )}
            </>
          ),
        },
        {
          id: "rebut",
          name: "Rebutan",
          line: "Nyelip ke wilayah orang",
          art: <Ic n="attack" />,
          body: (
            <>
              <Box title="Sambungkan!" tint="clove">
                <p>
                  Wilayah yang sudah dijaga tidak bisa ditempati. Tapi kamu
                  boleh menjaga potongan di dekatnya, lalu menyambungkannya.
                </p>
                <Scrap
                  label="Dua kampung yang sebentar lagi tersambung"
                  tiles={[
                    [7, 0, 0, 1, 0, 0],
                    [13, 2, 0, 0, 0, 1],
                    [7, 2, -1, 2],
                  ]}
                />
              </Box>
              <Box title="Siapa yang dapat?" tint="sun">
                <Quiz
                  questions={[
                    {
                      art: <Ic n="people" />,
                      ask: "Wargamu 2, warga lawan 1.",
                      options: [
                        {
                          name: "Kamu semua",
                          ok: true,
                          why: "Penjaga terbanyak dapat semua poinnya.",
                        },
                        {
                          name: "Dibagi",
                          why: "Tidak dibagi. Yang kalah banyak tidak dapat apa-apa, warganya tetap pulang.",
                        },
                      ],
                    },
                    {
                      art: <Ic n="swap" />,
                      ask: "Sama-sama 1 warga.",
                      options: [
                        { name: "Dibagi dua", why: "Lebih enak dari itu." },
                        {
                          name: "Dua-duanya penuh",
                          ok: true,
                          why: "Kalau sama banyak, semuanya dapat poin penuh.",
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
          id: "tips",
          name: "Tips",
          line: "Jadi tuan tanah",
          body: (
            <Tips
              items={[
                [
                  "people",
                  "Sisakan warga",
                  "Satu atau dua. Tanpa warga, wilayah yang langsung jadi pun tidak bisa diambil.",
                ],
                [
                  "bolt",
                  "Kecil tapi jadi",
                  "Sering lebih bagus daripada raksasa yang tidak pernah tertutup.",
                ],
                [
                  "lock",
                  "Ganggu lawan",
                  "Taruh ubin yang bikin lubangnya cuma cocok untuk ubin langka.",
                ],
                [
                  "star",
                  "Balai desa",
                  "Taruh di tempat yang sekelilingnya sudah ramai.",
                ],
                ...(farm
                  ? [
                      [
                        "clock",
                        "Petani",
                        "Tidak pernah pulang. Tugaskan kalau di dekatnya ada beberapa kampung.",
                      ] as [string, string, string],
                    ]
                  : []),
              ]}
            />
          ),
        },
        {
          id: "ubin",
          name: "Isi ubin",
          line: "Sisa ubin",
          art: <Ic n="grid" />,
          body: (
            <>
              <p>
                {game && farm
                  ? "Angkanya ubin yang belum keluar."
                  : farm
                    ? `Semuanya ${TOTAL} ubin.`
                    : `Mode Kilat memakai 36 dari ${TOTAL} ubin ini, dipilih acak.`}{" "}
                {game && "Yang redup sudah habis."}
              </p>
              <ul className="km-all">
                {TILES.map((t, k) => {
                  const n = t.n - (game && farm ? out[k] : 0);
                  return (
                    <li key={k} className={n ? "" : "gone"}>
                      <svg viewBox="0 0 100 100" aria-hidden="true">
                        <Tile k={k} r={0} />
                      </svg>
                      <b>{n}</b>
                    </li>
                  );
                })}
              </ul>
            </>
          ),
        },
      ]}
    />
  );
}
