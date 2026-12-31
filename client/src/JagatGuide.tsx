// Panduan Jagat Rempah. Angkanya diambil dari server/src/jagat-data.ts supaya tidak beda dengan aturannya.
import { RISE, SECRET_POINTS } from "../../server/src/jagat-babak3";
import { BARN, FAIR, HELP, MARKET } from "../../server/src/jagat-pasar";
import type { ComponentProps, ReactElement } from "react";
import { HamaPic } from "./hama";
import {
  CARD_BUYS,
  CARD_HOLD,
  CARD_REFUND,
  COW_LOAD,
  COWS_MAX,
  FODDER,
  HERDS,
  RENT_ACT,
  RENT_GAP,
  RENT_GOLD,
  RENT_HITS,
  RENT_MAX,
  RENT_ROUNDS,
  risesFor,
  EVEN,
  BEASTS,
  BRUTE_ROUND,
  DRAGON_ROUND,
  GEAR,
  GEAR_IDS,
  HERO_HP,
  HERO_MOVE,
  BAZAAR_EVERY,
  CASH,
  CLOSED_ROUNDS,
  DEEPEST,
  DEPTHS,
  SMITHY,
  DIG,
  JAGAT_KERATON,
  PALACES,
  MINE_NUMBERS,
  RECRUIT,
  SHIELDS,
  VAULT,
  lostOf,
  JOB_IDS,
  JOBS,
  LEVELS_XP,
  evenMax,
  landsOf,
  wildOn,
  MINES,
  mineCount,
  ORDERS_COINS,
  ORDERS_MAX,
  ORDERS_OPEN,
  ORDERS_POINTS,
  HEIRLOOMS,
  SPAWN_EVERY,
  SPAWN_FIRST,
  WARES,
  type Beast,
  type JagatSize,
  HAMA_EVERY,
  HAMA_FIRST,
  HAMA_STAY,
  WISH_COINS,
  WISH_EVERY,
  WISH_MAX,
  WISH_POINTS,
  WISH_SIZE,
  STUCK,
} from "../../server/src/jagat-data";
import { SHOO } from "../../server/src/rempah-darat";
import {
  GOODS,
  hasSea,
  icy,
  JAGAT_COST as COST,
  DOMBA,
  PADI,
  safeOf,
  METALS,
  ORE,
  WARE,
  SIZES,
  vast,
  type SizeId,
} from "../../server/src/rempah-map";
import { goodName, pakai, rasa } from "./rasa";
import {
  BACK,
  CITY_NAMES,
  GUARD_COINS,
  HAUL,
  LOAD,
  LOAD_MORE,
  PACE,
} from "../../server/src/jagat-dagang";
import { chartOf, FOUNDER } from "../../server/src/jagat-peta";
import {
  ACTS,
  opensAt,
  ALAM_LAST,
  lateAt,
  QUAKE_PAIRS,
  lastOf,
  SKY_LAST,
  TITLES,
  BLESS,
  WRECKS,
} from "../../server/src/jagat-alam";
import { Cracks, WindArt, ClearArt, RainArt, StormArt } from "./JagatAlam";
import { CityTile } from "./JagatDagang";
import { alwaysAt, musimOf, YEAR_PART } from "../../server/src/jagat-musim";
import { MusimRules, MusimTetap, Tahun } from "./JagatMusim";
import { SeasonPic } from "./RempahMusim";
import type { RempahView } from "../../server/src/protocol";
import {
  Giliran,
  HargaCoba,
  PasarCoba,
  GunaCoba,
  PanelCoba,
  SorotCoba,
  MusimCoba,
  Untukmu,
  WilayahCoba,
} from "./JagatCoba";
import { WildTile } from "./JagatLahan";
import {
  GUNUNG,
  GURUN,
  KUTUB,
  OASE,
  RIMBA,
  STAMINA,
  STEP,
} from "../../server/src/jagat-lingkungan";
import { BeastArt, HeroArt } from "./Jagat";
import { Book, Box, Ic, More, Steps } from "./panduan";
import {
  GoodIcon,
  Koin,
  Pile,
  Pirate,
  SapiArt,
  Tile,
  Town,
  Mist,
} from "./rempahart";
import { goodsOfMap, PetaIni } from "./JagatDunia";
import { SEA_ART } from "./RempahLaut";
import { FleetArt, FleetRules, MissionPic } from "./JagatArmada";
import {
  FLEET,
  HERO_POINTS,
  MISSION_COUNT,
  MISSION_POINTS,
  MISSIONS,
  missionsOf,
} from "../../server/src/jagat-armada";
import { FishList, ShipArt } from "./JagatKapal";
import {
  NET_REST,
  sailOf,
  SHIP,
  WRECK_REST,
} from "../../server/src/jagat-kapal";
import { FISH_MAX } from "../../server/src/rempah-laut";

const Pic = ({
  children,
  box = "-.6 -.65 1.2 1.2",
}: {
  children: React.ReactNode;
  box?: string;
}) => (
  <svg viewBox={box} aria-hidden="true">
    {children}
  </svg>
);

/** Semua tulisan di bab-babnya memakai nama barang peta ini */
const khasi = (
  xs: ComponentProps<typeof Book>["chapters"],
): ComponentProps<typeof Book>["chapters"] =>
  xs.map((c) => {
    const { body } = c;
    return {
      ...c,
      line: rasa(c.line),
      body: typeof body === "function" ? (go) => rasa(body(go)) : rasa(body),
    };
  });

