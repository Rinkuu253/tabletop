// Panduan Macanan dan Surakarta.
import type { ReactNode } from "react";
import { QUIET as MC_QUIET } from "../../server/src/macanan";
import { at, SETUP } from "../../server/src/macanan-board";
import { TRACKS } from "../../server/src/surakarta-board";
import {
  Batu,
  Macan,
  MacananLines,
  Orang,
  SurakartaLines,
  trace,
} from "./jawaart";
import { Book, Box, Goal, Ic, Pick, Steps, Story, Tips } from "./panduan";
import "./jawa.css";

type Props = { onClose: () => void; alert?: string };
const xy = (x: number, y: number) => `translate(${x} ${y})`;

const Board = ({ label, children }: { label: string; children: ReactNode }) => (
  <svg
    className="mc-board g-pic"
    viewBox="-.6 -2.6 5.200 9.200"
    style={{ maxWidth: 190 }}
    role="img"
    aria-label={label}
  >
    <rect
      x="-.55"
      y="-2.55"
      width="5.100"
      height="9.100"
      rx=".3"
      className="jw-slab"
    />
    <MacananLines />
    {children}
  </svg>
);

const Jump = ({ men, eaten = false }: { men: number; eaten?: boolean }) => (
  <Board
    label={
      eaten ? "Macan sudah mendarat di seberang" : `Macan di depan ${men} orang`
    }
  >
    {!eaten &&
      Array.from({ length: men }, (_, i) => (
        <g key={i} transform={xy(i + 1, 2)}>
          <Orang />
        </g>
      ))}
    <g transform={xy(eaten ? men + 1 : 0, 2)}>
      <Macan />
    </g>
    {!eaten && <circle cx={men + 1} cy="2" r=".22" className="jw-aim" />}
  </Board>
);
const Face = ({ children }: { children: ReactNode }) => (
  <svg viewBox="-.5 -.5 1 1" aria-hidden="true">
    {children}
  </svg>
);

