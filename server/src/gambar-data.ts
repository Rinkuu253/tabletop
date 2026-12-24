// Kata, warna, dan bentuk goresan Tebak Gambar; dipakai server dan layar.

/** Kanvas selalu 800x600, berapa pun ukuran layarnya */
export const ART_W = 800, ART_H = 600;
/** Nomor 1 = putih, dipakai juga oleh penghapus */
export const INKS = ["#10141c", "#ffffff", "#8a929e", "#d9381e", "#f2811d", "#f7c52b", "#2b8449", "#8fc93a", "#2b5c9e", "#6ec1e4", "#6c3483", "#ef7fb0", "#7a4a21", "#f3c9a0"];
export const INK_NAMES = ["Hitam", "Putih", "Abu-abu", "Merah", "Jingga", "Kuning", "Hijau", "Hijau muda", "Biru", "Biru muda", "Ungu", "Merah muda", "Cokelat", "Kulit"];
export const NIBS = [5, 11, 22, 44];
/** s = goresan baru [warna, tebal, x, y, ...], m = sambungan goresan terakhir, f = isi warna, u = batalkan, c = bersihkan */
export type ArtOp = ["s", number, number, ...number[]] | ["m", ...number[]] | ["f", number, number, number] | ["u"] | ["c"];

const int = (x: unknown, max: number): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) < max;
const spots = (xs: unknown[]) => xs.length % 2 === 0 && xs.every((x, i) => int(x, i % 2 ? ART_H + 1 : ART_W + 1));
/** Goresan dari client diperiksa dulu sebelum disiarkan */
export function isOp(o: unknown): o is ArtOp {
  if (!Array.isArray(o) || o.length > 700) return false;
  switch (o[0]) {
    case "s": return int(o[1], INKS.length) && int(o[2], NIBS.length) && o.length > 4 && spots(o.slice(3));
    case "m": return o.length > 2 && spots(o.slice(1));
    case "f": return o.length === 4 && int(o[1], INKS.length) && spots(o.slice(2));
    case "u": case "c": return o.length === 1;
    default: return false;
  }
}
/** Menambahkan satu goresan ke daftar yang sudah dirapikan: sambungan digabung, batal mencabut yang terakhir */
export function addOp(list: ArtOp[], o: ArtOp) {
  if (o[0] === "u") list.pop();
  else if (o[0] === "m") { const last = list.at(-1); if (last?.[0] === "s") for (let i = 1; i < o.length; i++) last.push(o[i] as never); }
  else list.push([...o] as ArtOp);
}

export const ROUNDS = [2, 1, 3], SECONDS = [80, 60, 120];
export const GAMBAR_MODES = ROUNDS.flatMap((r) => SECONDS.map((s) => `${r}-${s}`));

/** Dari yang gampang digambar sampai yang bikin mikir; tiap giliran dapat satu dari tiap baris */
export const WORDS: string[][] = [
  "rumah,matahari,bulan,bintang,pohon,bunga,ikan,kucing,anjing,burung,ayam,bebek,kelinci,gajah,ular,kupu-kupu,semut,laba-laba,siput,kura-kura,apel,pisang,semangka,wortel,jagung,cabai,telur,es krim,donat,permen,roti,pizza,topi,sepatu,baju,celana,kacamata,payung,tas,jam,kunci,pintu,jendela,kursi,meja,kasur,lampu,lilin,buku,pensil,gunting,sendok,garpu,pisau,gelas,botol,piring,mobil,sepeda,kapal,pesawat,kereta,roket,balon,bola,layangan,gitar,drum,awan,hujan,pelangi,gunung,api,daun,jamur,mata,hidung,telinga,tangan,kaki,gigi,hati,tengkorak,robot,hantu,mahkota,pedang,panah,jangkar,sapu,ember,tangga,televisi,telepon,kamera,cincin,dasi,kaos kaki,sarung tangan,bendera,tenda,dadu".split(","),
  "nanas,durian,mangga,salak,rambutan,kelapa,bambu,kaktus,padi,cicak,buaya,harimau,monyet,kambing,sapi,kerbau,kuda,jerapah,pinguin,lumba-lumba,hiu,gurita,kepiting,udang,cacing,nyamuk,lebah,katak,naga,dinosaurus,sate,bakso,nasi goreng,mie ayam,ketupat,tumpeng,rendang,martabak,kerupuk,tempe,pecel lele,es teh,kopi,gerobak,becak,angkot,ojek,bajaj,delman,truk,bus,ambulans,helikopter,kapal selam,perahu,lampu merah,jembatan,masjid,candi,sekolah,rumah sakit,pasar,warung,pantai,sawah,air terjun,gunung meletus,pulau,sumur,kolam renang,kipas angin,kulkas,mesin cuci,setrika,blender,rice cooker,kompor,wajan,teko,cobek,dompet,uang,koper,cermin,sisir,sikat gigi,sabun,handuk,bantal,guling,kelambu,obat nyamuk,batik,blangkon,peci,sarung,sandal jepit,angklung,gong,wayang,keris,gasing,kelereng,congklak,catur,raket,gawang,jaring,pancing,palu,gergaji,obeng,paku,cangkul,traktor,teropong,mikroskop,kompas,peta,globe,magnet,baterai,laptop,keyboard,helm,ban,bensin,jemuran,pagar,atap,dokter,polisi,petani,nelayan,koki,badut,astronot,bajak laut,pocong,kuntilanak,penyihir,raja,pengantin,bayi".split(","),
  "macet,banjir,mudik,begadang,kesurupan,panjat pinang,balap karung,tarik tambang,lomba makan kerupuk,sepak bola,bulu tangkis,layar tancap,upacara bendera,ronda malam,tahun baru,ulang tahun,kebakaran,gempa bumi,petir,angin topan,gerhana,mimpi,tidur,mandi,menangis,tertawa,marah,jatuh cinta,patah hati,sakit gigi,masuk angin,kerokan,pijat,cukur rambut,belanja,antre,terlambat,ujian,menyontek,wisuda,lamaran kerja,gajian,dompet kosong,mati lampu,sinyal hilang,kehabisan baterai,foto selfie,karaoke,berenang,memancing,berkemah,mendaki gunung,naik motor,parkir,tilang,hipnotis,sulap,topeng monyet,jaran kepang,ondel-ondel,barongsai,komodo,borobudur,monas,rumah gadang,pencuri,detektif,ninja,vampir,zombie,putri duyung,alien,mesin waktu,harta karun,labirin,bayangan,gravitasi,kembang api,jungkat-jungkit,ayunan,komidi putar,rumah hantu,kebun binatang,bioskop,perpustakaan,bandara,stasiun,pom bensin,tukang parkir,tukang cukur,penjual balon,satpam,pemadam kebakaran".split(","),
];
/** Dibandingkan tanpa spasi, tanda hubung, dan huruf besar */
export const plain = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
