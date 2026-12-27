// Panduan Jagat Rempah. Angkanya diambil dari server/src/jagat-data.ts supaya tidak beda dengan aturannya.
import { INFLATION, BEASTS, BRUTE_ROUND, DRAGON_ROUND, GEAR, GEAR_IDS, HERO_HP, HERO_MOVE, BAZAAR_EVERY, BREAK_IRON, BREAK_PLAIN, CASH, CLOSED_ROUNDS, DEEPEST, DEPTHS, SMITHY, DIG, JAGAT_KERATON, MINE_NUMBERS, RECRUIT, SHIELDS, VAULT, lostOf, JOB_IDS, JOBS, LEVELS_XP, MONSTERS, MINES, mineCount, FAMED_POINTS, ORDERS_COINS, ORDERS_MAX, ORDERS_OPEN, ORDERS_POINTS, HEIRLOOMS, SPAWN_EVERY, SPAWN_FIRST, WARES, type Beast, type JagatSize } from "../../server/src/jagat-data";
import { COST, hasSea, METALS, ORE, WARE, SIZES, type SizeId } from "../../server/src/rempah-map";
import { BACK, CITY_NAMES, HAUL, LOAD, PACE } from "../../server/src/jagat-dagang";
import { ALAM_LAST, lateAt, QUAKE_PAIRS } from "../../server/src/jagat-alam";
import { Cracks, WindArt } from "./JagatAlam";
import { CityTile } from "./JagatDagang";
import { BeastArt, HeroArt } from "./Jagat";
import { Book, Box, Ic, More, Steps } from "./panduan";
import { GoodIcon, Koin, Pile, Tile, Town } from "./rempahart";

const Pic = ({ children, box = "-.6 -.65 1.2 1.2" }: { children: React.ReactNode; box?: string }) => <svg viewBox={box} aria-hidden="true">{children}</svg>;

