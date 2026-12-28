// Panduan Mini Golf dan Bowling.
import { Book, Box, Goal, Ic, Story, Tips } from "./panduan";
import type { GuideProps } from "./LainKartuGuides";

const Green = ({ ball, label }: { ball: [number, number]; label: string }) => (
  <svg
    className="g-pic ln-board"
    viewBox="0 0 100 110"
    style={{ maxWidth: 190 }}
    role="img"
    aria-label={label}
  >
    <rect width="100" height="110" rx="8" fill="#3f9e4d" />
    <path
      d="M28 58h44"
      stroke="#a8692d"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <circle cx="50" cy="22" r="6" fill="#12240f" />
    <path d="M50 22V4" stroke="#fff" strokeWidth="2" />
    <path d="M50 4l14 5-14 5z" fill="#e23b2e" />
    <circle
      cx={ball[0]}
      cy={ball[1]}
      r="5"
      fill="#fff"
      stroke="#1b1512"
      strokeWidth="1.500"
    />
  </svg>
);

export const GolfGuide = ({ mode, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Mini Golf"
    color="#1f7a34"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Pukulan paling sedikit menang",
        body: (
          <>
            <Goal
              art={<Ic n="flag" />}
              top={`${Number(mode) || 6} lubang, total pukulan`}
              big="paling sedikit"
            />
            <Box title="Cara memukul" tint="sun">
              <Story
                steps={[
                  {
                    art: (
                      <Green
                        label="Bola di tempat mulai, ada pagar di depan lubang"
                        ball={[50, 92]}
                      />
                    ),
                    say: "Tarik ke arah berlawanan lalu lepas. Makin jauh tarikan, makin kuat.",
                    tap: "Pukul",
                  },
                  {
                    art: (
                      <Green
                        label="Bola mendekati lubang lewat samping pagar"
                        ball={[62, 36]}
                      />
                    ),
                    say: "Semua memukul bersamaan. Bola jalan setelah semua siap.",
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
        line: "Isi lapangan",
        body: (
          <Tips
            items={[
              [
                "warn",
                "Air",
                "Bola kembali ke tempat semula, kena 1 pukulan tambahan.",
              ],
              [
                "move",
                "Pasir dan turunan",
                "Pasir mengerem. Panah putih menarik bola.",
              ],
              [
                "clock",
                "Batas 8 pukulan",
                "Belum masuk juga dicatat 10. Waktu habis tetap dihitung 1 pukulan.",
              ],
              [
                "people",
                "Bola tidak bertabrakan",
                "Bolamu cuma kena pagar dan tiang.",
              ],
            ]}
          />
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Jangan asal kencang",
        body: (
          <Tips
            items={[
              ["bolt", "Terlalu kencang", "Bola melompati lubang."],
              ["eye", "Pakai pagar", "Pantulan sering jadi jalan pintas."],
              [
                "swap",
                "Boleh ganti",
                "Bidikan bisa diulang selama yang lain belum siap.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

const Rack = ({ gone = [], label }: { gone?: number[]; label: string }) => (
  <svg
    className="g-pic ln-board"
    viewBox="0 0 100 110"
    style={{ maxWidth: 190 }}
    role="img"
    aria-label={label}
  >
    <rect width="100" height="110" rx="8" fill="#d9a860" />
    {[0, 1, 2, 3]
      .flatMap((row) =>
        Array.from({ length: row + 1 }, (_, i) => [
          50 + (i - row / 2) * 18,
          62 - row * 15,
        ]),
      )
      .map(
        ([x, y], i) =>
          !gone.includes(i) && (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="5.500"
              fill="#fff"
              stroke="#e23b2e"
              strokeWidth="2.500"
            />
          ),
      )}
    <circle cx="50" cy="94" r="9" fill="#2463d6" />
  </svg>
);

export const BolingGuide = ({ mode, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Bowling"
    color="#8a2130"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Robohkan pin",
        body: (
          <>
            <Goal
              art={<Ic n="goal" />}
              top={`${Number(mode) || 5} frame, poin`}
              big="paling banyak"
            />
            <Box title="Cara melempar" tint="sun">
              <Story
                steps={[
                  {
                    art: <Rack label="Sepuluh pin dan bola" />,
                    say: "Geser posisi bola, pilih lengkungan, lalu tarik ke bawah dan lepas.",
                    tap: "Lempar",
                  },
                  {
                    art: (
                      <Rack
                        label="Sebagian pin sudah roboh"
                        gone={[0, 1, 2, 4, 7]}
                      />
                    ),
                    say: "Tiap frame dapat dua lemparan untuk menghabiskan sepuluh pin.",
                    sound: "coin",
                  },
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "poin",
        name: "Skor",
        line: "Strike dan spare",
        body: (
          <Tips
            items={[
              [
                "star",
                "Strike (X)",
                "Habis sekali lempar: 10 poin ditambah dua lemparan berikutnya.",
              ],
              [
                "yes",
                "Spare (/)",
                "Habis dalam dua lemparan: 10 poin ditambah satu lemparan berikutnya.",
              ],
              [
                "gift",
                "Frame terakhir",
                "Strike atau spare di sini memberi lemparan tambahan.",
              ],
            ]}
          />
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Kena di samping depan",
        body: (
          <Tips
            items={[
              [
                "attack",
                "Incar sela",
                "Kena sedikit di samping pin terdepan lebih sering strike daripada tepat di tengah.",
              ],
              [
                "move",
                "Lengkungkan",
                "Bola baru belok di paruh kedua lintasan.",
              ],
              [
                "warn",
                "Got",
                "Terlalu miring, bola masuk got dan tidak merobohkan apa-apa.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);
