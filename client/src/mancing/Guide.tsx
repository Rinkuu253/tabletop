import { AFK_CAP, GACHA_PRICE, PITY } from "../../../server/src/mancing-data";
import { Book, Box, Goal, More, Steps, Tips } from "../panduan";

export function Guide({ onClose }: { onClose: () => void }) {
  return (
    <Book
      title="Mancing santai"
      color="#1d6f8b"
      onClose={onClose}
      chapters={[
        {
          id: "main",
          name: "Cara main",
          body: (
            <>
              <Goal
                top="Kumpulkan"
                big="Semua ikan"
                bottom="dan rebut papan peringkat"
              />
              <Steps
                items={[
                  ["goal", "Lempar kail", "Tunggu sampai muncul tanda seru."],
                  [
                    "clock",
                    "Tarik!",
                    "Ketuk cepat, kalau telat ikannya kabur.",
                  ],
                  [
                    "tips",
                    "Tahan dan lepas",
                    "Tahan untuk menarik. Waktu ikan berontak, lepas dulu supaya senar tidak putus.",
                  ],
                ]}
              />
            </>
          ),
        },
        {
          id: "bonus",
          name: "Joran",
          body: (
            <>
              <Box title="Gacha joran" tint="sun">
                <Tips
                  items={[
                    [
                      "gift",
                      `${GACHA_PRICE} koin sekali tarik`,
                      "Koin cuma dari ikan hasil mancing.",
                    ],
                    [
                      "star",
                      `Pasti epik dalam ${PITY} tarikan`,
                      "Joran bagus: ikan langka lebih sering, senar lebih awet, gigitan lebih cepat.",
                    ],
                    [
                      "cards",
                      "Dapat yang sama",
                      "Jorannya naik tingkat, sampai tingkat 5.",
                    ],
                  ]}
                />
              </Box>
            </>
          ),
        },
        {
          id: "harian",
          name: "AFK",
          body: (
            <>
              <Box title="Mancing sambil ditinggal" tint="sea">
                <p>
                  Nyalakan AFK, lalu tinggal saja. Tab boleh di belakang, HP
                  boleh dikunci, bahkan ditutup. Ikannya dihitung waktu kamu
                  angkat.
                </p>
              </Box>
              <More>
                <li>Paling banyak {AFK_CAP} ikan sekali tinggal.</li>
                <li>
                  Ikan epik dan legenda jauh lebih jarang daripada mancing
                  sendiri.
                </li>
                <li>
                  Hasil AFK mengisi buku ikan dan koin, tapi tidak masuk
                  peringkat.
                </li>
              </More>
            </>
          ),
        },
        {
          id: "poin",
          name: "Peringkat",
          body: (
            <>
              <Box title="Dua papan" tint="leaf">
                <p>
                  Ikan terberat dan ikan terbanyak, mingguan (mulai lagi tiap
                  Senin) dan selamanya. Hanya yang punya akun yang tampil. Tamu
                  yang lalu mendaftar tidak kehilangan tangkapannya.
                </p>
              </Box>
              <More>
                <li>Sampah tidak dihitung.</li>
                <li>Ikan dan beratnya diundi di server.</li>
              </More>
            </>
          ),
        },
      ]}
    />
  );
}
