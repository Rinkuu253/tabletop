// Panduan Juragan Permata. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import {
  BOX,
  CARDS,
  CHEST,
  FIRST,
  GEMS,
  goalOfPermata,
  KINDS,
  LATER,
  orderText,
  ORDERS,
  PERKS,
  REFILL,
  SALE_MAX,
  TRAY_MAX,
  type Perk,
} from "../../server/src/permata-cards";
import { Book, Box, Goal, Ic, Slide, Steps, Story, Tips } from "./panduan";
import { CardArt, Gem, PerkIcon } from "./permataart";
import "./permata.css";

const jewel = CARDS.find((c) => c.row === 1 && c.points === 5)!,
  crew = CARDS.find((c) => c.row === 0 && c.gem === 1)!;
export const PermataGuide = ({
  onClose,
  alert,
}: {
  onClose: () => void;
  alert?: string;
}) => (
  <Book
    onClose={onClose}
    alert={alert}
    title="Panduan Juragan Permata"
    color="#4b2f86"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Dari permata jadi perhiasan",
        art: <Gem g={KINDS[0]} />,
        body: (
          <>
            <Goal
              art={<Ic n="trophy" />}
              top="Sampai"
              big={`${goalOfPermata("normal")} poin`}
              bottom={`(${goalOfPermata("kilat")} di permainan singkat). Putaran diselesaikan, poin terbanyak menang`}
            />
            <Box title="Giliranmu, pilih satu" tint="sun">
              <Steps
                items={[
                  [
                    "gift",
                    "Ambil satu nampan",
                    "Semua permata di atasnya jadi milikmu.",
                  ],
                  [
                    "coin",
                    "Beli satu kartu",
                    "Perajin atau perhiasan, dibayar permata.",
                  ],
                ]}
              />
            </Box>
            <Box title="Permata">
              <div className="pg-gems">
                {KINDS.map((g) => (
                  <span key={g}>
                    <Gem g={g} />
                    {GEMS[g].name}
                  </span>
                ))}
              </div>
              <p>
                Kotakmu muat <b>{BOX} butir</b>. Kalau lebih, kembalikan
                sisanya.
              </p>
            </Box>
          </>
        ),
      },
      {
        id: "nampan",
        name: "Nampan",
        line: "Dibiarkan, makin penuh",
        art: <Ic n="gift" />,
        body: (
          <>
            <Box title="Nampan yang tidak dilirik" tint="sea">
              <Slide
                label={(n) => (
                  <>
                    <b>{n} giliran</b> paling lama ditinggal
                  </>
                )}
                min={0}
                max={TRAY_MAX - REFILL}
                start={1}
              >
                {(n) => (
                  <>
                    <div
                      className="pg-gems"
                      style={{ justifyContent: "center" }}
                    >
                      {Array.from({ length: REFILL + n }, (_, i) => (
                        <span key={i}>
                          <Gem g={KINDS[i % KINDS.length]} />
                        </span>
                      ))}
                    </div>
                    <p className="rg-say">
                      Isinya {REFILL + n} butir
                      {REFILL + n === TRAY_MAX ? ", sudah mentok." : "."}
                    </p>
                  </>
                )}
              </Slide>
            </Box>
            <Tips
              items={[
                [
                  "turn",
                  "Diambil",
                  `Langsung diisi lagi ${REFILL} butir acak.`,
                ],
                [
                  "clock",
                  "Ditinggal",
                  `Tiap giliran berakhir, nampan terlama dapat 1 butir, sampai ${TRAY_MAX}.`,
                ],
                ["eye", "Rebutan", "Tunggu terlalu lama, lawan yang ambil."],
              ]}
            />
          </>
        ),
      },
      {
        id: "kartu",
        name: "Kartu",
        line: "Perajin dan perhiasan",
        body: (
          <>
            <Box tint="leaf">
              <div className="pg-card">
                <i style={{ background: GEMS[crew.gem].c }}>
                  <CardArt id={crew.id} />
                </i>
                <p>
                  <b>Perajin</b> membuat satu jenis permata 1 butir lebih murah
                  seterusnya. Dua perajin yang sama: 2 butir.
                </p>
              </div>
            </Box>
            <Box tint="sun">
              <div className="pg-card">
                <i style={{ background: GEMS[jewel.gem].c }}>
                  <CardArt id={jewel.id} />
                </i>
                <p>
                  <b>Perhiasan</b> memberi poin, dan jenisnya dihitung untuk
                  pesanan.
                </p>
              </div>
            </Box>
            <Tips
              items={[
                [
                  "yes",
                  "Harga untukmu",
                  "Angka di kartu sudah dikurangi potongan perajinmu.",
                ],
                [
                  "swap",
                  "Permata kurang?",
                  "Tiap butir yang kurang boleh diganti 2 butir apa saja.",
                ],
                [
                  "bolt",
                  "Obral",
                  `Kartu paling kanan 1 butir lebih murah. Belum laku tiap putaran, potongannya naik sampai ${SALE_MAX}.`,
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "ahli",
        name: "Keahlian",
        line: "Perajin istimewa",
        art: <Ic n="star" />,
        body: (
          <>
            <p>
              Beberapa kartu perajin tidak memotong harga, tapi memberi
              keahlian. Cukup dimiliki sekali.
            </p>
            {(Object.keys(PERKS) as Perk[]).map((k) => (
              <Box key={k}>
                <div className="pg-card">
                  <i style={{ background: "#e8d6b8" }}>
                    <PerkIcon perk={k} />
                  </i>
                  <p>
                    <b>{PERKS[k].name}.</b> {PERKS[k].about}
                    {PERKS[k].points > 0 &&
                      ` Nilainya ${PERKS[k].points} poin.`}
                  </p>
                </div>
              </Box>
            ))}
          </>
        ),
      },
      {
        id: "pesanan",
        name: "Pesanan",
        line: "Bonus poin",
        art: <Ic n="flag" />,
        body: (
          <>
            <Box title="Tiga pesanan terbuka" tint="sun">
              <Story
                steps={[
                  {
                    art: <Ic n="people" />,
                    say: "Semua orang mengejar pesanan yang sama.",
                    tap: "Kamu duluan",
                  },
                  {
                    art: <Ic n="trophy" />,
                    say: (
                      <>
                        Yang pertama dapat <b>{FIRST} poin</b>.
                      </>
                    ),
                    tap: "Lawan menyusul",
                    sound: "coin",
                  },
                  {
                    art: <Ic n="coin" />,
                    say: (
                      <>
                        Yang menyusul dapat {LATER} poin. Kartunya tetap milikmu
                        dan bisa dipakai lagi.
                      </>
                    ),
                  },
                ]}
              />
            </Box>
            <p>
              Kamu juga punya satu <b>pesanan rahasia</b> senilai {FIRST} poin.
              Lawan baru melihatnya setelah terpenuhi.
            </p>
            <table>
              <tbody>
                {ORDERS.map((o) => (
                  <tr key={o.name}>
                    <td>
                      <b>{o.name}</b>
                    </td>
                    <td className="pg-need">{orderText(o)}</td>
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
        line: "Juragan cerdas",
        body: (
          <Tips
            items={[
              [
                "people",
                "Perajin dulu",
                "2 atau 3 di awal. Belakangan tidak sempat balik modal.",
              ],
              [
                "goal",
                "Cocokkan",
                "Pilih perhiasan yang permatanya sesuai perajinmu.",
              ],
              [
                "eye",
                "Intip lawan",
                "Sebelum menunggu obral. Kalau dia sudah mampu, kartunya belum tentu masih ada.",
              ],
              [
                "gift",
                "Peti Jati",
                `Kotakmu muat ${BOX + CHEST} butir, pas untuk perhiasan 7 poin.`,
              ],
            ]}
          />
        ),
      },
    ]}
  />
);
