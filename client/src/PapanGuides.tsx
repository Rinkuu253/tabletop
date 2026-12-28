// Panduan Catur, Perang Kapal, dan Halma. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import { useState, type ReactNode } from "react";
import { HOLES, NEXT } from "../../server/src/halma-board";
import { ARMS, FLEET, type Ship } from "../../server/src/kapal-map";
import { Man, ManIcon, PIECE } from "./caturart";
import { Marble, Paints, place } from "./halmaart";
import { ArmIcon, Blip, Hit, Miss, Vessel } from "./kapalart";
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
import "./papan.css";

type Props = { onClose: () => void; alert?: string };

/** Potongan papan: men = [buah, sisi, x, y], go = titik tujuan, eat = yang bisa dimakan */
function Board({
  w = 5,
  h = 5,
  men,
  go = [],
  eat = [],
  label,
}: {
  w?: number;
  h?: number;
  men: [number, 0 | 1, number, number][];
  go?: [number, number][];
  eat?: [number, number][];
  label: string;
}) {
  return (
    <svg
      className="ct-board g-pic"
      viewBox={`0 0 ${w} ${h}`}
      style={{ maxWidth: w * 38 }}
      role="img"
      aria-label={label}
    >
      {Array.from({ length: w * h }, (_, i) => (
        <rect
          key={i}
          x={i % w}
          y={Math.floor(i / w)}
          width="1.004"
          height="1.004"
          className={((i % w) + Math.floor(i / w)) % 2 ? "dark" : "light"}
        />
      ))}
      {men.map(([k, s, x, y], i) => (
        <g
          key={i}
          transform={`translate(${x + 0.06} ${y + 0.05}) scale(.0088)`}
        >
          <Man k={k} side={s} />
        </g>
      ))}
      {go.map(([x, y]) => (
        <circle
          key={`${x}${y}`}
          cx={x + 0.5}
          cy={y + 0.5}
          r=".16"
          className="aim"
        />
      ))}
      {eat.map(([x, y]) => (
        <circle
          key={`e${x}${y}`}
          cx={x + 0.5}
          cy={y + 0.5}
          r=".44"
          className="eat"
        />
      ))}
    </svg>
  );
}
const all = Array.from({ length: 25 }, (_, i): [number, number] => [
  i % 5,
  Math.floor(i / 5),
]).filter(([x, y]) => x !== 2 || y !== 2);
const straight = all.filter(([x, y]) => x === 2 || y === 2),
  slant = all.filter(([x, y]) => Math.abs(x - 2) === Math.abs(y - 2));
const MOVES: {
  k: number;
  go: [number, number][];
  eat?: [number, number][];
  men?: [number, 0 | 1, number, number][];
  say: string;
}[] = [
  {
    k: 1,
    go: [[2, 1]],
    eat: [
      [1, 1],
      [3, 1],
    ],
    men: [
      [1, 1, 1, 1],
      [1, 1, 3, 1],
    ],
    say: "Maju satu petak, atau dua dari tempat awalnya. Makannya serong ke depan, dan tidak pernah mundur.",
  },
  {
    k: 2,
    go: all.filter(([x, y]) => Math.abs(x - 2) * Math.abs(y - 2) === 2),
    say: "Bentuk L: dua petak lurus lalu satu ke samping. Satu-satunya yang boleh melompati buah lain.",
  },
  {
    k: 3,
    go: slant,
    say: "Serong sejauh apa pun, jadi selamanya di warna petak yang sama.",
  },
  { k: 4, go: straight, say: "Lurus sejauh apa pun, mendatar atau tegak." },
  {
    k: 5,
    go: [...straight, ...slant],
    say: "Gabungan benteng dan gajah. Buah terkuat, sayang kalau hilang.",
  },
  {
    k: 6,
    go: all.filter(
      ([x, y]) => Math.max(Math.abs(x - 2), Math.abs(y - 2)) === 1,
    ),
    say: "Satu petak ke segala arah, asal tidak ke petak yang diserang lawan.",
  },
];
const Man1 = ({ k, side = 0 }: { k: number; side?: 0 | 1 }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <Man k={k} side={side} />
  </svg>
);
const MATE: [number, 0 | 1, number, number][] = [
  [6, 1, 3, 0],
  [1, 1, 2, 1],
  [1, 1, 3, 1],
  [1, 1, 4, 1],
  [4, 0, 0, 0],
  [6, 0, 1, 3],
];

