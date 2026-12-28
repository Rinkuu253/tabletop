// Panduan Perang Petasan.
import type { ReactNode } from "react";
import { ITEMS, type Item } from "../../server/src/petasan-map";
import type { GuideProps } from "./LainKartuGuides";
import { Book, Box, Goal, Grid, Ic, More, Story, Tips } from "./panduan";
import { drawBomb, drawCrate, drawItem, drawKid } from "./Petasan";

/** Gambar dari arena dipakai ulang di kanvas kecil */
const Pic = ({
  draw,
}: {
  draw: (g: CanvasRenderingContext2D) => void;
}): ReactNode => (
  <canvas
    width="96"
    height="96"
    style={{ width: 48, height: 48 }}
    aria-hidden="true"
    ref={(c) => {
      const g = c?.getContext("2d");
      if (g) {
        g.setTransform(96, 0, 0, 96, 0, 0);
        g.clearRect(0, 0, 1, 1);
        draw(g);
      }
    }}
  />
);
const Bomb = <Pic draw={(g) => drawBomb(g, 0.8)} />;

export const PetasanGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Perang Petasan"
    color="#a3241a"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Jadi yang terakhir berdiri",
        body: (
          <>
            <Goal
              art={<Pic draw={(g) => drawKid(g, 0, 2, 0, false)} />}
              top="Menangkan ronde dengan"
              big="tetap selamat"
              bottom="saat yang lain kena"
            />
            <Box title="Coba lihat" tint="sun">
              <Story
                steps={[
                  {
                    art: Bomb,
                    say: "Pasang petasan di petakmu.",
                    tap: "Lari!",
                  },
                  {
                    art: <Pic draw={(g) => drawKid(g, 0, 3, 0.5, false)} />,
                    say: "Belok ke gang samping. Sumbunya cuma dua detik lebih.",
                    tap: "Meledak",
                    sound: "boom",
                  },
                  {
                    art: <Pic draw={drawCrate} />,
                    say: "Ledakannya lurus ke empat arah dan menghancurkan peti.",
                    tap: "Pungut bekal",
                  },
                  {
                    art: <Pic draw={(g) => drawItem(g, "mesiu")} />,
                    say: "Di bawah peti kadang ada bekal.",
                    sound: "coin",
                  },
                ]}
              />
            </Box>
          </>
        ),
      },
      {
        id: "tombol",
        name: "Tombol",
        line: "Cara gerak",
        body: (
          <Tips
            items={[
              [
                "turn",
                "Di HP",
                "Tahan bantalan arah di kiri, geser jempol untuk belok. Tombol merah memasang petasan.",
              ],
              [
                "dice",
                "Di laptop",
                "Panah atau WASD untuk bergerak, spasi untuk memasang.",
              ],
              ["warn", "Apimu sendiri", "Petasanmu juga bisa mengenaimu."],
              [
                "clock",
                "Pagar menutup",
                "Lewat 75 detik, tepi arena ditutup sedikit demi sedikit. Kalau berdesakan di petak terakhir, yang sampai duluan menang.",
              ],
            ]}
          />
        ),
      },
      {
        id: "bekal",
        name: "Bekal",
        line: "Yang ada di bawah peti",
        body: (
          <>
            <Grid
              wide
              items={(Object.keys(ITEMS) as Item[]).map((id) => ({
                art: <Pic draw={(g) => drawItem(g, id)} />,
                name: ITEMS[id].name,
                about: ITEMS[id].about,
              }))}
            />
            <More>
              <li>2 sampai 4 pemain, dan kursi kosong bisa diisi bot.</li>
              <li>
                Kalau semua orang sudah kena dan tinggal bot, pagarnya langsung
                menutup.
              </li>
              <li>Petasan yang kena ledakan ikut meledak.</li>
              <li>
                Bekal yang sudah kelihatan hangus kalau kena ledakan lagi.
              </li>
              <li>
                Tidak bisa melewati petasan, kecuali sedang berdiri di atasnya.
              </li>
              <li>
                Kalau sambunganmu putus lebih dari dua detik, pionmu dipegang
                bot sampai kamu kembali.
              </li>
            </More>
          </>
        ),
      },
    ]}
  />
);