export function JagatGuide({ size, goal, alert = "", onClose }: { size: SizeId; goal: number; alert?: string; onClose: () => void }) {
  const z = SIZES[size];
  const laut = hasSea(size) && <Box title="Laut" tint="clove"><ul><li><b>Arus:</b> jalur laut di tepi petak berpanah cuma 1 kayu.</li><li><b>Jembatan:</b> jalur lautmu adalah jembatan. Yang berada di dalam badai saat putaran berakhir bisa hanyut ({Math.round(BREAK_PLAIN * 100)}%). Diperkuat 1 besi, peluangnya tinggal {Math.round(BREAK_IRON * 100)}%. Yang terancam dilingkari merah.</li><li><b>Badai keliling:</b> jalur laut di dalamnya juga tambah 1 kayu.</li>{MONSTERS && <li><b>Gurita raksasa:</b> mengejar pemimpin. Tombak dengan 1 kayu kalau jalur, kampung, atau jagoanmu dekat.</li>}</ul></Box>;
  return (
    <Book title="Jagat Rempah" color="#3b2f6b" alert={alert} onClose={onClose} chapters={[
      { id: "dasar", name: "Dasar", line: `Kumpulkan ${goal} poin`, body: <>
        <p>Dasarnya sama seperti Jalur Rempah: <b>lempar dadu, panen, dagang, bangun jalur dan kampung</b>. Angka 7 tetap memanggil perompak.</p>
        <Box title="Yang baru" tint="clove"><Steps items={[[<Pic box="-1 -1 2 2"><Tile x={0} y={0} good={ORE} num={8} bare /></Pic>, "Tambang", `${mineCount(size as JagatSize)} petak di peta ini. Hasilnya besi, perunggu, perak, atau emas. Harus dibuka galiannya dulu.`], [<Pic><Town x={0} y={0} seat={0} job="bengkel" /></Pic>, "Jurusan kampung", "Kampung bisa jadi bandar, bengkel, atau benteng. Bandar bisa naik lagi jadi keraton."], ...(MONSTERS ? [[<Pic><HeroArt seat={1} /></Pic>, "Jagoan", "Satu bidak punyamu yang berkeliling, berburu, dan naik level."] as [React.ReactNode, string, string], [<Pic><BeastArt kind="gendruwo" /></Pic>, "Monster", "Petak yang ditempatinya tidak panen sampai dia ditumbangkan."] as [React.ReactNode, string, string]] : []), [<Pic box="-1 -1 2 2"><CityTile x={0} y={0} /></Pic>, "Kota dagang", `${CITY_NAMES.length} kota membeli barangmu, tiap kota harganya beda. Kirim lewat karavan.`]]} /></Box>
        <Box title="Poin dari mana" tint="sea"><ul><li>Kampung, bengkel, benteng: 1. Bandar: 2. Keraton: {JAGAT_KERATON.points}.</li><li>Bengkel level {SMITHY.length} (ternama): {FAMED_POINTS}.</li><li>Jalur terpanjang 2, Laksamana 2, kartu Pusaka 1, paling banyak {HEIRLOOMS} yang dihitung.</li>{MONSTERS && <><li>Genderuwo {BEASTS.gendruwo.points}, Naga {BEASTS.naga.points}{hasSea(size) ? ", Gurita 2" : ""}.</li><li>Jagoan level 3 dan 4: masing-masing 1.</li></>}<li>Pesanan kota: {ORDERS_POINTS} poin dan {ORDERS_COINS} koin, paling banyak {ORDERS_MAX} kali.</li></ul></Box>
      </> },
      { id: "bangun", name: "Bangun", art: <Pic><Town x={0} y={0} seat={0} big /></Pic>, body: <>
        <p>Kampung bisa diberi <b>satu</b> jurusan. Pilihannya permanen: bengkel dan benteng <b>tidak bisa lagi jadi bandar atau keraton</b>. Sisakan kampung biasa untuk dinaikkan.</p>
        {JOB_IDS.map((id) => <Box key={id} title={JOBS[id].name} tint="sea"><Steps items={[[<Pic><Town x={0} y={0} seat={0} job={id} /></Pic>, JOBS[id].gain, `Paling banyak ${JOBS[id].max} tiap pemain.`]]} /><Pile goods={[...JOBS[id].cost, ...JOBS[id].metal]} /></Box>)}
        <Box title="Bandar" tint="sea"><Steps items={[[<Pic><Town x={0} y={0} seat={0} big /></Pic>, "2 poin, panen dua kali lipat", "Dibangun di atas kampung biasa."]]} /><Pile goods={COST.bandar} /></Box>
        <Box title="Keraton" tint="clove"><Steps items={[[<Pic><Town x={0} y={0} seat={0} big top /></Pic>, `${JAGAT_KERATON.points} poin, bangunan tertinggi`, "Panennya sama seperti bandar, dan perompak tidak bisa masuk ke petak di sekelilingnya."]]} /><Pile goods={[...JAGAT_KERATON.cost, ...JAGAT_KERATON.metal]} /><ul><li>Naikkan kampung biasa jadi bandar dulu, lalu bandarnya jadi keraton.</li><li>Butuh 1 besi dan 1 emas. Emas cuma dari tambang, barter, atau rampasan.</li><li>Paling banyak 2 tiap pemain.</li></ul></Box>
        <p>Tombol yang redup belum bisa dipakai. Alasannya tertulis di tombolnya, ketuk untuk penjelasan lengkap.</p>
        <Box title="Harga naik tiap babak" tint="sea"><p>Makin lama barang makin gampang didapat, jadi bangunan juga makin mahal. Kampung, bandar, keraton, bengkel, dan benteng minta tambahan:</p><ul>{INFLATION.map((x, i) => <li key={x.from}><b>Putaran {x.from}{INFLATION[i + 1] ? ` sampai ${INFLATION[i + 1].from - 1}` : " ke atas"}:</b> {x.add ? `+${x.add} barang` : "harga biasa"}</li>)}</ul><p>Bayarnya bebas pakai barang apa saja, logam juga boleh. Naik level bengkel juga ikut naik. Jalur, jembatan, galian, dan bahan barang jadi tidak.</p></Box>
        <Box title="Logam" tint="clove"><p>{METALS.map((n, m) => <span key={n}><GoodIcon g={ORE + m} /> {n} </span>)}</p><ul><li>Besi untuk perkakas, {MONSTERS && "tombak, "}benteng, dan keraton. Perunggu untuk gong{MONSTERS ? ", zirah," : ""} dan benteng. Perak dan emas untuk perhiasan.</li><li>Dijual kapan saja di giliranmu: {METALS.map((n, m) => `${n.toLowerCase()} ${CASH[m]}`).join(", ")} koin.</li><li>Di pasar: 2 besi atau perunggu, atau 1 perak atau emas, jadi 1 barang.</li><li>Besi dan perunggu bisa dibeli, harganya dua kali barang. Perak dan emas cuma bisa digali, dibarter, atau dirampas.</li><li>Logam tidak dihitung waktu angka 7, tapi bisa ikut dirampas perompak.</li></ul></Box>
      </> },
      { id: "tambang", name: "Tambang", art: <Pic box="-1 -1 2 2"><Tile x={0} y={0} good={ORE + 3} num={11} bare /></Pic>, body: <>
        <Box title="Buka galian dulu" tint="sea"><p>Kampung di sebelah tambang belum dapat apa-apa. Bayar sekali tiap tambang:</p><Pile goods={DIG} /><p>Hasilnya selalu <b>1</b>, bandar tidak membuatnya dobel. Kampung pertama tidak boleh menempel ke tambang perak atau emas.</p></Box>
        <Box title="Isinya dipakai bersama" tint="clove"><ul>{METALS.map((n, m) => <li key={n}><GoodIcon g={ORE + m} /> <b>{n}</b>: {DEPTHS[0].left[m]} kali ambil, angka {MINE_NUMBERS[m].join(", ")}</li>)}</ul></Box>
        <Box title="Kalau habis" tint="sea"><ul><li>Pemilik galian bisa membayar pekerja untuk <b>menggali lebih dalam</b> dalam {CLOSED_ROUNDS} putaran, sampai tingkat {DEEPEST}. Makin dalam makin mahal dan makin sedikit isinya:</li>{DEPTHS.map((d, i) => <li key={d.to}><b>Tingkat {i ? DEPTHS[i - 1].to + 1 : 2} sampai {d.to}:</b> {d.coins} koin dan <Pile goods={d.cost} />. Isinya {METALS.map((n, m) => `${n.toLowerCase()} ${d.left[m]}`).join(", ")}.</li>)}<li>Tiap tingkat dibayar sendiri. Cuma yang membayar yang ikut panen, yang lain boleh menyusul dengan bayaran sama.</li>{MONSTERS && <li>Tingkat 3 bisa membangunkan genderuwo.</li>}<li>Kalau tidak digali, atau tingkat {DEEPEST} habis, tambang runtuh jadi petak rempah, dan tambang baru muncul di tempat lain.</li></ul></Box>
      </> },
      ...(MONSTERS ? [
      { id: "jagoan", name: "Jagoan", art: <Pic><HeroArt seat={0} /></Pic>, body: <>
        <Box title="Tiap giliran, setelah lempar dadu" tint="sea"><Steps items={[[<Ic n="move" />, "Jalan sekali", `Sampai ${HERO_MOVE} petak darat.${hasSea(size) ? " Ke pulau lain cuma lewat jembatanmu sendiri." : ""}`], [<Ic n="attack" />, "Serang sekali", "Monster di petaknya atau di sebelahnya. Dadu 5 atau 6 menambah 1 luka."], [<Ic n="heart" />, "Pulih", `Nyawa awal ${HERO_HP}. Cuma pulih 1 tiap giliran di petak yang menempel ke bangunanmu, atau minum ramuan.`]]} /></Box>
        <Box title="Naik level" tint="clove"><ul><li>Level 2 ({LEVELS_XP[0]} pengalaman): nyawa +1.</li><li>Level 3 ({LEVELS_XP[1]}): serangan +1, dan 1 poin.</li><li>Level 4 ({LEVELS_XP[2]}): jalan +1, dan 1 poin.</li></ul></Box>
        <Box title="Bisa gugur" tint="sea"><p>Monster yang belum tumbang membalas. Kalau nyawa jagoanmu habis, dia <b>gugur</b>: level dan perlengkapannya hilang. Rekrut yang baru seharga:</p><Pile goods={RECRUIT} /></Box>
      </> },
      { id: "monster", name: "Monster", art: <Pic><BeastArt kind="naga" /></Pic>, body: <>
        <p>Cuma keluar dari <b>sarang</b> (petak bergambar gua). Kampung pertama tidak boleh di dekat sarang.</p>
        <p>Muncul mulai putaran {SPAWN_FIRST}, lalu tiap {SPAWN_EVERY} putaran. Genderuwo mulai berkeliaran di putaran {BRUTE_ROUND}, dan Naga bangun sekali di putaran {DRAGON_ROUND} lalu merayap ke pemain yang memimpin.</p>
        <Box title="Area serang" tint="clove"><p>Petak bergaris merah akan <b>dihantam di awal putaran berikutnya</b>. Jagoan di situ terluka. Hantaman naga dan gurita juga mengambil 1 barang dari pemilik kampung di situ yang memegang lebih dari 6, paling banyak sekali tiap putaran. Benteng melindungi petak di sekelilingnya.</p><ul>{(Object.keys(BEASTS) as Beast[]).map((k) => <li key={k}><b>{BEASTS[k].name}:</b> {BEASTS[k].reach}.</li>)}{hasSea(size) && <li><b>Gurita:</b> semua petak di sekelilingnya.</li>}</ul></Box>
        {(Object.keys(BEASTS) as Beast[]).map((k) => { const b = BEASTS[k]; return <Box key={k} title={b.name} tint="sea"><Steps items={[[<Pic><BeastArt kind={k} /></Pic>, `Nyawa ${b.hp}${k === "naga" ? " tambah 1 tiap pemain" : ""}, balasan ${b.atk}`, `Hadiah: ${b.loot} barang acak${b.metal.map((n, m) => (n ? `, ${n} ${METALS[m].toLowerCase()}` : "")).join("")}${b.points ? `, ${b.points} poin` : ""}, pengalaman ${b.xp}.`]]} /></Box>; })}
        {laut}
      </> }
      ] : []),
      ...(MONSTERS ? [] : [{ id: "laut", name: "Laut", art: <Ic n="move" />, body: <>{laut}</> }]),
      { id: "dagang", name: "Dagang", art: <Pic box="-1 -1 2 2"><CityTile x={0} y={0} /></Pic>, body: <>
        <p>Ketuk kota di peta untuk melihat harganya. Barang yang murah di satu kota bisa mahal di kota lain.</p>
        <Box title="Kirim karavan" tint="sea"><Steps items={[[<Ic n="move" />, "Sambungkan jalur", "Jalurmu harus menyentuh petak kotanya. Jalur dan jembatan pemain lain tidak bisa dipakai."], [<Ic n="star" />, "Pilih kota dan muatan", `Paling banyak ${LOAD} barang, satu karavan sekali jalan.`], [<Koin />, "Tunggu sampai", `Jalan sendiri ${PACE} ruas tiap putaran. Begitu sampai langsung terjual, ditambah 1 koin tiap ${HAUL} ruas.`]]} /></Box>
        <Box title="Harga bergerak" tint="clove"><ul><li>Tiap terjual, harga barang itu di kota itu turun. Lama-lama pulih lagi.</li><li>Kadang selera kota berubah, dan kabarnya diumumkan.</li><li>Uangnya bisa langsung dibelanjakan hasil kota, sampai {BACK}, mulai 1 koin.</li></ul></Box>
        <Box title="Bisa dicegat" tint="sea"><ul>{MONSTERS && <li>Karavan di dekat petak bergaris merah kehilangan <b>separuh</b> muatannya waktu monster menghantam.</li>}<li>Perompak yang mendarat di dekatnya mengambil 1 muatan untuk yang mengirimnya.</li>{MONSTERS && <li>Dijaga jagoan, karavan aman. Centang <b>Dikawal jagoan</b> supaya dia ikut jalan.</li>}<li>Kalau jembatannya hanyut, karavan cari jalan lain atau pulang membawa muatannya.</li></ul></Box>
        <Box title="Pesanan dan bazaar" tint="clove"><ul><li>Tanda <b>!</b>: kota memesan barang jadi. Yang karavannya duluan sampai dapat {ORDERS_POINTS} poin dan {ORDERS_COINS} koin. Selalu ada {ORDERS_OPEN} pesanan: satu minta 1 barang, sisanya 2 barang.</li><li>Tanda <b>★</b>: tempat bazaar berikutnya, tiap {BAZAAR_EVERY} putaran. Karavan yang sampai tepat di putaran itu dapat dua kali lipat untuk perhiasan, satu setengah kali untuk barang jadi lain.</li></ul></Box>
      </> },
      { id: "rampok", name: "Rampok", art: <Pic><Town x={0} y={0} seat={0} job="benteng" /></Pic>, body: <>
        <p>Barangmu selalu bisa dirampok, tapi bangunanmu mengurangi yang hilang. Cuma perlindungan <b>terbaik</b> yang dipakai, tidak dijumlah.</p>
        <Box title="Angka 7, contoh kamu pegang 16" tint="clove"><p>Kalau pegang lebih dari 8, separuhnya terancam.</p><ul>{SHIELDS.map((s) => <li key={s.name}><b>{s.name ? s.name[0].toUpperCase() + s.name.slice(1) : "Tanpa perlindungan"}</b>: {s.share}%, hilang {lostOf(8, s.share)}</li>)}</ul></Box>
        <Box title="Perompak" tint="sea"><p>Persennya jadi peluang. Dengan brankas, separuh percobaannya gagal. Ikan tetap menyogok perompak lebih dulu.</p></Box>
        <Box title="Brankas" tint="clove"><p>Dibeli sekali kalau kamu punya benteng:</p><Pile goods={[0, 0, 0, 0, 0, ...VAULT]} /></Box>
        <p>{MONSTERS ? "Monster dan pencegat karavan tidak terpengaruh. Lawan monster dengan benteng, kawal karavan dengan jagoan." : "Perompak yang mencegat karavan tidak terpengaruh."}</p>
      </> },
      { id: "alam", name: "Alam", art: <Pic box="-1 -1 2 2"><Tile x={0} y={0} good={0} num={5} bare /><Cracks x={0} y={0} /></Pic>, body: <>
        <p>Baru mulai di <b>babak akhir</b>, waktu ada yang mencapai {lateAt(goal)} poin. Sebelum itu angkanya tetap.</p><p>Sesekali angka di petak bertukar selama <b>{ALAM_LAST} putaran</b>, lalu kembali seperti semula. Dadunya tetap sama. Selalu diumumkan satu putaran sebelumnya.</p>
        <Box title="Dua macam" tint="sea"><Steps items={[[<Pic box="-1 -1 2 2"><Tile x={0} y={0} good={2} num={5} bare /><Cracks x={0} y={0} /></Pic>, "Gempa", `Wilayahnya ditandai retakan. ${QUAKE_PAIRS} pasang petak di situ bertukar angka, misalnya petak 12 jadi 5 dan petak 5 jadi 12.`], [<Pic><WindArt /></Pic>, "Pancaroba", "Angka di seluruh peta teracak. Misalnya semua petak 12 jadi 5, dan semua petak 5 jadi 2."]]} /></Box>
        <Box title="Yang perlu diingat" tint="clove"><ul><li>Angka kecil yang dicoret di petak adalah <b>angka aslinya</b>. Pakai itu waktu memilih tempat membangun.</li><li>Tambang dan kolam ikan tidak ikut bertukar.</li><li>Gempa tidak merugikan pemain yang baru saja dirugikan.</li><li>Ketuk tombolnya di pojok peta untuk melihat petakmu yang berubah.</li></ul></Box>
      </> },
      { id: "bengkel", name: "Bengkel", art: <Ic n="star" />, body: <>
        <p>Tiap pemain punya satu bengkel. Tiap giliran dia bekerja sekali: {MONSTERS && "menempa perlengkapan jagoan, atau "}membuat barang jadi.</p>
        {MONSTERS && <Box title="Perlengkapan" tint="sea"><ul>{GEAR_IDS.map((id) => <li key={id}><b>{GEAR[id].name}</b> <Pile goods={[...GEAR[id].cost, ...GEAR[id].metal]} /> {GEAR[id].gain}.</li>)}</ul></Box>}
        <Box title="Tiga level" tint="sea"><ul>{SMITHY.map((x, i) => <li key={i}><b>Level {i + 1}</b> <Pile goods={[...x.cost, ...x.metal]} />: {x.gain}.</li>)}</ul><p>Naik level lewat tombol Bengkel di bagian Bangun, di tempat yang sama.</p></Box>
        <Box title="Dua keahlian saja" tint="clove"><p>Barang <b>pertama</b> yang dibuat jadi keahliannya selamanya: satu barang biasa, dan satu perhiasan mulai level 2. Sisanya didapat dari barter dengan pemain lain.</p><ul>{WARES.map((w, i) => <li key={w.name}><GoodIcon g={WARE + i} /> <b>{w.name}</b> <Pile goods={[...w.cost, ...w.metal]} /> sekitar {w.price} koin di kota</li>)}</ul></Box>
        <p>Peta {z.name} muat sampai {z.seats} pemain.</p>
        <p>Tombol <b>Auto</b> di pojok peta membuat bot memainkan giliranmu, selevel antara Mudah dan Sedang. Khusus yang punya akun, bukan tamu. Kalau lebih dari separuh giliranmu otomatis, ronde itu tidak dapat poin koleksi.</p>
      </> },
    ]} />
  );
}
