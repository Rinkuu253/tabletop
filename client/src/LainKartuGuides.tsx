// Panduan UNO, Capsa, Blackjack, Gaple, Remi, Cangkul, dan Poker.
import { useState, type ReactNode } from "react";
import {
  HANDS as BJ_HANDS,
  MAX_BET,
  MIN_BET,
  START_CHIPS,
  total,
} from "../../server/src/blackjack";
import { HANDS as PK_HANDS, STACK } from "../../server/src/holdem";
import type { Color, PCard, Value } from "../../server/src/protocol";
import { HAND_SIZE } from "../../server/src/satu";
import { HOUSE, LIMIT, goalOf, rulesOf } from "../../server/src/uno-rules";
import { CardFace } from "./cards";
import { Face, name } from "./faces";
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
import "./kartumeja.css";

export interface GuideProps {
  mode: string;
  onClose: () => void;
  alert?: string;
}

/** wajik 0, keriting 1, hati 2, sekop 3; J-A = 11-14, dan 15 = kartu 2 */
const pc = (rank: number, suit: number) =>
  ({ id: `${rank}-${suit}`, rank, suit }) as PCard;
const Cards = ({ cards, size }: { cards: PCard[]; size?: number }) => (
  <div
    className="km-row ln-row"
    style={size ? ({ "--cw": `${size}px` } as React.CSSProperties) : undefined}
  >
    {cards.map((c) => (
      <figure key={c.id}>
        <div className="card" role="img" aria-label={name(c)}>
          <Face card={c} />
        </div>
      </figure>
    ))}
  </div>
);
const Uno = ({
  value,
  color = null,
}: {
  value: Value;
  color?: Color | null;
}) => (
  <div className="card">
    <CardFace card={{ color, value }} />
  </div>
);
const UnoRow = ({ children }: { children: ReactNode }) => (
  <div className="km-row ln-row">{children}</div>
);

// ---------- UNO ----------