export const MacananGuide = (p: Props) => (
  <Book
    {...p}
    title="Panduan Macanan"
    color="#7a4a12"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Macan lawan warga",
        art: (
          <Face>
            <Macan />
          </Face>
        ),
        body: (
          <>
            <Box title="Pilih pihakmu" tint="sun">
              <Pick
                label="Pihak"
                items={[
                  {
                    name: "Orang",
                    art: (
                      <Face>
                        <Orang />
                      </Face>
                    ),
                    say: "Menang kalau semua macan terkepung dan tidak bisa bergerak maupun menerkam.",
                  },
                  {
                    name: "Macan",
                    art: (
                      <Face>
                        <Macan />
                      </Face>
                    ),
                    say: "Menang kalau orangnya tinggal terlalu sedikit untuk mengepung.",
                  },
                ]}
              />
            </Box>
            <Box>
              <Board label="Susunan awal dengan satu macan">
                {[1, 2, 3].flatMap((y) =>
                  [1, 2, 3].map((x) => (
                    <g key={`${x}${y}`} transform={xy(x, y)}>
                      <Orang />
                    </g>
                  )),
                )}
                <g transform={xy(2, -1)}>
                  <Macan />
                </g>
              </Board>
            </Box>
            <Box title="Giliran">
              <Steps
                items={[
                  [
                    <Face>
                      <Macan />
                    </Face>,
                    "Macan mulai",
                    "Menaruh bidaknya di titik kosong mana saja.",
                  ],
                  [
                    <Face>
                      <Orang />
                    </Face>,
                    "Orang turun satu-satu",
                    "Setelah semua turun, baru boleh menggeser.",
                  ],
                  ["move", "Geser satu titik", "Mengikuti garis."],
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "terkam",
        name: "Terkam",
        line: "Cuma macan yang makan",
        art: <Ic n="attack" />,
        body: (
          <>
            <Box title="Lihat macannya lompat" tint="clove">
              <Story
                steps={[
                  {
                    art: <Jump men={3} />,
                    say: "Tiga orang sebaris, dan titik di belakangnya kosong.",
                    tap: "Terkam!",
                  },
                  {
                    art: <Jump men={3} eaten />,
                    say: "Semua yang dilompati keluar. Satu giliran cuma satu terkaman.",
                    sound: "bad",
                  },
                ]}
              />
            </Box>
            <Box title="Aman atau tidak?" tint="leaf">
              <Pick
                label="Jumlah macan"
                items={[
                  {
                    name: "1 macan",
                    art: <Jump men={1} />,
                    say: (
                      <>
                        Deretannya harus <b>ganjil</b>: 1, 3, atau 5 orang. Dua
                        berjejer aman.
                      </>
                    ),
                  },
                  {
                    name: "2 macan",
                    art: <Jump men={2} />,
                    say: (
                      <>
                        Deretannya harus <b>genap</b>: 2 atau 4 orang. Satu
                        orang sendirian aman.
                      </>
                    ),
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
        line: "Dua cara main",
        art: <Ic n="turn" />,
        body: (
          <>
            <Pick
              label="Mode"
              items={[
                {
                  name: `1 macan lawan ${SETUP[1].men}`,
                  art: (
                    <Face>
                      <Macan />
                    </Face>
                  ),
                  say: `Sembilan orang sudah berkumpul di tengah, sisanya turun satu-satu. Macan menang kalau orangnya tinggal ${SETUP[1].low} atau kurang.`,
                },
                {
                  name: `2 macan lawan ${SETUP[2].men}`,
                  art: (
                    <div className="rg-facts wide">
                      <span>
                        <Face>
                          <Macan />
                        </Face>
                      </span>
                      <span>
                        <Face>
                          <Macan />
                        </Face>
                      </span>
                    </div>
                  ),
                  say: `Papan mulai kosong, kedua pihak bergantian menaruh bidak. Macan menang kalau orangnya tinggal ${SETUP[2].low}.`,
                },
              ]}
            />
            <p>
              Semua orang sudah turun dan {MC_QUIET / 2} giliran berlalu tanpa
              terkaman? Seri.
            </p>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Kepung atau terkam",
        body: (
          <Tips
            items={[
              [
                <Face>
                  <Orang />
                </Face>,
                "Orang: maju rapat",
                "Jangan sisakan titik kosong di belakang deretan yang bisa dilompati.",
              ],
              [
                <Face>
                  <Orang />
                </Face>,
                "Orang: giring ke sudut",
                "Di segitiga atau sudut, jalan macan sedikit.",
              ],
              [
                <Face>
                  <Macan />
                </Face>,
                "Macan: di tengah",
                "Garisnya paling banyak di sana.",
              ],
              [
                <Face>
                  <Macan />
                </Face>,
                "Macan: ancam ganda",
                "Cari posisi dengan dua terkaman sekaligus.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);

/** Contoh makan: dari kolom kiri, lewat lingkaran sudut, ke baris atas */
const demo = () => {
  const t = TRACKS[0],
    i = t.findIndex((s) => s.p === at6(1, 3));
  return Array.from({ length: 24 }, (_, k) => t[(i + k) % 24]);
};
const at6 = (x: number, y: number) => y * 6 + x;
function sample() {
  const route = demo(),
    end = route.findIndex((s, k) => k > 0 && s.loop);
  const cut = route.slice(0, end + 3);
  return { route: cut, from: cut[0].p, to: cut[cut.length - 1].p };
}

export const SurakartaGuide = (p: Props) => {
  const s = sample(),
    pos = (q: number) => xy(q % 6, Math.floor(q / 6));
  const Sk = ({ label, children }: { label: string; children: ReactNode }) => (
    <svg
      className="sk-board g-pic"
      viewBox="-2.400 -2.400 9.800 9.800"
      style={{ maxWidth: 270 }}
      role="img"
      aria-label={label}
    >
      <rect
        x="-2.350"
        y="-2.350"
        width="9.700"
        height="9.700"
        rx=".5"
        className="jw-slab"
      />
      <SurakartaLines />
      {children}
    </svg>
  );
  const route = (
    <path
      d={`M${trace(s.route)
        .map((q) => q.join(" "))
        .join("L")}`}
      className="jw-route"
    />
  );
  return (
    <Book
      {...p}
      title="Panduan Surakarta"
      color="#8a3324"
      chapters={[
        {
          id: "dasar",
          name: "Dasar",
          line: "Habiskan bidak lawan",
          body: (
            <>
              <Goal
                art={<Ic n="goal" />}
                top="Tiap pemain punya 12 bidak."
                big="Habiskan"
                bottom="bidak lawanmu"
              />
              <Box>
                <Sk label="Susunan awal Surakarta">
                  {Array.from(
                    { length: 36 },
                    (_, q) =>
                      (q < 12 || q >= 24) && (
                        <g key={q} transform={pos(q)}>
                          <Batu side={q < 12 ? 2 : 1} />
                        </g>
                      ),
                  )}
                </Sk>
              </Box>
              <Box title="Tiap giliran pilih satu" tint="sun">
                <Steps
                  items={[
                    [
                      "move",
                      "Geser",
                      "Satu titik ke arah mana pun, lurus atau serong, ke titik kosong.",
                    ],
                    ["attack", "Makan", "Bidak lawan, lewat lingkaran sudut."],
                  ]}
                />
              </Box>
            </>
          ),
        },
        {
          id: "makan",
          name: "Makan",
          line: "Meluncur lewat lingkaran",
          art: <Ic n="attack" />,
          body: (
            <>
              <Box title="Lihat caranya" tint="sea">
                <Story
                  steps={[
                    {
                      art: (
                        <Sk label="Bidakmu dan bidak lawan">
                          <g transform={pos(s.from)}>
                            <Batu side={1} />
                          </g>
                          <g transform={pos(s.to)}>
                            <Batu side={2} />
                          </g>
                        </Sk>
                      ),
                      say: "Bidak lawan jauh di sana. Bisa dimakan?",
                      tap: "Lihat jalurnya",
                    },
                    {
                      art: (
                        <Sk label="Jalur makan lewat lingkaran sudut">
                          {route}
                          <g transform={pos(s.from)}>
                            <Batu side={1} />
                          </g>
                          <g transform={pos(s.to)}>
                            <Batu side={2} />
                          </g>
                          <circle
                            cx={s.to % 6}
                            cy={Math.floor(s.to / 6)}
                            r=".46"
                            className="jw-eat"
                          />
                        </Sk>
                      ),
                      say: (
                        <>
                          Meluncur di garis, memutar lewat{" "}
                          <b>paling sedikit satu lingkaran</b>.
                        </>
                      ),
                      tap: "Makan!",
                    },
                    {
                      art: (
                        <Sk label="Bidakmu sudah di tempat lawan">
                          <g transform={pos(s.to)}>
                            <Batu side={1} />
                          </g>
                        </Sk>
                      ),
                      say: "Mendarat di tempat bidak lawan. Saat memilih bidak, jalur makannya digambar putus-putus.",
                      sound: "coin",
                    },
                  ]}
                />
              </Box>
              <Tips
                items={[
                  ["no", "Tidak boleh melompat", "Jalurnya harus kosong."],
                  ["yes", "Sejauh apa pun", "Bahkan lewat beberapa lingkaran."],
                  [
                    "warn",
                    "Tanpa lingkaran",
                    "Tidak bisa makan, walaupun lawannya bersebelahan.",
                  ],
                  [
                    "shield",
                    "Empat pojok",
                    "Bidak di situ tidak bisa makan dan tidak bisa dimakan.",
                  ],
                ]}
              />
            </>
          ),
        },
        {
          id: "seri",
          name: "Buntu",
          line: "Kalau tidak selesai-selesai",
          art: <Ic n="clock" />,
          body: (
            <Box tint="sun">
              <p>
                30 giliran tanpa ada yang makan: yang bidaknya{" "}
                <b>lebih banyak menang</b>. Kalau sama banyak, seri.
              </p>
            </Box>
          ),
        },
        {
          id: "tips",
          name: "Tips",
          line: "Kuasai lintasan",
          body: (
            <Tips
              items={[
                [
                  "map",
                  "Dua lintasan",
                  "Merah untuk lingkaran kecil, biru untuk lingkaran besar.",
                ],
                [
                  "eye",
                  "Telusuri dulu",
                  "Ada lawan yang bisa meluncur ke titik tujuanmu?",
                ],
                [
                  "shield",
                  "Pojok aman",
                  "Tapi bidak di sana tidak membantu menyerang.",
                ],
              ]}
            />
          ),
        },
      ]}
    />
  );
};
