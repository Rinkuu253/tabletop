// Panduan Menara Kartu. Angkanya diambil dari data.ts supaya tidak pernah beda dengan hitungannya.
import { Box, Goal, Ic, Pick, Slide, Tips } from "../../../panduan";
import type { Chapter } from "../../kit";
import { Face, FLOOR, Icon } from "./art";
import { COMBOS, KOKOH, MATS, type Mat, type Suit } from "./data";

type X = [number, Suit];
const Cards = ({ c }: { c: X[] }) => (
  <span className="mk-few" aria-hidden="true">
    {c.map(([r, s], i) => (
      <Face key={i} r={r} s={s} />
    ))}
  </span>
);
const SAMPLE: X[][] = [
  [[14, 0]],
  [
    [9, 1],
    [9, 2],
  ],
  [
    [12, 0],
    [12, 1],
    [5, 2],
    [5, 3],
  ],
  [
    [7, 0],
    [7, 1],
    [7, 3],
  ],
  [
    [5, 0],
    [6, 1],
    [7, 2],
    [8, 3],
    [9, 0],
  ],
  [
    [2, 1],
    [6, 1],
    [9, 1],
    [11, 1],
    [13, 1],
  ],
  [
    [13, 0],
    [13, 1],
    [13, 2],
    [4, 1],
    [4, 3],
  ],
  [
    [8, 0],
    [8, 1],
    [8, 2],
    [8, 3],
  ],
  [
    [6, 2],
    [7, 2],
    [8, 2],
    [9, 2],
    [10, 2],
  ],
];
export const GUIDE: Chapter[] = [
  {
    id: "main",
    name: "Cara main",
    line: "Bangun menara kartu",
    body: (
      <>
        <Goal
          art={<Ic n="flag" />}
          top="Capai"
          big="target tinggi"
          bottom="sebelum jatah susunmu habis"
        />
        <Box title="Susun 1 sampai 5 kartu" tint="sun">
          <Cards c={SAMPLE[1]} />
          <p>
            Pilih kombinasi poker, tekan <b>Susun</b>. Jadi satu lantai.
            Tingginya <b className="mk-p">poin</b> ×{" "}
            <b className="mk-k">kali</b>: Pair 9 ini (20 + 9 + 9) × 2 ={" "}
            <b>76</b>.
          </p>
        </Box>
        <Tips
          items={[
            ["turn", "Kartu jelek?", "Tukar yang tidak perlu."],
            [
              "coin",
              "Lolos babak",
              "Dapat koin untuk kartu sakti, yang membuat menaramu makin tinggi.",
            ],
            ["warn", "Badai", "Ada 6 tingkat, tiap babak ketiga datang badai."],
          ]}
        />
      </>
    ),
  },
  {
    id: "kokoh",
    name: "Kokoh",
    line: "Besar di bawah, kecil di atas",
    art: <Ic n="shield" />,
    body: (
      <>
        <Box title="Kokoh atau goyah?" tint="sea">
          <Pick
            label="Susunan"
            items={[
              {
                name: "Kokoh",
                art: (
                  <div className="mk-demo" aria-hidden="true">
                    <div>
                      {[
                        [1, "Pair +4"],
                        [2, "Dua Pair +2"],
                        [5, "Flush"],
                      ].map(([c, t]) => (
                        <span
                          key={t}
                          style={{ background: FLOOR[c as number] }}
                        >
                          {t}
                        </span>
                      ))}
                      <b>Kokoh</b>
                    </div>
                  </div>
                ),
                say: (
                  <>
                    Lantai yang <b>sama atau lebih kecil</b> dari bawahnya
                    berdiri kokoh. Tiap kokoh beruntun menambah kali: +{KOKOH},
                    +{KOKOH * 2}, +{KOKOH * 3}.
                  </>
                ),
              },
              {
                name: "Goyah",
                art: (
                  <div className="mk-demo" aria-hidden="true">
                    <div>
                      {[
                        [5, "Flush"],
                        [1, "Pair"],
                      ].map(([c, t]) => (
                        <span
                          key={t}
                          className={c === 5 ? "lean" : ""}
                          style={{ background: FLOOR[c as number] }}
                        >
                          {t}
                        </span>
                      ))}
                      <b>Goyah</b>
                    </div>
                  </div>
                ),
                say: "Yang besar di atas yang kecil membuatnya goyah. Lantainya tetap dihitung, tapi bonusnya mulai dari nol.",
              },
            ]}
          />
        </Box>
        <p>
          Jadi mulai dari yang besar, lalu mengecil. Atau cari kartu sakti yang
          justru suka menara goyah.
        </p>
      </>
    ),
  },
  {
    id: "kombinasi",
    name: "Kombinasi",
    body: (
      <>
        <p>
          Dari yang terkecil. Angka di kanan: poin × kali di tingkat 1, sebelum
          nilai kartunya ditambahkan.
        </p>
        <ul className="mk-combos">
          {COMBOS.slice(0, 9).map((c, i) => (
            <li key={c.name}>
              <div>
                <b>{c.name}</b>
                <small>{c.need}</small>
              </div>
              <em>
                {c.poin} × {c.kali}
              </em>
              <Cards c={SAMPLE[i]} />
            </li>
          ))}
        </ul>
        <p>
          Nilai kartu: angka sesuai angkanya, J 11, Q 12, K 13, As 15. As bisa
          dipakai di bawah 2 atau di atas K.
        </p>
      </>
    ),
  },
  {
    id: "pasar",
    name: "Pasar",
    line: "Belanja kartu sakti",
    art: <Ic n="coin" />,
    body: (
      <>
        <Tips
          items={[
            [
              <Icon sakti="mandor" />,
              "Kartu sakti",
              "Bekerja sendiri tiap kamu menyusun, dari kiri ke kanan, jadi taruh yang mengalikan di kanan. Ketuk untuk menggeser atau menjual.",
            ],
            [
              <Icon denah={0} />,
              "Denah",
              "Menaikkan tingkat satu kombinasi seterusnya.",
            ],
            [
              <Icon alat="palu" />,
              "Alat",
              "Disimpan di tas, sekali pakai. Untuk mengubah kartu: pilih kartunya dulu, lalu ketuk alatnya.",
            ],
            [
              <Icon izin="slot" />,
              "Izin",
              "Muncul sesudah badai, berlaku sampai selesai.",
            ],
          ]}
        />
        <Box title="Bunga tabungan" tint="sun">
          <Slide
            label={(n) => (
              <>
                Koin disimpan: <b>{n}</b>
              </>
            )}
            min={0}
            max={35}
            start={10}
          >
            {(n) => (
              <div className="rg-facts wide">
                <span>
                  <b>+{Math.min(5, Math.floor(n / 5))}</b>koin di akhir babak
                </span>
              </div>
            )}
          </Slide>
          <p>
            Tiap 5 koin berbunga 1, paling banyak 5. Sisa susun juga dibayar 1
            koin.
          </p>
        </Box>
        <Box title="Bahan kartu">
          <ul className="mk-mats">
            {(Object.keys(MATS) as Mat[]).map((m) => (
              <li key={m}>
                <Face r={8} s={0} m={m} />
                <p>
                  <b>{MATS[m].name}</b>: {MATS[m].about}.
                </p>
              </li>
            ))}
          </ul>
        </Box>
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Menara paling tinggi",
    body: (
      <Tips
        items={[
          [
            "goal",
            "Punya andalan",
            "Satu atau dua kombinasi, lalu belanja untuk itu.",
          ],
          [
            "bolt",
            "Seimbangkan",
            "Menambah kali berharga kalau poinmu sudah besar, dan sebaliknya. Yang mengalikan paling berharga di tingkat akhir.",
          ],
          [
            "turn",
            "Tukar dulu",
            "Sebelum menyusun. Sisa susun jadi koin, sisa tukar tidak.",
          ],
          [
            "trash",
            "Dek tipis",
            "Lebih gampang ditebak. Palu Godam membuang kartu kecil.",
          ],
          ["eye", "Intip Dek", "Lihat kartu apa yang belum keluar."],
          [
            "warn",
            "Badai berpasangan",
            "Pilih yang paling tidak mengganggu andalanmu.",
          ],
        ]}
      />
    ),
  },
];
