// Panduan Garis Depan. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import {
  DOMINATE,
  NATIONS,
  ROCKET,
  UNITS,
  VP,
} from "../../server/src/front-map";
import { UnitIcon } from "./frontart";
import {
  Book,
  Box,
  Goal,
  Grid,
  Ic,
  More,
  Pick,
  Slide,
  Steps,
  Story,
  Tips,
} from "./panduan";
import "./front.css";

export const FrontGuide = (p: { onClose: () => void; alert?: string }) => (
  <Book
    {...p}
    title="Panduan Garis Depan"
    color="#4a5a2a"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Enam negara, satu benua",
        body: (
          <>
            <Goal
              art={<Ic n="flag" />}
              top="Menang dengan"
              big={`${Math.round(DOMINATE * 100)}% poin peta`}
              bottom="atau 4 ibu kota, atau poin terbanyak di giliran terakhir"
            />
            <Box title="Satu giliran" tint="leaf">
              <Story
                steps={[
                  {
                    art: <Ic n="hide" />,
                    say: (
                      <>
                        <b>Susun perintah.</b> Semua bersamaan dan rahasia: buat
                        pasukan, gerakkan, bom.
                      </>
                    ),
                    tap: "Kirim",
                  },
                  {
                    art: <Ic n="bolt" />,
                    say: (
                      <>
                        <b>Dibuka serentak</b> begitu semua mengirim atau waktu
                        habis.
                      </>
                    ),
                    tap: "Lihat hasilnya",
                    sound: "bad",
                  },
                  {
                    art: <Ic n="book" />,
                    say: (
                      <>
                        <b>Baca laporan</b>, lalu tekan Lanjut.
                      </>
                    ),
                  },
                ]}
              />
            </Box>
            <Box title="Cara memerintah">
              <Steps
                items={[
                  ["map", "Ketuk wilayahmu", "Peta bisa dicubit dan digeser."],
                  ["people", "Atur jumlah pasukan", "Lalu tekan Gerakkan."],
                  ["goal", "Ketuk tujuannya", "Selesai."],
                ]}
              />
            </Box>
            <Box title="Harga wilayah" tint="sun">
              <Grid
                items={[
                  ["Ibu kota", VP.ibukota],
                  ["Benteng Pusat", VP.benteng],
                  ["Kota", VP.kota],
                  ["Ladang minyak", VP.minyak],
                  ["Wilayah lain", VP.dataran],
                ].map(([name, v]) => ({ art: "star" as const, name, tag: v }))}
              />
            </Box>
          </>
        ),
      },
      {
        id: "pasukan",
        name: "Pasukan",
        line: "Pilih anak buahmu",
        art: <UnitIcon k={0} />,
        body: (
          <>
            <Pick
              label="Pasukan"
              items={UNITS.map((u, k) => ({
                name: u.name,
                art: (
                  <>
                    <ul className="fr-kinds">
                      <li>
                        <UnitIcon k={k} />
                      </li>
                    </ul>
                    <div className="rg-facts wide">
                      <span>
                        <b>{u.cost}</b>industri
                      </span>
                      {u.oil > 0 && (
                        <span>
                          <b>{u.oil}</b>minyak
                        </span>
                      )}
                      <span>
                        <b>{u.atk}/6</b>serang
                      </span>
                      <span>
                        <b>{u.def}/6</b>bertahan
                      </span>
                      <span>
                        <b>{u.act}</b>babak
                      </span>
                    </div>
                  </>
                ),
                say: u.about,
              }))}
            />
            <Box title="Roket (babak 3)" tint="clove">
              <p>
                {ROCKET.cost} industri, menghancurkan sampai {ROCKET.kills}{" "}
                pasukan, sejauh {ROCKET.range} petak dari kota atau ibu kotamu.
              </p>
            </Box>
          </>
        ),
      },
      {
        id: "perang",
        name: "Perang",
        line: "Lempar dadu, adu nasib",
        art: <Ic n="attack" />,
        body: (
          <>
            <Box title="Peluang kena" tint="sun">
              <Slide
                label={(n) => (
                  <>
                    Angka serang atau bertahan: <b>{n}</b>
                  </>
                )}
                min={1}
                max={6}
                start={3}
              >
                {(n) => (
                  <div className="rg-facts wide">
                    <span>
                      <b>{Math.round((n / 6) * 100)}%</b>tiap lemparan
                    </span>
                  </div>
                )}
              </Slide>
              <p>
                Paling lama 4 putaran, yang murah gugur duluan. Penjaga belum
                habis? Penyerang mundur.
              </p>
            </Box>
            <Tips
              items={[
                [
                  "shield",
                  "Tempat enak bertahan",
                  "Hutan, pegunungan, kota, dan terutama ibu kota.",
                ],
                ["bolt", "Meriam duluan", "Menembak sekali lebih dulu."],
                [
                  "move",
                  "Menyeberang laut",
                  "Ke petak berjarak 2 di seberang air. Butuh minyak, dan serangannya lebih lemah.",
                ],
                [
                  "warn",
                  "Terkepung",
                  "Tidak tersambung ke ibu kota: tidak menghasilkan, pasukan berkurang sepertiga tiap giliran.",
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "diplomasi",
        name: "Diplomasi",
        line: "Teman, atau musuh?",
        art: <Ic n="chat" />,
        body: (
          <>
            <Tips
              items={[
                [
                  "chat",
                  "Tekan Diplomasi",
                  "Atau nama negara: tawarkan pakta dan kirim pesan rahasia. Sekutu paling banyak 2.",
                ],
                [
                  "attack",
                  "Berkhianat",
                  "Boleh kapan saja. Tapi beberapa giliran dicap pengkhianat: industri berkurang dan tidak bisa berpakta.",
                ],
                ["yes", "Pisah baik-baik", "Baru berlaku giliran depan."],
                [
                  "flag",
                  "Memberontak",
                  "Semua wilayah jatuh? Pilih wilayah tanpa penjaga dan bangkit lagi.",
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "negara",
        name: "Negara",
        line: "Dibagikan acak",
        art: <Ic n="people" />,
        body: (
          <Grid
            wide
            items={NATIONS.map((n) => ({
              art: "flag" as const,
              name: n.name,
              about: n.perk,
            }))}
          />
        ),
      },
      {
        id: "lama",
        name: "Jeda",
        line: "Perangnya panjang",
        art: <Ic n="clock" />,
        body: (
          <>
            <Tips
              items={[
                [
                  "clock",
                  "Jeda",
                  "Tombol di bawah. Waktu berhenti, silakan main yang lain.",
                ],
                ["turn", "Balik lagi", "Lewat Meja aktif di halaman depan."],
                [
                  "bot",
                  "Keluar tanpa jeda",
                  "Kursimu dimainkan bot sampai kamu kembali.",
                ],
              ]}
            />
            <More>
              <li>
                Paling banyak 3 meja aktif, dan meja yang dijeda disimpan 7 hari
                sejak orang terakhir keluar. Begitu ada yang masuk lagi,
                hitungannya mulai dari awal.
              </li>
            </More>
          </>
        ),
      },
    ]}
  />
);
