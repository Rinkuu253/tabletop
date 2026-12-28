// Bab keempat: enam peta Jagat Rempah, masing-masing dengan satu ciri yang dicoba langsung.
import { GURUN } from "../../../server/src/jagat-lingkungan";
import { floats } from "../../../server/src/jagat-kapal";
import {
  buka,
  give,
  grid,
  jagat,
  plant,
  read,
  rolled,
  routes,
  settled,
  spot,
  towns,
} from "./alat";
import { harbor } from "./jagat";
import { pair, type Chapter, type Meja } from "./run";

/** Menaruh kampung di ujung ruas yang memenuhi syarat, supaya kamu tinggal memasang jalurnya */
function beside(g: Meja, ok: (e: number) => boolean) {
  const { edges } = grid(g);
  for (let e = 0; e < edges.length; e++) {
    if (g.routes.has(e) || !ok(e)) continue;
    let v: number;
    try {
      v = spot(g, (v) => v === edges[e].a || v === edges[e].b);
    } catch {
      continue;
    }
    plant(g, v);
    buka(g, edges[e].cells);
    if (g.passable(e)) return e;
  }
  throw new Error("Tidak ada ruas seperti itu di peta ini");
}
const land = (g: Meja, c: number) => g.map.island[c] >= 0;

export const PETA: Chapter = {
  id: "peta",
  name: "Enam peta Jagat",
  about:
    "Tiap peta punya nama barang, hama, dan satu atau dua ciri sendiri. Lengkapnya di Panduan, bab Peta ini.",
  quests: [
    {
      id: "segara",
      name: "Samudra",
      about: "Sungai, gunung, dan rimba. Hamanya tikus.",
      end: "Gunung tidak bisa dilewati jalur, perompak tidak bisa masuk rimba, dan di gurun selalu ada kota dagang yang membayar lebih.",
      size: "segara",
      make: (rng) => {
        const g = rolled(jagat(rng, "segara"));
        const river = new Set<number>(g.map.river.flat());
        const e = beside(g, (e) => river.has(e));
        give(g, [6, 0, 0, 0, 0, 6, 0]);
        return {
          g,
          steps: [
            read(
              "Ini peta bawaan: satu pulau besar dan 12 pulau kecil. Sungai mengalir dari kaki gunung, dan jalur di atasnya jadi jembatan yang butuh tambahan 1 kayu.",
            ),
            {
              say: "Kamu dikasih kampung di tepi sungai. Pasang jalur di sisi yang ada sungainya.",
              point: "Jalur",
              allow: ["route"],
              done: (g) => routes(g).some((x) => river.has(x)),
              solve: () => ({ t: "route", e }),
            },
          ],
        };
      },
    },
    {
      id: "beku",
      name: "Jagat Beku",
      about: "Laut jadi es, salju terus. Hamanya rubah salju.",
      end: "Di Beku tidak ada kapal. Kayu dan batu banyak, tambangnya banyak, tapi padi, domba, dan rempah langka.",
      size: "beku",
      make: (rng) => {
        const g = rolled(jagat(rng, "beku"));
        const e = beside(g, (e) => {
          const cs = grid(g).edges[e].cells;
          return (
            cs.length === 2 &&
            cs.every((c: number) => g.map.island[c] === -1 && !floats(g.map, c))
          );
        });
        give(g, [6, 0, 0, 0, 0, 6, 0]);
        return {
          g,
          steps: [
            read(
              "Lautnya membeku, jadi jalur bisa langsung menyeberang di atas es. Harganya cuma 1 kayu dan tahan badai.",
            ),
            {
              say: "Pasang satu jalur di atas es.",
              point: "Jalur",
              allow: ["route"],
              done: (g) => routes(g).includes(e),
              solve: () => ({ t: "route", e }),
            },
          ],
        };
      },
    },
    {
      id: "pulau",
      name: "Seribu Pulau",
      about: "25 pulau, kapal lebih jauh. Hamanya ketam kenari.",
      end: "Di sini merintis pulau jadi sumber poin yang besar: 1 poin per pulau baru, tambah 1 kalau kamu yang pertama.",
      size: "pulau",
      make: (rng) => {
        const g = rolled(jagat(rng, "pulau"));
        const { dock, pond } = harbor(g);
        give(g, [3, 0, 0, 0, 0, 0, 2]);
        return {
          g,
          steps: [
            read(
              "Daratannya terpecah jadi 25 pulau kecil, jadi lautlah jalan utamanya. Kapal di peta ini sanggup 5 petak, bukan 3.",
            ),
            {
              say: "Tekan Beli kapal, lepas di sebelah kampung barumu. Di HP tombolnya ada di bagian Kapal.",
              point: "Beli kapal",
              allow: ["kapal"],
              done: (g) => !!g.kits[0].ship,
              solve: () => ({ t: "kapal", tile: dock }),
            },
            {
              say: "Berlayar ke mana saja. Menuju petak berkabut juga boleh, petaknya jadi terbuka.",
              point: "Berlayar",
              allow: ["layar"],
              done: (g) => g.sailed,
              solve: () => ({ t: "layar", tile: pond }),
            },
          ],
        };
      },
    },
    {
      id: "gersang",
      name: "Jagat Gersang",
      about: "Panas terus, air menentukan panen. Hamanya belalang.",
      end: "Rebut tepi sungai dan oasis sejak awal. Karavan yang lewat gurun jalannya lambat, kecuali di tepi oasis.",
      size: "gersang",
      make: (rng) => {
        const g = settled(jagat(rng, "gersang"));
        const wet = (c: number) =>
          g.map.good[c] === 2 &&
          g.map.num[c] > 0 &&
          g.map.terrain[c] !== GURUN &&
          g.warm(c);
        const v = plant(
          g,
          spot(g, (v) => grid(g).verts[v].cells.some(wet)),
        );
        const tile = grid(g).verts[v].cells.find(wet)!;
        const n = g.map.num[tile];
        return {
          g,
          steps: [
            read(
              "Musimnya panas terus. Padi yang menempel ke sungai atau oasis panennya 2, yang jauh dari air cuma 1. Kamu dikasih kampung dekat air.",
            ),
            {
              say: `Lempar dadu. Petak itu angka ${n}.`,
              point: "Lempar dadu",
              allow: ["roll"],
              dice: pair(n),
              done: (g) => g.players[0].goods[2] >= 2,
              solve: () => ({ t: "roll" }),
            },
          ],
        };
      },
    },
    {
      id: "benua",
      name: "Benua Tunggal",
      about: "Satu daratan tanpa laut. Hamanya burung pipit.",
      end: "Tidak ada kapal, ikan, atau armada. Semuanya rebutan jalan darat: empat barisan gunung membuat jalur sempit yang bisa kamu kuasai.",
      size: "benua",
      make: (rng) => {
        const g = rolled(jagat(rng, "benua"));
        const { verts, edges } = grid(g);
        const foot = (v: number) =>
          verts[v].cells.some((c: number) => g.map.terrain[c] === 3);
        const e = beside(
          g,
          (e) =>
            edges[e].cells.every((c: number) => land(g, c)) &&
            (foot(edges[e].a) || foot(edges[e].b)),
        );
        give(g, [6, 0, 0, 0, 0, 6, 0]);
        return {
          g,
          steps: [
            read(
              "Gunung tidak bisa ditembus jalur, tapi kampung di kakinya melihat jauh: semua petak di sekelilingnya tersingkap.",
            ),
            {
              say: "Pasang satu jalur dari kampungmu di kaki gunung.",
              point: "Jalur",
              allow: ["route"],
              done: (g) => routes(g).includes(e),
              solve: () => ({ t: "route", e }),
            },
          ],
        };
      },
    },
    {
      id: "bajak",
      name: "Zaman Perompak",
      about: "Dua kapal lanun mengincar yang unggul. Hamanya monyet.",
      end: "Lanun menutup petak dan mencuri muatan karavan. Sebagai gantinya, hasil jual karavan di peta ini satu setengah kali lipat.",
      size: "bajak",
      make: (rng) => {
        const g = rolled(jagat(rng, "bajak"));
        const c = grid(g).verts[towns(g)[0]].cells.find(
          (c: number) => g.map.good[c] >= 0 && g.map.num[c] > 0,
        )!;
        g.lanun = [{ c, next: -1 }];
        g.players[0].cards.push({ id: "jaga", turn: -1 });
        give(g, []);
        return {
          g,
          steps: [
            read(
              "Dua kapal lanun berpindah tiap 2 putaran ke petak milik dua pemain teratas, dan tujuannya ditandai dulu. Satu sedang menutup petakmu.",
            ),
            {
              say: "Tekan Kartu, pakai Kapal Jaga.",
              point: "Kartu",
              allow: ["card"],
              done: (g) => g.phase === "pirate",
              solve: () => ({ t: "card", card: "jaga" }),
            },
            {
              say: "Lanunnya kabur. Sekarang taruh juga perompak biasa di petak lawan.",
              allow: ["pirate"],
              done: (g) => g.phase === "main",
              solve: (g) => {
                const tile = g.map.num.findIndex(
                  (n: number, i: number) =>
                    n > 0 && land(g, i) && i !== g.pirate && !g.fog.has(i),
                );
                return { t: "pirate", tile };
              },
            },
          ],
        };
      },
    },
  ],
};
