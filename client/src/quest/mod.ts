// Bab kedua: tiap aturan tambahan Jalur Rempah, dicoba satu-satu di meja yang menyalakannya.
import {
  COST,
  islandAt,
  questGoal,
  type Extra,
} from "../../../server/src/rempah-map";
import {
  buka,
  dice,
  farms,
  give,
  grid,
  lucky,
  plant,
  read,
  rempah,
  rolled,
  rollStep,
  routes,
  settled,
  spot,
  towns,
} from "./alat";
import { pair, YOU, type Chapter, type Meja, type Step } from "./run";

const end: Step = {
  say: "Tekan Selesai.",
  point: "Selesai",
  allow: ["end"],
  done: (g) => g.cur !== 0,
  solve: () => ({ t: "end" }),
};

/** Ruas yang paling cepat menuju petak berkabut */
const intoFog = (g: Meja) => {
  const { edges, cells } = grid(g),
    fog = [...g.fog].map((c: any) => cells[c]);
  const far = (v: number) => {
    const p = grid(g).verts[v];
    return Math.min(...fog.map((c) => Math.hypot(c.x - p.x, c.y - p.y)));
  };
  return [...g.routeSpots(0)].sort(
    (a: number, b: number) =>
      Math.min(far(edges[a].a), far(edges[a].b)) -
      Math.min(far(edges[b].a), far(edges[b].b)),
  )[0];
};

