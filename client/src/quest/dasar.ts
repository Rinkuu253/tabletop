// Bab pertama: cara main Jalur Rempah, satu hal tiap quest.
import { COST, PLAIN } from "../../../server/src/rempah-map";
import {
  dice,
  give,
  lucky,
  read,
  rempah,
  rolled,
  rollStep,
  routes,
  settled,
  grid,
  farms,
  towns,
} from "./alat";
import { YOU, type Chapter, type Meja, type Step } from "./run";

/** Ruas jalur yang ujungnya paling dekat ke titik kosong untuk kampung baru */
const towardTown = (g: Meja) => {
  const { edges, verts } = grid(g),
    free = (v: number) =>
      !g.towns.has(v) && verts[v].near.every((w: number) => !g.towns.has(w));
  const spots: number[] = g.routeSpots(0);
  return (
    spots.find((e) => free(edges[e].a) || free(edges[e].b)) ??
    spots[spots.length - 1]
  );
};

const opening = (nth: string): Step[] => [
  {
    say: `Taruh kampung ${nth}. Ketuk salah satu titik yang menyala, lalu tekan tombol di bawah untuk memastikan. Pilih sudut yang angkanya sering keluar (6 dan 8, warna merah).`,
    allow: ["town"],
    done: (g) => towns(g).length >= (nth === "pertama" ? 1 : 2),
    solve: (g) => ({ t: "town", v: g.townSpots(0)[3] }),
  },
  {
    say: "Sekarang jalurnya. Ketuk sisi petak yang menempel ke kampung barusan. Jalur ini nanti jadi jalan ke tempat kampung berikutnya.",
    allow: ["route"],
    done: (g) => routes(g).length >= (nth === "pertama" ? 1 : 2),
    solve: (g) => ({ t: "route", e: g.routeSpots(0)[0] }),
  },
];

