import { DARE_IDS } from "../../server/src/gambar-data";
import { DarePic, DARES } from "./dares";
import { Book, Box, Goal, Grid, Ic, More, Slide, Story, Tips } from "./panduan";
import "./gambar.css";

export const GambarGuide = ({ onClose }: { onClose: () => void }) => (
  <Book
    onClose={onClose}
    title="Panduan Tebak Gambar"
    color="#7a3fa0"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Gambar dan tebak",
        art: <Ic n="pencil" />,
        body: (
          <>
            <Goal
              art={<Ic n="pencil" />}
              top="Satu menggambar,"
              big="yang lain rebutan"
              bottom="menebak secepatnya"
            />
            <Box title="Satu giliran" tint="sun">
              <Story
                steps={[
                  {
                    art: <Ic n="cards" />,
                    say: "Penggambar memilih satu dari tiga kata rahasia.",
                    tap: "Mulai menggambar",
                  },
                  {
                    art: <Ic n="pencil" />,
                    say: (
                      <>
                        Garis di atas kanvas menunjukkan jumlah hurufnya:{" "}
                        <b>_ _ _ _ _ _</b>
                      </>
                    ),
                    tap: "Waktu separuh",
                  },
                  {
                    art: <Ic n="eye" />,
                    say: (
                      <>
                        Sebagian huruf dibuka saat waktunya tinggal separuh,
                        lalu seperempat: <b>K _ _ I _ _</b>
                      </>
                    ),
                    tap: "Ketik tebakan",
                  },
                  {
                    art: <Ic n="yes" />,
                    say: (
                      <>
                        <b>KUCING!</b> Huruf besar, spasi, dan tanda hubung
                        tidak berpengaruh.
                      </>
                    ),
                    sound: "coin",
                  },
                ]}
              />
            </Box>
            <p>
              Selesai begitu semua menebak benar atau waktunya habis. Setelah
              semua dapat giliran menggambar, satu putaran selesai.
            </p>
          </>
        ),
      },
      {
        id: "poin",
        name: "Poin",
        line: "Cepat itu mahal",
        body: (
          <>
            <Box title="Kamu menebak" tint="leaf">
              <Slide
                label={(n) => (
                  <>
                    Sisa waktu kira-kira <b>{n * 25}%</b>
                  </>
                )}
                min={0}
                max={4}
                start={2}
              >
                {(n) => (
                  <div className="rg-facts wide">
                    <span>
                      <b>{40 + n * 15}</b>poin, kira-kira
                    </span>
                  </div>
                )}
              </Slide>
              <p>
                Menebak benar: <b>40 sampai 100</b>. Jadi yang pertama:{" "}
                <b>+20</b>.
              </p>
            </Box>
            <Box title="Kamu menggambar" tint="sea">
              <p>
                Dapat rata-rata poin semua penebak, <b>0 sampai 120</b>. Yang
                tidak berhasil menebak dihitung nol, jadi gambarlah yang jelas.
              </p>
            </Box>
          </>
        ),
      },
      {
        id: "tantangan",
        name: "Tantangan",
        line: "Biar makin susah",
        art: <Ic n="bolt" />,
        body: (
          <>
            <p>
              Pilihan tambahan di lobby. Tiap gambar dapat satu dari tantangan
              yang dinyalakan, dan semua orang bisa melihatnya.
            </p>
            <Grid
              wide
              items={DARE_IDS.map((id) => ({
                art: (
                  <span className="tg-dares">
                    <DarePic id={id} />
                  </span>
                ),
                name: DARES[id].name,
                about: DARES[id].about,
              }))}
            />
          </>
        ),
      },
      {
        id: "etika",
        name: "Etika",
        line: "Main yang sportif",
        art: <Ic n="shield" />,
        body: (
          <>
            <Tips
              items={[
                [
                  "no",
                  "Jangan menulis",
                  "Huruf atau angka di kanvas itu curang.",
                ],
                [
                  "lock",
                  "Jawaban aman",
                  "Yang sudah benar tidak bisa mengetik sampai giliran selesai.",
                ],
                [
                  "clock",
                  "Kanvas kosong",
                  "Setelah 25 detik, gilirannya dilewati.",
                ],
                [
                  "bot",
                  "Main dengan bot",
                  "Bot tidak benar-benar melihat gambarmu. Paling seru sesama orang.",
                ],
              ]}
            />
            <More title="Cara bot bermain">
              <li>
                Bot menggambar dari koleksi gambar yang sudah disiapkan, dan
                menebak dari jumlah huruf serta huruf yang sudah terbuka.
              </li>
            </More>
          </>
        ),
      },
    ]}
  />
);
