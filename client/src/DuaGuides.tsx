// Panduan Pagar Labirin dan Balik Warna.
import { SIZES, type LabirinMode } from "../../server/src/labirin-board";
import { Keping } from "./balikart";
import { Pagar, Pion } from "./labirinart";
import { useState } from "react";
import { Book, Box, Goal, Ic, More, Pick, Quiz, Story, Tips } from "./panduan";
import { play } from "./sound";
import "./balik.css";
import "./labirin.css";

interface Props {
  onClose: () => void;
  alert?: string;
  done?: string;
}

/** Petak kebun kecil untuk contoh */
const Kebun = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <svg
    className="g-pic pl-board"
    viewBox="-.3 -.3 3.6 3.6"
    role="img"
    aria-label={label}
  >
    <rect
      x="-.26"
      y="-.26"
      width="3.52"
      height="3.52"
      rx=".2"
      className="soil"
    />
    {Array.from({ length: 9 }, (_, i) => (
      <rect
        key={i}
        x={(i % 3) + 0.06}
        y={Math.floor(i / 3) + 0.06}
        width=".88"
        height=".88"
        rx=".12"
        className="bed"
      />
    ))}
    {children}
  </svg>
);
const Man = ({ x, y, c }: { x: number; y: number; c: number }) => (
  <g transform={`translate(${x + 0.5} ${y + 0.5})`}>
    <Pion c={c} />
  </g>
);
const Dot = ({ x, y }: { x: number; y: number }) => (
  <g className="aim">
    <circle cx={x + 0.5} cy={y + 0.5} r=".22" fill="#d9381e" />
  </g>
);

export function LabirinGuide({ mode, ...p }: Props & { mode: string }) {
  const size = SIZES[mode as LabirinMode] ?? SIZES.normal;
  return (
    <Book
      {...p}
      title="Panduan Pagar Labirin"
      color="#2f6b3c"
      chapters={[
        {
          id: "main",
          name: "Cara main",
          line: "Balapan ke seberang",
          body: (
            <>
              <Goal
                art={<Ic n="flag" />}
                top="Sampai duluan di"
                big="baris seberang"
                bottom="yang diberi warnamu"
              />
              <Box title="Tiap giliran pilih satu" tint="leaf">
                <Pick
                  label="Aksi"
                  items={[
                    {
                      name: "Melangkah",
                      art: (
                        <Kebun label="Pion merah bisa melangkah ke atas, kiri, atau kanan">
                          <Man x={1} y={2} c={0} />
                          <Dot x={1} y={1} />
                          <Dot x={0} y={2} />
                          <Dot x={2} y={2} />
                        </Kebun>
                      ),
                      say: "Satu petak ke atas, bawah, kiri, atau kanan.",
                    },
                    {
                      name: "Melompat",
                      art: (
                        <Kebun label="Pion merah melompati pion biru">
                          <Man x={1} y={2} c={0} />
                          <Man x={1} y={1} c={1} />
                          <Dot x={1} y={0} />
                          <Dot x={0} y={2} />
                          <Dot x={2} y={2} />
                        </Kebun>
                      ),
                      say: "Lawan menghadang tepat di depan? Lompati dia.",
                    },
                    {
                      name: "Pasang pagar",
                      art: (
                        <Kebun label="Pagar melintang menutup jalan pion biru">
                          <Man x={1} y={0} c={1} />
                          <Man x={1} y={2} c={0} />
                          <g transform="translate(1 1)">
                            <Pagar h c={0} />
                          </g>
                        </Kebun>
                      ),
                      say: "Sepanjang dua petak, supaya lawan memutar. Ketuk sela antar petak, putar kalau perlu, lalu Pasang.",
                    },
                  ]}
                />
              </Box>
            </>
          ),
        },
        {
          id: "aturan",
          name: "Pagar",
          line: "Aturan pagar",
          art: <Ic n="lock" />,
          body: (
            <>
              <Goal
                art={<Ic n="lock" />}
                top="Tiap orang punya"
                big={`${size.fences} pagar`}
                bottom={`di papan ${size.n}×${size.n}`}
              />
              <Box title="Boleh nggak?" tint="sun">
                <Quiz
                  questions={[
                    {
                      art: <Ic n="lock" />,
                      ask: "Menutup total jalan lawan ke seberang.",
                      options: [
                        {
                          name: "Boleh",
                          why: "Selalu harus ada satu jalan, untuk kamu maupun lawan.",
                        },
                        {
                          name: "Tidak",
                          ok: true,
                          why: "Lawan harus selalu punya jalan, walau memutar jauh.",
                        },
                      ],
                    },
                    {
                      art: <Ic n="move" />,
                      ask: "Lompatanmu terhalang pagar. Menyerong ke samping lawan?",
                      options: [
                        {
                          name: "Boleh",
                          ok: true,
                          why: "Begitu juga kalau terhalang tepi papan.",
                        },
                        {
                          name: "Tidak",
                          why: "Boleh, justru itu jalan keluarnya.",
                        },
                      ],
                    },
                    {
                      art: <Ic n="swap" />,
                      ask: "Memindahkan pagar yang sudah dipasang.",
                      options: [
                        {
                          name: "Boleh",
                          why: "Pagar yang sudah dipasang menetap.",
                        },
                        {
                          name: "Tidak",
                          ok: true,
                          why: "Dan pagar tidak boleh menimpa atau menyilang pagar lain.",
                        },
                      ],
                    },
                  ]}
                />
              </Box>
              <More>
                <li>
                  Kalau sudah 80 giliran tiap orang belum ada yang sampai, yang
                  paling dekat menang.
                </li>
                <li>Kalau waktunya habis, pionmu melangkah sendiri.</li>
              </More>
            </>
          ),
        },
        {
          id: "tips",
          name: "Tips",
          line: "Biar lawan tersesat",
          body: (
            <Tips
              items={[
                [
                  "eye",
                  "Lihat langkah lagi",
                  "Angka di daftar pemain menunjukkan siapa yang unggul.",
                ],
                [
                  "clock",
                  "Jangan boros",
                  "Satu pagar yang membuat lawan memutar jauh lebih berharga dari tiga yang menambah satu langkah.",
                ],
                ["lock", "Simpan dua", "Untuk saat lawan hampir sampai."],
                [
                  "shield",
                  "Pagar pelindung",
                  "Pasang supaya lawan tidak bisa menutup jalanmu.",
                ],
              ]}
            />
          ),
        },
      ]}
    />
  );
}