export const DASAR: Chapter = {
  id: "dasar",
  name: "Dasar Jalur Rempah",
  about: "Dari menaruh kampung pertama sampai menang.",
  quests: [
    {
      id: "awal",
      name: "Kampung pertamamu",
      about: "Poin, giliran awal, dan memilih tempat.",
      end: "Kamu sudah punya dua kampung, masing-masing 1 poin. Di game asli, yang paling dulu sampai target poin menang.",
      size: "kecil",
      make: (rng) => {
        const g = rempah(rng, "kecil");
        return {
          g,
          steps: [
            read(
              "Ini meja asli, lawanmu bot bernama Guru. Tujuanmu mengumpulkan poin. Tiap petak menghasilkan satu barang (kayu, garam, padi, cengkih, atau pala), dan angkanya menunjukkan lemparan dadu yang membuatnya panen.",
            ),
            ...opening("pertama"),
            read(
              "Sekarang Guru menaruh dua kampung sekaligus, lalu giliranmu lagi. Urutan awalnya maju lalu mundur supaya adil.",
            ),
            ...opening("kedua"),
          ],
        };
      },
    },
    {
      id: "panen",
      name: "Dadu dan panen",
      about: "Kapan kamu dapat barang.",
      end: "Intinya: tiap lemparan siapa pun bisa memberimu barang. Makin banyak angka berbeda yang kamu tempeli, makin jarang kamu tangan kosong.",
      size: "kecil",
      make: (rng) => {
        const g = settled(rempah(rng, "kecil"));
        const d = dice(g),
          n = lucky(g);
        return {
          g,
          steps: [
            read(
              `Kampungmu menempel ke beberapa petak berangka. Kalau jumlah dadu sama dengan angka petak itu, kamu dapat 1 barangnya. Kampungmu ada yang di angka ${n}.`,
            ),
            rollStep(
              "Lempar dadu dan lihat barangnya terbang ke tanganmu (baris angka di bawah).",
              d,
            ),
            {
              say: "Giliranmu belum selesai sampai kamu menekan Selesai.",
              point: "Selesai",
              allow: ["end"],
              done: (g) => g.cur !== 0,
              solve: () => ({ t: "end" }),
            },
            {
              say: "Guru main dulu. Setelah itu lempar lagi. Lemparan tanpa panen memberi 1 koin, dan 3 koin bisa dibelikan barang apa saja.",
              point: "Lempar dadu",
              allow: ["roll"],
              dice: d,
              done: (_, ev) => ev.some((e) => e.t === "roll" && e.p === YOU),
              solve: () => ({ t: "roll" }),
            },
          ],
        };
      },
    },
    {
      id: "bangun",
      name: "Jalur dan kampung baru",
      about: "Harga bangunan dan aturan jaraknya.",
      end: "Kampung baru harus tersambung jalurmu dan tidak boleh bersebelahan langsung dengan kampung lain. Karena itu biasanya perlu 2 ruas jalur dulu.",
      size: "kecil",
      make: (rng) => {
        const g = rolled(rempah(rng, "kecil"));
        give(g, [6, 6, 3, 0, 0]);
        return {
          g,
          steps: [
            read(
              "Kamu dikasih barang. Harga jalur: 1 kayu dan 1 garam. Harga kampung: 1 kayu, 1 garam, 2 padi. Kampung baru tidak bisa persis di sebelah kampung lain, jadi jalurnya harus dipanjangkan dulu.",
            ),
            {
              say: "Tekan Jalur, pilih sisi di ujung jalurmu. Teruskan sampai tombol Kampung menyala (muncul titik kosong yang cukup jauh).",
              point: "Jalur",
              allow: ["route"],
              done: (g) => g.townSpots(0).length > 0,
              solve: (g) => ({ t: "route", e: towardTown(g) }),
            },
            {
              say: "Sudah ada tempat. Tekan Kampung, pilih titiknya.",
              point: "Kampung",
              allow: ["town", "route"],
              done: (g) => towns(g).length >= 3,
              solve: (g) => ({ t: "town", v: g.townSpots(0)[0] }),
            },
          ],
        };
      },
    },
    {
      id: "bandar",
      name: "Naik jadi bandar",
      about: "Panen dua kali lipat, 2 poin.",
      end: "Bandar bernilai 2 poin dan panennya 2. Biasanya bangunan di angka 6 atau 8 yang paling pantas dinaikkan.",
      size: "kecil",
      make: (rng) => {
        const g = rolled(rempah(rng, "kecil"));
        give(g, COST.bandar);
        return {
          g,
          steps: [
            read(
              "Kampung bisa dinaikkan jadi bandar: 1 padi, 2 cengkih, 2 pala. Poinnya jadi 2, dan tiap panen dapat 2 barang.",
            ),
            {
              say: "Tekan Bandar, lalu pilih salah satu kampungmu.",
              point: "Bandar",
              allow: ["city"],
              done: (g) => [...g.towns.values()].some((t: any) => t.big),
              solve: (g) => ({ t: "city", v: towns(g)[0] }),
            },
          ],
        };
      },
    },
    {
      id: "dagang",
      name: "Tukar dan barter",
      about: "Pasar, pelabuhan, dan menawar ke pemain lain.",
      end: "Pasar selalu ada tapi mahal (4 banding 1, lebih murah kalau kampungmu di pelabuhan). Barter lebih murah, asal ada yang mau.",
      size: "kecil",
      answer: "accept",
      make: (rng) => {
        const g = rolled(rempah(rng, "kecil"));
        give(g, [6, 0, 0, 0, 0]);
        give(g, [2, 2, 2, 2, 2], 1);
        return {
          g,
          steps: [
            read(
              "Kayumu banyak tapi barang lain kosong. Ada dua cara menukarnya: ke pasar (selalu bisa, 4 barang sejenis jadi 1) atau menawar ke pemain lain.",
            ),
            {
              say: "Tekan Tukar, pilih pasar, lalu tukar kayu dengan 1 garam.",
              point: "Tukar",
              allow: ["bank"],
              done: (g) => g.players[0].swaps >= 1,
              solve: (g) => ({ t: "bank", give: 0, get: 1 }),
            },
            {
              say: "Sekarang barter. Buka Tukar lagi, pilih menawar ke pemain: beri 1 kayu, minta 1 padi. Guru bakal setuju.",
              point: "Tukar",
              allow: ["offer", "deal", "cancel"],
              done: (g) => g.players[0].deals >= 1,
              solve: (g) =>
                g.trade
                  ? { t: "deal", p: "guru" }
                  : { t: "offer", give: [1, 0, 0, 0, 0], get: [0, 0, 1, 0, 0] },
            },
          ],
        };
      },
    },
    {
      id: "tujuh",
      name: "Angka 7 dan perompak",
      about: "Buang barang, pindahkan perompak, rampas.",
      end: "Jangan menimbun. Lebih dari 8 barang waktu angka 7 keluar, separuhnya hilang. Perompak juga menghentikan panen petak yang dia duduki.",
      size: "kecil",
      make: (rng) => {
        const g = settled(rempah(rng, "kecil"));
        give(g, [3, 3, 2, 1, 1]);
        give(g, [1, 1, 1, 1, 0], 1);
        return {
          g,
          steps: [
            read(
              "Kamu memegang 10 barang. Angka 7 tidak memberi panen: siapa pun yang punya lebih dari 8 barang harus membuang separuh, lalu pelempar memindahkan perompak.",
            ),
            rollStep("Lempar dadu. Kali ini hasilnya pasti 7.", [3, 4]),
            {
              say: "Pilih 5 barang yang mau dibuang.",
              allow: ["discard"],
              done: (g) => g.phase !== "discard",
              solve: (g) => ({
                t: "discard",
                goods: [3, 2, 0, 0, 0],
              }),
            },
            {
              say: "Pindahkan perompak ke petak yang ada kampung Guru, jangan petakmu sendiri. Petak itu berhenti panen dan kamu merampas 1 barang.",
              allow: ["pirate"],
              done: (g) => g.phase === "main",
              solve: (g) => {
                const c = g.map.island.findIndex(
                  (x: number, i: number) => x >= 0 && i !== g.pirate,
                );
                const q = g.victims(c, 0);
                return { t: "pirate", tile: c, from: g.players[q[0]]?.id };
              },
            },
          ],
        };
      },
    },
    {
      id: "kartu",
      name: "Kartu kabar",
      about: "Mengusir perompak dengan Kapal Jaga, lalu membeli kartu.",
      end: "Kartu yang baru dibeli baru bisa dipakai giliran berikutnya, satu kartu tiap giliran. Tiga Kapal Jaga duluan membuatmu Laksamana, 2 poin.",
      size: "kecil",
      make: (rng) => {
        const g = rolled(rempah(rng, "kecil"));
        g.pirate = farms(g)[0];
        g.players[0].cards.push({ id: "jaga", turn: -1 });
        give(g, COST.kartu);
        return {
          g,
          steps: [
            read(
              "Perompak sedang menduduki petakmu. Di tanganmu ada kartu Kapal Jaga.",
            ),
            {
              say: "Tekan Kartu, pakai Kapal Jaga.",
              point: "Kartu",
              allow: ["card"],
              done: (g) => g.phase === "pirate",
              solve: () => ({ t: "card", card: "jaga" }),
            },
            {
              say: "Sekarang pindahkan perompaknya ke petak lain.",
              allow: ["pirate"],
              done: (g) => g.phase === "main",
              solve: (g) => {
                const c = g.map.island.findIndex(
                  (x: number, i: number) => x >= 0 && i !== g.pirate,
                );
                const q = g.victims(c, 0);
                return { t: "pirate", tile: c, from: g.players[q[0]]?.id };
              },
            },
            {
              say: "Beli satu kartu baru: 1 padi, 1 cengkih, 1 pala.",
              point: "Kartu",
              allow: ["buy"],
              done: (g) => g.players[0].bought >= 1,
              solve: () => ({ t: "buy" }),
            },
          ],
        };
      },
    },
    {
      id: "ujian",
      name: "Ujian: menang 5 poin",
      about: "Main sungguhan melawan Guru, tanpa dituntun.",
      end: "Lulus! Kamu sudah bisa Jalur Rempah. Lanjut ke mod di bab berikutnya.",
      size: "kecil",
      smart: true,
      make: (rng) => {
        const g = settled(rempah(rng, "kecil", PLAIN, [YOU, "guru"], 5));
        give(g, [3, 3, 2, 1, 1]);
        return {
          g,
          steps: [
            {
              say: "Sekarang main sendiri sampai 5 poin. Kamu mulai dengan 2 poin dari dua kampung. Jalur terpanjang (5 ruas ke atas) juga bernilai 2. Tombol Panduan ada di atas kalau lupa harga.",
              done: (g) => g.winner === YOU,
              solve: () => "bot",
            },
          ],
        };
      },
    },
  ],
};
