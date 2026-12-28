// Panduan Nasi Padang. Angkanya diambil dari server supaya tidak pernah beda dengan hitungannya.
import {
  billOf,
  DISH_IDS,
  DISHES,
  DRY,
  ESTEH,
  HOT_COST,
  HOT_OK,
  KAKAP_SHARED,
  PER_RICE,
  SAMBAL_PLUS,
  STACK,
  TRAY,
  VEG,
  type Dish,
} from "../../server/src/padang-cards";
import { Mine } from "./Padang";
import { useState } from "react";
import { Book, Box, Goal, Grid, Ic, Slide, Steps, Tips } from "./panduan";
import { play } from "./sound";
import { DishFace } from "./padangart";
import "./guides.css";
import "./padang.css";

/** Satu kalimat untuk tiap hidangan; dipakai juga di meja */
export function tell(k: Dish): string {
  const d = DISHES[k],
    hot = d.hot > 0 ? ` ${d.hot} cabai.` : "";
  if (k === "nasi") return `Tempat untuk ${PER_RICE} lauk lagi.`;
  if (k === "kakap")
    return `${d.v} poin kalau cuma kamu yang punya, ${KAKAP_SHARED} kalau ada yang lain. Butuh nasi.${hot}`;
  if (d.sort === "lauk")
    return `${d.v} poin kalau kebagian nasi, ${DRY} kalau tidak.${hot}`;
  if (d.sort === "sayur")
    return `Kumpulkan sayur yang beda: ${VEG.slice(1).join(", ")} poin untuk 1, 2, 3 macam.`;
  if (k === "sambal")
    return `+${SAMBAL_PLUS} poin untuk tiap lauk yang kebagian nasi.${hot}`;
  if (k === "esteh") return `${ESTEH} poin, dan menghapus ${-d.hot} cabai.`;
  if (k === "perkedel")
    return `${STACK.slice(1).join(", ")} poin untuk 1, 2, 3 perkedel. Yang keempat mulai dari awal lagi.`;
  return "1 poin untuk tiap macam lauk yang kebagian nasi.";
}
const SAMPLE: Dish[] = [
  "rendang",
  "ayam",
  "nasi",
  "dendeng",
  "sambal",
  "singkong",
  "timun",
  "kerupuk",
];

/** Isi piring sendiri dan lihat poinnya */
function Plate() {
  const menu: Dish[] = [
    "rendang",
    "nasi",
    "sambal",
    "singkong",
    "perkedel",
    "esteh",
  ];
  const [plate, setPlate] = useState<Dish[]>(["rendang"]),
    bill = billOf(plate, false);
  return (
    <div className="rg-play">
      <div className="pd-sample">
        <Mine
          p={{ plate: plate.map((kind, i) => ({ id: `${i}`, kind })), bill }}
          fresh={0}
        />
      </div>
      <div className="rg-facts wide">
        <span>
          <b>{bill.total}</b>poin piring ini
        </span>
      </div>
      <div className="rg-answers">
        {menu.map((k) => (
          <button
            type="button"
            key={k}
            disabled={plate.length >= 8}
            onClick={() => {
              setPlate([...plate, k]);
              play("card");
            }}
          >
            + {DISHES[k].name}
          </button>
        ))}
      </div>
      <button type="button" className="btn" onClick={() => setPlate([])}>
        Kosongkan piring
      </button>
    </div>
  );
}

export const PadangGuide = (p: { onClose: () => void; alert?: string }) => (
  <Book
    {...p}
    title="Panduan Nasi Padang"
    color="#9a3412"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Ambil satu, geser sisanya",
        body: (
          <>
            <Goal
              art={<Ic n="trophy" />}
              top="Menang dengan"
              big="piring paling mantap"
              bottom="setelah semua babak"
            />
            <Box title="Satu babak" tint="sun">
              <Steps
                items={[
                  [
                    "cards",
                    "Semua pegang satu baki",
                    `Isinya ${Math.min(...Object.values(TRAY))} sampai ${Math.max(...Object.values(TRAY))} hidangan.`,
                  ],
                  [
                    "goal",
                    "Pilih satu, bersamaan",
                    "Selama masih ada yang memilih, boleh diganti.",
                  ],
                  [
                    "swap",
                    "Dibuka, baki digeser",
                    "Hidanganmu masuk piring, sisanya ke sebelah.",
                  ],
                  [
                    "coin",
                    "Baki habis, hitung",
                    "Piring dikosongkan untuk babak berikutnya.",
                  ],
                ]}
              />
            </Box>
            <Tips
              items={[
                [
                  "star",
                  "Angka di pojok",
                  "Tambahan poin kalau kartu itu kamu ambil sekarang.",
                ],
                [
                  "gift",
                  "Tambuah",
                  "Sekali sepanjang permainan, ambil dua hidangan sekaligus.",
                ],
                [
                  "swap",
                  "Seri?",
                  "Cabai paling sedikit menang, lalu nilai babak terakhir.",
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "nasi",
        name: "Nasi",
        line: "Lauk butuh nasi",
        art: (
          <span className="rg-dish">
            <DishFace kind="nasi" />
          </span>
        ),
        body: (
          <>
            <Box title="Coba isi piring" tint="leaf">
              <Plate />
            </Box>
            <Box tint="sun">
              <p>
                Satu nasi cukup untuk <b>{PER_RICE} lauk</b>, dan semua mulai
                dengan satu nasi. Lauk tanpa nasi cuma bernilai {DRY}. Nasi
                otomatis dipakai lauk termahal.
              </p>
            </Box>
            <Box title="Kepedasan" tint="clove">
              <Slide
                label={(n) => (
                  <>
                    Cabai di piringmu: <b>{n}</b>
                  </>
                )}
                min={0}
                max={HOT_OK + 4}
                start={HOT_OK}
              >
                {(n) => (
                  <p className="rg-say">
                    {n > HOT_OK ? (
                      <>
                        <b>Kepedasan!</b> Poin berkurang{" "}
                        {(n - HOT_OK) * HOT_COST}.
                      </>
                    ) : (
                      <>
                        <b>Aman.</b> Kamu kuat sampai {HOT_OK} cabai.
                      </>
                    )}
                  </p>
                )}
              </Slide>
              <p>Es teh menghapus {-DISHES.esteh.hot} cabai.</p>
            </Box>
          </>
        ),
      },
      {
        id: "menu",
        name: "Menu",
        line: "Daftar hidangan",
        art: <Ic n="book" />,
        body: (
          <Grid
            items={DISH_IDS.map((k) => ({
              art: <DishFace kind={k} />,
              name: DISHES[k].name,
              about: (
                <>
                  {tell(k)} ({DISHES[k].n} kartu)
                </>
              ),
            }))}
          />
        ),
      },
    ]}
  />
);
