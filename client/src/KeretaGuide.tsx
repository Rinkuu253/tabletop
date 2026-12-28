// Panduan Kereta Nusantara. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import {
  DECK_TAKE,
  KEEP,
  KERETA,
  LAST_REL,
  LINE_POINTS,
  LOOK,
  MASINIS,
  MUATAN,
  NUMPANG,
  PERON_MAX,
  WILAYAH,
  WILAYAH_POINTS,
} from "../../server/src/kereta-map";
import { Gerbong } from "./keretaart";
import {
  Book,
  Box,
  Goal,
  Grid,
  Ic,
  Pick,
  Quiz,
  Slide,
  Steps,
  Tips,
} from "./panduan";
import "./kereta.css";

export const KeretaGuide = (p: { onClose: () => void; alert?: string }) => (
  <Book
    {...p}
    title="Panduan Kereta Nusantara"
    color="#1c5a78"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Sambungkan Nusantara",
        body: (
          <>
            <Goal
              art={<Ic n="map" />}
              top="Bangun jalur antar kota,"
              big="poin terbanyak"
              bottom="di akhir menang"
            />
            <Box title="Tiap giliran, pilih satu" tint="sun">
              <Pick
                label="Aksi"
                items={[
                  {
                    name: "Peron",
                    art: <Ic n="cards" />,
                    say: (
                      <>
                        <b>Ambil satu peron.</b> Semua kartu di situ jadi
                        punyamu, lalu tiap peron bertambah satu, paling banyak{" "}
                        {PERON_MAX}.
                      </>
                    ),
                  },
                  {
                    name: "Tertutup",
                    art: <Ic n="hide" />,
                    say: (
                      <>
                        <b>Ambil {DECK_TAKE} kartu tertutup.</b> Lawan tidak
                        tahu isinya.
                      </>
                    ),
                  },
                  {
                    name: "Bangun",
                    art: <Swatch c={MUATAN[2].c} />,
                    say: (
                      <>
                        <b>Bangun satu jalur.</b> Ketuk jalurnya di peta, pilih
                        bayarannya, lalu tekan Bangun.
                      </>
                    ),
                  },
                  {
                    name: "Rute",
                    art: <Ic n="map" />,
                    say: (
                      <>
                        <b>Ambil rute baru.</b> Lihat {LOOK}, simpan paling
                        sedikit satu.
                      </>
                    ),
                  },
                ]}
              />
            </Box>
            <p>Di awal semua memilih rute rahasia, paling sedikit {KEEP}.</p>
          </>
        ),
      },
      {
        id: "jalur",
        name: "Jalur",
        line: "Panjang itu mahal poin",
        art: <Ic n="move" />,
        body: (
          <>
            <Box title="Tiga macam jalur" tint="sea">
              <Pick
                label="Jenis jalur"
                items={[
                  {
                    name: "Berwarna",
                    art: <Swatch c={MUATAN[2].c} />,
                    say: "Bayar dengan muatan sewarna.",
                  },
                  {
                    name: "Abu-abu",
                    art: <Swatch c="#7c8494" />,
                    say: "Muatan apa saja, asal semuanya sejenis.",
                  },
                  {
                    name: "Laut",
                    art: <Swatch c="#1c6478" sea />,
                    say: "Garis putus-putus. Boleh campur muatan, tapi satu kartu lebih banyak.",
                  },
                ]}
              />
            </Box>
            <Box title="Poin menurut panjangnya" tint="sun">
              <Slide
                label={(n) => (
                  <>
                    Jalur <b>{n} petak</b> butuh {n} kartu dan {n} rel
                  </>
                )}
                min={1}
                max={LINE_POINTS.length - 1}
                start={3}
              >
                {(n) => (
                  <div className="rg-facts wide">
                    <span>
                      <b>{LINE_POINTS[n]}</b>poin
                    </span>
                  </div>
                )}
              </Slide>
            </Box>
            <p>
              Bertiga atau kurang, satu jalur cuma untuk satu pemain. Berempat
              atau berlima muat dua, dan yang kedua membayar satu kartu lebih.
            </p>
          </>
        ),
      },
      {
        id: "kartu",
        name: "Muatan",
        line: "Kartu muatan",
        body: (
          <>
            <Grid
              items={MUATAN.map((m, k) => ({
                art: (
                  <span className="kt-cars">
                    <Gerbong k={k} />
                  </span>
                ),
                name: m.name,
                about: k === MASINIS ? "Bisa jadi muatan apa pun" : undefined,
              }))}
            />
            <p>
              Saat membayar, ketuk gerbong di rangkaianmu untuk mengganti kartu
              yang dipakai.
            </p>
          </>
        ),
      },
      {
        id: "rute",
        name: "Rute",
        line: "Janji yang harus ditepati",
        art: <Ic n="flag" />,
        body: (
          <>
            <Box title="Rute rahasia" tint="clove">
              <Quiz
                questions={[
                  {
                    art: <Ic n="warn" />,
                    ask: "Sampai akhir, dua kota rutemu tidak tersambung.",
                    options: [
                      { name: "Tidak dapat", why: "Lebih pedas dari itu." },
                      {
                        name: "Poinnya minus",
                        ok: true,
                        why: "Dikurangi sebanyak nilai rutenya.",
                      },
                    ],
                  },
                ]}
              />
              <p>Ketuk rutenya untuk melihat jalan terdekat di peta.</p>
            </Box>
            <Tips
              items={[
                [
                  "bolt",
                  "Pesanan kilat",
                  "Dua pesanan terbuka. Yang duluan menyambung langsung dapat poin. Gagal tidak mengurangi.",
                ],
                [
                  "swap",
                  "Numpang",
                  `Kurang satu jalur? Tetap jadi kalau jalur itu punya lawan. Bayar ${NUMPANG} poin ke pemiliknya, dihitung otomatis di akhir.`,
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "akhir",
        name: "Akhir",
        line: "Peluit terakhir",
        art: <Ic n="clock" />,
        body: (
          <>
            <Box tint="sun">
              <p>
                Rel seseorang tinggal <b>{LAST_REL} atau kurang</b>: peluit
                berbunyi. Putaran diselesaikan, lalu semua dapat satu giliran
                lagi.
              </p>
            </Box>
            <Box title="Keliling wilayah" tint="leaf">
              <Slide
                label={(n) => (
                  <>
                    Jaringan terluasmu singgah di <b>{n} wilayah</b>
                  </>
                )}
                min={2}
                max={WILAYAH_POINTS.length - 1}
                start={3}
              >
                {(n) => (
                  <div className="rg-facts wide">
                    <span>
                      <b>{WILAYAH_POINTS[n]}</b>poin
                    </span>
                  </div>
                )}
              </Slide>
              <p>Wilayahnya: {Object.values(WILAYAH).join(", ")}.</p>
            </Box>
            <Tips
              items={[
                ["move", "Rute searah", "Satu jalur terpakai dua kali."],
                [
                  "bolt",
                  "Jawa cepat habis",
                  "Jalur pendek di sekitarnya, ambil duluan.",
                ],
                ["map", "Kartu nganggur", "Cocok untuk jalur laut."],
                [
                  "warn",
                  "Jaga relmu",
                  `${KERETA.normal.rel[2]} kalau berdua, ${KERETA.normal.rel[5]} kalau berlima.`,
                ],
              ]}
            />
          </>
        ),
      },
    ]}
  />
);
const Swatch = ({ c, sea = false }: { c: string; sea?: boolean }) => (
  <svg viewBox="0 0 96 28" width="96" height="28" aria-hidden="true">
    {[0, 1, 2].map((i) => (
      <rect
        key={i}
        x={3 + i * 32}
        y="5"
        width="26"
        height="18"
        rx="5"
        fill={sea ? "#d9f0f0" : "#fffaf0"}
        stroke={c}
        strokeWidth={sea ? 3 : 5}
        strokeDasharray={sea ? "6 4" : undefined}
      />
    ))}
  </svg>
);
