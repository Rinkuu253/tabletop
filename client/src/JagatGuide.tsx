// Panduan Jagat Rempah. Angkanya diambil dari server/src/jagat-data.ts supaya tidak beda dengan aturannya.
import { BEASTS, BRUTE_ROUND, DRAGON_ROUND, GEAR, GEAR_IDS, HERO_HP, HERO_MOVE, BAZAAR_EVERY, BREAK_IRON, BREAK_PLAIN, CASH, EMAS, JAGAT_KERATON, JOB_IDS, JOBS, LEVELS_XP, MINES, mineCount, NOBLE_MAX, NOBLE_PRICE, ORDERS_MAX, PERAK, SPAWN_EVERY, SPAWN_FIRST, WARES, type Beast, type JagatSize } from "../../server/src/jagat-data";
import { COST, hasSea, METALS, ORE, SIZES, type SizeId } from "../../server/src/rempah-map";
import { BeastArt, HeroArt } from "./Jagat";
import { Book, Box, Ic, More, Steps } from "./panduan";
import { GoodIcon, Pile, Tile, Town } from "./rempahart";

const Pic = ({ children, box = "-.6 -.65 1.2 1.2" }: { children: React.ReactNode; box?: string }) => <svg viewBox={box} aria-hidden="true">{children}</svg>;

