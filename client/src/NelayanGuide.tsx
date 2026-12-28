// Panduan Desa Nelayan. Angkanya diambil dari server supaya tidak pernah beda dengan aturannya.
import {
  BASE,
  BUILD_IDS,
  BUILDINGS,
  COINS_PER_POINT,
  FEAST_POINTS,
  FIRST_BONUS,
  HUNGER,
  LATER,
  PILE_MAX,
  PLACES,
  roundsOf,
  START_COINS,
  WARGA,
  type PlaceId,
} from "../../server/src/nelayan-data";
import { Goods } from "./Nelayan";
import { BuildArt, Good, PlaceArt, Warga } from "./nelayanart";
import { Book, Box, Goal, Ic, More, Steps, Story, Tips } from "./panduan";
import "./nelayan.css";

const Place = ({ id }: { id: PlaceId }) => (
  <div className="ds-pg">
    <PlaceArt id={id} />
    <p>
      <b>{PLACES[id].name}.</b> {PLACES[id].about}
    </p>
  </div>
);
export const NelayanGuide = ({
  onClose,
  alert,
  mode = "normal",
}: {
  onClose: () => void;
  alert?: string;
  mode?: string;
}) => (
  <Book
    onClose={onClose}
    alert={alert}
    title="Panduan Desa Nelayan"
    color="#0f4a5a"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Bangun desamu",
        art: <PlaceArt id="laut" />,
        body: (
          <>
            <Goal
              art={<Ic n="trophy" />}
              top="Setelah"
              big={`${roundsOf(mode)} putaran`}
              bottom="poin terbanyak menang. Tidak ada dadu"
            />
            <Box title="Giliranmu" tint="sun">
              <Story
                steps={[
                  {
                    art: (
                      <span className="p0">
                        <Warga />
                      </span>
                    ),
                    say: `Kamu punya ${WARGA} warga. Tiap giliran, kirim satu ke satu tempat.`,
                    tap: "Ke Laut",
                  },
                  {
                    art: <PlaceArt id="laut" />,
                    say: (
                      <>
                        Hasilnya langsung kamu dapat: <b>2 ikan</b>.
                      </>
                    ),
                    tap: "Lawan jalan",
                    sound: "coin",
                  },
                  {
                    art: (
                      <span className="p1">
                        <Warga />
                      </span>
                    ),
                    say: "Laut sudah terisi, lawan tidak bisa ke sana sampai besok.",
                    tap: "Malam tiba",
                  },
                  {
                    art: <Good i={0} />,
                    say: (
                      <>
                        Semua warga pulang dan <b>makan 1 ikan atau padi</b> per
                        orang. Tiap warga yang tidak kebagian:{" "}
                        <b>−{HUNGER} poin</b>.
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
        id: "barang",
        name: "Barang",
        line: "Buat apa?",
        art: <Good i={1} />,
        body: (
          <>
            <Box>
              <Tips
                items={[
                  [
                    <Good i={0} />,
                    "Ikan",
                    "Dimakan warga. Juga bahan bangunan dan pesta.",
                  ],
                  [
                    <Good i={2} />,
                    "Padi",
                    "Dimakan warga. Juga bahan bangunan dan pesta.",
                  ],
                  [<Good i={1} />, "Kayu", "Bahan bangunan."],
                  [
                    <Good i={3} />,
                    "Koin",
                    `Bahan beberapa bangunan. Di akhir, ${COINS_PER_POINT} koin = 1 poin.`,
                  ],
                ]}
              />
            </Box>
            <p>
              Ikan, kayu, dan padi yang tidak dipakai bisa dijual di{" "}
              <b>Pasar</b>. Yang tersisa di akhir tidak dihitung.
            </p>
          </>
        ),
      },
      {
        id: "tempat",
        name: "Tempat",
        line: "Siapa cepat dia dapat",
        art: <PlaceArt id="pantai" />,
        body: (
          <>
            <Box title="Ada sejak awal">
              {BASE.map((id) => (
                <Place key={id} id={id} />
              ))}
            </Box>
            <Box title="Dibuka satu tiap putaran" tint="sea">
              <p>Urutannya beda tiap main.</p>
              {LATER.map((id) => (
                <Place key={id} id={id} />
              ))}
            </Box>
            <Tips
              items={[
                [
                  "clock",
                  "Menumpuk",
                  `Laut, hutan, dan tempat hasil lain yang dibiarkan kosong bertambah 1 tiap putaran, sampai ${PILE_MAX}.`,
                ],
                [
                  "people",
                  "Meja ramai",
                  "Balai Desa muat 2 warga mulai 3 pemain. Berempat, Laut, Hutan, dan Sawah juga muat 2.",
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "bangun",
        name: "Bangunan",
        line: "Sumber poin utama",
        art: <BuildArt id="rumah" />,
        body: (
          <>
            <p>
              Kirim warga ke <b>Balai Desa</b>, bayar bahannya. Yang pertama
              membangun dapat <b>+{FIRST_BONUS} poin</b>.
            </p>
            {BUILD_IDS.map((id) => (
              <Box key={id}>
                <div className="ds-pg">
                  <BuildArt id={id} />
                  <p>
                    <b>
                      {BUILDINGS[id].name}, {BUILDINGS[id].points} poin.
                    </b>{" "}
                    {BUILDINGS[id].about}
                    <br />
                    <Goods haul={BUILDINGS[id].cost} />
                  </p>
                </div>
              </Box>
            ))}
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Kepala desa cerdas",
        body: (
          <>
            <Steps
              items={[
                [
                  "gift",
                  "Makan dulu",
                  "Lihat baris di bawah barangmu: cukup atau belum untuk malam ini.",
                ],
                [
                  "goal",
                  "Incar satu bangunan",
                  "Kumpulkan bahannya, lalu rebut Balai Desa.",
                ],
                [
                  "eye",
                  "Intip lawan",
                  "Kalau dia sebentar lagi membangun, isi Balai Desa duluan.",
                ],
              ]}
            />
            <Tips
              items={[
                [
                  "star",
                  "Pesta Desa",
                  `Kalau sudah punya banyak makanan, tukar jadi ${FEAST_POINTS} poin.`,
                ],
              ]}
            />
            <More>
              <li>
                Yang jalan pertama bergeser satu orang tiap putaran. Yang jalan
                belakangan di putaran pertama mulai dengan koin lebih banyak (
                {START_COINS[4].slice(0, 4).join(", ")} untuk berempat).
              </li>
              <li>Warga makan dari tumpukan yang paling banyak dulu.</li>
              <li>Warga baru dari Rumah datang di putaran berikutnya.</li>
              <li>
                Kalau poinnya sama: bangunannya paling banyak, lalu barang dan
                koinnya paling banyak.
              </li>
            </More>
          </>
        ),
      },
    ]}
  />
);