const Jepit = ({ row, label }: { row: (number | null)[]; label: string }) => (
  <svg
    className="g-pic bw-board"
    viewBox={`-.2 -.2 ${row.length + 0.4} 1.4`}
    role="img"
    aria-label={label}
  >
    <rect
      x="-.18"
      y="-.18"
      width={row.length + 0.36}
      height="1.36"
      rx=".2"
      className="bw-frame"
    />
    {row.map((c, i) => (
      <g key={i} transform={`translate(${i + 0.5} .5)`}>
        <rect
          x="-.47"
          y="-.47"
          width=".94"
          height=".94"
          rx=".08"
          className="bw-sq"
        />
        {c !== null && <Keping c={c} />}
      </g>
    ))}
  </svg>
);

export const BalikGuide = (p: Props) => (
  <Book
    {...p}
    title="Panduan Balik Warna"
    color="#2c3f7c"
    chapters={[
      {
        id: "main",
        name: "Cara main",
        line: "Jepit, lalu balik",
        body: (
          <>
            <Goal
              art={<Ic n="swap" />}
              top="Saat selesai, punya"
              big="keping terbanyak"
              bottom="sewarnamu"
            />
            <Box title="Coba jepit" tint="sea">
              <Story
                steps={[
                  {
                    art: (
                      <Jepit
                        label="Kunyit, dua nila, lalu petak kosong"
                        row={[0, 1, 1, null]}
                      />
                    ),
                    say: "Kamu kunyit. Petak paling kanan masih kosong.",
                    tap: "Taruh di situ",
                  },
                  {
                    art: (
                      <Jepit
                        label="Keping kunyit baru menjepit dua keping nila"
                        row={[0, 1, 1, 0]}
                      />
                    ),
                    say: "Dua keping lawan terapit kepingmu.",
                    tap: "Balik!",
                  },
                  {
                    art: (
                      <Jepit
                        label="Empat-empatnya jadi kunyit"
                        row={[0, 0, 0, 0]}
                      />
                    ),
                    say: "Semua yang terjepit berbalik jadi warnamu.",
                    sound: "coin",
                  },
                ]}
              />
            </Box>
            <p>
              Jepitan berlaku mendatar, tegak, dan menyilang, bisa ke banyak
              arah sekaligus.
            </p>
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
                "goal",
                "Harus menjepit",
                "Cuma boleh di petak yang menjepit minimal satu keping, ditandai titik.",
              ],
              ["turn", "Buntu?", "Giliranmu dilewati otomatis."],
              [
                "trophy",
                "Selesai",
                "Saat tidak ada yang bisa jalan, biasanya papan penuh. Sama banyak berarti seri.",
              ],
              [
                "clock",
                "Waktu habis",
                "Kepingmu ditaruhkan di petak acak yang sah.",
              ],
            ]}
          />
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Main sabar",
        body: (
          <Tips
            items={[
              ["star", "Rebut pojok", "Keping pojok tidak bisa dibalik lagi."],
              [
                "warn",
                "Awas sebelah pojok",
                "Menaruh di situ saat pojoknya kosong membuka jalan lawan.",
              ],
              [
                "hide",
                "Jangan rakus",
                "Di awal, keping sedikit memberi lawan lebih sedikit pilihan.",
              ],
              [
                "swap",
                "Hitung di akhir",
                "Keadaan bisa berbalik di langkah terakhir.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);