export function UnoGuide({ mode, ...p }: GuideProps) {
  const on = rulesOf(mode),
    goal = goalOf(mode),
    house = HOUSE.filter((h) => on[h.id]),
    off = HOUSE.filter((h) => !on[h.id]);
  return (
    <Book
      {...p}
      title="Panduan UNO"
      color="#b3261e"
      chapters={[
        {
          id: "dasar",
          name: "Dasar",
          line: "Habiskan kartumu",
          body: (
            <>
              <Goal
                art={<Ic n="cards" />}
                top="Yang pertama"
                big="kartunya habis"
                bottom={
                  goal ? `dapat poin, duluan ${goal} poin menang` : "menang"
                }
              />
              <Box title="Boleh dimainkan?" tint="sun">
                <p>
                  Teratas di meja: <b>merah 7</b>.
                </p>
                <UnoRow>
                  <Uno value="7" color="cabai" />
                </UnoRow>
                <Quiz
                  questions={[
                    {
                      art: (
                        <UnoRow>
                          <Uno value="2" color="cabai" />
                        </UnoRow>
                      ),
                      ask: "Merah 2?",
                      options: [
                        { name: "Boleh", ok: true, why: "Warnanya sama." },
                        { name: "Tidak", why: "Cukup warnanya yang sama." },
                      ],
                    },
                    {
                      art: (
                        <UnoRow>
                          <Uno value="7" color="telang" />
                        </UnoRow>
                      ),
                      ask: "Biru 7?",
                      options: [
                        { name: "Boleh", ok: true, why: "Angkanya sama." },
                        { name: "Tidak", why: "Angka sama juga boleh." },
                      ],
                    },
                    {
                      art: (
                        <UnoRow>
                          <Uno value="3" color="pandan" />
                        </UnoRow>
                      ),
                      ask: "Hijau 3?",
                      options: [
                        {
                          name: "Boleh",
                          why: "Warna dan angkanya beda dua-duanya.",
                        },
                        {
                          name: "Tidak",
                          ok: true,
                          why: "Beda warna, beda angka.",
                        },
                      ],
                    },
                    {
                      art: (
                        <UnoRow>
                          <Uno value="wild" />
                        </UnoRow>
                      ),
                      ask: "Kartu Bebas?",
                      options: [
                        {
                          name: "Boleh",
                          ok: true,
                          why: "Bebas kapan saja, lalu kamu pilih warnanya.",
                        },
                        {
                          name: "Tidak",
                          why: "Kartu hitam boleh di atas apa saja.",
                        },
                      ],
                    },
                  ]}
                />
              </Box>
              <p>
                Semua mulai dengan {HAND_SIZE} kartu. Tidak punya yang cocok?
                Ambil satu. Kalau cocok, boleh langsung dimainkan atau dilewat.
              </p>
            </>
          ),
        },
        {
          id: "kartu",
          name: "Aksi",
          line: "Kartu buat ngerjain",
          body: (
            <>
              <Grid
                items={[
                  {
                    art: (
                      <UnoRow>
                        <Uno value="skip" color="cabai" />
                      </UnoRow>
                    ),
                    name: "Lewati",
                    about: "Pemain berikutnya tidak jalan.",
                  },
                  {
                    art: (
                      <UnoRow>
                        <Uno value="reverse" color="pandan" />
                      </UnoRow>
                    ),
                    name: "Balik",
                    about: "Arah main berbalik. Berdua, kamu jalan lagi.",
                  },
                  {
                    art: (
                      <UnoRow>
                        <Uno value="draw2" color="telang" />
                      </UnoRow>
                    ),
                    name: "+2",
                    about: "Berikutnya ambil 2.",
                  },
                  {
                    art: (
                      <UnoRow>
                        <Uno value="wild" />
                      </UnoRow>
                    ),
                    name: "Bebas",
                    about: "Pilih warnanya.",
                  },
                  {
                    art: (
                      <UnoRow>
                        <Uno value="wild4" />
                      </UnoRow>
                    ),
                    name: "Bebas +4",
                    about: "Pilih warna, berikutnya ambil 4.",
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: "uno",
          name: "UNO!",
          line: "Sisa satu? Teriak",
          art: <Ic n="chat" />,
          body: (
            <>
              <Box title="Siapa cepat" tint="clove">
                <Story
                  steps={[
                    {
                      art: (
                        <UnoRow>
                          <Uno value="5" color="kunyit" />
                          <Uno value="skip" color="kunyit" />
                        </UnoRow>
                      ),
                      say: "Kartumu tinggal dua. Kamu mau mainkan satu.",
                      tap: "Tekan UNO!",
                    },
                    {
                      art: <Ic n="chat" />,
                      say: "Tekan UNO! sebelum atau sesudah melempar kartu.",
                      tap: "Kalau lupa?",
                      sound: "coin",
                    },
                    {
                      art: <Ic n="warn" />,
                      say: "Lawan bisa menekan Tangkap. Kalau keburu, kamu ambil 2 kartu.",
                      sound: "bad",
                    },
                  ]}
                />
              </Box>
              <p>
                Tombol besarnya muncul di tengah layar, jadi perhatikan kalau
                ada yang sisa satu.
              </p>
            </>
          ),
        },
        {
          id: "aturan",
          name: "Meja ini",
          line: house.length
            ? "Aturan tambahan yang menyala"
            : "Meja ini polos",
          art: <Ic n="book" />,
          body: (
            <>
              {house.length ? (
                <Tips items={house.map((h) => ["yes", h.name, h.about])} />
              ) : (
                <p>Tidak ada aturan tambahan yang dinyalakan.</p>
              )}
              {on.mercy && (
                <p>
                  Pegang <b>{LIMIT}</b> kartu, kamu tersingkir.
                </p>
              )}
              {goal > 0 && (
                <Box title="Hitungan poin" tint="leaf">
                  <p>
                    Pemenang ronde dapat nilai sisa kartu lawan: angka senilai
                    angkanya, kartu aksi {on.flip ? "10 sampai 30" : "20"},
                    kartu bebas {on.flip ? "40 sampai 60" : "50"}. Duluan{" "}
                    <b>{goal}</b> menang.
                  </p>
                </Box>
              )}
              {off.length > 0 && (
                <More title="Yang tidak dipakai di meja ini">
                  {off.map((h) => (
                    <li key={h.id}>
                      <b>{h.name}.</b> {h.about}
                    </li>
                  ))}
                </More>
              )}
            </>
          ),
        },
        {
          id: "tips",
          name: "Tips",
          line: "Biar cepat habis",
          body: (
            <Tips
              items={[
                [
                  "star",
                  "Simpan kartu bebas",
                  "Untuk saat tidak ada warna yang cocok.",
                ],
                [
                  "swap",
                  "Ganti ke warnamu",
                  "Pilih warna yang paling banyak kamu pegang.",
                ],
                [
                  "attack",
                  "Awas yang sisa sedikit",
                  "Simpan +2 dan Lewati untuk dia.",
                ],
                [
                  "eye",
                  "Lihat jumlah kartu",
                  "Angkanya ada di samping nama tiap pemain.",
                ],
              ]}
            />
          ),
        },
      ]}
    />
  );
}

// ---------- Capsa ----------

const COMBOS: { name: string; cards: PCard[]; say: string }[] = [
  { name: "Satuan", cards: [pc(13, 2)], say: "Satu kartu." },
  { name: "Pair", cards: [pc(9, 0), pc(9, 3)], say: "Dua angka sama." },
  {
    name: "Tris",
    cards: [pc(6, 0), pc(6, 1), pc(6, 2)],
    say: "Tiga angka sama.",
  },
  {
    name: "Straight",
    cards: [pc(5, 0), pc(6, 3), pc(7, 1), pc(8, 2), pc(9, 0)],
    say: "Lima angka berurutan. Kartu 2 tidak boleh ikut.",
  },
  {
    name: "Flush",
    cards: [pc(4, 2), pc(7, 2), pc(9, 2), pc(11, 2), pc(13, 2)],
    say: "Lima kartu satu lambang. Lebih kuat dari straight.",
  },
  {
    name: "Full house",
    cards: [pc(10, 0), pc(10, 2), pc(10, 3), pc(4, 1), pc(4, 2)],
    say: "Tris ditambah pair. Lebih kuat dari flush.",
  },
  {
    name: "Empat",
    cards: [pc(8, 0), pc(8, 1), pc(8, 2), pc(8, 3), pc(3, 1)],
    say: "Empat angka sama ditambah satu kartu apa saja. Lebih kuat dari full house.",
  },
  {
    name: "SF",
    cards: [pc(7, 3), pc(8, 3), pc(9, 3), pc(10, 3), pc(11, 3)],
    say: "Straight flush: berurutan dan satu lambang. Paling kuat.",
  },
];

export const CapsaGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Capsa"
    color="#1f5e4a"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Buang sampai habis",
        body: (
          <>
            <Goal
              art={<Ic n="cards" />}
              top="13 kartu di tangan,"
              big="habiskan duluan"
              bottom="untuk jadi juara 1"
            />
            <Box title="Satu giliran" tint="sea">
              <Steps
                items={[
                  [
                    "attack",
                    "Kalahkan yang di meja",
                    "Jumlah kartunya harus sama, dan lebih tinggi.",
                  ],
                  ["no", "Atau Lewat", "Kamu diam sampai meja bebas lagi."],
                  [
                    "star",
                    "Semua lewat?",
                    "Yang terakhir main bebas mengeluarkan apa saja.",
                  ],
                ]}
              />
            </Box>
            <p>
              Pemegang <b>3 sekop</b> (angka 3 tertinggi) jalan duluan, dan
              langkah pertamanya harus memakai kartu itu. Kalau 3 sekop tidak
              terbagi, pakai 3 tertinggi yang ada. Itu cuma untuk ronde pertama:
              ronde berikutnya dibuka juara ronde lalu, bebas mau keluarkan apa.
              Setelah juara 1 habis, yang lain terus main sampai tinggal satu
              orang, jadi ketahuan juara 2, 3, dan 4.
            </p>
          </>
        ),
      },
      {
        id: "urutan",
        name: "Urutan",
        line: "Mana yang lebih tinggi",
        art: <Ic n="star" />,
        body: (
          <>
            <Box title="Angka" tint="sun">
              <p>
                <b>3</b> paling kecil, lalu 4 sampai K, lalu As, dan{" "}
                <b>2 paling besar</b>.
              </p>
            </Box>
            <Box title="Lambang, kalau angkanya sama" tint="leaf">
              <Cards cards={[pc(7, 0), pc(7, 1), pc(7, 2), pc(7, 3)]} />
              <p>Dari kiri: wajik, keriting, hati, sekop.</p>
            </Box>
            <Quiz
              questions={[
                {
                  art: <Cards cards={[pc(14, 3), pc(15, 0)]} />,
                  ask: "Mana yang menang?",
                  options: [
                    { name: "As sekop", why: "Kartu 2 di atas As." },
                    {
                      name: "2 wajik",
                      ok: true,
                      why: "2 paling besar, lambang apa pun.",
                    },
                  ],
                },
                {
                  art: <Cards cards={[pc(9, 3), pc(9, 2)]} />,
                  ask: "Sama-sama 9.",
                  options: [
                    {
                      name: "Sekop",
                      ok: true,
                      why: "Sekop lambang tertinggi.",
                    },
                    { name: "Hati", why: "Hati di bawah sekop." },
                  ],
                },
              ]}
            />
          </>
        ),
      },
      {
        id: "kombinasi",
        name: "Kombinasi",
        line: "Yang boleh dikeluarkan",
        art: <Ic n="grid" />,
        body: (
          <>
            <Box tint="sun">
              <p>Ketuk satu untuk melihat contohnya.</p>
              <Pick
                label="Kombinasi"
                items={COMBOS.map((c) => ({
                  name: c.name,
                  art: <Cards cards={c.cards} size={46} />,
                  say: c.say,
                }))}
              />
            </Box>
            <p>
              Kombinasi lima kartu boleh mengalahkan jenis lain yang lebih
              lemah. Satu, dua, dan tiga kartu hanya melawan yang jumlahnya
              sama.
            </p>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Pegang kendali",
        body: (
          <Tips
            items={[
              ["star", "Simpan 2", "Untuk merebut meja saat dibutuhkan."],
              [
                "trash",
                "Buang yang kecil dulu",
                "Kartu rendah susah keluar kalau menunggu.",
              ],
              [
                "eye",
                "Hitung kartu lawan",
                "Kalau ada yang sisa satu, jangan buang satuan kecil.",
              ],
              [
                "lock",
                "Jangan pecah kombinasi",
                "Lima kartu sekali buang jauh lebih cepat.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

// ---------- Blackjack ----------

const DRAWS = [pc(5, 1), pc(14, 0), pc(6, 3), pc(12, 2), pc(3, 0), pc(9, 1)];
/** Coba tambah kartu sampai berani berhenti */
function Hit21() {
  const [cards, setCards] = useState<PCard[]>([pc(10, 2), pc(2 + 13, 3)]),
    [done, setDone] = useState(false),
    [at, setAt] = useState(0);
  const n = total(cards).n,
    over = n > 21,
    end = done || n >= 21;
  return (
    <div className="rg-play">
      <Cards cards={cards} size={46} />
      <p className="rg-say" aria-live="polite">
        {over ? (
          <>
            <b>{n}, bust!</b> Lewat 21 langsung kalah.
          </>
        ) : end ? (
          <>
            <b>Berhenti di {n}.</b> Sekarang giliran bandar.
          </>
        ) : (
          <>
            Jumlahmu <b>{n}</b>. Tambah atau berhenti?
          </>
        )}
      </p>
      <div className="rg-row">
        {end ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setCards([pc(10, 2), pc(15, 3)]);
              setDone(false);
            }}
          >
            Ulangi
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn"
              onClick={() => {
                const c = DRAWS[at % DRAWS.length];
                setAt(at + 1);
                setCards([...cards, { ...c, id: `${c.id}-${cards.length}` }]);
                play("card");
              }}
            >
              Tambah
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setDone(true);
                play("coin");
              }}
            >
              Berhenti
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export const BlackjackGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Blackjack"
    color="#0f5c43"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Lawan bandar, bukan teman",
        body: (
          <>
            <Goal
              art={<Ic n="goal" />}
              top="Mendekati"
              big="21"
              bottom="lebih dekat dari bandar, jangan lewat"
            />
            <Box title="Coba satu tangan" tint="leaf">
              <Hit21 />
            </Box>
            <p>
              Angka senilai angkanya, J Q K senilai 10, As senilai 11 atau 1.
            </p>
          </>
        ),
      },
      {
        id: "giliran",
        name: "Pilihan",
        line: "Empat tombolmu",
        art: <Ic n="move" />,
        body: (
          <>
            <Tips
              items={[
                ["cards", "Tambah", "Ambil satu kartu lagi."],
                ["lock", "Berhenti", "Cukup sampai di sini."],
                [
                  "coin",
                  "Double",
                  "Taruhan dobel, dapat persis satu kartu lagi. Hanya saat masih dua kartu.",
                ],
                [
                  "swap",
                  "Split",
                  "Dua kartu senilai sama dipecah jadi dua tangan, masing-masing bertaruh. Sekali saja.",
                ],
              ]}
            />
            <Box title="Bandar" tint="sea">
              <p>
                Bandar menunjukkan satu kartu. Setelah semua selesai, dia
                menambah sampai jumlahnya <b>17 atau lebih</b>.
              </p>
            </Box>
          </>
        ),
      },
      {
        id: "chip",
        name: "Chip",
        line: "Taruhan dan bayaran",
        art: <Ic n="coin" />,
        body: (
          <>
            <Box title="Kamu pasang 100" tint="sun">
              <Pick
                label="Hasil"
                items={[
                  {
                    name: "Menang",
                    art: <Ic n="trophy" />,
                    say: (
                      <>
                        Dapat <b>+100</b>.
                      </>
                    ),
                  },
                  {
                    name: "Blackjack",
                    art: <Cards cards={[pc(14, 3), pc(13, 3)]} />,
                    say: (
                      <>
                        As dan kartu 10 di dua kartu pertama: <b>+150</b>.
                      </>
                    ),
                  },
                  {
                    name: "Seri",
                    art: <Ic n="swap" />,
                    say: "Taruhanmu kembali.",
                  },
                  {
                    name: "Kalah",
                    art: <Ic n="no" />,
                    say: (
                      <>
                        <b>-100</b>.
                      </>
                    ),
                  },
                ]}
              />
            </Box>
            <p>
              Mulai {START_CHIPS} chip, taruhan {MIN_BET} sampai {MAX_BET}.
              Setelah <b>{BJ_HANDS} tangan</b>, chip terbanyak menang.
            </p>
            <More>
              <li>
                Kalau waktunya habis, kamu memasang taruhan terkecil, atau
                berhenti.
              </li>
              <li>
                Main sendirian, kamu harus selesai dengan chip minimal sama
                seperti awal.
              </li>
            </More>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Pakai kartu bandar",
        body: (
          <Tips
            items={[
              ["yes", "17 ke atas", "Hampir selalu berhenti."],
              [
                "eye",
                "Bandar 2 sampai 6",
                "Dia sering bust, jadi berhenti di 13 ke atas sudah cukup.",
              ],
              ["coin", "Punya 10 atau 11", "Saat paling enak untuk Double."],
              ["swap", "Dua As atau dua 8", "Pecah saja."],
            ]}
          />
        ),
      },
    ]}
  />
);

// ---------- Gaple ----------

const PIPS = [
  [],
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
const Domino = ({ a, b }: { a: number; b: number }) => (
  <svg
    className="ln-domino"
    viewBox="0 0 62 32"
    role="img"
    aria-label={`Batu ${a}-${b}`}
  >
    <rect
      x="1"
      y="1"
      width="60"
      height="30"
      rx="5"
      fill="#fffdf7"
      stroke="#1b1512"
      strokeWidth="1.800"
    />
    <path d="M31 5v22" stroke="#1b1512" strokeWidth="1.500" />
    {[a, b].map((n, side) =>
      PIPS[n].map((k) => (
        <circle
          key={`${side}-${k}`}
          cx={side * 30 + 8 + (k % 3) * 8}
          cy={8 + Math.floor(k / 3) * 8}
          r="2.600"
          fill="#1b1512"
        />
      )),
    )}
  </svg>
);
const Line = ({ tiles }: { tiles: [number, number][] }) => (
  <div className="ln-line">
    {tiles.map(([a, b], i) => (
      <Domino key={i} a={a} b={b} />
    ))}
  </div>
);

export const GapleGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Gaple"
    color="#3d4451"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Sambung ujungnya",
        body: (
          <>
            <Goal
              art={<Domino a={6} b={6} />}
              top="7 batu di tangan,"
              big="habiskan duluan"
            />
            <Box title="Coba sambung" tint="sea">
              <p>
                Ujung meja sekarang <b>2</b> di kiri dan <b>5</b> di kanan.
              </p>
              <Line
                tiles={[
                  [2, 4],
                  [4, 4],
                  [4, 5],
                ]}
              />
              <Quiz
                questions={[
                  {
                    art: <Domino a={5} b={1} />,
                    ask: "Batu 5-1 bisa dipasang?",
                    options: [
                      {
                        name: "Di kanan",
                        ok: true,
                        why: "5 ketemu 5, ujung barunya jadi 1.",
                      },
                      { name: "Di kiri", why: "Ujung kiri angkanya 2." },
                      {
                        name: "Tidak bisa",
                        why: "Ada angka 5 di ujung kanan.",
                      },
                    ],
                  },
                  {
                    art: <Domino a={3} b={6} />,
                    ask: "Kalau 3-6?",
                    options: [
                      { name: "Di kanan", why: "Tidak ada angka 5." },
                      { name: "Di kiri", why: "Tidak ada angka 2." },
                      {
                        name: "Tidak bisa",
                        ok: true,
                        why: "Tidak ada yang cocok dengan 2 atau 5.",
                      },
                    ],
                  },
                ]}
              />
            </Box>
            <p>
              Pemegang <b>balak tertinggi</b> jalan duluan dan memainkannya.
            </p>
          </>
        ),
      },
      {
        id: "aturan",
        name: "Aturan",
        line: "Lewat dan buntu",
        body: (
          <Tips
            items={[
              [
                "no",
                "Tidak punya?",
                "Giliranmu dilewati otomatis. Tidak ada ambil batu.",
              ],
              [
                "lock",
                "Buntu",
                "Kalau tidak ada yang bisa jalan, yang jumlah titiknya paling sedikit menang.",
              ],
              [
                "swap",
                "Cocok dua sisi",
                "Kamu memilih mau ditaruh di kiri atau kanan.",
              ],
              ["clock", "Waktu habis", "Batumu dimainkan otomatis."],
            ]}
          />
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Baca lawan",
        body: (
          <Tips
            items={[
              [
                "trash",
                "Buang yang berat",
                "Kalau buntu, titik yang tersisa yang dihitung.",
              ],
              ["warn", "Balak dulu", "Balak paling susah keluar."],
              [
                "eye",
                "Ingat yang lewat",
                "Dia tidak punya angka di kedua ujung itu.",
              ],
              [
                "lock",
                "Kuasai satu angka",
                "Pegang banyak angka yang sama, lalu jadikan ujung.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

// ---------- Remi ----------

export const RemiGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Remi"
    color="#6b1f4a"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Rapikan tanganmu",
        body: (
          <>
            <Goal
              art={<Ic n="cards" />}
              top="Semua 7 kartu masuk"
              big="seri atau kembar"
              bottom="lalu tekan Tutup"
            />
            <Box title="Satu giliran">
              <Steps
                items={[
                  [
                    "cards",
                    "Ambil satu",
                    "Dari tumpukan, atau pungut kartu teratas buangan.",
                  ],
                  [
                    "trash",
                    "Buang satu",
                    "Kartu yang baru dipungut tidak boleh langsung dibuang.",
                  ],
                  [
                    "trophy",
                    "Sudah rapi?",
                    "Buang kartu terakhir dengan tombol Tutup.",
                  ],
                ]}
              />
            </Box>
            <p>Semua mulai dengan 7 kartu.</p>
          </>
        ),
      },
      {
        id: "susunan",
        name: "Susunan",
        line: "Dua cara merapikan",
        art: <Ic n="grid" />,
        body: (
          <>
            <Box tint="sun">
              <Pick
                label="Susunan"
                items={[
                  {
                    name: "Kembar",
                    art: <Cards cards={[pc(8, 0), pc(8, 2), pc(8, 3)]} />,
                    say: "Tiga atau empat kartu berangka sama.",
                  },
                  {
                    name: "Seri",
                    art: <Cards cards={[pc(5, 2), pc(6, 2), pc(7, 2)]} />,
                    say: "Tiga kartu atau lebih, berurutan dan satu lambang.",
                  },
                  {
                    name: "Seri As",
                    art: <Cards cards={[pc(12, 1), pc(13, 1), pc(14, 1)]} />,
                    say: "As boleh di atas K, atau di bawah 2. Tidak boleh memutar K-A-2.",
                  },
                ]}
              />
            </Box>
            <Box title="Jadi atau belum?" tint="leaf">
              <Quiz
                questions={[
                  {
                    art: <Cards cards={[pc(9, 2), pc(10, 3), pc(11, 2)]} />,
                    ask: "9, 10, J ini seri?",
                    options: [
                      { name: "Seri", why: "Yang tengah lambangnya beda." },
                      {
                        name: "Belum",
                        ok: true,
                        why: "Seri harus satu lambang.",
                      },
                    ],
                  },
                  {
                    art: <Cards cards={[pc(14, 3), pc(15, 3), pc(3, 3)]} />,
                    ask: "As, 2, 3 sekop?",
                    options: [
                      {
                        name: "Seri",
                        ok: true,
                        why: "As boleh jadi yang paling bawah.",
                      },
                      { name: "Belum", why: "As bisa dihitung di bawah 2." },
                    ],
                  },
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "akhir",
        name: "Akhir",
        line: "Kalau tidak ada yang tutup",
        art: <Ic n="clock" />,
        body: (
          <>
            <p>
              Saat tumpukan habis, yang nilai kartu sisanya paling kecil menang.
            </p>
            <Box title="Nilai kartu sisa" tint="sea">
              <p>
                <b>As</b> 11, <b>K Q J 10</b> 10, lainnya sesuai angkanya.
              </p>
            </Box>
            <p>Angka sisa dan susunanmu dihitung otomatis di layar.</p>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Cepat tutup",
        body: (
          <Tips
            items={[
              [
                "trash",
                "Buang yang besar",
                "Kartu besar tanpa teman paling mahal.",
              ],
              [
                "star",
                "Simpan yang bercabang",
                "Dua 7 atau 6-7 satu lambang punya banyak peluang.",
              ],
              [
                "eye",
                "Lihat buangan lawan",
                "Jangan beri kartu yang cocok dengan yang dia pungut.",
              ],
              [
                "swap",
                "Pungut seperlunya",
                "Semua orang melihat apa yang kamu ambil.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

// ---------- Cangkul ----------

export const CangkulGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Cangkulan"
    color="#5a3d1e"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Ikuti lambangnya",
        body: (
          <>
            <Goal
              art={<Ic n="cards" />}
              top="7 kartu di tangan,"
              big="habiskan duluan"
            />
            <Box title="Satu putaran" tint="leaf">
              <Story
                steps={[
                  {
                    art: <Cards cards={[pc(7, 2)]} />,
                    say: "Yang keluar hati. Semua harus mengeluarkan hati.",
                    tap: "Semua main",
                  },
                  {
                    art: <Cards cards={[pc(7, 2), pc(11, 2), pc(4, 2)]} />,
                    say: "J paling tinggi. As tertinggi, 2 terendah.",
                    tap: "Lalu?",
                    sound: "coin",
                  },
                  {
                    art: <Cards cards={[pc(9, 1)]} />,
                    say: "Pemilik J membuka putaran baru dengan kartu apa saja.",
                    sound: "card",
                  },
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "cangkul",
        name: "Cangkul",
        line: "Tidak punya lambangnya",
        art: <Ic n="warn" />,
        body: (
          <>
            <Box title="Gali sampai dapat" tint="sun">
              <Story
                steps={[
                  {
                    art: <Cards cards={[pc(8, 3)]} />,
                    say: "Sekop keluar, dan kamu tidak punya sekop.",
                    tap: "Cangkul",
                  },
                  {
                    art: <Cards cards={[pc(5, 0), pc(12, 2), pc(4, 3)]} />,
                    say: "Kamu mengambil terus sampai dapat sekop, lalu memainkannya.",
                    sound: "card",
                  },
                ]}
              />
            </Box>
            <p>
              Kalau tumpukan sudah habis dan tetap tidak punya, ambil semua
              kartu di meja.
            </p>
            <More>
              <li>
                Kalau tumpukan habis dan kartu cuma berputar terlalu lama, yang
                kartunya paling sedikit menang.
              </li>
              <li>
                Kalau waktunya habis, kartu terkecil yang sah dimainkan
                otomatis.
              </li>
            </More>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Jangan sampai menggali",
        body: (
          <Tips
            items={[
              [
                "star",
                "Pegang banyak lambang",
                "Habiskan merata supaya tidak kehabisan satu lambang.",
              ],
              [
                "attack",
                "Rebut putaran",
                "Yang membuka bebas memilih lambang.",
              ],
              ["eye", "Ingat siapa yang menggali", "Buka lagi lambang itu."],
              [
                "trash",
                "Akhir permainan",
                "Simpan kartu tinggi untuk merebut giliran terakhir.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

// ---------- Poker ----------

const RANKS: { name: string; cards: PCard[]; say: string }[] = [
  {
    name: "SF",
    cards: [pc(6, 3), pc(7, 3), pc(8, 3), pc(9, 3), pc(10, 3)],
    say: "Straight flush: berurutan dan satu lambang. Paling kuat.",
  },
  {
    name: "Four",
    cards: [pc(9, 0), pc(9, 1), pc(9, 2), pc(9, 3), pc(4, 0)],
    say: "Empat angka sama.",
  },
  {
    name: "Full house",
    cards: [pc(12, 0), pc(12, 1), pc(12, 2), pc(5, 3), pc(5, 0)],
    say: "Tris ditambah pair.",
  },
  {
    name: "Flush",
    cards: [pc(3, 2), pc(6, 2), pc(9, 2), pc(11, 2), pc(14, 2)],
    say: "Lima satu lambang.",
  },
  {
    name: "Straight",
    cards: [pc(5, 0), pc(6, 3), pc(7, 1), pc(8, 2), pc(9, 0)],
    say: "Lima berurutan.",
  },
  {
    name: "Tris",
    cards: [pc(8, 0), pc(8, 1), pc(8, 2), pc(13, 3), pc(4, 0)],
    say: "Tiga angka sama.",
  },
  {
    name: "Dua pair",
    cards: [pc(10, 0), pc(10, 1), pc(6, 2), pc(6, 3), pc(14, 0)],
    say: "Dua pasang.",
  },
  {
    name: "Pair",
    cards: [pc(11, 0), pc(11, 2), pc(3, 1), pc(7, 3), pc(9, 0)],
    say: "Sepasang.",
  },
  {
    name: "Tinggi",
    cards: [pc(14, 3), pc(11, 0), pc(8, 1), pc(5, 2), pc(3, 0)],
    say: "Tidak ada apa-apa, dilihat kartu tertingginya.",
  },
];

export const PokerGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Poker"
    color="#14532d"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Texas Hold'em",
        body: (
          <>
            <Goal
              art={<Ic n="coin" />}
              top="Kumpulkan"
              big="chip terbanyak"
              bottom={`setelah ${PK_HANDS} tangan`}
            />
            <Box title="Satu tangan" tint="sea">
              <Story
                steps={[
                  {
                    art: <Cards cards={[pc(14, 3), pc(13, 3)]} size={46} />,
                    say: "Kamu dapat 2 kartu rahasia. Lalu taruhan pertama.",
                    tap: "Flop",
                  },
                  {
                    art: (
                      <Cards
                        cards={[pc(12, 3), pc(5, 0), pc(9, 2)]}
                        size={46}
                      />
                    ),
                    say: "Tiga kartu meja dibuka untuk semua. Taruhan lagi.",
                    tap: "Turn",
                    sound: "card",
                  },
                  {
                    art: (
                      <Cards
                        cards={[pc(12, 3), pc(5, 0), pc(9, 2), pc(11, 3)]}
                        size={46}
                      />
                    ),
                    say: "Kartu keempat. Taruhan lagi.",
                    tap: "River",
                    sound: "card",
                  },
                  {
                    art: (
                      <Cards
                        cards={[
                          pc(12, 3),
                          pc(5, 0),
                          pc(9, 2),
                          pc(11, 3),
                          pc(10, 3),
                        ]}
                        size={46}
                      />
                    ),
                    say: "Kartu kelima. Yang bertahan adu 5 kartu terbaik dari 7. Kamu: straight flush!",
                    sound: "coin",
                  },
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "taruhan",
        name: "Taruhan",
        line: "Saat giliranmu",
        art: <Ic n="coin" />,
        body: (
          <>
            <Tips
              items={[
                ["no", "Fold", "Buang kartu, keluar dari tangan ini."],
                [
                  "yes",
                  "Check atau Call",
                  "Check kalau belum ada yang harus dibayar, Call untuk menyamakan.",
                ],
                [
                  "bolt",
                  "Raise",
                  "Naikkan taruhan. Geser untuk memilih jumlahnya.",
                ],
                [
                  "warn",
                  "All-in",
                  "Semua chipmu. Menang hanya sebesar bagian yang kamu samakan.",
                ],
              ]}
            />
            <Box title="Blind" tint="sun">
              <p>
                Dua pemain wajib pasang dulu: 10 dan 20. Jumlahnya{" "}
                <b>dobel tiap 4 tangan</b>.
              </p>
            </Box>
            <p>
              Mulai dengan {STACK} chip. Menang juga kalau semua lawan fold,
              tanpa membuka kartu.
            </p>
          </>
        ),
      },
      {
        id: "urutan",
        name: "Urutan",
        line: "Dari yang paling kuat",
        art: <Ic n="star" />,
        body: (
          <>
            <Box tint="sun">
              <p>Ketuk untuk melihat contohnya. Urutannya kiri ke kanan.</p>
              <Pick
                label="Kartu terbaik"
                start={8}
                items={RANKS.map((r) => ({
                  name: r.name,
                  art: <Cards cards={r.cards} size={46} />,
                  say: r.say,
                }))}
              />
            </Box>
            <p>
              Di layar tertulis kartu terbaikmu saat ini, jadi tidak perlu
              dihafal.
            </p>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Sabar itu untung",
        body: (
          <Tips
            items={[
              ["no", "Jelek? Fold", "Tidak semua tangan harus diikuti."],
              [
                "eye",
                "Lihat cara lawan",
                "Yang tiba-tiba raise besar biasanya punya sesuatu.",
              ],
              ["hide", "Sesekali gertak", "Jangan sering-sering."],
              [
                "clock",
                "Perhatikan blind",
                "Makin naik, makin tidak bisa menunggu.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);
