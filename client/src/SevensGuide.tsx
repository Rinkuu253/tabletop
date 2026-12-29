import { RUGI_HARIAN, TARUHAN } from "../../server/src/taruhan-data";
import { BAYAR } from "../../server/src/sevens-rules";
import type { PCard } from "../../server/src/protocol";
import { Face, name } from "./faces";
import type { GuideProps } from "./LainKartuGuides";
import { Book, Box, Goal, Ic, More, Story, Tips } from "./panduan";
import "./kartumeja.css";

/** wajik 0, keriting 1, hati 2, sekop 3 */
const pc = (rank: number, suit: number) =>
  ({ id: `${rank}-${suit}`, rank, suit }) as PCard;
const Cards = ({ cards }: { cards: PCard[] }) => (
  <div className="km-row ln-row">
    {cards.map((c) => (
      <figure key={c.id}>
        <div className="card" role="img" aria-label={name(c)}>
          <Face card={c} />
        </div>
      </figure>
    ))}
  </div>
);

export const SevensGuide = ({ mode: _, ...p }: GuideProps) => (
  <Book
    {...p}
    title="Panduan Sevens"
    color="#14532d"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Susun dari angka 7",
        body: (
          <>
            <Goal
              art={<Ic n="cards" />}
              top="Semua kartu dibagi,"
              big="habiskan duluan"
              bottom="3 sampai 6 pemain"
            />
            <Box title="Coba jalannya" tint="leaf">
              <Story
                steps={[
                  {
                    art: <Cards cards={[pc(7, 3)]} />,
                    say: "Pemegang 7 sekop membuka meja.",
                    tap: "Sambung",
                  },
                  {
                    art: <Cards cards={[pc(6, 3), pc(7, 3), pc(8, 3)]} />,
                    say: "Di lambang yang sama, sambung satu angka ke bawah atau ke atas.",
                    tap: "Lambang lain",
                    sound: "card",
                  },
                  {
                    art: <Cards cards={[pc(7, 2)]} />,
                    say: "Lambang lain dibuka dengan 7-nya sendiri.",
                    sound: "card",
                  },
                ]}
              />
            </Box>
            <p>Urutannya A, 2, 3 sampai J, Q, K. As paling kecil.</p>
          </>
        ),
      },
      {
        id: "lewat",
        name: "Lewat",
        line: "Kalau macet",
        art: <Ic n="warn" />,
        body: (
          <>
            <p>
              Tidak ada kartu yang nyambung? Tekan <b>Lewat</b>. Kalau masih ada
              yang nyambung, kamu wajib mengeluarkan salah satu.
            </p>
            <Box title="Casual atau hardcore" tint="sun">
              <p>
                <b>Casual dan lawan bot:</b> lewat gratis. Tidak ada chip, dan
                poinmu tidak pernah berkurang.
              </p>
              <p>
                <b>Hardcore:</b> tiap lewat bayar {BAYAR} chip ke tengah. Yang
                kartunya habis duluan mengambil semuanya.
              </p>
            </Box>
            <More>
              <li>
                Hardcore dipilih host di lobby, tanpa bot, dan tiap orang harus
                setuju.
              </li>
              <li>
                Bawaan paling banyak {TARUHAN.sevens!.bawa} poin. Sehari paling
                banyak kalah {RUGI_HARIAN} poin.
              </li>
              <li>
                Kalau waktumu habis, satu kartu yang sah dimainkan otomatis.
              </li>
            </More>
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Tahan jalan lawan",
        body: (
          <Tips
            items={[
              [
                "shield",
                "Tahan kartu kunci",
                "7, 6, atau 8 yang kamu tahan membuat lawan macet.",
              ],
              [
                "star",
                "Buka jalanmu",
                "Dahulukan lambang yang kartu ujungnya kamu pegang.",
              ],
              [
                "eye",
                "Perhatikan yang lewat",
                "Mereka tidak punya sambungan di ujung mana pun.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);