export const MOD: Chapter = {
  id: "mod",
  name: "Mod Jalur Rempah",
  about:
    "Aturan tambahan yang bisa dinyalakan host di lobby. Boleh pilih yang mana saja.",
  quests: [
    {
      id: "pesanan",
      name: "Pesanan raja",
      about: "Siapa cepat menyetor, dapat poin.",
      end: "Pesanannya terbuka untuk semua orang dan berganti kalau kelamaan tidak disetor.",
      size: "sedang",
      make: (rng) => {
        const g = settled(rempah(rng, "sedang", ["pesanan"]));
        g.royal = { want: [2, 0, 1, 0, 0], since: 1 };
        give(g, g.royal.want);
        return {
          g,
          steps: [
            read(
              "Di atas meja ada Pesanan raja: sederet barang untuk semua orang. Yang duluan menyetor dapat 1 poin.",
            ),
            rollStep("Lempar dadu dulu.", pair(lucky(g))),
            {
              say: "Barangmu cukup. Tekan Setor pesanan.",
              point: "Setor pesanan",
              allow: ["order"],
              done: (g) => (g.players[0].orders ?? 0) >= 1,
              solve: () => ({ t: "order" }),
            },
          ],
        };
      },
    },
    {
      id: "pasar",
      name: "Pasar hidup",
      about: "Harga koin yang naik turun.",
      end: "Semua pemain memengaruhi harga yang sama: yang sering dibeli jadi mahal, yang sering dijual jadi murah.",
      size: "sedang",
      make: (rng) => {
        const g = rolled(rempah(rng, "sedang", ["harga"]));
        give(g, [3, 0, 0, 0, 0]);
        g.players[0].coins = 3;
        return {
          g,
          steps: [
            read(
              "Di mode ini tiap barang punya harga koin, mulai 3. Jual dibayar separuh harga, dan barang yang baru dijual tidak bisa dibeli lagi di giliran yang sama.",
            ),
            {
              say: "Tekan Tukar, lalu jual 1 kayu.",
              point: "Tukar",
              allow: ["sell"],
              done: (g) => g.players[0].goods[0] < 3,
              solve: () => ({ t: "sell", give: 0 }),
            },
            {
              say: "Lihat harga kayu turun. Sekarang beli 1 barang lain, misalnya padi.",
              point: "Tukar",
              allow: ["coin"],
              done: (g) =>
                g.players[0].goods.slice(1).some((n: number) => n > 0),
              solve: () => ({ t: "coin", get: 2 }),
            },
          ],
        };
      },
    },
    {
      id: "demam",
      name: "Demam rempah",
      about: "Berlomba menjual satu barang ke pasar.",
      end: "Tiap 3 putaran barangnya berganti, dan yang paling banyak menjual dapat 1 poin.",
      size: "sedang",
      make: (rng) => {
        const g = rolled(rempah(rng, "sedang", ["demam"]));
        g.fair = { hot: 4, since: 1, sold: [0, 0] };
        give(g, [0, 0, 0, 0, 4]);
        return {
          g,
          steps: [
            read(
              "Pala sedang demam. Siapa yang paling banyak menjualnya ke pasar dalam 3 putaran dapat 1 poin. Barter ke pemain tidak dihitung.",
            ),
            {
              say: "Tekan Tukar, tukar pala di pasar.",
              point: "Tukar",
              allow: ["bank"],
              done: (g) => g.players[0].swaps >= 1,
              solve: () => ({ t: "bank", give: 4, get: 0 }),
            },
          ],
        };
      },
    },
    {
      id: "misi",
      name: "Misi rahasia",
      about: "Tujuan pribadi bernilai 2 poin.",
      end: "Tiap pemain dapat misi berbeda. Poinnya tidak bisa hilang lagi setelah tuntas.",
      size: "sedang",
      make: (rng) => {
        const g = rolled(rempah(rng, "sedang", ["misi"]));
        g.players[0].quest = "pasar";
        // Tinggal satu tukaran lagi dari target misinya
        g.players[0].swaps = questGoal("pasar", "sedang") - 1;
        give(g, [4, 0, 0, 0, 0]);
        return {
          g,
          steps: [
            read(
              "Kamu dapat satu misi yang cuma kamu yang tahu, tertulis di layar. Misimu soal menukar di pasar, dan tinggal sekali lagi.",
            ),
            {
              say: "Tekan Tukar, tukar kayu di pasar.",
              point: "Tukar",
              allow: ["bank"],
              done: (g) => g.players[0].done,
              solve: () => ({ t: "bank", give: 0, get: 1 }),
            },
          ],
        };
      },
    },
    {
      id: "kartu",
      name: "Kartu tambahan",
      about: "Contohnya Mandor Jalan: dua jalur gratis.",
      end: "Ada banyak kartu tambahan, tiap kartu bisa dinyalakan sendiri di lobby. Keterangannya tertulis di kartunya.",
      size: "sedang",
      make: (rng) => {
        const g = rolled(rempah(rng, "sedang", ["mandor"]));
        g.players[0].cards.push({ id: "mandor", turn: -1 });
        give(g, []);
        return {
          g,
          steps: [
            {
              say: "Barangmu kosong, tapi ada kartu Mandor Jalan. Tekan Kartu, pakai.",
              point: "Kartu",
              allow: ["card"],
              done: (g) => g.free > 0,
              solve: () => ({ t: "card", card: "mandor" }),
            },
            {
              say: "Pasang dua jalur gratis.",
              point: "Jalur",
              allow: ["route"],
              done: (g) => routes(g).length >= 4,
              solve: (g) => ({ t: "route", e: g.routeSpots(0)[0] }),
            },
          ],
        };
      },
    },
    {
      id: "peristiwa",
      name: "Peristiwa",
      about: "Kejadian tiap beberapa putaran yang mengubah papan.",
      end: "Peristiwa diumumkan satu putaran sebelumnya, jadi sempat bersiap. Tiap peristiwa punya saklar sendiri di lobby.",
      size: "sedang",
      make: (rng) => {
        const g = rolled(rempah(rng, "sedang", ["pupuk"]));
        g.now = { id: "pupuk", good: -1 };
        g.round = 3;
        return {
          g,
          steps: [
            read(
              "Sedang ada peristiwa Pupuk subsidi: tiap pemain boleh menaikkan angka satu petaknya di gilirannya, supaya lebih sering panen.",
            ),
            {
              say: "Tekan tombol Pupuk subsidi, pilih petakmu.",
              point: "Pupuk",
              allow: ["tend"],
              done: (g) => g.tended,
              solve: (g) => ({ t: "tend", tile: g.tends(0)[0] }),
            },
          ],
        };
      },
    },
    {
      id: "musim",
      name: "Empat musim",
      about: "Barang yang jaya dan yang mati tiap musim.",
      end: "Tiap musim ditutup Panen Akbar: petak barang jayanya panen tanpa dadu. Rencanakan bangunanmu untuk musim depan.",
      size: "sedang",
      make: (rng) => {
        const g = settled(rempah(rng, "sedang", ["iklim"]));
        return {
          g,
          steps: [
            read(
              "Musim berganti tiap beberapa putaran. Lihat tanda musim di pojok papan, ketuk kalau mau tahu barang apa yang dobel dan apa yang tidak tumbuh.",
            ),
            rollStep("Lempar dadu.", dice(g)),
            end,
          ],
        };
      },
    },
    {
      id: "tanah",
      name: "Petak capek",
      about: "Tanah yang sering panen jadi lelah.",
      end: "Sejenis dengan ini ada Gunung meletus: gunungnya berasap dulu satu putaran, meletus, lalu petak di sekitarnya gagal panen sebentar sebelum angkanya naik.",
      size: "sedang",
      make: (rng) => {
        const g = settled(rempah(rng, "sedang", ["capek"]));
        const n = lucky(g),
          d = pair(n);
        const steps: Step[] = [
          read(
            `Petak yang panen 3 kali jadi capek dan angkanya turun. Petak yang lama tidak keluar pulih. Kita paksa angka ${n} keluar tiga kali.`,
          ),
        ];
        for (let k = 0; k < 3; k++) {
          steps.push(rollStep(`Lempar dadu (${k + 1} dari 3).`, d));
          if (k < 2) steps.push(end);
        }
        return { g, steps };
      },
    },
    {
      id: "tikus",
      name: "Hama tikus",
      about: "Mengusir tikus dari petakmu.",
      end: "Tikus juga mencuri 1 barang dari yang menempel ke petaknya sambil menimbun lebih dari 5 barang.",
      size: "sedang",
      make: (rng) => {
        const g = rolled(rempah(rng, "sedang", ["tikus"]));
        give(g, [0, 0, 2, 0, 0]);
        g.land.rat = farms(g).find((c) => g.beside(c).length)!;
        return {
          g,
          steps: [
            read(
              "Ada tikus di petakmu, jadi petak itu tidak panen. Mengusirnya ke petak sebelah cuma 1 padi.",
            ),
            {
              say: "Tekan Usir tikus, pilih petak tujuannya.",
              point: "Usir",
              allow: ["shoo"],
              done: (g) => g.shooed,
              solve: (g) => ({ t: "shoo", tile: g.ratTo(0)[0] }),
            },
          ],
        };
      },
    },
    {
      id: "kabut",
      name: "Kabut",
      about: "Menjelajah petak yang tertutup.",
      end: "Penemu petak dapat 1 barang darinya. Siapa cepat, dia yang tahu tempat bagus duluan.",
      size: "sedang",
      make: (rng) => {
        const g = rolled(rempah(rng, "sedang", ["kabut"]));
        give(g, [12, 12, 8, 0, 0]);
        const before = g.fog.size;
        return {
          g,
          steps: [
            read(
              "Petak pinggiran tertutup kabut. Terbuka kalau ada jalur atau kampung yang menyentuhnya.",
            ),
            {
              say: "Bangun jalur ke arah kabut sampai ada petak yang tersingkap.",
              point: "Jalur",
              allow: ["route", "town"],
              done: (g) => g.fog.size < before,
              solve: (g) => ({ t: "route", e: intoFog(g) }),
            },
          ],
        };
      },
    },
    {
      id: "laut",
      name: "Laut: ikan dan harta",
      about: "Kolam ikan dan barang hanyut (peta Besar dan Kerajaan).",
      end: "Harta hanyut jadi milik yang jalur lautnya sampai duluan. Isinya barang, kartu, atau mutiara senilai 1 poin.",
      size: "besar",
      make: (rng) => {
        const g = settled(rempah(rng, "besar", ["ikan", "hanyut"]));
        const pond = g.ocean.fish.find((f: any) =>
          grid(g).cells[f.c].verts.some(
            (v: number) =>
              islandAt(g.map, v) >= 0 &&
              !g.towns.has(v) &&
              grid(g).verts[v].near.every((w: number) => !g.towns.has(w)),
          ),
        );
        plant(
          g,
          spot(g, (v) => grid(g).verts[v].cells.includes(pond.c)),
        );
        return {
          g,
          steps: [
            read(
              "Di laut ada kolam ikan berangka. Kalau angkanya keluar, semua yang bangunannya menempel dapat ikan. Kamu sudah dikasih satu kampung di tepi kolam.",
            ),
            rollStep(`Lempar dadu. Kolam itu angka ${pond.n}.`, pair(pond.n)),
            {
              say: "Ikan bisa dipakai membuat satu petakmu panen lagi (atau menyogok perompak). Tekan Pakai 1 ikan, pilih petakmu.",
              point: "Pakai 1 ikan",
              allow: ["feast"],
              done: (g) => g.feasted,
              solve: (g) => ({ t: "feast", tile: g.feasts(0)[0] }),
            },
          ],
        };
      },
    },
    {
      id: "tim",
      name: "Main tim",
      about: "2 lawan 2, poin digabung.",
      end: "Teman setim saling melihat isi tangan, dan perompak tidak merampas teman. Targetnya lebih tinggi karena poin digabung.",
      size: "sedang",
      make: (rng) => {
        const g = rolled(
          rempah(rng, "sedang", ["tim"] as Extra, [
            YOU,
            "lawan1",
            "teman",
            "lawan2",
          ]),
        );
        give(g, [3, 0, 0, 0, 0]);
        return {
          g,
          steps: [
            read(
              "Ini mode tim: kamu setim dengan bot di seberangmu. Sekali tiap giliran boleh mengirim sampai 3 barang ke teman.",
            ),
            {
              say: "Ketuk kotak skor timmu di atas, pilih 1 kayu, lalu kirim ke temanmu.",
              allow: ["send"],
              done: (g) => g.sent,
              solve: () => ({ t: "send", to: "teman", goods: [1, 0, 0, 0, 0] }),
            },
          ],
        };
      },
    },
    {
      id: "keraton",
      name: "Keraton",
      about: "Bangunan tertinggi, 3 poin (peta Kerajaan).",
      end: "Paling banyak 2 keraton tiap pemain. Panennya tetap 2, tapi perompak tidak bisa masuk ke petak di sekelilingnya.",
      size: "kerajaan",
      make: (rng) => {
        const g = rolled(rempah(rng, "kerajaan", ["keraton"]));
        const home = towns(g)[0];
        g.towns.set(home, { p: 0, big: true });
        const mine = new Set(towns(g).map((v) => islandAt(g.map, v)));
        if (mine.size < 2)
          buka(
            g,
            grid(g).verts[
              plant(
                g,
                spot(g, (v) => !mine.has(islandAt(g.map, v))),
              )
            ].cells,
          );
        give(g, COST.keraton);
        return {
          g,
          steps: [
            read(
              "Syarat keraton: kamu sudah tinggal di 2 pulau, dan dibangun di atas bandarmu. Kamu sudah memenuhi keduanya.",
            ),
            {
              say: "Tekan Keraton, pilih bandarmu.",
              point: "Keraton",
              allow: ["palace"],
              done: (g) => [...g.towns.values()].some((t: any) => t.top),
              solve: () => ({ t: "palace", v: home }),
            },
          ],
        };
      },
    },
  ],
};