export const CaturGuide = (p: Props) => (
  <Book
    {...p}
    title="Panduan Catur"
    color="#3b4a63"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Kurung rajanya",
        art: <Man1 k={6} />,
        body: (
          <>
            <Goal
              art={<Man1 k={6} side={1} />}
              top="Buat raja lawan"
              big="skakmat"
              bottom="diserang, dan tidak bisa diselamatkan"
            />
            <Box title="Skakmat atau belum?" tint="sea">
              <Quiz
                questions={[
                  {
                    art: (
                      <Board
                        w={5}
                        h={4}
                        men={MATE}
                        label="Raja hitam di baris belakang diserang benteng putih, tiga pion di depannya"
                      />
                    ),
                    ask: "Benteng putih menyerang raja hitam. Skakmat?",
                    options: [
                      {
                        name: "Skakmat",
                        ok: true,
                        why: "Baris belakang diserang benteng, dan rajanya terkurung pionnya sendiri.",
                      },
                      {
                        name: "Belum",
                        why: "Coba cari petak kosong yang aman buat rajanya. Tidak ada.",
                      },
                    ],
                  },
                  {
                    art: (
                      <Board
                        w={5}
                        h={4}
                        men={MATE.filter((m) => !(m[2] === 4 && m[3] === 1))}
                        label="Posisi yang sama, tapi petak serong kanan raja kosong"
                      />
                    ),
                    ask: "Kalau yang ini?",
                    options: [
                      {
                        name: "Skakmat",
                        why: "Petak serong di kanan raja kosong dan aman, jadi dia bisa kabur.",
                      },
                      {
                        name: "Belum",
                        ok: true,
                        why: "Rajanya masih bisa turun serong ke kanan. Itu cuma skak.",
                      },
                    ],
                  },
                ]}
              />
            </Box>
            <Box title="Satu giliran">
              <Steps
                items={[
                  [
                    <Man1 k={2} />,
                    "Ketuk buahmu",
                    "Petak tujuannya diberi titik. Bisa juga diseret.",
                  ],
                  [
                    "goal",
                    "Ketuk tujuannya",
                    "Yang dilingkari berisi buah lawan yang bisa dimakan.",
                  ],
                  [
                    "warn",
                    "Diskak? Tolong dulu",
                    "Pindahkan rajanya, tutup jalannya, atau makan penyerangnya.",
                  ],
                ]}
              />
            </Box>
            <More>
              <li>
                Yang memegang <b>putih</b> ditentukan lempar koin, dan putih
                jalan duluan.
              </li>
              <li>Kalau waktunya habis, langkahmu dipilihkan otomatis.</li>
            </More>
          </>
        ),
      },
      {
        id: "jalan",
        name: "Buah",
        line: "Jalannya tiap buah",
        art: <Man1 k={2} />,
        body: (
          <>
            <Box tint="sun">
              <p>Ketuk satu buah untuk melihat jalannya.</p>
              <Pick
                label="Buah"
                items={MOVES.map((m) => ({
                  name: PIECE[m.k],
                  art: (
                    <Board
                      men={[[m.k, 0, 2, 2], ...(m.men ?? [])]}
                      go={m.go}
                      eat={m.eat}
                      label={`Jalannya ${PIECE[m.k]}`}
                    />
                  ),
                  say: m.say,
                }))}
              />
            </Box>
            <Box title="Nilai buah">
              <Grid
                items={[1, 2, 3, 4, 5].map((k) => ({
                  art: <Man1 k={k} />,
                  name: PIECE[k],
                  tag: [0, 1, 3, 3, 5, 9][k],
                }))}
              />
              <p>
                Angka <b>+3</b> di samping nama berarti pemain itu unggul
                senilai 3 pion.
              </p>
            </Box>
          </>
        ),
      },
      {
        id: "khusus",
        name: "Khusus",
        line: "Tiga langkah istimewa",
        art: <Man1 k={4} />,
        body: (
          <>
            <Box title="Rokade" tint="sea">
              <Story
                steps={[
                  {
                    art: (
                      <Board
                        w={8}
                        h={1}
                        men={[
                          [4, 0, 0, 0],
                          [6, 0, 4, 0],
                          [4, 0, 7, 0],
                        ]}
                        go={[
                          [2, 0],
                          [6, 0],
                        ]}
                        label="Raja bisa rokade ke dua arah"
                      />
                    ),
                    say: "Ketuk raja, lalu petak dua langkah di sampingnya.",
                    tap: "Rokade ke kanan",
                  },
                  {
                    art: (
                      <Board
                        w={8}
                        h={1}
                        men={[
                          [4, 0, 0, 0],
                          [4, 0, 5, 0],
                          [6, 0, 6, 0],
                        ]}
                        label="Raja di petak ketujuh, benteng di sebelah kirinya"
                      />
                    ),
                    say: "Raja bergeser dua petak, bentengnya melompat ke sisi sebelahnya.",
                    sound: "step",
                  },
                ]}
              />
              <More title="Syarat rokade">
                <li>Raja dan benteng itu belum pernah jalan.</li>
                <li>Tidak ada buah di antara keduanya.</li>
                <li>
                  Raja tidak sedang diskak, dan tidak melewati petak yang
                  diserang.
                </li>
              </More>
            </Box>
            <Box title="En passant" tint="leaf">
              <Story
                steps={[
                  {
                    art: (
                      <Board
                        w={3}
                        h={3}
                        men={[
                          [1, 0, 1, 2],
                          [1, 1, 2, 0],
                        ]}
                        label="Pion hitam belum jalan"
                      />
                    ),
                    say: "Pion lawan masih di tempat awalnya.",
                    tap: "Lawan maju dua",
                  },
                  {
                    art: (
                      <Board
                        w={3}
                        h={3}
                        men={[
                          [1, 0, 1, 2],
                          [1, 1, 2, 2],
                        ]}
                        go={[[2, 1]]}
                        label="Pion hitam berhenti di samping pion putih"
                      />
                    ),
                    say: "Dia berhenti tepat di samping pionmu. Kamu boleh memakannya seolah ia cuma maju satu.",
                    tap: "Makan sambil lewat",
                    sound: "step",
                  },
                  {
                    art: (
                      <Board
                        w={3}
                        h={3}
                        men={[[1, 0, 2, 1]]}
                        label="Pion hitam sudah dimakan"
                      />
                    ),
                    say: "Kesempatannya cuma di langkah itu juga.",
                    sound: "coin",
                  },
                ]}
              />
            </Box>
            <Box title="Promosi" tint="sun">
              <p>
                Pion yang sampai di ujung berubah jadi salah satu ini. Kamu yang
                memilih.
              </p>
              <Grid
                items={[5, 4, 3, 2].map((k) => ({
                  art: <Man1 k={k} />,
                  name: PIECE[k],
                }))}
              />
            </Box>
          </>
        ),
      },
      {
        id: "seri",
        name: "Seri",
        line: "Seri dan catatan",
        art: <Ic n="swap" />,
        body: (
          <>
            <Box title="Kapan seri">
              <Tips
                items={[
                  [
                    "lock",
                    "Pat",
                    "Yang jalan tidak punya langkah sah, padahal rajanya tidak diskak.",
                  ],
                  [
                    "turn",
                    "Diulang-ulang",
                    "Posisi yang sama muncul tiga kali.",
                  ],
                  [
                    "clock",
                    "50 langkah sepi",
                    "Tidak ada yang makan dan tidak ada pion jalan.",
                  ],
                  [
                    <Man1 k={6} />,
                    "Sisa terlalu sedikit",
                    "Buah yang tersisa tidak cukup untuk skakmat.",
                  ],
                  ["people", "Sepakat", "Lewat tombol Tawar seri."],
                ]}
              />
            </Box>
            <Box title="Membaca catatan langkah" tint="sea">
              <p>
                K kuda, G gajah, B benteng, M menteri, R raja, dan pion tanpa
                huruf.
              </p>
              <p>
                <b>Kxe5</b> berarti kuda memakan di e5, tanda <b>+</b> berarti
                skak, dan <b>#</b> berarti skakmat.
              </p>
            </Box>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Biar nggak gampang kalah",
        body: (
          <Tips
            items={[
              [
                "eye",
                "Cek dulu",
                "Buah mana yang bisa dimakan lawan setelah langkahmu?",
              ],
              [
                <Man1 k={1} />,
                "Awal yang rapi",
                "Majukan pion tengah, keluarkan kuda dan gajah, lalu rokade.",
              ],
              [
                <Man1 k={5} />,
                "Menteri sabar dulu",
                "Keluar terlalu cepat, gampang dikejar.",
              ],
              [
                "swap",
                "Unggul? Tukaran",
                "Makin sepi papannya, makin terasa unggulnya.",
              ],
              [
                <Man1 k={6} />,
                "Di akhir, raja maju",
                "Antar pionmu sampai ujung.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

/** Potongan laut */
const Sea = ({
  w,
  h,
  children,
  label,
}: {
  w: number;
  h: number;
  children: ReactNode;
  label: string;
}) => (
  <svg
    className="kp-sea g-pic"
    viewBox={`0 0 ${w} ${h}`}
    style={{ maxWidth: w * 40 }}
    role="img"
    aria-label={label}
  >
    <rect width={w} height={h} className="water" />
    <path
      className="net"
      d={[
        ...Array.from({ length: w + 1 }, (_, i) => `M${i} 0V${h}`),
        ...Array.from({ length: h + 1 }, (_, i) => `M0 ${i}H${w}`),
      ].join("")}
    />
    {children}
  </svg>
);
const flat: Ship = { at: 0, down: false };
/** Cari kapal 3 petak di laut kecil */
function Hunt() {
  const [ship, setShip] = useState(() => hide()),
    [shot, setShot] = useState<number[]>([]);
  const hits = shot.filter((i) => ship.includes(i)).length,
    sunk = hits === ship.length,
    last = shot.at(-1);
  const fire = (i: number) => {
    if (sunk || shot.includes(i)) return;
    setShot([...shot, i]);
    play(ship.includes(i) ? "hit" : "step");
  };
  return (
    <div className="rg-play">
      <svg
        className="kp-sea g-pic"
        viewBox="0 0 5 4"
        style={{ maxWidth: 260 }}
        role="group"
        aria-label="Laut latihan"
      >
        <rect width="5" height="4" className="water" />
        <path
          className="net"
          d="M0 0V4M1 0V4M2 0V4M3 0V4M4 0V4M5 0V4M0 0H5M0 1H5M0 2H5M0 3H5M0 4H5"
        />
        {Array.from({ length: 20 }, (_, i) => (
          <g
            key={i}
            transform={`translate(${(i % 5) + 0.5} ${Math.floor(i / 5) + 0.5})`}
            role="button"
            tabIndex={0}
            aria-label={`Petak ${i + 1}`}
            onClick={() => fire(i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fire(i);
              }
            }}
            style={{ cursor: "pointer" }}
          >
            <rect x="-.5" y="-.5" width="1" height="1" fill="transparent" />
            {shot.includes(i) && (ship.includes(i) ? <Hit /> : <Miss />)}
          </g>
        ))}
      </svg>
      <p className="rg-say" aria-live="polite">
        {sunk ? (
          <>
            <b>Tenggelam!</b> Kamu butuh {shot.length} tembakan.
          </>
        ) : last === undefined ? (
          "Ada kapal 3 petak bersembunyi di sini. Ketuk lautnya."
        ) : ship.includes(last) ? (
          <>
            <b>Kena!</b> Coba petak di sebelahnya.
          </>
        ) : (
          "Meleset."
        )}
      </p>
      {sunk && (
        <button
          type="button"
          className="btn"
          onClick={() => {
            setShip(hide());
            setShot([]);
          }}
        >
          Sembunyikan lagi
        </button>
      )}
    </div>
  );
}
function hide(): number[] {
  const flat = Math.random() < 0.6,
    x = Math.floor(Math.random() * (flat ? 3 : 5)),
    y = Math.floor(Math.random() * (flat ? 4 : 2));
  return [0, 1, 2].map((i) => (flat ? y * 5 + x + i : (y + i) * 5 + x));
}

export const KapalGuide = (p: Props) => (
  <Book
    {...p}
    title="Panduan Perang Kapal"
    color="#14567a"
    chapters={[
      {
        id: "main",
        name: "Cara main",
        line: "Cari dan tenggelamkan",
        art: (
          <svg viewBox="-.1 -1 3.2 3" aria-hidden="true">
            <Vessel k={2} spot={flat} />
          </svg>
        ),
        body: (
          <>
            <Goal
              art={<Ic n="goal" />}
              top="Tenggelamkan"
              big="kelima kapal"
              bottom="lawan, sebelum kapalmu habis"
            />
            <Box title="Coba tembak" tint="sea">
              <Hunt />
              <p>
                <b>Ledakan merah</b> kena, <b>lingkaran putih</b> meleset.
              </p>
            </Box>
            <Box title="Susun armadamu dulu">
              <ul className="kp-list">
                {FLEET.map((f, k) => (
                  <li key={k}>
                    <svg
                      viewBox={`0 0 ${f.len} 1`}
                      style={{ width: f.len * 30 }}
                      aria-hidden="true"
                    >
                      <Vessel k={k} spot={flat} />
                    </svg>
                    <span>
                      {f.name}, {f.len} petak
                    </span>
                  </li>
                ))}
              </ul>
              <Steps
                items={[
                  ["move", "Seret", "Pindahkan kapalnya, atau tekan Acak."],
                  ["turn", "Putar", "Ketuk kapalnya, lalu tekan Putar."],
                  ["yes", "Siap", "Boleh bersebelahan, tidak boleh bertumpuk."],
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "mode",
        name: "Mode",
        line: "Tiga cara menembak",
        art: <Ic n="turn" />,
        body: (
          <>
            <Pick
              label="Mode"
              items={[
                {
                  name: "Beruntun",
                  art: <Ic n="bolt" />,
                  say: "Tembakan yang kena memberimu tembakan lagi. Meleset berarti giliran lawan.",
                },
                {
                  name: "Klasik",
                  art: <Ic n="swap" />,
                  say: "Selalu satu tembakan bergantian, kena atau tidak.",
                },
                {
                  name: "Salvo",
                  art: <Ic n="attack" />,
                  say: "Sekali giliran menembak sebanyak kapalmu yang masih mengapung. Kehilangan kapal berarti kehilangan peluru.",
                },
              ]}
            />
            <p>Kalau waktunya habis, tembakanmu dilepas acak.</p>
          </>
        ),
      },
      {
        id: "senjata",
        name: "Senjata",
        line: "Sekali pakai, pilih waktunya",
        art: <ArmIcon arm={ARMS[0].id} />,
        body: (
          <>
            <p>
              Dinyalakan pembuat meja di lobby. Tiap pemain dapat satu untuk
              masing-masing, dan cuma <b>sekali pakai</b>.
            </p>
            <Grid
              wide
              items={ARMS.map((a) => ({
                art: <ArmIcon arm={a.id} />,
                name: a.name,
                about: a.about,
              }))}
            />
            <Box title="Cara memakainya">
              <Steps
                items={[
                  [
                    "star",
                    "Tekan senjatanya",
                    "Berubah pikiran? Tekan sekali lagi.",
                  ],
                  ["goal", "Ketuk sasaran", "Di laut lawan."],
                  ["yes", "Tekan tombol birunya", "Selesai."],
                ]}
              />
            </Box>
            <Box title="Membaca radar" tint="sea">
              <Sea
                w={5}
                h={3}
                label="Hasil radar: dua petak berisi kapal, tujuh petak kosong"
              >
                {Array.from({ length: 9 }, (_, i) => (
                  <g
                    key={i}
                    transform={`translate(${(i % 3) + 1.5} ${Math.floor(i / 3) + 0.5})`}
                  >
                    <Blip ship={i === 4 || i === 5} />
                  </g>
                ))}
              </Sea>
              <p>
                <b>Tanda kuning</b> ada kapal, <b>titik kecil</b> kosong. Lawan
                tahu kamu memakai radar, tapi tidak tahu hasilnya.
              </p>
            </Box>
            <p>
              Ikon kecil di samping nama lawan menunjukkan senjata yang masih ia
              pegang.
            </p>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Menembak pakai otak",
        body: (
          <>
            <Box title="Selang-seling" tint="sea">
              <Sea
                w={6}
                h={4}
                label="Menembak berselang-seling seperti papan catur"
              >
                {Array.from(
                  { length: 24 },
                  (_, i) =>
                    ((i % 6) + Math.floor(i / 6)) % 2 === 0 && (
                      <g
                        key={i}
                        transform={`translate(${(i % 6) + 0.5} ${Math.floor(i / 6) + 0.5})`}
                      >
                        <Miss />
                      </g>
                    ),
                )}
              </Sea>
              <p>Kapal terkecil pun panjangnya 2, jadi tidak ada yang lolos.</p>
            </Box>
            <Tips
              items={[
                [
                  "goal",
                  "Sudah kena?",
                  "Coba petak sebelahnya sampai arahnya ketahuan, lalu habiskan.",
                ],
                [
                  "eye",
                  "Lihat siluetnya",
                  "Kalau yang tersisa cuma kapal panjang, celah sempit tidak perlu ditembak.",
                ],
                [
                  "map",
                  "Sebar armadamu",
                  "Menumpuk di satu sisi berarti ketahuan sekaligus.",
                ],
              ]}
            />
          </>
        ),
      },
    ]}
  />
);

const mid = HOLES.findIndex(([x, y]) => !x && !y);
/** Baris lubang mendatar dan satu belokan, untuk contoh lompatan */
function Jump({
  path,
  stones,
  label,
}: {
  path: number[];
  stones: number[];
  label: string;
}) {
  const at = path.map((h) => place(h));
  return (
    <svg
      className="hl-board g-pic"
      viewBox="-2.700 -2.300 7.400 4.600"
      style={{ maxWidth: 330 }}
      role="img"
      aria-label={label}
    >
      <Paints />
      <rect
        x="-2.700"
        y="-2.300"
        width="7.400"
        height="4.600"
        rx=".5"
        className="wood"
      />
      {HOLES.map((_, h) => {
        const [x, y] = place(h);
        return (
          x > -2.3 &&
          x < 4.3 &&
          Math.abs(y) < 2 && (
            <circle key={h} cx={x} cy={y} r=".25" className="hole" />
          )
        );
      })}
      <polyline
        points={at.map((p) => p.join(",")).join(" ")}
        className="trail strong"
      />
      {stones.map((h) => (
        <g key={h} transform={`translate(${place(h).join(" ")})`}>
          <Marble c={1} />
        </g>
      ))}
      <g transform={`translate(${at[0].join(" ")})`}>
        <Marble c={0} />
      </g>
      {at.slice(1).map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r=".3"
          className="aim"
          style={{ fill: "#d9381e" }}
        />
      ))}
    </svg>
  );
}
const e1 = NEXT[mid][1],
  e2 = NEXT[e1][1],
  n1 = NEXT[e2][0],
  n2 = NEXT[n1][0];
export const HalmaGuide = ({ men, ...p }: Props & { men: number }) => (
  <Book
    {...p}
    title="Panduan Halma"
    color="#8a4b1d"
    chapters={[
      {
        id: "main",
        name: "Cara main",
        line: "Pindah rumah ke seberang",
        art: (
          <svg viewBox="-.5 -.5 1 1" aria-hidden="true">
            <Paints />
            <Marble c={0} />
          </svg>
        ),
        body: (
          <>
            <Goal
              art={<Ic n="flag" />}
              top="Pindahkan"
              big={`${men} pionmu`}
              bottom="ke sudut tepat di seberang"
            />
            <Box title="Dua cara jalan" tint="sun">
              <Pick
                label="Cara jalan"
                items={[
                  {
                    name: "Geser",
                    art: (
                      <Jump
                        path={[mid, NEXT[mid][2]]}
                        stones={[]}
                        label="Geser satu lubang"
                      />
                    ),
                    say: "Ke lubang kosong di sebelahnya, ke enam arah.",
                  },
                  {
                    name: "Lompat",
                    art: (
                      <Jump
                        path={[mid, e2]}
                        stones={[e1]}
                        label="Lompat melewati satu pion"
                      />
                    ),
                    say: "Lewati satu pion yang menempel, punya siapa pun, ke lubang kosong tepat di baliknya. Tidak dimakan.",
                  },
                  {
                    name: "Beruntun",
                    art: (
                      <Jump
                        path={[mid, e2, n2]}
                        stones={[e1, n1]}
                        label="Lompat dua kali beruntun"
                      />
                    ),
                    say: "Habis melompat boleh lompat lagi dan lagi dalam satu giliran. Ini yang bikin cepat.",
                  },
                ]}
              />
              <p>Ketuk pionmu, dan semua tujuannya langsung menyala.</p>
            </Box>
            <p>Sudut tujuanmu diberi garis putus-putus sewarna pionmu.</p>
          </>
        ),
      },
      {
        id: "aturan",
        name: "Aturan",
        line: "Yang boleh dan tidak",
        body: (
          <>
            <Tips
              items={[
                ["no", "Dua pion rapat", "Tidak bisa dilompati."],
                [
                  "yes",
                  "Sudut orang lain",
                  "Boleh lewat dan berhenti di situ.",
                ],
                [
                  "lock",
                  "Sudah sampai",
                  "Tidak boleh keluar lagi, tapi boleh bergeser di dalam.",
                ],
                ["trophy", "Menang", "Yang semua pionnya sampai duluan."],
              ]}
            />
            <More>
              <li>
                Lawan tidak bisa menghalangi dengan bertahan di sudutnya. Mulai
                putaran 30, kamu tetap menang kalau sudut tujuanmu penuh, walau
                sebagian masih diisi pion lawan yang belum pernah keluar.
              </li>
              <li>
                Tidak ada pion yang bisa jalan berarti giliranmu dilewati.
                Setelah 200 putaran, yang paling dekat ke tujuannya menang.
              </li>
              <li>Kalau waktunya habis, langkahmu dipilihkan otomatis.</li>
            </More>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Lompat sejauh mungkin",
        body: (
          <Tips
            items={[
              [
                "move",
                "Bangun tangga",
                "Pion berselang satu lubang di jalur tengah, supaya yang belakang bisa lompat jauh.",
              ],
              ["people", "Pinjam pion lawan", "Mereka juga batu loncatan."],
              [
                "warn",
                "Jangan tinggalkan buntut",
                "Sendirian, ia cuma bisa bergeser satu-satu.",
              ],
              [
                "goal",
                "Isi dari ujung",
                "Supaya pintunya tidak tersumbat pionmu sendiri.",
              ],
              [
                "eye",
                "Cek balasannya",
                "Jangan sampai langkahmu membuka lompatan panjang untuk lawan.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);