export function JagatGuide({
  size,
  goal,
  learning = false,
  alert = "",
  live,
  onClose,
}: {
  size: SizeId;
  goal: number;
  /** Mode beta: harga dari model */ learning?: boolean;
  alert?: string;
  /** Meja yang sedang jalan: panduannya ikut memberi saran */ live?: {
    game: RempahView;
    you: string;
  };
  onClose: () => void;
}) {
  pakai(size);
  const z = SIZES[size],
    fog = vast(size),
    lands = z.shapes[0].terrain,
    wild = !!lands,
    hunt = wildOn(size),
    sea = hasSea(size),
    ice = icy(size),
    still = alwaysAt(size),
    CHART = chartOf(size),
    // Meja yang sedang jalan punya jadwalnya sendiri; kosong = harganya tidak naik di ronde itu
    rises = live?.game.jagat?.inflasi.rises ?? risesFor(goal),
    /** Jadwal inflasi biasa; mode beta memakai harga pasar */
    lama = live?.game.jagat ? !live.game.jagat.pasar : !learning;
  /** Luas kutub atau gurun di peta ini, kosong kalau tidak ada */
  const pole = (kind: number) => {
    const xs = lands?.poles.filter((p) => p.kind === kind) ?? [],
      sum = (k: "all" | "bare") => xs.reduce((a, p) => a + p[k], 0);
    return xs.length
      ? `Ada ${sum("all")} petak${xs.length > 1 ? ` di ${xs.length} sisi` : ""}, ${sum("bare")} di antaranya kosong.`
      : "";
  };
  const laut = hasSea(size) && (
    <Box title="Laut" tint="clove">
      <ul>
        {ice ? (
          <li>
            <b>Laut es:</b> jalur di atasnya cuma 1 kayu dan tidak bisa hancur
            kena badai. Air cuma tersisa di lubang-lubang tepi pantai.
          </li>
        ) : (
          <>
            <li>
              <b>Arus:</b> jalur laut di tepi petak berpanah cuma 1 kayu.
            </li>
            <li>
              <b>Jembatan:</b> jalur lautmu adalah jembatan
              {!!z.shapes[0].terrain && ", kecuali di atas laut beku"}. Yang
              tidak diperkuat 1 besi bisa hancur kena <b>{TITLES.badai}</b>.
              Yang akan hancur dilingkari merah satu putaran sebelumnya.
            </li>
          </>
        )}
        <li>
          <b>Harta hanyut:</b> jalur pertama di tepinya
          {!ice && " atau kapal pertama di petaknya"} yang dapat, dan isinya
          terlihat dari petinya. Mutiara: 1 poin. Kotak: 3 barang yang paling
          sedikit kamu punya. Kartu: kartu kabar teratas.
        </li>
        {hunt && (
          <li>
            <b>Gurita raksasa:</b> mengejar pemimpin. Tombak dengan 1 kayu kalau
            jalur, kampung, atau jagoanmu dekat.
          </li>
        )}
      </ul>
    </Box>
  );
  const kapal = ice ? (
    <Box title="Jenis ikan" tint="clove">
      <p>
        Kolamnya ada di lubang es. Tidak ada kapal di peta ini: ikan didapat
        dari kampung atau jalur di tepinya, tiap angkanya keluar.
      </p>
    </Box>
  ) : (
    sea && (
      <>
        <Box title="Kapalmu" tint="sea">
          <Steps
            items={[
              [
                <Pic box="-.7 -.85 1.4 1.4">
                  <ShipArt seat={0} />
                </Pic>,
                "Satu kapal tiap pemain",
                `Bayar ${SHIP.flatMap((n, i) => (n ? [`${n} ${goodName(i).toLowerCase()}`] : [])).join(" dan ")} sekali, harganya tidak ikut inflasi. Dilepas di laut sebelah bangunanmu.`,
              ],
              [
                <Ic n="move" />,
                `Berlayar ${sailOf(size)} petak tiap giliran`,
                "Petak arus cuma dihitung setengah. Kapal tidak bisa lewat laut beku.",
              ],
              [
                <Pic box="-1 -1 2 2">
                  <Mist x={0} y={0} />
                </Pic>,
                "Buka 1 petak kabut",
                `Tuju petak berkabut di tepi laut yang terlihat. Ikut dihitung untuk poin peta (${CHART} petak = 1 poin), tapi hadiah barangnya cuma untuk yang datang lewat jalur.`,
              ],
              [
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  {SEA_ART.harta}
                </svg>,
                "Ambil harta",
                "Berhenti tepat di petaknya, isinya langsung jadi milikmu.",
              ],
              [
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  {SEA_ART.ikan}
                </svg>,
                "Menjala tanpa dadu",
                `Berhenti di atas kolam lalu tekan Jala. Setelah itu kapalnya istirahat ${NET_REST} giliran.`,
              ],
            ]}
          />
          <p>
            Kapal tidak bisa direbut atau hilang. Kalau masih di wilayah{" "}
            {TITLES.badai} waktu badainya tiba, kapalmu terseret pulang dan
            istirahat {WRECK_REST} giliran. Wilayahnya terlihat satu putaran
            sebelumnya.
          </p>
        </Box>
        <Box title="Jenis ikan" tint="clove">
          <FishList />
          <p>
            Kolam yang isinya habis pindah di putaran berikutnya, dan tempat
            barunya sudah ditandai di peta.
          </p>
        </Box>
      </>
    )
  );
  return (
    <Book
      title="Jagat Rempah"
      color="#3b2f6b"
      alert={alert}
      onClose={onClose}
      chapters={khasi([
        ...(live && !live.game.winner
          ? [
              {
                id: "untukmu",
                name: "Untukmu",
                line: "Yang bisa kamu lakukan sekarang",
                art: <Ic n="tips" />,
                body: (go: (id: string) => void) => (
                  <Untukmu {...live} go={go} />
                ),
              },
            ]
          : []),
        {
          id: "mulai",
          name: "Mulai",
          line: "Coba giliran pertamamu",
          art: <Ic n="dice" />,
          body: (
            <>
              <p>
                Belum pernah main? Mainkan contoh kecil ini dulu. Cuma perlu
                menekan satu tombol tiap langkah.
              </p>
              <Giliran />
              <Box title="Pola mainnya" tint="sun">
                <Steps
                  items={[
                    [
                      "dice",
                      "Lempar dadu",
                      "Semua yang tinggal di petak berangka itu panen.",
                    ],
                    [
                      "swap",
                      "Tukar yang berlebih",
                      "Di pasar, barter dengan pemain lain, atau kirim karavan ke kota.",
                    ],
                    [
                      "grid",
                      "Bangun",
                      "Jalur untuk melebar, kampung dan bandar untuk poin dan panen.",
                    ],
                    [
                      "clock",
                      "Satu putaran",
                      "Selesai kalau semua pemain sudah dapat giliran. Angkanya ada di panel kanan (di HP: pojok papan), dan dipakai musim, karavan, dan harga pasar.",
                    ],
                    [
                      "flag",
                      "Selesai",
                      `Yang duluan ${goal} poin menang. Kalau petanya penuh, atau ${STUCK} putaran tidak ada poin yang naik, poin terbanyak yang menang. Di Latihan cuma targetnya yang berlaku.`,
                    ],
                  ]}
                />
              </Box>
              <Box title="Lima putaran pertama" tint="leaf">
                <ul>
                  <li>
                    Kejar kampung ketiga secepatnya
                    {lama &&
                      rises[1] &&
                      `, dan sebanyak mungkin bangunan sebelum harga naik di putaran ${rises[1].from}`}
                    .
                  </li>
                  <li>
                    Arahkan jalur ke kota dagang terdekat, supaya karavan bisa
                    jalan.
                  </li>
                  <li>Naikkan satu kampung di angka merah jadi bandar.</li>
                </ul>
              </Box>
              <Box title="Mau coba-coba dulu?" tint="sun">
                <p>
                  Buka <b>Latihan Jagat Rempah</b> di halaman depan. Kamu main
                  sendirian tanpa bot dan tanpa batas waktu, dan mejanya
                  tersimpan di perangkatmu.
                </p>
                <p>
                  Nyalakan <b>Cheat</b> di sana untuk menambah barang, memilih
                  hasil dadu, memunculkan cuaca dan gempa, atau mengurungkan
                  langkah.
                </p>
              </Box>
            </>
          ),
        },
        {
          id: "dasar",
          name: "Dasar",
          line: `Kumpulkan ${goal} poin`,
          body: (
            <>
              <p>
                Dasarnya sama seperti Jalur Rempah:{" "}
                <b>lempar dadu, panen, dagang, bangun jalur dan kampung</b>.
                Bedanya, barangnya tujuh macam, dan perompak tidak mengambil
                barang di tanganmu.
              </p>
              <Box title="Yang baru" tint="clove">
                <Steps
                  items={[
                    [
                      <Pic box="-1 -1 2 2">
                        <Tile x={0} y={0} good={ORE} num={8} bare />
                      </Pic>,
                      "Tambang",
                      `${mineCount(size as JagatSize)} petak di peta ini. Hasilnya besi, perunggu, perak, atau emas. Harus dibuka galiannya dulu.`,
                    ],
                    [
                      <Pic>
                        <Town x={0} y={0} seat={0} job="bengkel" />
                      </Pic>,
                      "Jurusan kampung",
                      "Kampung bisa jadi bandar, bengkel, atau benteng. Bandar bisa naik lagi jadi keraton.",
                    ],
                    ...(hunt
                      ? [
                          [
                            <Pic>
                              <HeroArt seat={1} />
                            </Pic>,
                            "Jagoan",
                            "Satu bidak punyamu yang berkeliling, berburu, dan naik level.",
                          ] as [React.ReactNode, string, string],
                          [
                            <Pic>
                              <BeastArt kind="gendruwo" />
                            </Pic>,
                            "Monster",
                            "Petak yang ditempatinya tidak panen sampai dia ditumbangkan.",
                          ] as [React.ReactNode, string, string],
                        ]
                      : []),
                    [
                      <Pic box="-1 -1 2 2">
                        <CityTile x={0} y={0} />
                      </Pic>,
                      "Kota dagang",
                      `${CITY_NAMES.length} kota membeli barangmu, tiap kota harganya beda. Kirim lewat karavan.`,
                    ],
                  ]}
                />
              </Box>
              <Box title="Hokinya cuma dadu" tint="clove">
                <p>
                  Selain dadu dan isi kabut, tidak ada undian yang tersembunyi.
                  Cuaca, petak yang bertukar angka, isi harta, dan jalan karavan
                  yang rawan <b>terlihat dulu</b> sebelum terjadi. Waktu beli
                  kartu kabar, kamu memilih satu dari dua.
                </p>
              </Box>
              <Box title="Tiga babak" tint="sea">
                <ul>
                  {ACTS.map((a, i) => (
                    <li key={a.name}>
                      <b>{a.name}</b>
                      {i > 0 &&
                        `, mulai ${Math.ceil(goal * a.from)} poin`}:{" "}
                      {opensAt(i, sea)}
                    </li>
                  ))}
                </ul>
                <p>
                  Di awal babak 2 dan 3 semua istirahat dulu. Tidak ada batas
                  waktu: rondenya lanjut setelah semua menekan <b>Aku siap</b>,
                  atau setelah host melanjutkannya untuk semua. Tombol{" "}
                  <b>Jeda</b> bisa dipakai kapan saja.
                </p>
                <p>
                  Boleh ditinggal: mejanya disimpan{" "}
                  <b>7 hari sejak orang terakhir keluar</b>. Begitu ada yang
                  masuk lagi, hitungannya mulai dari awal. Untuk kembali, buka
                  halaman depan dan tekan mejamu di <b>Meja aktif</b>.
                </p>
              </Box>
              <Box title="Poin dari mana" tint="sea">
                <ul>
                  <li>
                    Kampung dan benteng: 1. Bandar: 2. Keraton:{" "}
                    {JAGAT_KERATON.points}.
                  </li>
                  <li>Bengkel: sesuai levelnya, 1 sampai {SMITHY.length}.</li>
                  <li>
                    Jalur terpanjang 2, Laksamana 2, kartu Pusaka 1, paling
                    banyak {HEIRLOOMS} yang dihitung.
                  </li>
                  {hunt && (
                    <>
                      <li>
                        Genderuwo {BEASTS.gendruwo.points}, Naga{" "}
                        {BEASTS.naga.points}
                        {hasSea(size) ? ", Gurita 2" : ""}.
                      </li>
                      <li>Jagoan level 3 dan 4: masing-masing 1.</li>
                    </>
                  )}
                  {fog && size !== "benua" && (
                    <li>
                      Merintis pulau yang belum kamu tinggali: 1, atau{" "}
                      {1 + FOUNDER} kalau kamu yang pertama.
                    </li>
                  )}
                  {fog && (
                    <li>Tiap {CHART} petak kabut yang kamu singkap: 1.</li>
                  )}
                  <li>
                    Pesanan kota: {ORDERS_POINTS} poin dan {ORDERS_COINS} koin,
                    paling banyak {ORDERS_MAX} kali.
                  </li>
                  <li>
                    Permintaan pasar: {WISH_POINTS} poin dan {WISH_COINS} koin,
                    paling banyak {WISH_MAX} kali.
                  </li>
                  {wild && (
                    <li>
                      Misi penjelajah: {MISSION_POINTS.join(" atau ")}.
                      {sea && ` Pembela Pantai: ${HERO_POINTS}.`}
                    </li>
                  )}
                </ul>
                <p>
                  Tiap gelar dan pencapaian diumumkan dengan kartu bergambar:
                  siapa yang dapat, artinya, dan berapa poinnya. Kalau direbut,
                  tertulis juga dari siapa.
                </p>
              </Box>
            </>
          ),
        },
        ...(wild
          ? [
              {
                id: "petaini",
                name: "Peta ini",
                line: z.name,
                art: (
                  <Pic box="-1 -1 2 2">
                    <WildTile
                      x={0}
                      y={0}
                      kind={
                        size === "beku"
                          ? KUTUB
                          : size === "gersang"
                            ? GURUN
                            : GUNUNG
                      }
                    />
                  </Pic>
                ),
                body: <PetaIni size={size} />,
              },
            ]
          : []),
        {
          id: "barang",
          name: "Barang",
          line: "Tujuh barang, sapi, dan ikan",
          art: (
            <Pic box="-1 -1 2 2">
              <Tile x={0} y={0} good={DOMBA} num={9} bare />
            </Pic>
          ),
          body: (
            <>
              <p>
                Tiap barang punya gunanya sendiri. Kayu dan batu untuk
                membangun, padi dan domba untuk memberi makan, garam, cengkih,
                dan pala untuk dagang.
              </p>
              <p>
                Mau tahu petaknya di mana? Tekan barangnya di deretan barangmu,
                dan semua petak penghasilnya yang sudah terbuka menyala di
                papan. Tekan lagi untuk mematikan.
              </p>
              <Box title="Tujuh barang" tint="sea">
                <Steps items={goodsOfMap(size as JagatSize)} />
              </Box>
              <Box title="Dipakai untuk apa?" tint="clove">
                <GunaCoba laut={hasSea(size)} />
              </Box>
              <Box title="Harga bangunan" tint="clove">
                {!lama && (
                  <p>
                    Ini harga pokoknya. Di meja, bahannya bergeser mengikuti
                    pasar, lihat bab Bangun.
                  </p>
                )}
                <ul>
                  <li>
                    <b>Jalur</b> <Pile goods={COST.jalur} />
                  </li>
                  <li>
                    <b>Kampung</b> <Pile goods={COST.kampung} />
                  </li>
                  <li>
                    <b>Bandar</b> <Pile goods={COST.bandar} />
                  </li>
                  <li>
                    <b>Kartu kabar</b> <Pile goods={COST.kartu} />
                  </li>
                </ul>
              </Box>
              <Box title="Sapi" tint="sea">
                <Steps
                  items={[
                    [
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <SapiArt />
                      </svg>,
                      `${HERDS} kawanan berkeliaran di peta`,
                      "Munculnya di petak padi dan domba yang belum ada kampungnya. Tempatnya terlihat semua orang.",
                    ],
                    [
                      <GoodIcon g={PADI} />,
                      "Bangun di sebelahnya, lalu jinakkan",
                      `Bayar ${FODDER[PADI]} padi. Siapa cepat dia dapat, dan kawanan baru muncul di tempat lain.`,
                    ],
                    [
                      <Koin />,
                      `Muatan karavan tambah ${COW_LOAD} tiap sapi`,
                      `Berlaku sampai selesai. Paling banyak ${COWS_MAX} sapi tiap pemain.`,
                    ],
                  ]}
                />
              </Box>
              {hasSea(size) && (
                <Box title="Ikan" tint="clove">
                  <Steps
                    items={[
                      [
                        <svg viewBox="0 0 48 48" aria-hidden="true">
                          {SEA_ART.ikan}
                        </svg>,
                        "1 ikan jadi 1 padi atau 1 domba",
                        `Kampung atau jalur di tepi kolam panen tiap angkanya keluar. Muat ${FISH_MAX}, dan tidak dihitung waktu angka 7. Jenis ikan dan kapal ada di bab Laut.`,
                      ],
                    ]}
                  />
                </Box>
              )}
              <Box title="Kartu kabar" tint="sea">
                <ul>
                  <li>
                    Beli paling banyak <b>{CARD_BUYS} tiap giliran</b>.
                  </li>
                  <li>
                    Pegang paling banyak <b>{CARD_HOLD}</b>. Pusaka tidak
                    dihitung. Kalau penuh, kartu gratis diganti {CARD_REFUND}{" "}
                    koin.
                  </li>
                  {sea && (
                    <li>
                      Merintis pulau yang belum kamu tinggali memberi 1 kartu
                      gratis.
                    </li>
                  )}
                  <li>
                    Harganya ikut naik, separuh dari tambahan umum bangunan.
                  </li>
                  {!lama && (
                    <li>
                      <b>Upeti</b> cuma menagih lawan yang panennya lebih banyak
                      darimu.
                    </li>
                  )}
                  <li>
                    <b>Kapal Jaga</b> mengusir perompak. Kalau dia sedang
                    menutup petakmu, kamu langsung dapat 1 hasilnya, dan
                    perompak sewaan di petakmu ikut pergi.
                  </li>
                  {fog && (
                    <li>
                      <b>Teropong</b> membuka 4 petak berkabut yang berdempetan,
                      di mana pun kamu mau, sebelum atau sesudah lempar dadu.
                      Kalau kabutnya sudah habis, kartunya jadi {CARD_REFUND}{" "}
                      koin.
                    </li>
                  )}
                </ul>
              </Box>
            </>
          ),
        },
        ...(fog
          ? [
              {
                id: "peta",
                name: "Peta dan kabut",
                art: (
                  <Pic box="-1 -1 2 2">
                    <Mist x={0} y={0} />
                  </Pic>
                ),
                body: (
                  <>
                    <p>
                      Petanya {z.shapes[0].isles.reduce((a, n) => a + n, 0)}{" "}
                      petak darat:{" "}
                      <b>
                        {size === "benua"
                          ? "satu daratan tanpa pulau lain"
                          : size === "pulau"
                            ? `${z.shapes[0].isles.length} pulau kecil, tanpa pulau besar`
                            : `satu pulau besar dan ${z.shapes[0].isles.length - 1} pulau kecil`}
                      </b>
                      . Sebagian besar tertutup kabut, bentuknya acak tiap
                      ronde, dan kamu tidak tahu di baliknya darat atau laut.
                    </p>
                    <Box title="Menyingkap kabut" tint="sea">
                      <Steps
                        items={[
                          [
                            <Pic box="-1 -1 2 2">
                              <Mist x={0} y={0} />
                            </Pic>,
                            "Jalur atau kampungmu menyentuh kabut",
                            "Semua petak di ujungnya terbuka untuk semua orang. Kalau ada daratnya, kamu dapat 1 barang dari situ.",
                          ],
                        ]}
                      />
                      <ul>
                        <li>
                          Tiap <b>{CHART} petak</b> yang kamu singkap memberi 1
                          poin.
                        </li>
                        <li>
                          Kapal dan kartu <b>Teropong</b> juga membuka kabut
                          tanpa jalur. Petaknya ikut dihitung untuk poin, tapi
                          tidak ada hadiah barangnya.
                        </li>
                        {size !== "benua" && (
                          <li>
                            Penemu pulau dapat {1 + FOUNDER} poin, yang menyusul
                            1.
                          </li>
                        )}
                        <li>
                          Kota dagang dan sekelilingnya selalu terbuka dari
                          awal.
                        </li>
                        {wild && (
                          <li>
                            Kabut yang keputihan menutupi <b>kutub</b>, yang
                            kekuningan menutupi <b>gurun</b>, dan garis biru
                            samar adalah <b>sungai</b>, kalau ada di peta ini.
                            Isi petaknya tetap rahasia.
                          </li>
                        )}
                      </ul>
                    </Box>
                    {size !== "benua" && (
                      <Box title="Pulau kecil" tint="clove">
                        <p>
                          Tiap pulau kecil punya <b>3 sampai 5 jenis barang</b>,
                          selalu ada bahan bangunan dan pangan, dan angka
                          bagusnya dibagi rata. Tidak ada yang lengkap, jadi
                          tinggal di beberapa pulau, atau barter dengan yang
                          punya.
                        </p>
                        <p>
                          Petak sejenis paling banyak <b>dua yang menempel</b>,
                          di pulau mana pun.
                        </p>
                      </Box>
                    )}
                    <p>
                      Petanya luas: geser untuk pindah, cubit atau gulir untuk
                      memperbesar. Papan penjelajah ada di tombol <b>Kabar</b>.
                    </p>
                  </>
                ),
              },
            ]
          : []),
        ...(wild
          ? [
              {
                id: "lingkungan",
                name: "Wilayah",
                line: "Petak yang mengubah cara main",
                art: (
                  <Pic box="-1 -1 2 2">
                    <WildTile x={0} y={0} kind={GUNUNG} />
                  </Pic>
                ),
                body: (
                  <>
                    <p>
                      Sebagian daratannya <b>tidak menghasilkan barang</b>, tapi
                      mengubah cara main di sekitarnya. Tiap lingkungan punya
                      satu untung dan satu rugi. Ukurannya selalu sama, letaknya
                      acak tiap ronde.
                    </p>
                    <WilayahCoba
                      facts={{
                        ...(lands!.ranges.length
                          ? {
                              [GUNUNG]: `Ada ${lands!.ranges.length} barisan${size === "benua" ? " panjang yang membelah peta" : " di pulau besar"}.`,
                            }
                          : {}),
                        ...(lands!.woods.length
                          ? { [RIMBA]: `Ada ${lands!.woods.length} kelompok.` }
                          : {}),
                        ...(pole(GURUN) ? { [GURUN]: pole(GURUN) } : {}),
                        ...(lands!.oases
                          ? { [OASE]: `Ada ${lands!.oases} di tengah gurun.` }
                          : {}),
                        ...(pole(KUTUB) ? { [KUTUB]: pole(KUTUB) } : {}),
                        ...(lands!.rivers
                          ? {
                              [-1]: `Ada ${lands!.rivers} aliran, dari kaki gunung sampai ke ${sea ? "laut" : "tepi peta"}, lewat sisi petak.`,
                            }
                          : {}),
                      }}
                      still={!!still}
                    />
                    <p>
                      Petak barang di kutub pinggirnya bersalju, dan di gurun
                      pinggirnya berpasir. Lupa gunanya? Ketuk petak
                      lingkungannya di papan.
                    </p>
                  </>
                ),
              },
            ]
          : []),
        ...(wild
          ? [
              {
                id: "musim",
                name: "Musim",
                line: still
                  ? musimOf(size, still).name
                  : "Semi, panas, gugur, salju",
                art: <SeasonPic id={still ?? "gugur"} />,
                body: (
                  <>
                    {still ? (
                      <p>
                        Musim di peta ini <b>tidak pernah berganti</b>. Sebagian
                        barang panennya naik atau turun sepanjang ronde. Lihat
                        penandanya di pojok peta.
                      </p>
                    ) : (
                      <p>
                        Musim berganti tiap <b>{YEAR_PART} putaran</b>. Tiap
                        musim sebagian barang panennya naik atau turun sedikit,
                        dan satu wilayah jadi lebih ramah. Lihat penandanya di
                        pojok peta.
                      </p>
                    )}
                    {still ? (
                      <MusimTetap x={musimOf(size, still)} id={still} />
                    ) : (
                      <>
                        <MusimCoba start={live?.game.jagat?.musim?.id} />
                        <Tahun />
                      </>
                    )}
                    <Box title="Cara membacanya" tint="sea">
                      <MusimRules still={!!still} />
                    </Box>
                    <p>
                      Urutannya selalu sama, jadi bisa direncanakan: simpan
                      barang yang sebentar lagi turun, dan bangun jalur di rimba
                      atau sungai waktu musimnya tiba.
                    </p>
                  </>
                ),
              },
            ]
          : []),
        {
          id: "bangun",
          name: "Bangun",
          art: (
            <Pic>
              <Town x={0} y={0} seat={0} big />
            </Pic>
          ),
          body: (
            <>
              <Box title="Membaca panel barang dan bangunan" tint="sea">
                <p>
                  Arahkan kursor ke sebuah bangunan (di HP: ketuk), dan bahannya{" "}
                  <b>menyala di deretan barangmu</b>. Coba di sini:
                </p>
                <PanelCoba />
                <ul className="rg-list">
                  <li>
                    <b>Bingkai hijau</b>: bisa dibangun sekarang. Tekan, lalu
                    pilih tempatnya di papan.
                  </li>
                  <li>
                    <b>Redup dengan angka merah</b>: masih kurang sebanyak itu.
                    Redup tanpa angka: bahannya ada, tapi ada syarat lain, dan
                    alasannya tertulis di bawah deretan ikon.
                  </li>
                  <li>
                    <b>3/1</b> berarti kamu punya 3 dan butuh 1.
                  </li>
                  <li>
                    <b>Titik hijau</b> di Karavan atau Bengkel: ada yang bisa
                    dikirim atau dibuat sekarang.
                  </li>
                  <li>
                    Tekan <b>barangnya</b> untuk melihat petak mana yang
                    menghasilkannya.
                  </li>
                </ul>
              </Box>
              <Box title="Mencari tempatnya di papan" tint="sea">
                <p>
                  Begitu kamu memilih aksi yang butuh tempat (jalur, kampung,
                  bandar, galian, jinakkan sapi, dan lainnya), papannya{" "}
                  <b>meredup</b> dan cuma tempat yang bisa dipilih yang{" "}
                  <b>menyala</b>. Tombol <b>‹ ›</b> membawamu ke tiap tempat
                  satu-satu. Coba di sini:
                </p>
                <SorotCoba />
              </Box>
              <p>
                Kampung bisa diberi <b>satu</b> jurusan. Pilihannya permanen:
                bengkel dan benteng{" "}
                <b>tidak bisa lagi jadi bandar atau keraton</b>. Sisakan kampung
                biasa untuk dinaikkan.
              </p>
              {JOB_IDS.map((id) => (
                <Box key={id} title={JOBS[id].name} tint="sea">
                  <Steps
                    items={[
                      [
                        <Pic>
                          <Town x={0} y={0} seat={0} job={id} />
                        </Pic>,
                        JOBS[id].gain,
                        `Paling banyak ${JOBS[id].max} tiap pemain.`,
                      ],
                    ]}
                  />
                  <Pile goods={[...JOBS[id].cost, ...JOBS[id].metal]} />
                </Box>
              ))}
              <Box title="Bandar" tint="sea">
                <Steps
                  items={[
                    [
                      <Pic>
                        <Town x={0} y={0} seat={0} big />
                      </Pic>,
                      "2 poin, panen dua kali lipat",
                      "Dibangun di atas kampung biasa.",
                    ],
                  ]}
                />
                <Pile goods={COST.bandar} />
              </Box>
              <Box title="Keraton" tint="clove">
                <Steps
                  items={[
                    [
                      <Pic>
                        <Town x={0} y={0} seat={0} big top />
                      </Pic>,
                      `${JAGAT_KERATON.points} poin, bangunan tertinggi`,
                      "Panennya sama seperti bandar, dan perompak tidak bisa masuk ke petak di sekelilingnya.",
                    ],
                  ]}
                />
                <Pile goods={[...JAGAT_KERATON.cost, ...JAGAT_KERATON.metal]} />
                <ul>
                  <li>
                    Naikkan kampung biasa jadi bandar dulu, lalu bandarnya jadi
                    keraton.
                  </li>
                  <li>
                    Butuh 1 besi dan 1 emas. Emas cuma dari tambang atau barter.
                  </li>
                  <li>
                    Paling banyak {PALACES[size as JagatSize]} tiap pemain.
                  </li>
                </ul>
              </Box>
              <p>
                Tombol yang redup belum bisa dipakai. Alasannya tertulis di
                tombolnya, ketuk untuk penjelasan lengkap.
              </p>
              {!lama && (
                <>
                  <Box title="Harga ikut pasar" tint="sun">
                    <p>
                      Barang yang <b>melimpah</b> di meja diminta lebih banyak
                      (panah ▲), yang <b>langka</b> lebih sedikit (panah ▼).
                      Coba ubah bahannya:
                    </p>
                    <PasarCoba />
                    <ul>
                      <li>
                        Dihitung lagi tiap {MARKET.every} putaran, bareng ganti
                        musim. Kabarnya muncul di tengah papan.
                      </li>
                      <li>
                        Langka atau melimpah dilihat dari perkiraan panen semua
                        pemain: angka petak, bangunan, dan musimnya.
                      </li>
                      <li>
                        Harganya sama untuk semua. Barang yang{" "}
                        <b>menumpuk di satu pemain</b> tidak dihitung melimpah,
                        jadi yang lain tidak ikut kena.
                      </li>
                      <li>
                        Makin jauh rondenya, tiap bangunan minta tambahan sampai{" "}
                        {Math.round(MARKET.max * MARKET.tight[0])} bahan di map
                        yang lapang, dan sampai{" "}
                        {Math.round(MARKET.max * MARKET.tight[1])} di map yang
                        sempit. Tambahannya jatuh ke barang yang paling
                        melimpah.
                      </li>
                      <li>
                        Berlaku untuk kampung, bandar, keraton, dan benteng.
                        Jalur, galian, dan bengkel harganya tetap.
                      </li>
                    </ul>
                  </Box>
                  <Box
                    title="Kaya bayar lebih, yang tertinggal dibantu"
                    tint="sea"
                  >
                    <ul>
                      <li>
                        Panenmu {FAIR.from}% <b>di atas</b> rata-rata: tiap
                        bangunan minta 1 bahan lebih, lalu 1 lagi tiap{" "}
                        {FAIR.step}% berikutnya, paling banyak {FAIR.max}.
                      </li>
                      <li>
                        Panenmu {FAIR.from}% <b>di bawah</b> rata-rata: harganya
                        turun dengan cara yang sama, dan kamu{" "}
                        <b>dapat bantuan</b> barang yang paling jarang kamu
                        punya. Bantuan ini tidak mengambil barang pemain lain.
                      </li>
                      <li>
                        Semua itu cuma untuk yang <b>poinnya tidak unggul</b>:
                        penuh kalau poinmu {Math.round(HELP.full * 100)}% dari
                        rata-rata meja atau kurang, lalu makin kecil, dan habis
                        mulai {Math.round(HELP.none * 100)}%. Jadi sengaja panen
                        sedikit tidak untung.
                      </li>
                      <li>
                        Selama dibantu, barter tiap putaran cuma boleh rugi{" "}
                        {HELP.loss} barang, supaya bantuannya tidak dititipkan
                        ke teman.
                      </li>
                    </ul>
                  </Box>
                  <Box title="Lumbung, Sedekah Bumi, dan Festival" tint="sun">
                    <ul>
                      <li>
                        <b>Sedekah Bumi</b>, tiap {MARKET.every} putaran: yang
                        panennya {FAIR.from}% atau lebih di atas rata-rata
                        menyerahkan sebagian kelebihannya ke Lumbung. Yang
                        panennya sedang tidak kena.
                      </li>
                      <li>
                        Besarnya 0 sampai {Math.round(BARN.rate * 100)}% dari
                        kelebihan panen. Makin jauh jarak poin di meja, makin
                        besar. Yang diambil barang terbanyak di tanganmu, paling
                        banyak separuh isi tangan.
                      </li>
                      <li>
                        <b>Festival</b>, tiap {BARN.feast} putaran: isi Lumbung
                        dibagikan ke yang panennya{" "}
                        {Math.round((1 - BARN.below) * 100)}% atau lebih di
                        bawah rata-rata dan poinnya tidak unggul. Makin kurang
                        panennya, makin banyak bagiannya.
                      </li>
                      <li>
                        Tekan tombol <b>Pasar</b> di samping papan untuk melihat
                        isi Lumbung, perkiraan Sedekah Bumi-mu, dan grafik
                        harganya.
                      </li>
                    </ul>
                  </Box>
                  <Box title="Babak 3: pulau baru dan misi rahasia" tint="sun">
                    <ul>
                      <li>
                        Begitu babak 3 mulai, {RISE.small} pulau kecil (
                        {RISE.large} kalau pemainnya 5 atau 6) naik dari laut.
                        Bingkainya emas, angkanya bagus, dan letaknya dipilih di
                        tengah-tengah pemain supaya diperebutkan.
                      </li>
                      <li>
                        Tiap pemain dapat 2 misi rahasia, masing-masing{" "}
                        {SECRET_POINTS} poin: satu soal pulau baru, satu lagi
                        soal karavan, bandar, atau jalur. Lihat lewat tombol{" "}
                        <b>Misi</b>.
                      </li>
                    </ul>
                  </Box>
                  <Box title="Koin dan tukaran barang" tint="leaf">
                    <ul>
                      <li>
                        Beli barang: {MARKET.coinMin} koin kalau melimpah,{" "}
                        {MARKET.coin} kalau wajar, sampai {MARKET.coinMax} kalau
                        langka.
                      </li>
                      <li>
                        Tukar di pasar biasanya 4 jadi 1. Melepas barang langka
                        cukup {MARKET.swapMin}, melepas barang melimpah bisa
                        sampai {MARKET.swapMax}. Pelabuhan tetap membuatnya
                        lebih murah.
                      </li>
                      <li>
                        Waktu barter, nilai kedua sisi dalam koin ditampilkan
                        sebagai patokan. Sepakatnya tetap bebas.
                      </li>
                    </ul>
                  </Box>
                </>
              )}
              {lama && (
                <>
                  <Box title="Hitung harganya" tint="sun">
                    <HargaCoba
                      max={evenMax(size)}
                      round={live?.game.round}
                      rises={rises.length ? rises : risesFor(goal)}
                    />
                  </Box>
                  <Box title="Harga naik pelan-pelan" tint="sea">
                    <p>
                      Makin lama barang makin gampang didapat, jadi bangunan
                      juga makin mahal. Kampung, bandar, keraton, dan benteng
                      minta tambahan. Jadwalnya mengikuti target poin, dan ini
                      untuk <b>target {goal}</b>:
                    </p>
                    <ul>
                      {rises.map((x, i) => (
                        <li key={x.from}>
                          <b>
                            Putaran {x.from}
                            {rises[i + 1]
                              ? ` sampai ${rises[i + 1].from - 1}`
                              : " ke atas"}
                            :
                          </b>{" "}
                          {x.add ? `+${x.add} barang` : "harga biasa"}
                        </li>
                      ))}
                    </ul>
                    <p>
                      Bayarnya bebas pakai barang apa saja, logam juga boleh.
                      Bengkel, jalur, jembatan, galian, dan bahan barang jadi
                      tidak ikut naik.
                    </p>
                  </Box>
                  <Box title="Bangunan banyak, harga naik" tint="clove">
                    <p>
                      Harga juga bergeser menurut banyaknya bangunanmu dibanding
                      rata-rata semua pemain:
                    </p>
                    <ul>
                      <li>
                        Tiap {EVEN.step} bangunan <b>di atas</b> rata-rata:
                        bayar 1 barang lebih banyak.
                      </li>
                      <li>
                        Tiap {EVEN.step} bangunan <b>di bawah</b> rata-rata:
                        tambahannya berkurang 1. Harga pokoknya tetap.
                      </li>
                      <li>
                        Paling banyak bergeser {evenMax(size)}. Bandar dan
                        keraton dihitung satu bangunan, jadi menaikkan yang ada
                        bisa lebih hemat daripada menambah kampung.
                      </li>
                    </ul>
                  </Box>
                </>
              )}
              <Box title="Logam" tint="clove">
                <p>
                  {METALS.map((n, m) => (
                    <span key={n}>
                      <GoodIcon g={ORE + m} /> {n}{" "}
                    </span>
                  ))}
                </p>
                <ul>
                  <li>
                    Besi untuk perkakas, {hunt && "tombak, "}benteng, dan
                    keraton. Perunggu untuk gong{hunt ? ", zirah," : ""} dan
                    benteng. Perak dan emas untuk perhiasan.
                  </li>
                  <li>
                    Dijual kapan saja di giliranmu:{" "}
                    {METALS.map((n, m) => `${n.toLowerCase()} ${CASH[m]}`).join(
                      ", ",
                    )}{" "}
                    koin.
                  </li>
                  <li>
                    Di pasar: 2 besi atau perunggu, atau 1 perak atau emas, jadi
                    1 barang.
                  </li>
                  <li>
                    Besi dan perunggu bisa dibeli {MARKET.coin * 2} koin. Perak
                    dan emas cuma bisa digali atau dibarter.
                  </li>
                  <li>Logam tidak dihitung waktu angka 7.</li>
                </ul>
              </Box>
            </>
          ),
        },
        {
          id: "tambang",
          name: "Tambang",
          art: (
            <Pic box="-1 -1 2 2">
              <Tile x={0} y={0} good={ORE + 3} num={11} bare />
            </Pic>
          ),
          body: (
            <>
              <Box title="Buka galian dulu" tint="sea">
                <p>
                  Kampung di sebelah tambang belum dapat apa-apa. Bayar sekali
                  tiap tambang:
                </p>
                <Pile goods={DIG} />
                <p>
                  Hasilnya selalu <b>1</b>, bandar tidak membuatnya dobel.
                  Kampung pertama tidak boleh menempel ke tambang perak atau
                  emas.
                </p>
              </Box>
              <Box title="Isinya dipakai bersama" tint="clove">
                <ul>
                  {METALS.map((n, m) => (
                    <li key={n}>
                      <GoodIcon g={ORE + m} /> <b>{n}</b>: {DEPTHS[0].left[m]}{" "}
                      kali ambil, angka {MINE_NUMBERS[m].join(", ")}
                    </li>
                  ))}
                </ul>
              </Box>
              <Box title="Kalau habis" tint="sea">
                <ul>
                  <li>
                    Pemilik galian bisa membayar pekerja untuk{" "}
                    <b>menggali lebih dalam</b> dalam {CLOSED_ROUNDS} putaran,
                    sampai tingkat {DEEPEST}. Makin dalam makin mahal dan makin
                    sedikit isinya:
                  </li>
                  {DEPTHS.slice(1).map((d) => (
                    <li key={d.to}>
                      <b>Tingkat {d.to}:</b> {d.coins} koin dan{" "}
                      <Pile goods={d.cost} />. Isinya{" "}
                      {METALS.map(
                        (n, m) => `${n.toLowerCase()} ${d.left[m]}`,
                      ).join(", ")}
                      .
                    </li>
                  ))}
                  <li>
                    Tiap tingkat dibayar sendiri. Cuma yang membayar yang ikut
                    panen, yang lain boleh menyusul dengan bayaran sama.
                  </li>
                  {hunt && <li>Tingkat 3 bisa membangunkan genderuwo.</li>}
                  <li>
                    Kalau tidak digali, atau tingkat {DEEPEST} habis, tambang
                    runtuh jadi petak rempah, dan tambang baru muncul di tempat
                    lain.
                  </li>
                </ul>
              </Box>
            </>
          ),
        },
        ...(hunt
          ? [
              {
                id: "jagoan",
                name: "Jagoan",
                art: (
                  <Pic>
                    <HeroArt seat={0} />
                  </Pic>
                ),
                body: (
                  <>
                    <Box title="Tiap giliran, setelah lempar dadu" tint="sea">
                      <Steps
                        items={[
                          [
                            <Ic n="move" />,
                            "Jalan sekali",
                            `Sampai ${HERO_MOVE} petak darat.${hasSea(size) ? " Ke pulau lain cuma lewat jembatanmu sendiri." : ""}`,
                          ],
                          [
                            <Ic n="attack" />,
                            "Serang sekali",
                            "Monster di petaknya atau di sebelahnya. Dadu 5 atau 6 menambah 1 luka.",
                          ],
                          [
                            <Ic n="heart" />,
                            "Pulih",
                            `Nyawa awal ${HERO_HP}. Cuma pulih 1 tiap giliran di petak yang menempel ke bangunanmu, atau minum ramuan.`,
                          ],
                        ]}
                      />
                    </Box>
                    <Box title="Naik level" tint="clove">
                      <ul>
                        <li>Level 2 ({LEVELS_XP[0]} pengalaman): nyawa +1.</li>
                        <li>
                          Level 3 ({LEVELS_XP[1]}): serangan +1, dan 1 poin.
                        </li>
                        <li>Level 4 ({LEVELS_XP[2]}): jalan +1, dan 1 poin.</li>
                      </ul>
                    </Box>
                    <Box title="Bisa gugur" tint="sea">
                      <p>
                        Monster yang belum tumbang membalas. Kalau nyawa
                        jagoanmu habis, dia <b>gugur</b>: level dan
                        perlengkapannya hilang. Rekrut yang baru seharga:
                      </p>
                      <Pile goods={RECRUIT} />
                    </Box>
                  </>
                ),
              },
              {
                id: "monster",
                name: "Monster",
                art: (
                  <Pic>
                    <BeastArt kind="naga" />
                  </Pic>
                ),
                body: (
                  <>
                    <p>
                      Cuma keluar dari <b>sarang</b> (petak bergambar gua).
                      Kampung pertama tidak boleh di dekat sarang.
                    </p>
                    <p>
                      Muncul mulai putaran {SPAWN_FIRST}, lalu tiap{" "}
                      {SPAWN_EVERY} putaran. Genderuwo mulai berkeliaran di
                      putaran {BRUTE_ROUND}, dan Naga bangun sekali di putaran{" "}
                      {DRAGON_ROUND} lalu merayap ke pemain yang memimpin.
                    </p>
                    <Box title="Area serang" tint="clove">
                      <p>
                        Petak bergaris merah akan{" "}
                        <b>dihantam di awal putaran berikutnya</b>. Jagoan di
                        situ terluka. Hantaman naga dan gurita juga mengambil 1
                        barang dari pemilik kampung di situ yang memegang lebih
                        dari 6, paling banyak sekali tiap putaran. Benteng
                        melindungi petak di sekelilingnya.
                      </p>
                      <ul>
                        {(Object.keys(BEASTS) as Beast[]).map((k) => (
                          <li key={k}>
                            <b>{BEASTS[k].name}:</b> {BEASTS[k].reach}.
                          </li>
                        ))}
                        {hasSea(size) && (
                          <li>
                            <b>Gurita:</b> semua petak di sekelilingnya.
                          </li>
                        )}
                      </ul>
                    </Box>
                    {(Object.keys(BEASTS) as Beast[]).map((k) => {
                      const b = BEASTS[k];
                      return (
                        <Box key={k} title={b.name} tint="sea">
                          <Steps
                            items={[
                              [
                                <Pic>
                                  <BeastArt kind={k} />
                                </Pic>,
                                `Nyawa ${b.hp}${k === "naga" ? " tambah 1 tiap pemain" : ""}, balasan ${b.atk}`,
                                `Hadiah: ${b.loot} barang acak${b.metal.map((n, m) => (n ? `, ${n} ${METALS[m].toLowerCase()}` : "")).join("")}${b.points ? `, ${b.points} poin` : ""}, pengalaman ${b.xp}.`,
                              ],
                            ]}
                          />
                        </Box>
                      );
                    })}
                  </>
                ),
              },
            ]
          : []),
        ...(!sea
          ? []
          : [
              {
                id: "laut",
                name: "Laut",
                art: <Ic n="move" />,
                body: (
                  <>
                    {kapal}
                    {laut}
                  </>
                ),
              },
            ]),
        ...(wild
          ? [
              {
                id: "armada",
                name: sea ? "Armada dan misi" : "Misi",
                art: sea ? (
                  <svg viewBox="-1.05 -1.1 2.1 2" aria-hidden="true">
                    <FleetArt />
                  </svg>
                ) : (
                  <Ic n="flag" />
                ),
                body: (
                  <>
                    {sea && (
                      <Box title={FLEET} tint="clove">
                        <p>
                          Ancaman untuk semua pemain. Pertahanannya dikumpulkan
                          bersama, tapi yang kena cuma satu orang.
                        </p>
                        <FleetRules />
                      </Box>
                    )}
                    <Box title="Misi penjelajah" tint="sea">
                      <p>
                        Tiap ronde ada{" "}
                        {Math.min(MISSION_COUNT, missionsOf(size).length)} misi
                        {missionsOf(size).length > MISSION_COUNT &&
                          ` dari ${missionsOf(size).length}`}
                        , terlihat sejak awal lewat tombol <b>Misi</b>. Yang
                        pertama selesai dapat {MISSION_POINTS[0]} poin, yang
                        kedua {MISSION_POINTS[1]} poin. Tidak perlu diklaim.
                      </p>
                      <ul className="jg-misi ringkas">
                        {missionsOf(size).map((id) => (
                          <li key={id}>
                            <MissionPic id={id} />
                            <div>
                              <b>{MISSIONS[id].name}</b>
                              <p>{MISSIONS[id].about}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </Box>
                  </>
                ),
              },
            ]
          : []),
        {
          id: "dagang",
          name: "Dagang",
          art: (
            <Pic box="-1 -1 2 2">
              <CityTile x={0} y={0} />
            </Pic>
          ),
          body: (
            <>
              <p>
                Ketuk kota di peta untuk melihat harganya. Barang yang murah di
                satu kota bisa mahal di kota lain.
              </p>
              <Box title="Kirim karavan" tint="sea">
                <Steps
                  items={[
                    [
                      <Ic n="move" />,
                      "Sambungkan jalur",
                      "Jalurmu harus menyentuh petak kotanya. Jalur dan jembatan pemain lain tidak bisa dipakai.",
                    ],
                    [
                      <Ic n="star" />,
                      "Pilih kota dan muatan",
                      `Paling banyak ${LOAD} barang, mulai babak 2 jadi ${LOAD_MORE}, dan tiap sapi menambah ${COW_LOAD}. Satu karavan sekali jalan.`,
                    ],
                    [
                      <Koin />,
                      "Tunggu sampai",
                      `Jalan sendiri ${PACE} ruas tiap putaran${wild ? `, ${STAMINA / STEP.sungai} di sepanjang sungai dan ${STAMINA / STEP.gurun} di gurun` : ""}. Jalannya dipilih yang paling cepat. Begitu sampai langsung terjual, ditambah 1 koin tiap ${HAUL} ruas.`,
                    ],
                  ]}
                />
              </Box>
              <Box title="Lembar karavan" tint="clove">
                <ul>
                  <li>
                    Ketuk barang untuk menaruhnya di <b>muatan karavan</b>,
                    ketuk lagi di muatannya untuk mengembalikan. Barter memakai
                    cara yang sama.
                  </li>
                  <li>
                    Tiap kartu kota langsung menunjukkan <b>berapa koin</b>{" "}
                    muatanmu kalau dijual di sana. Yang terbaik berwarna hijau.
                  </li>
                  <li>
                    Kalau barang jadimu cukup untuk pesanan kota itu, tombol{" "}
                    <b>Muat</b> mengisinya sekaligus.
                  </li>
                </ul>
              </Box>
              <Box title="Harga bergerak" tint="sea">
                <ul>
                  <li>
                    Tiap terjual, harga barang itu di kota itu turun. Lama-lama
                    pulih lagi.
                  </li>
                  <li>Kadang selera kota berubah, dan kabarnya diumumkan.</li>
                  <li>
                    Uangnya bisa langsung dibelanjakan hasil kota, sampai {BACK}
                    , mulai 1 koin.
                  </li>
                </ul>
              </Box>
              <Box title="Bisa kecurian" tint="sea">
                <ul>
                  {hunt && (
                    <li>
                      Karavan di dekat petak bergaris merah kehilangan{" "}
                      <b>separuh</b> muatannya waktu monster menghantam.
                    </li>
                  )}
                  <li>
                    Karavan yang lewat di tepi petak perompak kecurian{" "}
                    <b>1 muatan</b>, paling banyak sekali tiap perjalanan.
                    Barang mentah diambil duluan.
                  </li>
                  <li>
                    Hasil curiannya untuk pemain yang menaruh perompak itu.
                  </li>
                  <li>
                    Bayar pengawal <b>{GUARD_COINS} koin</b> waktu mengirim, dan
                    muatannya aman sampai tujuan.
                  </li>
                  <li>
                    Kalau jalannya sedang rawan, peringatannya muncul sebelum
                    kamu mengirim.
                  </li>
                  {hunt && (
                    <li>
                      Dijaga jagoan, karavan aman. Centang <b>Dikawal jagoan</b>{" "}
                      supaya dia ikut jalan.
                    </li>
                  )}
                  <li>
                    Kalau jembatannya hanyut, karavan cari jalan lain atau
                    pulang membawa muatannya.
                  </li>
                </ul>
              </Box>
              <Box title="Permintaan pasar" tint="sun">
                <Steps
                  items={[
                    [
                      <Pic box="-1 -1 2 2">
                        <CityTile x={0} y={0} />
                      </Pic>,
                      `Tiap ${WISH_EVERY} putaran satu kota minta ${WISH_SIZE} barang mentah`,
                      "Barangnya tergambar di bawah kota itu di papan, dan kabarnya diumumkan ke semua orang.",
                    ],
                    [
                      <Koin />,
                      `Yang duluan sampai dapat ${WISH_POINTS} poin dan ${WISH_COINS} koin`,
                      `Muat semuanya di satu karavan. Sisa muatannya tetap dijual seperti biasa. Paling banyak ${WISH_MAX} kali tiap pemain.`,
                    ],
                  ]}
                />
                <p>
                  Hitung dulu lamanya jalan. Kalau karavan lawan sudah lebih
                  dekat, barangmu lebih untung dibawa ke kota lain.
                </p>
              </Box>
              <Box title="Pesanan dan bazaar" tint="clove">
                <ul>
                  <li>
                    Tanda <b>!</b> di papan: kota memesan barang jadi. Yang
                    karavannya duluan sampai dapat {ORDERS_POINTS} poin dan{" "}
                    {ORDERS_COINS} koin. Selalu ada {ORDERS_OPEN} pesanan: satu
                    minta 1 barang, sisanya 2 barang.
                  </li>
                  <li>
                    Tanda <b>★</b> di papan: tempat bazaar berikutnya, tiap{" "}
                    {BAZAAR_EVERY} putaran. Karavan yang sampai tepat di putaran
                    itu dapat dua kali lipat untuk perhiasan, satu setengah kali
                    untuk barang jadi lain.
                  </li>
                </ul>
              </Box>
            </>
          ),
        },
        {
          id: "rampok",
          name: "Angka 7",
          line: "Perompak dan angka 7",
          art: (
            <Pic>
              <Town x={0} y={0} seat={0} job="benteng" />
            </Pic>
          ),
          body: (
            <>
              <p>
                Perompak <b>menutup satu petak</b>: selama dia di situ, petaknya
                tidak panen. Barang di tanganmu tidak diambil. Yang bisa dicuri
                cuma muatan karavan.
              </p>
              <Box title="Angka 7 keluar" tint="clove">
                <p>
                  Yang melempar memindahkan perompak. Yang pegang lebih dari{" "}
                  <b>{safeOf(size)} barang</b> membuang separuhnya, dan
                  bangunanmu mengurangi yang hilang. Contoh kamu pegang 16:
                </p>
                <ul>
                  {SHIELDS.map((s) => (
                    <li key={s.name}>
                      <b>
                        {s.name
                          ? s.name[0].toUpperCase() + s.name.slice(1)
                          : "Tanpa perlindungan"}
                      </b>
                      : {s.share}%, hilang {lostOf(8, s.share)}
                    </li>
                  ))}
                </ul>
                <p>
                  Cuma perlindungan terbaik yang dipakai, tidak dijumlah. Logam,
                  ikan, dan barang jadi tidak ikut dihitung.
                </p>
              </Box>
              <Box title="Yang tidak bisa ditutup" tint="sea">
                <ul>
                  {wild && (
                    <li>
                      Rimba, petak di sebelahnya, dan petak lain yang kosong.
                    </li>
                  )}
                  <li>Petak di sekeliling keraton.</li>
                </ul>
              </Box>
              <Box title="Sewa perompak" tint="clove">
                <Steps
                  items={[
                    [
                      <Pic box="-.6 -.6 1.2 1.2">
                        <Pirate x={0} y={0} seat={0} />
                      </Pic>,
                      `${RENT_GOLD} emas tiap putaran`,
                      `Mulai babak ${RENT_ACT}. Sewanya sampai ${RENT_ROUNDS} putaran, dan tiap pemain paling banyak punya ${RENT_MAX} sewaan.`,
                    ],
                  ]}
                />
                <ul>
                  <li>
                    Cuma bisa menutup petak yang{" "}
                    <b>semua penghuninya poinnya di atas kamu</b>. Jadi ini
                    senjata untuk mengejar, bukan untuk menekan yang tertinggal.
                  </li>
                  <li>
                    Satu pemain paling banyak ditutup {RENT_HITS} petak sewaan
                    sekaligus.
                  </li>
                  <li>
                    Setelah pergi, petak yang sama aman {RENT_GAP} putaran.
                  </li>
                  <li>Karavan yang lewat di tepinya ikut kecurian.</li>
                </ul>
              </Box>
              <Box title="Brankas" tint="clove">
                <p>Dibeli sekali kalau kamu punya benteng:</p>
                <Pile goods={[...GOODS.map(() => 0), ...VAULT]} />
              </Box>
              {hunt && (
                <p>
                  Monster tidak terpengaruh. Lawan dengan benteng, dan kawal
                  karavan dengan jagoan.
                </p>
              )}
            </>
          ),
        },
        {
          id: "alam",
          name: "Alam",
          art: (
            <Pic box="-1 -1 2 2">
              <Tile x={0} y={0} good={0} num={5} bare />
              <Cracks x={0} y={0} />
            </Pic>
          ),
          body: (
            <>
              <p>
                Dunia ini punya {fog ? "lima" : "empat"} peristiwa. Datangnya
                bergantian, tidak pernah dua sekaligus. Semuanya diumumkan{" "}
                <b>satu putaran sebelumnya</b>, dan yang akan kena langsung
                ditandai di papan, jadi kamu sempat bersiap.
              </p>
              <Box title="Cuaca" tint="sea">
                <Steps
                  items={[
                    [
                      <Pic box="-1 -1 2 2">
                        <RainArt />
                      </Pic>,
                      TITLES.hujan,
                      `Lamanya ${SKY_LAST} putaran. Petak bertanda x2 panen dua kali lipat. Kira-kira 1 dari ${Math.round(1 / BLESS)} petak, diundi dari seluruh peta: yang belum ada kampungnya dan yang masih berkabut juga bisa kena.`,
                    ],
                    [
                      <Pic box="-1 -1 2 2">
                        <StormArt />
                      </Pic>,
                      TITLES.badai,
                      `Mulai babak 2, lamanya ${SKY_LAST} putaran. Jembatan yang dilingkari merah hancur kalau tidak diperkuat besi, paling banyak ${WRECKS} tiap pemain. Petak bertanda silang tidak panen, kira-kira sepertiga panen tiap pemain.`,
                    ],
                    ...(fog
                      ? [
                          [
                            <Pic box="-1 -1 2 2">
                              <ClearArt />
                            </Pic>,
                            TITLES.cerah,
                            `Kabutnya menipis ${lastOf("cerah")} putaran untuk semua orang. Bentuk daratan dan jenis petak di baliknya terlihat samar, tapi angka dan hartanya tetap rahasia. Pakai untuk menentukan arah jalur atau tempat Teropong. Tidak datang lagi kalau kabutnya tinggal sedikit.`,
                          ] as [ReactElement, string, string],
                        ]
                      : []),
                  ]}
                />
                <p>
                  Petak di sebelah benteng kebal badai. Badai tidak pernah
                  datang dua kali berturut-turut dan menghindari putaran saat
                  harga naik. Tambang selalu aman.
                </p>
              </Box>
              <p>
                Dua yang lain mengubah angka petak. Baru mulai di{" "}
                <b>babak akhir</b>, waktu ada yang mencapai {lateAt(goal)} poin.
                Sebelum itu angkanya tetap.
              </p>
              <p>
                Sesekali angka di petak bertukar selama{" "}
                <b>{ALAM_LAST} putaran</b>, lalu kembali seperti semula. Dadunya
                tetap sama. Angka barunya sudah terlihat sejak diumumkan.
              </p>
              <Box title="Angka bertukar" tint="sea">
                <Steps
                  items={[
                    [
                      <Pic box="-1 -1 2 2">
                        <Tile x={0} y={0} good={2} num={5} bare />
                        <Cracks x={0} y={0} />
                      </Pic>,
                      TITLES.gempa,
                      `Wilayahnya ditandai retakan. ${QUAKE_PAIRS} pasang petak di situ bertukar angka, misalnya petak 12 jadi 5 dan petak 5 jadi 12.`,
                    ],
                    [
                      <Pic>
                        <WindArt />
                      </Pic>,
                      TITLES.pancaroba,
                      "Angka di seluruh peta teracak. Misalnya semua petak 12 jadi 5, dan semua petak 5 jadi 2.",
                    ],
                  ]}
                />
              </Box>
              <Box title="Hama" tint="sun">
                <Steps
                  items={[
                    [
                      <HamaPic />,
                      "Ditandai dulu, baru datang",
                      `Mulai putaran ${HAMA_FIRST}, lalu tiap ${HAMA_EVERY} putaran, hama mengincar petak pemain teratas. Lingkaran merah menunjukkan petak yang didatanginya putaran depan.`,
                    ],
                    [
                      <Ic n="move" />,
                      "Petaknya tidak panen",
                      `Tiap putaran pindah ke petak sebelah, ${HAMA_STAY} putaran lalu pergi. Yang tinggal di situ dan memegang lebih dari batas aman angka 7 kehilangan 1 barang.`,
                    ],
                    [
                      <Pile goods={SHOO} />,
                      "Usir ke petak sebelah",
                      "Kalau kampungmu menempel, bayar 1 padi di giliranmu dan pilih petaknya, misalnya petak lawan. Petak yang dijaga benteng tidak didatangi.",
                    ],
                  ]}
                />
              </Box>
              <Box title="Yang perlu diingat" tint="clove">
                <ul>
                  <li>
                    Angka kecil yang dicoret di petak adalah{" "}
                    <b>angka aslinya</b>. Pakai itu waktu memilih tempat
                    membangun.
                  </li>
                  <li>Tambang dan kolam ikan tidak ikut bertukar.</li>
                  <li>
                    {TITLES.gempa} tidak merugikan pemain yang baru saja
                    dirugikan.
                  </li>
                  <li>
                    Ketuk tombolnya di pojok peta untuk melihat petakmu yang
                    berubah.
                  </li>
                </ul>
              </Box>
            </>
          ),
        },
        {
          id: "bengkel",
          name: "Bengkel",
          art: <Ic n="star" />,
          body: (
            <>
              <p>
                Tiap pemain punya satu bengkel. Tiap giliran dia bekerja sekali:{" "}
                {hunt && "menempa perlengkapan jagoan, atau "}membuat barang
                jadi.
              </p>
              {hunt && (
                <Box title="Perlengkapan" tint="sea">
                  <ul>
                    {GEAR_IDS.map((id) => (
                      <li key={id}>
                        <b>{GEAR[id].name}</b>{" "}
                        <Pile goods={[...GEAR[id].cost, ...GEAR[id].metal]} />{" "}
                        {GEAR[id].gain}.
                      </li>
                    ))}
                  </ul>
                </Box>
              )}
              <Box title="Tiga level" tint="sea">
                <ul>
                  {SMITHY.map((x, i) => (
                    <li key={i}>
                      <b>Level {i + 1}</b>{" "}
                      <Pile goods={[...x.cost, ...x.metal]} />: {x.gain}.
                    </li>
                  ))}
                </ul>
                <p>
                  Naik level lewat ikon Bengkel di bagian Bangun, atau dari
                  lembar Bengkel (tekan jumlah barang jadimu). Bahan yang masih
                  kurang tertulis di sana.
                </p>
              </Box>
              <Box title="Dua keahlian saja" tint="clove">
                <p>
                  Barang <b>pertama</b> yang dibuat jadi keahliannya selamanya:
                  satu barang biasa, dan satu perhiasan mulai level 2. Sisanya
                  didapat dari barter dengan pemain lain. Jauh dari tambang?
                  Kain dan arca tidak butuh logam.
                </p>
                <ul>
                  {WARES.map((w, i) => (
                    <li key={w.name}>
                      <GoodIcon g={WARE + i} /> <b>{goodName(WARE + i)}</b>{" "}
                      <Pile goods={[...w.cost, ...w.metal]} /> sekitar {w.price}{" "}
                      koin di kota
                    </li>
                  ))}
                </ul>
              </Box>
              <p>
                Peta {z.name} muat sampai {z.seats} pemain.
              </p>
              <p>
                Tombol <b>Auto</b> di pojok peta membuat bot memainkan
                giliranmu, selevel antara Mudah dan Sedang. Khusus yang punya
                akun, bukan tamu. Kalau lebih dari separuh giliranmu otomatis,
                ronde itu tidak dapat poin koleksi.
              </p>
            </>
          ),
        },
      ])}
    />
  );
}
