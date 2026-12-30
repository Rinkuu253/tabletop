// Kalimat pemanis sebaris-sebaris di pembuka ronde (GameIntro.tsx): tiga per game, pendek dan santai.
// Sengaja bukan aturan; aturan lengkapnya di panduan tiap game.
import type { RoomView } from "../../server/src/protocol";

export type Line = [icon: string, text: string];

export const TEASER: Record<RoomView["gameId"], Line[]> = {
  satu: [
    ["🎨", "Buang kartumu secepat kilat"],
    ["😈", "Jebak teman dengan kartu aksi"],
    ["📣", "Jangan lupa teriak SIKAT!"],
  ],
  capsa: [
    ["💥", "Banting kartu sekeras gayamu"],
    ["👑", "Simpan jagoan buat saat genting"],
    ["🏃", "Siapa cepat habis, dia raja"],
  ],
  blackjack: [
    ["🎯", "Nekat tambah atau tahan dulu?"],
    ["🎩", "Kalahkan si bandar"],
    ["💰", "Pulang bawa chip segunung"],
  ],
  juragan: [
    ["🏠", "Borong kota, petak demi petak"],
    ["💸", "Tamu mampir? Tagih!"],
    ["🤑", "Jadilah juragan paling tajir"],
  ],
  rempah: [
    ["⛵", "Jelajahi pulau rempah"],
    ["🤝", "Barter, tawar, rayu tetangga"],
    ["🏘️", "Bangun kampung jadi bandar besar"],
  ],
  jagat: [
    ["🌫️", "Singkap lautan penuh misteri"],
    ["🐫", "Kirim karavan cari cuan"],
    ["👑", "Kuasai jagat rempah"],
  ],
  mahjong: [
    ["🀄", "Racik ubin jadi kombinasi cantik"],
    ["👀", "Intai buangan lawan"],
    ["🎉", "Teriak menang paling dulu"],
  ],
  gaple: [
    ["🀫", "Banting batu, meja bergetar"],
    ["😏", "Tutup jalan lawanmu"],
    ["☕", "Paling seru sambil ngopi"],
  ],
  qiuqiu: [
    ["🤞", "Intip batumu pelan-pelan"],
    ["😎", "Gertak sampai lawan ciut"],
    ["💰", "Sikat semua taruhan"],
  ],
  ceme: [
    ["🤞", "Dua batu, sejuta deg-degan"],
    ["🎩", "Adu nasib lawan bandar"],
    ["💰", "Malam ini siapa hoki?"],
  ],
  remi: [
    ["🃏", "Pungut, buang, susun"],
    ["🕵️", "Curi peluang dari buangan"],
    ["🎉", "Tutup sebelum keduluan"],
  ],
  sevens: [
    ["7️⃣", "Semua berawal dari angka 7"],
    ["🔒", "Tahan kartu, bikin lawan mati gaya"],
    ["🏃", "Habiskan punyamu duluan"],
  ],
  cangkul: [
    ["🌱", "Permainan sejuta umat"],
    ["⛏️", "Siap-siap nyangkul sampai pegal"],
    ["🏃", "Kabur duluan sebelum numpuk"],
  ],
  bom: [
    ["📦", "Buka paket kalau berani"],
    ["💣", "Duar! Siapa yang kena?"],
    ["😮‍💨", "Bertahan sampai paling akhir"],
  ],
  truf: [
    ["🤝", "Kompak sama pasanganmu"],
    ["🔮", "Ramal hasilmu, jangan meleset"],
    ["👑", "Truf yang berkuasa"],
  ],
  empatsatu: [
    ["♠️", "Kumpulkan kartu sewarna nasib"],
    ["🤫", "Diam-diam kejar 41"],
    ["🎉", "Tutup saat lawan lengah"],
  ],
  samgong: [
    ["🤞", "Tiga kartu penentu hoki"],
    ["🎯", "Kejar angka keramat 30"],
    ["💰", "Bandarnya gantian, dendamnya lanjut"],
  ],
  susun: [
    ["🃏", "Putar otak, atur barisanmu"],
    ["🎭", "Sembunyikan jurus andalan"],
    ["⚔️", "Buka bareng, adu gengsi"],
  ],
  permata: [
    ["💎", "Buru permata berkilau"],
    ["⚒️", "Rekrut perajin andalan"],
    ["👑", "Jadi juragan paling kinclong"],
  ],
  duel: [
    ["🤫", "Baca pikiran lawan"],
    ["⚔️", "Serang, siasat, atau tangkis?"],
    ["🏆", "Hanya satu pendekar berdiri"],
  ],
  padang: [
    ["🍛", "Rebutan lauk paling enak"],
    ["🌶️", "Sambal boleh, jangan kalap"],
    ["🤤", "Racik piring impianmu"],
  ],
  poker: [
    ["😐", "Pasang muka paling datar"],
    ["🎭", "Gertak atau sungguhan?"],
    ["💰", "All in kalau berani"],
  ],
  werewolf: [
    ["🐺", "Ada serigala di antara kita"],
    ["🗣️", "Debat, tuduh, ngeles"],
    ["🤫", "Jangan percaya siapa pun"],
  ],
  gambar: [
    ["✏️", "Gambar sebisanya, seadanya"],
    ["🤯", "Tebak coretan paling ajaib"],
    ["😂", "Ngakak dijamin"],
  ],
  ludo: [
    ["🎲", "Kocok dadu, berdoa dulu"],
    ["😈", "Tendang pion teman sendiri"],
    ["🏠", "Balapan pulang ke rumah"],
  ],
  congklak: [
    ["🐚", "Sebar biji, main strategi"],
    ["🧠", "Hitung jitu, giliran terus"],
    ["🌾", "Penuhi lumbungmu"],
  ],
  xox: [
    ["❌", "Simpel tapi bikin panas"],
    ["🧠", "Pasang jebakan diam-diam"],
    ["😏", "Jangan sampai lengah"],
  ],
  ular: [
    ["🪜", "Naik tangga, serasa hoki"],
    ["🐍", "Digigit ular, mulai meratap"],
    ["🏁", "Siapa sampai puncak duluan?"],
  ],
  pool: [
    ["🎱", "Bidik, sodok, ceplung!"],
    ["😎", "Pamer pukulan pantulan"],
    ["🏆", "Kuasai meja hijau"],
  ],
  bola: [
    ["⚽", "Sentil pion, gocek lawan"],
    ["🧠", "Atur formasi andalan"],
    ["🥅", "Gooool!"],
  ],
  catur: [
    ["♟️", "Adu otak paling klasik"],
    ["🧠", "Pikir tiga langkah ke depan"],
    ["👑", "Tumbangkan sang raja"],
  ],
  kapal: [
    ["🚢", "Sembunyikan armadamu"],
    ["🎯", "Tebak, tembak, byur!"],
    ["🌊", "Tenggelamkan mereka semua"],
  ],
  kampung: [
    ["🧩", "Sambung desa sepetak demi sepetak"],
    ["🧑‍🌾", "Titipkan warga di tempat strategis"],
    ["🏡", "Bikin kampung paling asri"],
  ],
  macanan: [
    ["🐅", "Macan lapar lawan orang sekampung"],
    ["🪤", "Kepung atau diterkam"],
    ["🧠", "Permainan warisan nenek"],
  ],
  surakarta: [
    ["➰", "Meluncur lewat jalur melingkar"],
    ["😲", "Serangan datang dari arah tak terduga"],
    ["🧠", "Habisi pasukan lawan"],
  ],
  gundu: [
    ["👉", "Sentil kelereng kayak waktu kecil"],
    ["🎯", "Bidik, lalu cetak!"],
    ["😎", "Jadi jagoan gang"],
  ],
  golf: [
    ["⛳", "Lapangan mini, ulah maksimal"],
    ["🙈", "Semua memukul barengan"],
    ["💦", "Awas nyemplung"],
  ],
  boling: [
    ["🎳", "Gelindingkan sepenuh perasaan"],
    ["💥", "Strike! Pin beterbangan"],
    ["😎", "Goyang kemenangan"],
  ],
  halma: [
    ["🦘", "Lompat-lompat sampai seberang"],
    ["⛓️", "Rangkai lompatan panjang"],
    ["🏁", "Boyong semua pionmu"],
  ],
  labirin: [
    ["🏃", "Lari ke ujung seberang"],
    ["🧱", "Pasang pagar, bikin lawan muter"],
    ["😏", "Jalan buntu buat teman"],
  ],
  balik: [
    ["🥪", "Jepit keping lawan"],
    ["🔄", "Balikkan keadaan sekejap"],
    ["😱", "Unggul belum tentu menang"],
  ],
};
