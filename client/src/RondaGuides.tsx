// Panduan Samgong dan Capsa Susun.
import type { CSSProperties } from "react";
import { BETS, MODAL, total } from "../../server/src/samgong-rules";
import { CHIP, NAGA } from "../../server/src/susun-rules";
import type { PCard } from "../../server/src/protocol";
import { Face, name } from "./faces";
import {
  Book,
  Box,
  Facts,
  Goal,
  Ic,
  More,
  Quiz,
  Steps,
  Tips,
  type Chapter,
} from "./panduan";
import "./kartumeja.css";

const R: Record<string, number> = { J: 11, Q: 12, K: 13, A: 14 };
/** "2d 4c 10h As": d wajik, c keriting, h hati, s sekop */
const cs = (t: string): PCard[] =>
  t.split(" ").map((x) => {
    const rank = R[x.slice(0, -1)] ?? Number(x.slice(0, -1)),
      suit = "dchs".indexOf(x.at(-1)!) as PCard["suit"];
    return { id: `${rank}-${suit}`, rank, suit };
  });
const Row = ({ t, note }: { t: string; note?: string }) => (
  <div className="km-row" style={{ "--cw": "44px", gap: 6 } as CSSProperties}>
    {cs(t).map((c) => (
      <figure key={c.id}>
        <div className="card" role="img" aria-label={name(c)}>
          <Face card={c} />
        </div>
      </figure>
    ))}
    {note && <strong style={{ alignSelf: "center" }}>{note}</strong>}
  </div>
);

