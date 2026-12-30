// Bab ketiga: yang ada di Jagat Rempah tapi tidak ada di Jalur Rempah.
import {
  DIG,
  JAGAT_GOALS,
  risesFor,
  STUCK,
} from "../../../server/src/jagat-data";
import { MARKET } from "../../../server/src/jagat-pasar";
import { KINDS } from "../../../server/src/jagat-dagang";
import { floats } from "../../../server/src/jagat-kapal";
import { islandAt } from "../../../server/src/rempah-map";
import {
  buka,
  farms,
  give,
  grid,
  jagat,
  plant,
  read,
  rolled,
  routes,
  spot,
  towns,
} from "./alat";
import { pair, type Chapter, type Meja, type Step } from "./run";

const end = (say = "Tekan Selesai."): Step => ({
  say,
  point: "Selesai",
  allow: ["end"],
  done: (g) => g.cur !== 0,
  solve: () => ({ t: "end" }),
});

/** Kampung tambahan di salah satu sudut petak itu */
const plantAt = (g: Meja, ok: (c: number) => boolean) =>
  plant(
    g,
    spot(g, (v) => grid(g).verts[v].cells.some((c: number) => ok(c))),
  );

/** Memasang jalurmu dari kampung `from` sampai ke salah satu sudut kota dagang */
function roadTo(g: Meja, from: number) {
  const { verts, edges, cells } = grid(g);
  const goal = new Set<number>(g.cities.flatMap((x: any) => cells[x.c].verts));
  const back = new Map<number, number>([[from, -1]]),
    open = [from];
  while (open.length) {
    const v = open.shift()!;
    if (goal.has(v)) {
      for (let at = v; at !== from;) {
        const e = back.get(at)!;
        g.routes.set(e, 0);
        buka(g, edges[e].cells);
        at = edges[e].a === at ? edges[e].b : edges[e].a;
      }
      buka(g, verts[v].cells);
      return;
    }
    for (const e of verts[v].edges) {
      const w = edges[e].a === v ? edges[e].b : edges[e].a;
      if (back.has(w) || g.towns.has(w) || !g.passable(e) || g.routes.has(e))
        continue;
      back.set(w, e);
      open.push(w);
    }
  }
  throw new Error("Tidak ada jalan ke kota");
}

/** Kampung di tepi laut yang dekat kolam ikan. Mengembalikan petak laut tempat kapal dilepas dan kolamnya */
export function harbor(g: Meja) {
  const { cells, verts } = grid(g);
  for (const pond of g.ocean.fish)
    for (const near of cells[pond.c].near) {
      if (!floats(g.map, near)) continue;
      const v = verts.findIndex(
        (x: any, v: number) =>
          x.cells.includes(near) &&
          !x.cells.includes(pond.c) &&
          islandAt(g.map, v) >= 0 &&
          !g.towns.has(v) &&
          x.near.every((w: number) => !g.towns.has(w)),
      );
      if (v < 0) continue;
      plant(g, v);
      buka(g, [pond.c, near, ...cells[near].near, ...cells[pond.c].near]);
      return { dock: near, pond: pond.c };
    }
  throw new Error("Tidak ada kolam di dekat pantai");
}

