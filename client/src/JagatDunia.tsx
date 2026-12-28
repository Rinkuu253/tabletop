// Peta-peta Jagat Rempah: gambar kecilnya, pilihannya waktu membuat meja, dan bab "Peta ini" di panduan
import type { ReactNode } from "react";
import { barang, kata, khas, pakai, rasa } from "./rasa";
import { BAJAK_GAP, BAJAK_PAY, evenMax, JAGAT_GOALS, landsOf, LANUN_STAY, mineCount, TROPHY_MAX, type JagatSize } from "../../server/src/jagat-data";
import { FLEET, FLEET_GAP } from "../../server/src/jagat-armada";
import { GURUN, KUTUB, OASE, GUNUNG } from "../../server/src/jagat-lingkungan";
import { SAIL, sailOf } from "../../server/src/jagat-kapal";
import { YEAR_PART } from "../../server/src/jagat-musim";
import { BATU, DOMBA, GOODS, KAYU, ORE, PADI, SIZES, WORLDS, type SizeId, type WorldId } from "../../server/src/rempah-map";
import { BeastArt, HeroArt, Lanun } from "./Jagat";
import { FleetArt } from "./JagatArmada";
import { ShipArt } from "./JagatKapal";
import { WildTile } from "./JagatLahan";
import { Box, Grid, Ic, Steps } from "./panduan";
import { GoodIcon, Koin, Mist, Tile } from "./rempahart";
import { SEA_ART } from "./RempahLaut";