export function JagatGuide({ size, goal, alert = "", onClose }: { size: SizeId; goal: number; alert?: string; onClose: () => void }) {
  const z = SIZES[size];
  return (
    <Book title="Jagat Rempah" color="#3b2f6b" alert={alert} onClose={onClose} chapters={[
      { id: "dasar", name: "Dasar", line: `Kumpulkan ${goal} poin`, body: <>
        <p>Dasarnya sama seperti Jalur Rempah: <b>lempar dadu, panen, dagang, bangun jalur dan kampung</b>. Angka 7 tetap memanggil perompak.</p>
        <Box title="Yang baru" tint="clove"><Steps items={[[<Pic box="-1 -1 2 2"><Tile x={0} y={0} good={ORE} num={8} bare /></Pic>, "Tambang", `${mineCount(size as JagatSize)} petak di peta ini. Panennya seperti petak lain, hasilnya besi, perunggu, perak, atau emas.`], [<Pic><Town x={0} y={0} seat={0} job="bengkel" /></Pic>, "Jurusan kampung", "Kampung bisa jadi bandar, bengkel, atau benteng."], [<Pic><HeroArt seat={1} /></Pic>, "Jagoan", "Satu bidak punyamu yang berkeliling, berburu, dan naik level."], [<Pic><BeastArt kind="gendruwo" /></Pic>, "Monster", "Petak yang ditempatinya tidak panen sampai dia ditumbangkan."]]} /></Box>
        <Box title="Poin dari mana" tint="sea"><ul><li>Kampung, bengkel, benteng: 1. Bandar: 2. Keraton: 3.</li><li>Jalur terpanjang 2, Laksamana 2, kartu Pusaka 1.</li><li>Genderuwo {BEASTS.gendruwo.points}, Naga {BEASTS.naga.points}{hasSea(size) ? ", Gurita 2" : ""}.</li><li>Jagoan level 3 dan 4: masing-masing 1.</li><li>Pesanan saudagar: 1, paling banyak {ORDERS_MAX}.</li><li>Gelar bangsawan: {NOBLE_PRICE} koin jadi 1, paling banyak {NOBLE_MAX}.</li></ul></Box>
      </> },
      { id: "bangun", name: "Bangunan", art: <Pic><Town x={0} y={0} seat={0} big /></Pic>, body: <>
        <p>Kampung bisa diberi <b>satu</b> jurusan. Yang sudah dipilih tidak bisa diganti, jadi pilih kampung mana yang mau jadi apa.</p>
        {JOB_IDS.map((id) => <Box key={id} title={JOBS[id].name} tint="sea"><Steps items={[[<Pic><Town x={0} y={0} seat={0} job={id} /></Pic>, JOBS[id].gain, `Paling banyak ${JOBS[id].max} tiap pemain.`]]} /><Pile goods={[...JOBS[id].cost, ...JOBS[id].metal]} /></Box>)}
        <Box title="Bandar dan keraton" tint="sea"><p>Bandar panen dua kali lipat.</p><Pile goods={COST.bandar} /><p>Bandar lalu bisa naik jadi keraton, 3 poin, paling banyak 2.</p><Pile goods={[...JAGAT_KERATON.cost, ...JAGAT_KERATON.metal]} /></Box>
        <Box title="Logam" tint="clove"><p>{METALS.map((n, m) => <span key={n}><GoodIcon g={ORE + m} /> {n} </span>)}</p><ul><li>Besi untuk tombak, benteng, dan keraton. Perunggu untuk zirah, benteng, dan perhiasan.</li><li>Perak dan emas itu uang sekaligus bahan perhiasan: 1 perak = {CASH[PERAK]} koin, 1 emas = {CASH[EMAS]} koin.</li><li>Besi dan perunggu bisa ditukar atau dibeli di pasar. Perak dan emas cuma bisa digali atau direbut.</li><li>Logam tidak dihitung waktu angka 7, tapi bisa ikut dirampas perompak.</li></ul></Box>
      </> },
      { id: "jagoan", name: "Jagoan", art: <Pic><HeroArt seat={0} /></Pic>, body: <>
        <Box title="Tiap giliran, setelah lempar dadu" tint="sea"><Steps items={[[<Ic n="move" />, "Jalan sekali", `Sampai ${HERO_MOVE} petak.${hasSea(size) ? " Boleh menyeberang laut naik perahu." : ""}`], [<Ic n="attack" />, "Serang sekali", "Monster di petaknya atau di sebelahnya. Dadu 5 atau 6 menambah 1 luka."], [<Ic n="heart" />, "Pulih", `Nyawa awal ${HERO_HP}, pulih 1 tiap giliran, penuh kalau berdiri di petak yang menempel ke bangunanmu.`]]} /></Box>
        <Box title="Naik level" tint="clove"><ul><li>Level 2 ({LEVELS_XP[0]} pengalaman): nyawa +1.</li><li>Level 3 ({LEVELS_XP[1]}): serangan +1, dan 1 poin.</li><li>Level 4 ({LEVELS_XP[2]}): jalan +1, dan 1 poin.</li></ul></Box>
        <More><li>Monster yang belum tumbang membalas. Kalau nyawa jagoanmu habis, dia dibawa pulang, kamu kehilangan 1 barang, dan dia bangun setelah giliranmu berikutnya.</li></More>
      </> },
      { id: "monster", name: "Monster", art: <Pic><BeastArt kind="naga" /></Pic>, body: <>
        <p>Muncul mulai putaran {SPAWN_FIRST}, lalu tiap {SPAWN_EVERY} putaran. Genderuwo mulai berkeliaran di putaran {BRUTE_ROUND}, dan Naga bangun sekali di putaran {DRAGON_ROUND} lalu merayap ke pemain yang memimpin.</p>
        {(Object.keys(BEASTS) as Beast[]).map((k) => { const b = BEASTS[k]; return <Box key={k} title={b.name} tint="sea"><Steps items={[[<Pic><BeastArt kind={k} /></Pic>, `Nyawa ${b.hp}${k === "naga" ? " tambah 1 tiap pemain" : ""}, balasan ${b.atk}`, `Hadiah: ${b.loot} barang acak${b.metal.map((n, m) => (n ? `, ${n} ${METALS[m].toLowerCase()}` : "")).join("")}${b.points ? `, ${b.points} poin` : ""}, pengalaman ${b.xp}.`]]} /></Box>; })}
        {hasSea(size) && <Box title="Laut" tint="clove"><ul><li><b>Arus:</b> jalur laut di tepi petak berpanah cuma 1 kayu.</li><li><b>Jembatan:</b> jalur lautmu adalah jembatan. Yang berada di dalam badai saat putaran berakhir bisa hanyut ({Math.round(BREAK_PLAIN * 100)}%). Diperkuat 1 besi, peluangnya tinggal {Math.round(BREAK_IRON * 100)}%. Yang terancam dilingkari merah.</li><li><b>Badai keliling:</b> jalur laut di dalamnya juga tambah 1 kayu.</li><li><b>Gurita raksasa:</b> mengejar pemimpin. Tombak dengan 1 kayu kalau jalur, kampung, atau jagoanmu dekat.</li></ul></Box>}
      </> },
      { id: "bengkel", name: "Bengkel", art: <Ic n="star" />, body: <>
        <p>Tiap bengkel bekerja sekali tiap giliranmu: menempa perlengkapan jagoan, atau membuat barang jualan.</p>
        <Box title="Perlengkapan" tint="sea"><ul>{GEAR_IDS.map((id) => <li key={id}><b>{GEAR[id].name}</b> <Pile goods={[...GEAR[id].cost, ...GEAR[id].metal]} /> {GEAR[id].gain}.</li>)}</ul></Box>
        <Box title="Barang jualan" tint="clove"><ul>{WARES.map((w) => <li key={w.name}><b>{w.name}</b> <Pile goods={[...w.cost, ...w.metal]} /> laku {w.price} koin</li>)}</ul><p>Tiap {BAZAAR_EVERY} putaran ada <b>bazaar</b>: perhiasan laku dua kali lipat, barang lain satu setengah. Tiap terjual harganya turun 2, lalu naik lagi 1 tiap putaran. Ada dua <b>pesanan saudagar</b> terbuka; yang duluan menyetor dapat 1 poin.</p></Box>
        <p>Peta {z.name} muat sampai {z.seats} pemain.</p>
      </> },
    ]} />
  );
}