export const JAGAT: Chapter = {
  id: "jagat",
  name: "Lanjutan: Jagat Rempah",
  about:
    "Versi besarnya: tambang, bengkel, karavan, kapal, armada, dan bencana alam.",
  quests: [
    {
      id: "barang",
      name: "Tujuh barang dan peta luas",
      about: "Batu, domba, kabut, dan cara menang.",
      end: "Di Jagat Rempah, angka 7 aman sampai 10 barang, dan tiap 10 petak kabut yang kamu singkap bernilai 1 poin.",
      size: "segara",
      make: (rng) => {
        const g = rolled(jagat(rng, "segara"));
        give(g, [4, 0, 0, 0, 0, 4, 0]);
        return {
          g,
          steps: [
            read(
              "Jagat Rempah dimainkan 4 sampai 6 orang di peta 200 petak yang sebagian besar berkabut. Barangnya bertambah dua: batu dan domba. Harganya juga lain: jalur sekarang 1 kayu dan 1 batu.",
            ),
            {
              say: "Bangun dua ruas jalur. Papannya meredup, dan cuma tempat yang bisa dipilih yang menyala. Tombol ‹ › membawamu ke tiap tempat itu.",
              point: "Jalur",
              allow: ["route"],
              done: (g) => routes(g).length >= 4,
              solve: (g) => ({ t: "route", e: g.routeSpots(0)[0] }),
            },
            read(
              `Harga kampung, bandar, keraton, dan benteng ikut pasar. Barang yang melimpah (▲) diminta lebih banyak, yang langka (▼) lebih sedikit, dan dihitung lagi tiap ${MARKET.every} putaran. Yang panennya jauh di atas rata-rata bayar lebih, yang jauh di bawah dapat potongan dan bantuan bank.`,
            ),
            read(
              `Yang duluan sampai target menang: ${JAGAT_GOALS.segara[0]} poin di kebanyakan peta, ${JAGAT_GOALS.benua[0]} di Benua Tunggal. Kalau ${STUCK} putaran tidak ada poin yang naik, poin terbanyak yang menang.`,
            ),
          ],
        };
      },
    },
    {
      id: "tambang",
      name: "Tambang dan logam",
      about: "Buka galian dulu, baru dapat logam.",
      end: "Tambang bisa habis. Kamu bisa membayar untuk menggalinya lebih dalam, dan isinya cuma untuk yang ikut membayar.",
      size: "segara",
      make: (rng) => {
        const g = rolled(jagat(rng, "segara"));
        const mine = g.mines.find((m: any) =>
          grid(g).cells[m.c].verts.some(
            (v: number) =>
              !g.towns.has(v) &&
              grid(g).verts[v].near.every((w: number) => !g.towns.has(w)),
          ),
        );
        plantAt(g, (c) => c === mine.c);
        give(g, DIG);
        return {
          g,
          steps: [
            read(
              "Petak tambang menghasilkan besi, perunggu, perak, atau emas. Kampungmu di sebelahnya baru dapat hasil setelah kamu membuka galian: 1 kayu dan 1 domba.",
            ),
            {
              say: "Tekan ikon Galian, pilih tambang yang menyala di sebelah kampungmu.",
              point: "Galian",
              allow: ["dig"],
              done: (g) => g.mines.some((m: any) => m.digs.includes(0)),
              solve: () => ({ t: "dig", tile: mine.c }),
            },
            end(),
            {
              say: "Lempar dadu. Kali ini yang keluar angka tambang yang kamu gali.",
              point: "Lempar dadu",
              allow: ["roll"],
              dice: (g) =>
                pair(g.map.num[g.mines.find((m: any) => m.digs.includes(0)).c]),
              done: (g) => g.kits[0].metals.some((n: number) => n > 0),
              solve: () => ({ t: "roll" }),
            },
          ],
        };
      },
    },
    {
      id: "bengkel",
      name: "Bengkel dan barang jadi",
      about: "Mengubah barang mentah jadi barang bernilai tinggi.",
      end: "Bengkel punya 3 level, bernilai poin sesuai levelnya. Level 2 bisa membuat perhiasan yang lakunya paling mahal.",
      size: "segara",
      make: (rng) => {
        const g = rolled(jagat(rng, "segara"));
        give(g, [2, 1, 0, 0, 0, 1, 2]);
        return {
          g,
          steps: [
            read(
              "Kampung bisa diberi jurusan. Bengkel (2 kayu, 1 batu) membuat barang jadi untuk dijual ke kota dagang.",
            ),
            {
              say: "Tekan ikon Bengkel di bagian Bangun, pilih kampungmu.",
              point: "Bengkel",
              allow: ["job"],
              done: (g) =>
                [...g.towns.values()].some(
                  (t: any) => t.p === 0 && t.job === "bengkel",
                ),
              solve: (g) => ({ t: "job", job: "bengkel", v: towns(g)[0] }),
            },
            {
              say: "Buka daftar bengkel (tombol Barang jadi di baris barangmu), buat Kain: 2 domba dan 1 garam.",
              allow: ["craft"],
              done: (g) => g.kits[0].wares.some((n: number) => n > 0),
              solve: () => ({ t: "craft", ware: 4 }),
            },
          ],
        };
      },
    },
    {
      id: "karavan",
      name: "Karavan ke kota dagang",
      about: "Menjual barang lewat jalurmu sendiri.",
      end: "Harga tiap kota beda dan turun kalau sering dikirimi. Awas perompak di jalur: pengawal 3 koin mencegah muatan dicuri. Ada juga Permintaan pasar, yang pertama memenuhi dapat 1 poin.",
      size: "segara",
      make: (rng) => {
        const g = rolled(jagat(rng, "segara"));
        roadTo(g, towns(g)[0]);
        give(g, [4, 0, 0, 0, 0, 0, 0]);
        const trip = g.trips(0)[0];
        const cargo = Array<number>(KINDS).fill(0);
        return {
          g,
          steps: [
            read(
              "Ada 4 kota dagang netral. Jalurmu sudah disambungkan ke salah satunya. Karavan berjalan sendiri 3 ruas tiap putaran dan membawa pulang koin.",
            ),
            {
              say: "Tekan Karavan (di HP: buka bagian Dagang dulu), pilih kota yang tersambung, muat kayu, lalu kirim.",
              point: "Karavan",
              allow: ["kirim"],
              done: (g) => g.caravans.some((x: any) => x.p === 0),
              solve: () => ({
                t: "kirim",
                city: trip.city,
                cargo: cargo.map((_, i) => (i === 0 ? 4 : 0)),
              }),
            },
            {
              say: "Tekan Selesai dan lempar dadu seperti biasa sampai karavanmu sampai.",
              point: "Selesai",
              allow: ["end", "roll", "discard", "pirate"],
              done: (g) => !g.caravans.some((x: any) => x.p === 0),
              solve: (g) =>
                g.phase === "main"
                  ? { t: "end" }
                  : g.phase === "roll"
                    ? { t: "roll" }
                    : "bot",
            },
          ],
        };
      },
    },
    {
      id: "benteng",
      name: "Benteng dan hama",
      about: "Melindungi petak dan gudangmu.",
      end: "Petak di sebelah benteng aman dari hama dan badai, waktu angka 7 yang dibuang lebih sedikit, dan benteng bisa dipasangi brankas.",
      size: "segara",
      make: (rng) => {
        const g = rolled(jagat(rng, "segara"));
        give(g, [0, 0, 1, 0, 0, 3, 0]);
        g.kits[0].metals = [1, 0, 0, 0];
        g.land.rat = farms(g).find((c) => g.beside(c).length)!;
        return {
          g,
          steps: [
            read(
              "Hama datang berkala ke petak pemain teratas. Petaknya tidak panen. Satu sudah mampir ke petakmu.",
            ),
            {
              say: "Usir dulu ke petak sebelah, ongkosnya 1 padi.",
              point: "Usir",
              allow: ["shoo"],
              done: (g) => g.shooed,
              solve: (g) => ({ t: "shoo", tile: g.ratTo(0)[0] }),
            },
            {
              say: "Sekarang bangun Benteng (3 batu, 1 besi) di salah satu kampungmu.",
              point: "Benteng",
              allow: ["job"],
              done: (g) =>
                [...g.towns.values()].some(
                  (t: any) => t.p === 0 && t.job === "benteng",
                ),
              solve: (g) => ({ t: "job", job: "benteng", v: towns(g)[0] }),
            },
          ],
        };
      },
    },
    {
      id: "kapal",
      name: "Kapal dan ikan",
      about: "Berlayar, membuka kabut, dan menjala.",
      end: "Kapalmu cuma satu, berlayar sekali tiap giliran, dan setelah menjala istirahat 1 giliran. Ikan bisa jadi pengganti 1 padi atau 1 domba.",
      size: "segara",
      make: (rng) => {
        const g = rolled(jagat(rng, "segara"));
        const { dock, pond } = harbor(g);
        give(g, [3, 0, 0, 0, 0, 0, 2]);
        return {
          g,
          steps: [
            {
              say: "Tekan Beli kapal (3 kayu, 2 domba) dan lepas di laut sebelah kampung barumu. Di HP tombolnya ada di bagian Kapal.",
              point: "Beli kapal",
              allow: ["kapal"],
              done: (g) => !!g.kits[0].ship,
              solve: () => ({ t: "kapal", tile: dock }),
            },
            {
              say: "Berlayarlah ke kolam ikan di dekatnya. Jaraknya paling jauh 3 petak laut.",
              point: "Berlayar",
              allow: ["layar", "end", "roll", "discard", "pirate"],
              done: (g) => g.kits[0].ship.c === pond,
              solve: () => ({ t: "layar", tile: pond }),
            },
            {
              say: "Sudah di atas kolam. Tekan Jala.",
              point: "Jala",
              allow: ["jala"],
              done: (g) => (g.players[0].fish ?? 0) > 0,
              solve: () => ({ t: "jala" }),
            },
          ],
        };
      },
    },
    {
      id: "armada",
      name: "Armada Kabut Hitam",
      about: "Musuh bersama yang dilawan berempat.",
      end: "Kalau pertahanan kurang, yang paling kurang dari bagiannya kehilangan satu bandar. Kalau cukup, yang paling banyak membantu dapat 2 poin.",
      size: "segara",
      make: (rng) => {
        const g = rolled(jagat(rng, "segara"));
        for (const [v, t] of g.towns) g.towns.set(v, { ...t, big: true });
        g.stage = 2;
        g.fleetAt = 0;
        g.invade([]);
        const share = g.fleet.share[0];
        give(g, [0, 0, 0, 0, 0, 8, 0]);
        return {
          g,
          steps: [
            read(
              `Armada terlihat di laut dan tiba beberapa putaran lagi. Tiap pemain punya bagian pertahanan, punyamu ${share}. Yang disetor batu atau logam.`,
            ),
            {
              say: "Buka tanda armada di pojok papan, setor batu sampai bagianmu terpenuhi.",
              allow: ["bela"],
              done: (g) => g.fleet.given[0] >= share,
              solve: () => ({ t: "bela", item: 5 }),
            },
          ],
        };
      },
    },
    {
      id: "alam",
      name: "Gempa, cuaca, dan musim",
      about: "Babak akhir yang mengacak angka petak.",
      end: "Gempa dan Pancaroba cuma sementara, angkanya kembali sendiri. Badai bisa merobohkan jembatan yang belum diperkuat besi. Musim berganti tiap 5 putaran dan urutannya sudah terlihat sejak awal.",
      size: "segara",
      make: (rng) => {
        const g = rolled(jagat(rng, "segara"));
        g.stage = 3;
        g.late = true;
        g.shiftAt = 2;
        return {
          g,
          steps: [
            read(
              "Permainannya berjalan dalam tiga babak. Di babak terakhir bisa ada Gempa (sebagian petak bertukar angka) atau Pancaroba (semua angka teracak). Selalu diumumkan satu putaran sebelumnya.",
            ),
            end(
              "Tekan Selesai, tunggu yang lain, dan perhatikan pengumumannya.",
            ),
            {
              say: "Petak yang ditandai akan bertukar angka, dan angka barunya sudah terlihat. Lempar dadu lalu tekan Selesai sekali lagi.",
              point: "Selesai",
              allow: ["end", "roll", "discard", "pirate"],
              done: (g) => !!g.shift?.swaps.length,
              solve: (g) =>
                g.phase === "main"
                  ? { t: "end" }
                  : g.phase === "roll"
                    ? { t: "roll" }
                    : "bot",
            },
          ],
        };
      },
    },
  ],
};