const SEA = "#2f94a3", LAND = "#8fbf62", o = { stroke: "#1b2a30", strokeWidth: 1.6, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const isle = (d: string, fill = LAND) => <path d={d} fill={fill} {...o} />;
const PIC: Record<WorldId, [string, ReactNode]> = {
  segara: [SEA, <>{isle("M12 22c-3-9 6-15 15-13s14 9 10 17-10 12-17 9-7-8-8-13z")}{isle("M47 12l6-3 5 4-3 5-7-1z")}{isle("M48 32l7-2 4 5-6 5-6-3z")}<path d="M20 26l5-9 5 9z" fill="#77717e" {...o} /></>],
  raya: ["#4b3a86", <>{isle("M10 25c-2-10 8-17 20-15s18 10 13 18-13 11-21 9-11-6-12-12z")}<path d="M32 4l3.500 7 7.500 1-5.500 5.200 1.400 7.600L32 21l-6.900 3.800 1.400-7.600L21 12l7.500-1z" fill="#ffd34d" {...o} />{isle("M50 30l6-2 4 5-6 4-5-2z")}</>],
  beku: ["#bfe0ee", <><path d="M2 12l14 5-3 12M26 40l5-10 16 2 12-9M44 4l4 9" fill="none" stroke="#8dbcd2" strokeWidth="1.800" />{isle("M14 24c-2-9 7-15 16-13s13 9 9 15-9 10-16 8-8-5-9-10z", "#f7fcff")}<path d="M22 27l4-8 4 8zM30 28l3-6 3 6z" fill="#3f7d64" {...o} /></>],
  pulau: [SEA, <>{[[10, 11, 5], [24, 8, 4], [40, 11, 6], [55, 9, 4], [17, 24, 6], [33, 24, 4.500], [49, 25, 5.500], [9, 37, 4], [26, 37, 5], [42, 38, 4], [57, 38, 4]].map(([x, y, r]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={r} ry={r * 0.72} fill={LAND} {...o} />)}</>],
  gersang: ["#7fb7a6", <>{isle("M5 25C3 11 19 5 34 7s27 10 24 20-15 15-30 14S7 36 5 25z", "#ecc987")}<path d="M12 27q9-9 17-1 9-8 20 0" fill="none" stroke="#c7924a" strokeWidth="2" strokeLinecap="round" /><circle cx="46" cy="14" r="4.500" fill="#fff0b8" {...o} /><path d="M20 35q6-7 13-4t11-3" fill="none" stroke="#3f9fc0" strokeWidth="3" strokeLinecap="round" /></>],
  benua: ["#3c7f8c", <>{isle("M2 24C0 9 14 2 32 3s32 6 30 21-14 20-31 20S4 38 2 24z")}{[[16, 18], [25, 23], [35, 19], [44, 25], [30, 34]].map(([x, y]) => <path key={x} d={`M${x - 6} ${y + 6}l6-11 6 11z`} fill="#77717e" {...o} />)}</>],
  bajak: ["#23606c", <>{isle("M4 14c2-7 11-9 16-5s4 11-2 13-15 0-14-8z")}{isle("M46 36l8-3 6 4-5 6-9-2z")}<path d="M21 31h26l-4 9H25z" fill="#6b3f22" {...o} /><path d="M34 30V7M34 8c9 3 11 11 9 17H34zM32 11c-7 3-8 9-7 14h7z" fill="#c5321f" {...o} /></>],
};
export const DuniaPic = ({ id }: { id: SizeId }) => { const [sea, art] = PIC[(id in PIC ? id : "segara") as WorldId]; return <svg className="jg-duniapic" viewBox="0 0 64 46" aria-hidden="true"><rect width="64" height="46" fill={sea} />{art}</svg>; };

/** Lama main menurut ronde latihan bot berempat, dalam putaran */
const ROUNDS: Record<WorldId, number> = { segara: 57, raya: 77, beku: 54, pulau: 58, gersang: 55, benua: 50, bajak: 52 };

export function DuniaPicker({ size, disabled, onPick }: { size: JagatSize; disabled: boolean; onPick: (x: JagatSize) => void }) {
  pakai(size);
  return (
    <fieldset className="modes jg-dunia" disabled={disabled}>
      <legend>Peta</legend>
      <div>{WORLDS.map((id) => <label key={id} className={id === size ? "on" : ""}><input type="radio" name="jagat-peta" checked={id === size} onChange={() => onPick(id)} /><DuniaPic id={id} /><b>{SIZES[id].name}</b></label>)}</div>
      <p className="muted">{kata(SIZES[size].about)} {mineCount(size)} petaknya tambang.{size in ROUNDS && ` Rata-rata ${ROUNDS[size as WorldId]} putaran di target ${JAGAT_GOALS[size][0]}.`}</p>
      <p className="jg-barang" aria-label="Barang di peta ini">{barang().map((name, g) => <span key={g}><GoodIcon g={g} />{name}</span>)}</p>
    </fieldset>
  );
}

type Item = [ReactNode, string, string];
const Hex = ({ children }: { children: ReactNode }) => <svg viewBox="-1 -1 2 2" aria-hidden="true">{children}</svg>;
const good = (g: number, num: number) => <Hex><Tile x={0} y={0} good={g} num={num} bare /></Hex>;
/** Yang membedakan peta ini, dan cara memulainya */
function traits(size: SizeId): { items: Item[]; tips: string[] } {
  const n = landsOf(size as JagatSize), base = landsOf("segara"), more = (g: number) => `sekitar ${n[g]} petak, di Samudra ${base[g]}`, mines = mineCount(size as JagatSize);
  if (size === "raya") return { items: [
    [<Hex><BeastArt kind="naga" /></Hex>, "Monster dan jagoan ada lagi", `Monster menutup petak dan menghantam. Jagoanmu memburunya. Poin dari berburu paling banyak ${TROPHY_MAX}.`],
    [<Hex><HeroArt seat={0} /></Hex>, "Gurita, tikus, dan pesanan raja", "Gurita mengejar pemimpin di laut. Petak yang didatangi tikus tidak panen sampai diusir. Pesanan raja: setor barang yang diminta, dapat poin."],
    [<Ic n="cards" />, "Kartu kabar gratis", "Didapat waktu pertama kali tinggal di pulau baru atau di pelabuhan."],
    [<Koin />, "Penyeimbang lebih kuat", `Yang bangunannya jauh di atas rata-rata membayar sampai ${evenMax(size)} barang lebih banyak, supaya yang tertinggal masih bisa mengejar.`]],
    tips: ["Urus jagoanmu sejak awal: tempa tombak dulu, baru berburu.", "Bangun benteng sebelum naga bangun.", "Targetnya jauh, jadi keraton dan bengkel level 3 hampir pasti kepakai."] };
  if (size === "beku") return { items: [
    [<Hex><WildTile x={0} y={0} kind={KUTUB} /></Hex>, "Laut jadi es", "Tidak ada kapal dan arus. Jalur di atas es cuma 1 kayu dan tidak bisa hancur kena badai, jadi pulau lain mudah dicapai."],
    [good(KAYU, 9), "Kayu dan batu melimpah", `Kayu ${more(KAYU)}. Batu ${more(BATU)}. Kayu juga sedang naik sepanjang ronde.`],
    [good(PADI, 5), "Pangan langka", `Padi ${more(PADI)}. Domba ${more(DOMBA)}. Panennya cuma 1, berapa pun besar bangunannya.`],
    [good(ORE, 8), "Tambang banyak", `${mines} petak, di Samudra ${mineCount("segara")}. Logamnya bisa ditukar jadi pangan di pasar.`],
    [<svg viewBox="0 0 48 48" aria-hidden="true">{SEA_ART.ikan}</svg>, "Lubang air di tepi pantai", "Kolam ikan dan harta cuma ada di situ. Ikan jadi sumber pangan yang berharga."]],
    tips: ["Kampung pertamamu sebaiknya menyentuh padi atau domba. Kayu gampang didapat belakangan.", "Tukar kayu dan batu yang berlebih jadi padi, atau kirim ke kota.", "Buka galian lebih awal dari biasanya."] };
  if (size === "pulau") return { items: [
    [<DuniaPic id="pulau" />, `${SIZES.pulau.shapes[0].isles.length} pulau kecil`, `Tidak ada pulau induk. Yang terbesar cuma ${Math.max(...SIZES.pulau.shapes[0].isles)} petak, jadi semua orang harus menyeberang.`],
    [<svg viewBox="-.7 -.85 1.4 1.4" aria-hidden="true"><ShipArt seat={0} /></svg>, `Kapal berlayar ${sailOf(size)} petak`, `Di peta lain ${SAIL}. Kapal jadi cara tercepat membuka kabut dan mengambil harta.`],
    [good(ORE, 8), "Badai lebih terasa", "Jalurmu kebanyakan jembatan. Perkuat dengan besi sebelum badai tiba."]],
    tips: ["Beli kapal di sepuluh putaran pertama.", "Jangan memenuhi satu pulau. Tiap pulau baru memberi poin.", "Simpan 1 atau 2 besi untuk jembatan utama."] };
  if (size === "gersang") return { items: [
    [<Hex><WildTile x={0} y={0} kind={GURUN} /></Hex>, "Gurun di dua sisi", `${SIZES.gersang.shapes[0].terrain!.poles.reduce((a, p) => a + p.all, 0)} petak gurun. Karavan lebih lambat di pasir, tapi kota gurun membayar lebih mahal.`],
    [<Hex><WildTile x={0} y={0} kind={OASE} /></Hex>, "Padi butuh air", `Petak padi yang menempel ke sungai atau oasis dipanen 2. Yang jauh dari air cuma 1. Ada ${SIZES.gersang.shapes[0].terrain!.oases} oasis.`],
    [good(BATU, 9), "Garam dan batu naik", "Musimnya panas sepanjang ronde, jadi keduanya selalu dipanen 2."]],
    tips: ["Rebut padi di tepi air duluan, itu titik paling berharga di peta ini.", "Garam yang melimpah laku di kota gurun.", "Tidak ada kutub dan rimba, jadi perompak bisa masuk ke hampir semua petak."] };
  if (size === "benua") return { items: [
    [<DuniaPic id="benua" />, "Satu daratan tanpa laut", "Tidak ada kapal, ikan, harta hanyut, jembatan laut, dan armada."],
    [<Hex><WildTile x={0} y={0} kind={GUNUNG} /></Hex>, `${SIZES.benua.shapes[0].terrain!.ranges.length} barisan gunung panjang`, "Tidak bisa ditembus. Celah di antaranya jadi jalan yang diperebutkan."],
    [<Hex><Mist x={0} y={0} /></Hex>, "Semua saling berdekatan", "Jalurmu bisa terpotong pemain lain. Tidak ada pulau untuk kabur."]],
    tips: ["Pasang jalur ke celah gunung sebelum penuh.", "Jalur terpanjang lebih mudah direbut dan lebih mudah hilang.", "Sungai jadi jalan tol karavanmu."] };
  if (size === "bajak") return { items: [
    [<svg viewBox="-.6 -.6 1.2 1.2" aria-hidden="true"><Lanun x={0} y={0} /></svg>, "Dua kapal lanun", `Tiap ${LANUN_STAY} putaran pindah ke petak milik dua pemain teratas. Tujuannya ditandai lingkaran merah dulu, jadi sempat bersiap.`],
    [<Ic n="warn" />, "Petaknya tertutup", "Selama lanun di situ, petaknya tidak panen. Karavan yang lewat di tepinya kecurian 1 muatan. Kartu Kapal Jaga mengusirnya."],
    [<svg viewBox="-1.05 -1.1 2.1 2" aria-hidden="true"><FleetArt /></svg>, "Armada lebih sering", `${FLEET} datang lagi ${BAJAK_GAP} putaran setelah yang terakhir, biasanya ${FLEET_GAP}.`],
    [<Koin />, "Karavan lebih untung", `Hasil jualnya dikali ${String(BAJAK_PAY).replace(".", ",")}.`]],
    tips: ["Dagang sesering mungkin, dan selalu bayar pengawal kalau jalannya rawan.", "Tinggal di sebelah rimba atau keraton: petaknya tidak bisa didatangi.", "Simpan satu Kapal Jaga untuk petak terbaikmu."] };
  return { items: [
    [<DuniaPic id="segara" />, "Peta seimbang", "Satu pulau besar, 12 pulau kecil, dan semua wilayah ada: kutub, gurun, gunung, rimba, sungai."],
    [<Ic n="clock" />, "Empat musim bergantian", `Semi, panas, gugur, dan salju, masing-masing ${YEAR_PART} putaran. Tiap musim barang yang naik berbeda.`],
    [<Ic n="tips" />, "Cocok untuk main pertama", "Peta lain mengubah satu atau dua hal dari sini. Pilihannya ada di bagian Peta waktu membuat meja."]],
    tips: ["Mulai di pulau besar, lalu cari pulau kecil yang punya barang yang kamu tidak punya."] };
}
export function PetaIni({ size }: { size: SizeId }) {
  const { items, tips } = traits(size);
  return <>
    <div className="jg-petaini"><DuniaPic id={size} /><p><b>{SIZES[size].name}.</b> {kata(SIZES[size].about)}</p></div>
    {khas() && <Box title="Barang di peta ini" tint="sun"><p>Yang beda cuma nama dan gambarnya. Harga dan gunanya sama.</p><Grid items={barang().map((name, g) => ({ art: <GoodIcon g={g} />, name, about: name === GOODS[g] ? "sama saja" : `pengganti ${GOODS[g].toLowerCase()}` }))} /></Box>}
    <Box title="Yang beda di sini" tint="sea"><Steps items={rasa(items)} /></Box>
    <Box title="Saran untuk peta ini" tint="leaf"><ul>{tips.map((t) => <li key={t}>{kata(t)}</li>)}</ul></Box>
  </>;
}
