// Panduan Duel Pendekar. Angka dan daftar kartunya diambil dari server supaya tidak pernah beda dengan aturannya.
import {
  CARDS,
  COPIES,
  DECK,
  ENERGY_MAX,
  ENERGY_START,
  HAND,
  HAND_MAX,
  hpOf,
  MAX_ROUNDS,
  REGEN,
  REST,
  SCHOOLS,
} from "../../server/src/duel-cards";
import { Emblem, Face } from "./duelart";
import { useState } from "react";
import { Book, Box, Goal, Grid, Ic, Slide, Steps, Tips } from "./panduan";
import { play } from "./sound";
import "./duel.css";

export const Triangle = () => (
  <p
    className="dl-tri"
    aria-label="Serang memotong Siasat, Siasat menembus Tangkis, Tangkis menahan Serang"
  >
    <span className="t0">Serang</span> memotong{" "}
    <span className="t2">Siasat</span> menembus{" "}
    <span className="t1">Tangkis</span> menahan{" "}
    <span className="t0">Serang</span>
  </p>
);

const KINDS = ["Serang", "Tangkis", "Siasat"];
const KIND_ART = ["attack", "shield", "bolt"] as const;
/** Pilih jurusmu, lawan membuka jurus acak */
function Clash() {
  const [pick, setPick] = useState<[number, number] | null>(null),
    mine = pick?.[0],
    theirs = pick?.[1];
  const out = !pick
    ? "Pilih jurusmu. Lawan sudah memilih diam-diam."
    : mine === theirs
      ? mine === 0
        ? "Sama-sama menyerang, sama-sama kena."
        : mine === 1
          ? "Sama-sama menangkis. Dua-duanya meleset."
          : "Sama-sama bersiasat, dua-duanya jalan."
      : mine === 0 && theirs === 2
        ? "Seranganmu memotong siasat lawan. Siasatnya batal!"
        : mine === 2 && theirs === 0
          ? "Siasatmu batal dipotong serangan."
          : mine === 2
            ? "Siasatmu menembus tangkisan."
            : theirs === 2
              ? "Siasat lawan menembus tangkisanmu."
              : mine === 1
                ? "Tangkisanmu menahan serangan."
                : "Seranganmu tertahan tangkisan.";
  return (
    <div className="rg-play">
      <div className="rg-facts wide">
        <span>
          <b>{pick ? KINDS[mine!] : "?"}</b>Kamu
        </span>
        <span>
          <b>{pick ? KINDS[theirs!] : "?"}</b>Lawan
        </span>
      </div>
      <div className="rg-answers">
        {KINDS.map((k, i) => (
          <button
            type="button"
            key={k}
            aria-pressed={mine === i}
            onClick={() => {
              const t = Math.floor(Math.random() * 3);
              setPick([i, t]);
              play("card");
            }}
          >
            {k}
          </button>
        ))}
      </div>
      <p className="rg-say" aria-live="polite">
        {out}
      </p>
    </div>
  );
}