const SAMGONG: Chapter[] = [
  {
    id: "dasar",
    name: "Dasar",
    line: "Paling dekat ke 30",
    body: (
      <>
        <Goal
          art={<Ic n="goal" />}
          top="Tiga kartu, jumlahkan"
          big="30"
          bottom="paling tinggi"
        />
        <Box title="Nilai kartu" tint="sea">
          <Row t="Ad 7c Ks" note={`= ${total(cs("Ad 7c Ks"))}`} />
          <p>As = 1. Angka sesuai angkanya. 10, J, Q, K = 10.</p>
        </Box>
        <Box title="Satu tangan">
          <Steps
            items={[
              ["eye", "Lihat 2 kartu", "Kartu ketiga masih tertutup."],
              ["coin", "Pasang", `${BETS.join(", ")} chip.`],
              ["cards", "Buka semua", "Tiap orang diadu dengan bandar."],
            ]}
          />
        </Box>
        <p>
          <b>Bandar bergiliran.</b> Kamu cuma melawan bandar, bukan sesama
          pemasang.
        </p>
      </>
    ),
  },
  {
    id: "poin",
    name: "Menang",
    line: "Siapa yang dibayar",
    body: (
      <>
        <Box title="SAMGONG: pas 30, bayarannya dobel" tint="sun">
          <Row t="Js Qh Kd" note="30" />
          <p>Berlaku juga kalau bandar yang dapat.</p>
        </Box>
        <Box title="Jumlahnya sama?" tint="leaf">
          <Quiz
            questions={[
              {
                art: (
                  <>
                    <Row t="Kd 5c 5h" note="Kamu 20" />
                    <Row t="Qs 8c 2h" note="Bandar 20" />
                  </>
                ),
                ask: "Siapa yang menang?",
                options: [
                  {
                    name: "Kamu",
                    ok: true,
                    why: "Lihat kartu tertinggi: K di atas Q.",
                  },
                  { name: "Bandar", why: "Q masih di bawah K." },
                  { name: "Seri", why: "Di Samgong tidak ada seri." },
                ],
              },
            ]}
          />
        </Box>
        <More>
          <li>
            Kartu tertinggi diurutkan K, Q, J, 10 sampai 2, lalu As. Kalau sama
            juga: sekop, hati, keriting, wajik.
          </li>
          <li>
            Tiap orang mulai dengan {MODAL} chip. Chip tidak bisa minus: kalau
            kurang, yang dibayar sebanyak yang ada.
          </li>
          <li>
            Permainan selesai setelah tiap orang jadi bandar sesuai jumlah
            putaran. Chip terbanyak menang.
          </li>
          <li>Kalau waktumu habis, otomatis pasang {BETS[0]}.</li>
        </More>
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Kapan berani",
    body: (
      <Tips
        items={[
          [
            "bolt",
            "Dua kartu 16 ke atas",
            "Misalnya K dan 8. Layak pasang besar.",
          ],
          ["shield", "Dua kartu kecil", "Pasang paling kecil saja."],
          [
            "eye",
            "Bandar juga acak",
            "Kartunya belum dibuka saat kamu pasang.",
          ],
        ]}
      />
    ),
  },
];

const SUSUN: Chapter[] = [
  {
    id: "dasar",
    name: "Dasar",
    line: "13 kartu, tiga baris",
    body: (
      <>
        <Goal
          art={<Ic n="goal" />}
          top="Menangkan"
          big="tiap baris"
          bottom="melawan tiap lawan"
        />
        <Box title="Depan harus paling lemah" tint="sea">
          <Row t="Ad 9c 4h" note="Depan" />
          <Row t="8d 8c Jh 5s 2d" note="Tengah" />
          <Row t="Kd Ks Kh 7s 7d" note="Belakang" />
        </Box>
        <Box title="Cara menyusun">
          <Steps
            items={[
              ["swap", "Ketuk dua kartu", "Keduanya bertukar tempat."],
              ["tips", "Bingung?", "Tekan Saran."],
              ["lock", "Kunci", "Semua dibuka bersamaan."],
            ]}
          />
        </Box>
      </>
    ),
  },
  {
    id: "kartu",
    name: "Kombinasi",
    line: "Dari yang terlemah",
    body: (
      <>
        {(
          [
            ["Kartu tinggi", "Ad 9c 7h 4s 2d"],
            ["Sepasang", "8d 8c Jh 5s 2d"],
            ["Dua pasang", "Jd Jc 4h 4s 9d"],
            ["Tris", "6d 6c 6h Ks 2d"],
            ["Straight", "5d 6c 7h 8s 9d"],
            ["Flush", "2h 6h 9h Jh Kh"],
            ["Full house", "Qd Qc Qh 3s 3d"],
            ["Four of a kind", "9d 9c 9h 9s 4d"],
            ["Straight flush", "5s 6s 7s 8s 9s"],
          ] as const
        ).map(([n, t]) => (
          <Box key={n} title={n}>
            <Row t={t} />
          </Box>
        ))}
        <p>
          As paling tinggi, 2 paling rendah (beda dengan Capsa Banting). Di
          baris depan cuma ada kartu tinggi, sepasang, dan tris.
        </p>
      </>
    ),
  },
  {
    id: "poin",
    name: "Poin",
    line: "Hitungannya",
    body: (
      <>
        <Facts
          items={[
            ["1", "tiap baris yang menang"],
            ["×2", "menang tiga baris sekaligus"],
            [`${CHIP}`, "chip per poin"],
          ]}
        />
        <Box title="Baris istimewa lebih mahal" tint="sun">
          <Tips
            items={[
              ["star", "Tris di depan", "4 poin"],
              [
                "star",
                "Di tengah",
                "Full house 3, four of a kind 9, straight flush 11",
              ],
              ["star", "Di belakang", "Four of a kind 5, straight flush 6"],
              [
                "trophy",
                "NAGA: As sampai 2",
                `${NAGA} poin dari tiap lawan, tanpa diadu`,
              ],
            ]}
          />
        </Box>
        <More>
          <li>
            Kombinasi sama dibandingkan dari angkanya. Persis sama = baris itu
            seri, tidak ada poin. Lambang tidak dihitung.
          </li>
          <li>A-2-3-4-5 adalah straight paling kecil.</li>
          <li>
            Tiap orang mulai dengan {MODAL} chip, dan chip tidak bisa minus.
            Setelah semua ronde, chip terbanyak menang.
          </li>
          <li>Kalau waktumu habis, kartumu disusunkan otomatis.</li>
        </More>
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Jangan taruh semua di belakang",
    body: (
      <Tips
        items={[
          [
            "swap",
            "Bagi kekuatan",
            "Dua baris yang menang lebih berharga dari satu baris raksasa.",
          ],
          [
            "bolt",
            "Pasangan di depan",
            "Sepasang di depan sering sekali menang.",
          ],
          ["warn", "Cek garis merah", "Artinya urutan barismu terbalik."],
        ]}
      />
    ),
  },
];

export const SamgongGuide = ({ onClose }: { onClose: () => void }) => (
  <Book
    title="Panduan Samgong"
    color="#8a4b12"
    className="km-guide"
    onClose={onClose}
    chapters={SAMGONG}
  />
);
export const SusunGuide = ({ onClose }: { onClose: () => void }) => (
  <Book
    title="Panduan Capsa Susun"
    color="#24346b"
    className="km-guide"
    onClose={onClose}
    chapters={SUSUN}
  />
);