export const DuelGuide = ({
  onClose,
  alert,
}: {
  onClose: () => void;
  alert?: string;
}) => (
  <Book
    onClose={onClose}
    alert={alert}
    title="Panduan Duel Pendekar"
    color="#6b2b2b"
    chapters={[
      {
        id: "dasar",
        name: "Dasar",
        line: "Tebak jurus lawan",
        body: (
          <>
            <Goal
              art={<Ic n="heart" />}
              top="Habiskan"
              big="nyawa lawan"
              bottom={`${hpOf("normal")}, atau ${hpOf("kilat")} di mode kilat`}
            />
            <Box title="Coba adu" tint="sun">
              <Triangle />
              <Clash />
            </Box>
            <Tips
              items={[
                [KIND_ART[0], "Serang", "Melukai lawan. Membatalkan Siasat."],
                [
                  KIND_ART[1],
                  "Tangkis",
                  "Menahan serangan, kadang membalas. Kalau lawan tidak menyerang, meleset.",
                ],
                [
                  KIND_ART[2],
                  "Siasat",
                  "Meracuni, memulihkan, menguras tenaga. Tangkisan tidak bisa menahannya.",
                ],
              ]}
            />
            <p>Jurus yang batal atau meleset tetap memakan tenaga.</p>
          </>
        ),
      },
      {
        id: "tenaga",
        name: "Tenaga",
        line: "Jangan sampai ngos-ngosan",
        art: <Ic n="bolt" />,
        body: (
          <>
            <Box title="Tenaga tiap babak" tint="sea">
              <Slide
                label={(n) => (
                  <>
                    Babak ke-<b>{n}</b>, kalau belum dipakai sama sekali
                  </>
                )}
                min={1}
                max={8}
                start={1}
              >
                {(n) => (
                  <div className="rg-facts wide">
                    <span>
                      <b>
                        {Math.min(ENERGY_MAX, ENERGY_START + REGEN * (n - 1))}
                      </b>
                      tenaga
                    </span>
                  </div>
                )}
              </Slide>
              <p>
                Mulai {ENERGY_START}, tambah {REGEN} tiap babak, mentok di{" "}
                {ENERGY_MAX}. Angka di pojok kartu adalah harganya.
              </p>
            </Box>
            <Tips
              items={[
                [
                  "clock",
                  "Tarik napas",
                  `Tidak main kartu, dapat ${REST} tenaga tambahan dan 1 kartu.`,
                ],
                [
                  "cards",
                  `Pegang ${HAND} kartu`,
                  `Yang dimainkan langsung diganti. Paling banyak ${HAND_MAX}.`,
                ],
                [
                  "warn",
                  "Racun",
                  "Melukai sebesar angkanya di akhir babak, lalu berkurang 1. Tidak bisa ditahan.",
                ],
                [
                  "trophy",
                  "Tumbang bareng",
                  `Yang nyawanya lebih besar menang. Setelah ${MAX_ROUNDS} babak duel dihentikan.`,
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "dek",
        name: "Dek",
        line: "Pilih perguruanmu",
        art: <Ic n="cards" />,
        body: (
          <>
            <Steps
              items={[
                [
                  "people",
                  "Pilih satu perguruan",
                  "Tiap perguruan punya gaya dan kemampuan sendiri.",
                ],
                [
                  "cards",
                  `Susun ${DECK} kartu`,
                  `Dari jurus perguruan itu dan jurus umum, paling banyak ${COPIES} yang sama.`,
                ],
                ["bolt", "Mau cepat?", "Tekan Isi otomatis."],
              ]}
            />
            <Grid
              wide
              items={SCHOOLS.map((s) => ({
                art: (
                  <span className="dl-school-row">
                    <Emblem school={s.id} />
                  </span>
                ),
                name: s.name,
                about: (
                  <>
                    {s.style} <i>{s.passive}</i>
                  </>
                ),
              }))}
            />
          </>
        ),
      },
      {
        id: "kartu",
        name: "Jurus",
        line: "Semua jurus",
        art: <Ic n="attack" />,
        body: (
          <>
            {[-1, 0, 1, 2, 3].map((k) => (
              <details className="rg-more" key={k} open={k < 0}>
                <summary>{k < 0 ? "Jurus umum" : SCHOOLS[k].name}</summary>
                <div className="dl-grid" style={{ padding: "0 10px 12px" }}>
                  {CARDS.filter((c) => c.school === k).map((c) => (
                    <span key={c.id} className="dl-card">
                      <Face id={c.id} full />
                    </span>
                  ))}
                </div>
              </details>
            ))}
          </>
        ),
      },
      {
        id: "tips",
        name: "Tips",
        line: "Jadi susah ditebak",
        body: (
          <Tips
            items={[
              [
                "eye",
                "Lihat tenaga lawan",
                "Cuma 0 atau 1? Jurus beratnya tidak mungkin keluar.",
              ],
              [
                "shield",
                "Tenaga lawan penuh",
                "Biasanya mau menghantam. Saat bagus untuk Tangkis.",
              ],
              ["bolt", "Hukum si penangkis", "Pakai Siasat."],
              [
                "book",
                "Cek riwayatnya",
                "Ketuk nama lawan untuk melihat jurus yang sudah keluar.",
              ],
              [
                "hide",
                "Jangan bisa ditebak",
                "Sesekali lakukan yang tidak masuk akal.",
              ],
            ]}
          />
        ),
      },
    ]}
  />
);
