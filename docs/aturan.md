# Aturan game

Aturan tiap game beserta catatan implementasinya. Panduan untuk pemain ada di dalam game.

[Sikat](#sikat) · [Gundu](#gundu) · [Mini Golf](#mini-golf) · [Bowling](#bowling) · [Duel Pendekar](#duel-pendekar) · [Capsa](#capsa) · [Blackjack](#blackjack) · [Tuan Tanah](#tuan-tanah) · [Jalur Rempah](#jalur-rempah) · [Jagat Rempah](#jagat-rempah) · [Werewolf](#werewolf) · [Tebak Gambar](#tebak-gambar) · [Mahjong](#mahjong) · [Gaple](#gaple) · [QiuQiu](#qiuqiu) · [Ceme](#ceme) · [Remi](#remi) · [Poker](#poker) · [Ludo](#ludo) · [Congklak](#congklak) · [XOX](#xox) · [Ular Tangga](#ular-tangga) · [Cangkulan](#cangkulan) · [Truf](#truf) · [Empat Satu](#empat-satu) · [Kartu Bom](#kartu-bom) · [Juragan Permata](#juragan-permata) · [Nasi Padang](#nasi-padang) · [Billiard](#billiard) · [Catur](#catur) · [Perang Kapal](#perang-kapal) · [Bangun Kampung](#bangun-kampung) · [Halma](#halma) · [Macanan](#macanan) · [Surakarta](#surakarta) · [Mini Soccer](#mini-soccer)

## Sikat

- Cocokkan warna atau simbol. Kartu bebas boleh kapan saja. Tidak punya? Ambil satu; kalau cocok boleh langsung dimainkan, atau lewat.
- Sisa satu kartu, tekan **SIKAT!** Kalau lupa, tombol besar muncul di tengah meja: **SIKAT!** di layarmu, **Tangkap!** di layar yang lain. Yang duluan menang; kalau tertangkap kamu dapat 2 kartu. Rebutannya habis begitu pemain berikutnya jalan. Bot menunggu 3,4 detik sebelum jalan, dan ikut berebut setelah 1,6 sampai 3,2 detik.
- Giliran 25 detik. Kalau habis, otomatis ambil kartu.
- Aturan rumah (`HOUSE` di `uno-rules.ts`), bebas dikombinasikan:
  - **Tumpuk**: +2/+4 diteruskan. +2 hanya bisa menimpa +2, +4 bisa menimpa keduanya.
  - **Tantang +4**: korban boleh menantang. Kalau pelemparnya masih punya warna sebelumnya, dia yang ambil 4 dan penantang tetap jalan. Kalau tidak, penantang ambil 6 dan dilewati. +4 balasan tumpukan tidak bisa ditantang.
  - **7 dan 0**: 7 menukar tangan dengan pilihanmu, 0 menggeser semua tangan searah permainan. Sebagai kartu terakhir tetap menang.
  - **Serobot**: kartu yang persis sama dengan yang teratas boleh dilempar di luar giliran. Bot menunggu 0,9 detik lebih lama supaya manusia sempat.
  - **Pantul**: kartu balik dobel, dan memantulkan +2/+4 ke pengirimnya.
  - **Flip**: dek dua sisi 112 kartu, pasangan terang dan gelapnya diacak tiap ronde. Kartu Flip membalik tangan, tumpukan ambil, dan tumpukan buang (kartu terbawahnya jadi teratas). Sisi gelap: +5, Lewati semua, dan Berburu warna (ambil sampai dapat warna yang dipilih). Sisi belakang tangan semua orang terlihat: ketuk kipas kartu lawan. Deknya tidak punya angka 0, jadi aturan 7 dan 0 tinggal 7-nya.
  - **Ambil sampai dapat** atau **Mesin** (acak 0-5, giliran selesai), tidak bisa dua-duanya.
  - **Tanpa Ampun**: dek 128 kartu, ditambah 4 Bebas +6, 4 Bebas +10, dan 12 Buang semua (3 tiap warna).
    - Buang semua membuang semua kartu sewarna dari tanganmu. Kartu yang ikut terbuang tidak ada efeknya, dan boleh jadi kartu terakhir.
    - Memegang 25 kartu berarti tersingkir dari ronde itu. Kartunya masuk ke bawah tumpukan buang. Tinggal satu pemain: dia menang.
    - Dengan Tumpuk, kartu + bebas hanya menimpa yang sama besar atau lebih kecil. Dengan Tantang, +6 dan +10 juga bisa ditantang; salah tuduh berarti jumlahnya ditambah 2.
- Kombinasi yang tidak boleh ada di `CLASH`: Ambil sampai dapat dengan Mesin (dua cara mengambil kartu), dan Flip dengan Tanpa Ampun (deknya beda, dan kartu Tanpa Ampun tidak punya sisi gelap). Mencentang yang satu mematikan yang lain. Selain itu semua boleh, dan semuanya boleh dengan skor.
- Skor: pemenang ronde dapat nilai sisa kartu semua lawan. Duluan 200 atau 500 poin menang. Yang mulai bergeser satu kursi tiap ronde.
  - Angka senilai angkanya, kartu aksi 20, kartu bebas 50. Di Flip yang dihitung sisi yang sedang dimainkan: +1 10, Lewati semua 30, Bebas 40 (sisi gelap 50), Bebas +2 50, Berburu warna 60.
  - Lawan yang tersingkir bernilai 100. Kartu + yang dipakai menutup ronde tidak menambah kartu lawan.

## Mini Golf

- 2-6 orang di lubang yang sama. Semua membidik bersamaan, lalu semua bola jalan sekaligus. Bola tidak saling bertabrakan.
- 3, 6, atau 9 lubang, diambil acak dari 10 dan dimainkan dari yang paling gampang. Total pukulan paling sedikit menang; seri diputus oleh jumlah hole in one.
- Air: bola kembali ke tempat semula dan kena 1 pukulan tambahan. Pasir mengerem, turunan menarik bola.
- Paling banyak 8 pukulan per lubang; yang belum masuk dicatat 10. Waktu habis (30 detik) tetap dihitung 1 pukulan.
- Aturan dan bot di `server/src/golf.ts`, lapangan dan gerak bola di `golf-rules.ts` (dipakai server dan client, tanpa sin/cos di `simulate()`), layarnya `client/src/Golf.tsx`.

## Bowling

- 2-6 orang bergantian satu frame. 5 frame (bawaan) atau 10 frame.
- Skornya seperti bowling sungguhan: strike 10 ditambah dua lemparan berikutnya, spare 10 ditambah satu. Frame terakhir boleh sampai tiga lemparan.
- Posisi bola, arah, tenaga, dan lengkungan dipilih pemain. Server menambah goyangan sangat kecil ke arahnya.
- Aturan dan bot di `server/src/boling.ts`, gerak bola dan pin serta hitungan skor di `boling-rules.ts`, layarnya `client/src/Boling.tsx`.

## Gundu

- Berdua. 13 gundu taruhan (atau 7, atau 21) disebar di dalam lingkaran. Sentilan pertama dari garis, boleh di titik mana saja sepanjang garis.
- Gundu yang berhenti di luar lingkaran jadi milik penyentil. Kena gaco lawan: rampas 1 gundunya (sekali tiap giliran).
- Berhasil berarti dapat satu sentilan lagi dari tempat gacomu berhenti, paling banyak 2 sentilan tiap giliran.
- Meleset dan gacomu berhenti di dalam lingkaran (nyangkut): gaco kembali ke garis, dan 1 gundumu balik ke lingkaran.
- Duluan dapat lebih dari separuh menang. Setelah 80 sentilan, yang terbanyak menang.
- Aturan dan bot di `server/src/gundu.ts`, gerak gundunya di `gundu-rules.ts` (dipakai server dan client, tanpa sin/cos di `simulate()`), layarnya `client/src/Gundu.tsx`.

## Duel Pendekar

Game orisinal: adu jurus satu lawan satu, dek disusun sendiri. Kartu dan aturannya di `server/src/duel-cards.ts` (dipakai server, bot, dan layar, jadi teks kartu selalu cocok), layarnya `client/src/Duel.tsx`.

- Tiap pendekar memilih satu dari empat perguruan (Macan, Penyu, Welang, Elang), lalu menyusun 20 kartu dari jurus perguruan itu dan jurus umum, paling banyak 2 yang sama. Dek terakhir diingat di HP (`meja.dek`).
- Tiap babak keduanya memilih satu kartu diam-diam dan dibuka bersamaan. **Serang** memotong **Siasat**, **Siasat** menembus **Tangkis**, **Tangkis** menahan **Serang**. Atau **tarik napas** untuk tenaga dan kartu tambahan.
- Nyawa 32 (Kilat 20). Di simulasi bot selesai di sekitar 7-12 babak.
- Bot tidak membaca tangan atau pilihan lawan: ia menebak dari kartu yang belum keluar. Sulit mencampur pilihannya supaya tidak bisa ditebak.
- Mengubah angka kartu: cek lagi keseimbangan antar perguruan dengan `duel()` di `server/test/duel.ts`, dan naikkan `rev` di `GAMES`.

## Capsa

- 13 kartu per orang. Urutan angka 3 sampai A, lalu 2 paling tinggi. Lambang: wajik < keriting < hati < sekop.
- Pemegang 3 wajik membuka dan wajib memakainya. Kalau kurang dari 4 orang, pemegang kartu terendah yang terbagi.
- Kombinasi: satuan, pair, tris, dan 5 kartu (straight < flush < full house < four of a kind < straight flush). Jumlah kartu harus sama dengan yang di meja.
- Kartu 2 tidak bisa masuk straight; yang tertinggi 10-J-Q-K-A.
- Sudah lewat berarti tidak bisa main lagi sampai meja bebas.
- Kartu habis duluan menang. Giliran 40 detik.

## Blackjack

- Chip virtual, modal 1000. Satu ronde 8 tangan, taruhan 10-500, chip terbanyak menang.
- Bandar berhenti di 17. Blackjack dibayar 3:2. Bisa double dan split sekali. Tidak ada asuransi.

## Tuan Tanah

- 40 petak: 22 lahan dalam 8 warna, sisanya stasiun, utilitas (sewanya kelipatan dadu), pajak, dan kartu. Tiap tema punya letak, jumlah, dan 18 kartu pasif sendiri (Hidup Warga +62 40, dibagi dua tumpukan); empat pojoknya sama. Modal 1500, gaji 200 tiap lewat start, kecuali tema yang punya angka sendiri.
- Tema: Normal, Hidup Warga +62 (Easy dan Hardcore), IT Daily, Corporate, Anak Kos, Jalanan Jakarta, dan Map Hidup (Arcade, Gunung Api, Dungeon, Bajak Laut, Kota Zombie, Stasiun Luar Angkasa).
- Map Hidup: papannya berubah selama main. Tiga yang pertama punya jalan pintas (maju jauh) dan petak keliling (giliran berikutnya boleh ke petak mana saja, ongkos 100). Aturannya di `server/src/juragan.ts` bagian "papan hidup", datanya di `juragan-data.ts`.
  - **Arcade**: kotak mesin memulai mini game (Stop Jarum, Refleks, Ingat Lampu). Nilainya jadi uang dan tiket; tiket ditukar kartu aksi (3), bangun gratis (5), atau lahan gratis (8). Tiap 3 putaran mesin pindah dan satu warna sewanya 2x. Nilai mini game dihitung di HP pemain, jadi tidak tahan curang.
  - **Gunung Api**: tiap 2 putaran dua petak diberi tanda, lalu ditelan lava (pemilik diganti setengah harga). Lava mendingin jadi Tanah Baru yang harganya 1,4x.
  - **Dungeon**: naga di tengah papan, 2000 nyawa untuk 4 pemain dan 30 putaran (500 per pemain, ikut panjang permainan). Yang memberi pukulan terakhir langsung menang; kalau naganya masih hidup di akhir, yang paling kaya menang. Naga cuma bisa diserang dari empat petak serangan: Balista (+50 luka), Altar Sihir (dapat enchant, atau Kuat), Tebing (balasan setengah), Titik Lemah (luka 1,4x). Petak lain tertutup sampai diinjak (monster, jebakan, peti, pandai besi, lahan; membuka lahan 30% disergap). Tiap 4 putaran naga menyembur semua orang (50, dikurangi zirah) dan 4 ruangan tertutup lagi.
  - **Bajak Laut**: menyalip atau menyusul lawan merampas 60 (berubah menurut bintang buronan). Harta karun bertambah 50 tiap putaran, diambil dengan berhenti tepat di tandanya.
  - **Kota Zombie**: tiap 3 putaran wabah menular ke satu lahan acak lagi (paling banyak 9) dan mematikan sewanya. Pemilik yang singgah membersihkannya; lawan yang singgah tergigit dan menularkan lahan berikutnya.
  - **Stasiun Luar Angkasa**: tiap 2 putaran semua petak selain pojok bergeser 3 langkah maju atau mundur, beserta pemilik dan bangunannya. Arahnya diumumkan duluan.
- **Mekanik khas** tiap tema selain Normal dan WNI Easy: angka dan hitungannya di `server/src/juragan-khas.ts` (dipakai juga oleh client), jalannya di `juragan.ts` bagian "mekanik khas", tampilannya di `client/src/Khas.tsx`. Ronde lama yang disimpan sebelum ini ada tetap bisa dilanjutkan.
  - **IT Daily**: tiap 3 putaran satu petak milik pemain down paling lama 5 putaran (utilitas atau transportasi menyeret lahan terdekat). Pemilik bayar hotfix seperempat sewanya, atau singgah; lawan yang singgah memperbaiki dan dapat 75.
  - **Jakarta**: tiap 3 putaran dua petak di sisi 2 dan 3 banjir selama 2 putaran: tanpa sewa, dan melewatinya dengan dadu menghabiskan 2 langkah (`wade`).
  - **Anak Kos**: tanggal maju 5 hari tiap putaran. Tanggal muda bangun diskon 20%; tanggal tua sewa makanan separuh, sewa kos mahal dan pajak 1,5x. Kasbon: sewa sampai 150 dibayar 120% waktu lewat Start, dihitung sebagai utang di total kekayaan, dan yang kasbon tidak boleh ambil alih saat itu.
  - **Corporate**: KPI rahasia tiap 5 putaran, hanya dikirim ke pemiliknya. Lulus dapat 200 dan bebas pajak sekali, gagal gajinya dipotong separuh sekali.
  - **WNI Hardcore**: inflasi 20% tiap 5 putaran sampai 2x, kena sewa, biaya bangun, nilai bangunan, dan pajak. Pinjol: dapat 300, utang 400, potong 200 tiap lewat Start, batas 8 putaran, lalu petak termahal disita (landmark aman). Pinjaman biasa tetap ada sebagai jaring pengaman.
  - **Arcade**: pemegang rekor tiap mesin dapat 30 kalau lawan gagal sempurna; taruhan 50 menggandakan uang di nilai 2 atau 3, tiketnya tidak.
  - **Gunung Api**: tanggul 75 menghapus tanda lava di petak sendiri; lahan terdekat di kiri dan kanan lava sewanya 1,5x.
  - **Dungeon**: di petak serangan pilih Serang, Serang nekat (luka 1,5x, balasan 2x), atau Siaga (dapat Kuat dan Perisai). Luka = dua dadu x8 + pedang (+40/80/130), dibayar setengahnya; balasan 60, jadi 1,5x begitu nyawanya setengah. Zirah menyisakan 70/45/20% balasan. Enchant (satu per orang): Api +40 luka, Petir 30% luka 2x, Lintah gold 2x, Suci kebal debuff. Buff: Kuat 1,5x, Perisai menahan satu balasan. Debuff: Terbakar 20 tiap giliran, Beku serangan setengah, Kutuk sewa setengah. Alat dibeli di Pandai Besi (diskon 25%) atau dengan kupon (mulai 1, dapat tiap lewat Start). Angkanya di `server/src/juragan-naga.ts`.
  - **Bajak Laut**: bintang buronan 0-3, naik tiap merampok atau dapat harta. Rampasan 60 + 10 per bintang sendiri + 20 per bintang korban, lalu bintang korban habis.
  - **Kota Zombie**: tergigit = bayar 25 tiap giliran sampai sembuh. Satu warna tertular semua jadi sarang (denda 100, bersihkan 50). Klinik yang punya pemilik kebal wabah dan menjual vaksin 50 ke lawan.
- Host memilih akhirnya: **Kilat** (10 putaran), **20 putaran**, **30 putaran** (bawaan), atau **Sampai bangkrut**. Yang berbatas putaran dimenangkan total kekayaan terbesar: uang + harga petak + biaya bangunan. Kalau tinggal satu pemain, dia langsung menang.
- Kilat: semua mulai dengan kekayaan 2200 (ikut naik turun dengan modal temanya), terdiri dari satu petak acak di tiap kelas harga (murah, sedang, mahal) dan sisanya uang. Angkanya ada di `KILAT` (`server/src/juragan-data.ts`). Di simulasi bot satu permainan kira-kira separuh lama 20 putaran.
- Sampai bangkrut: mulai putaran 12 gaji berhenti dan sewa jadi 2x, lalu naik lagi tiap 5 putaran. Di simulasi bot rata-rata selesai di putaran 30-45.
- 2-4 pemain. Membangun: berhenti di lahan sendiri = boleh naik satu tingkat di petak itu: 1, 2, 3 rumah, lalu landmark. Satu giliran satu tingkat, dan lahan yang baru dibeli menunggu singgah berikutnya. Berhenti pas di Start: pilih satu lahan sendiri untuk naik satu tingkat.
- Satu warna lengkap: semua sewanya dobel.
- Berhenti di petak penjara menghanguskan angka kembar. Yang tertahan bebas begitu dapat angka kembar, atau setelah 2 giliran.
- Setelah bayar sewa, lahan lawan boleh langsung diambil alih seharga 1,5x sewa tadi, dan bangunannya ikut pindah. Mulai putaran kedua boleh langsung dibangun satu tingkat. Hanya sampai 2 rumah; 3 rumah dan landmark butuh kartu.
- Kartu aksi: cuma didapat dari petak kartu, paling banyak menyimpan 1, isinya rahasia. Daftarnya di `ACTIONS` (`server/src/juragan-data.ts`): Tolak, Bebas Sewa, Diskon, Akuisisi, Rebut Landmark, Bangun Kilat, Bebas Penjara, Langkah Pilihan, Gusur, Palak, Lapor. Panduan kartu per tema (`CardGuide`) bisa dibuka dari lobby, petak kartu, dan "Cara menang".
- Tukar petak: sebelum lempar dadu, tawarkan sampai 4 petak dan/atau uang untuk sampai 4 petak lawan. Bangunannya ikut. Maksimal 2 tawaran tiap giliran, lawan punya 20 detik (lewat = ditolak). Bot menilai untung ruginya, dan sesekali menawar sendiri kalau kurang satu petak untuk melengkapi warna.
- Kabar papan tiap 5 putaran (tidak di putaran terakhir), minimal 6 kejadian per tema di `news`: sewa 2x atau gratis di petak tertentu, bangun setengah harga, dan gaji dobel berlaku 2 putaran; bansos dan denda langsung selesai. Gratis sewa tidak membuat petaknya gratis diambil alih.
- Kamera (diingat per perangkat): "Seluruh papan" diam di tempat, "Ikuti pion" menunggu aksi seorang pemain selesai baru pelan-pelan pindah ke pemain berikutnya. Dadu dan tumpukan kartu selalu di tengah papan; selama kameranya dekat atau dilepas, angka dadunya juga tampil di panel. Cubit dan geser (di laptop: roda mouse dan seret) melepas kamera sampai salah satu tombolnya ditekan lagi. Kalau papannya terlihat kecil, nama petak diganti harga atau sewanya; ketuk petak untuk rinciannya.
- Hidup Warga +62 punya dua mode, masing-masing satu entri di `THEMES` dengan `family` yang sama. **Easy: Juragan Sawit** (`sawit`): modal 2500, gaji 300, pajak 50, kartu Sawit dan Orang Dalam. **Hardcore: Pejuang Tanggal Tua** (`wni`): modal 1000, gaji 150, pajak 150, tertahan sampai 3 giliran, kartu Nasib dan Keluh Kesah. Tiap mode punya dua tumpukan (`decks`), masing-masing 20 kartu pasif ditambah satu lembar tiap kartu aksi. Di teks papan, `C` = tumpukan pertama dan `K` = tumpukan kedua. Efek yang cuma ada di sini: semua lawan dilewati, semua pemain nyasar ke petak acak, uang dua pemain dibagi rata, dan petak kosong termurah diambil negara. Nama mode dan keterangannya di lobby sengaja netral, dan kartunya tidak menyebut orang, partai, atau kasus nyata. Semua teksnya karangan sendiri, jangan menyalin kartu dari game lain.
- Kartu pasif langsung berlaku: dapat atau bayar uang, patungan, pajak kekayaan, gaji, pindah petak, penjara, rumah roboh.
- Tagihan lebih besar dari uang: pemain memilih menjual petak (0,8x sewanya) atau pinjam. Pinjam cuma sekali seumur permainan: semua uangnya jadi milik penagih, sisa tagihan lunas, uangnya 0. Kalau menjual semua petak pun tidak cukup dan pinjaman sudah dipakai, dia bangkrut: uangnya ke penagih, petaknya kembali ke bank. Ada tombol jual otomatis yang menjual petak secukupnya. Kalau waktunya habis, otomatis pinjam; petak baru dijual otomatis kalau pinjaman sudah dipakai.
- Tema baru: tambah satu entri di `THEMES`. Papannya ditulis per sisi sebagai teks, lihat `lay()`.

## Jalur Rempah

Game orisinal bergaya dagang dan membangun di papan segi enam; nama, tema, peta, kartu, dan gambarnya bikinan sendiri. Panduan untuk pemain ada di dalam game, dari lobby atau tombol **Panduan** di meja.

**Yang bisa dimainkan sekarang cuma aturan dasar** (28 Desember 2026, permintaan Mat: versi normal yang jauh lebih sederhana dari Jagat Rempah, enak di HP). Lobby menawarkan peta Kecil, Sedang, dan Besar dengan target biasa (`LOBBY_MODES`): tanpa aturan tambahan, tema, peristiwa, koin, peta Kerajaan, dan target panjang. Angka 7 membuang separuh kalau memegang lebih dari 7 barang. Mesin aturan tambahan di bawah masih ada di `rempah.ts` karena dipakai Jagat Rempah dan ronde lama yang belum selesai; meja lama yang menyimpan aturan tambahan memulai ronde baru tanpa aturan itu.

- 2-4 pemain di Kecil dan Sedang, 2-6 di Besar dan Kerajaan (`seats` di `SIZES`, dibaca `maxFor`). Memilih peta yang lebih kecil mengeluarkan bot yang berlebih, dan ditolak kalau orangnya tidak muat. Menang hanya di giliran sendiri. Host memilih ukuran peta, target poin, dan aturan tambahan; mode di lobby berbentuk `ukuran-target`, misalnya `sedang-10`, lalu nama aturan yang menyala dipisah titik, misalnya `sedang-10-misi.gunung.putar`. **Tiap aturan, peristiwa, dan kartu tambahan punya saklarnya sendiri** (`rulesOf`, namanya di `RULES`, `HAPS`, dan `CARDS`); di lobby semuanya dikelompokkan dengan `GROUPS`. Gabungannya terlalu banyak untuk didaftar, jadi `GAMES.rempah.fits` yang memeriksanya. Bentuk lama dengan huruf (`-pmtkrslg`) masih dibaca supaya meja lama tetap jalan. Tanpa nama aturan berarti **mode normal**, yang jadi bawaan: aturan dasar dengan lima kartu (Kapal Jaga, Angin Muson, Panen Raya, Upeti, Pusaka) dan tanpa kartu gratis (`rempahMode`). Tiap ukuran juga punya dua target main panjang (`long`); di target itu buah, kartu, dan batas putarannya diperbanyak (`sizeFor`). Semua angkanya di `SIZES` (`rempah-map.ts`), dan aturan mainnya sama di semua ukuran:

  | Ukuran | Daratan | Petak | Tiap barang | Pelabuhan | Target (bawaan dulu) | Putaran bot berempat |
  |---|---|---|---|---|---|---|
  | Kecil | satu | 20 | 4 | 7 | 8, 6, 10 | sekitar 12 |
  | Sedang (bawaan) | satu | 25 | 5 | 8 | 10, 8, 13 | sekitar 13 |
  | Besar | kepulauan, daratan utama 27-30 | 45 | 9 | 10 | 14, 11, 18 | sekitar 18 |
  | Kerajaan | kepulauan, daratan utama 32-36 | 60 | 12 | 15 | 20, 15, 26 | sekitar 20 |

- `makeMap` mengacak bentuk pulau, isi petak, angka, dan pelabuhan tiap ronde, tapi jumlahnya tetap untuk satu ukuran. Aturan sebarannya di `faults`: 6 dan 8 tidak bersebelahan, angka yang sama tidak bersebelahan, barang sejenis paling banyak dua petak menyambung, dan peluang panen tiap barang hampir seimbang. Peta yang melanggar tidak pernah dipakai.
- Di Kecil dan Sedang jalur tidak bisa ke laut. Jatah bangunan, tumpukan kartu, dan batas putaran (60-100, lalu poin terbanyak menang) ikut membesar.
- Papannya bisa digeser dan dicubit (`RempahCamera.tsx`). Selama jari menggeser, hiasan ditahan (`data-moving`) supaya tidak patah-patah. Tombol Ringkas di HP menipiskan panel tanpa membuang skor, giliran, peristiwa, dan misi. Kalau petaknya terlalu kecil untuk jari, ketukan pertama mendekatkan papan, bukan memilih.
- Barang: kayu, batu, padi, domba, tanah liat (di server nomornya tetap `Kayu`, `Garam`, `Padi`, `Cengkih`, `Pala`; namanya diganti di layar oleh `DASAR` di `client/src/rasa.ts`, dan paragraf pilihan di bawah masih memakai nama server). Harganya di `COST`. Kampung 1 poin, bandar 2 poin, jalur lewat sisi petak, dan di kepulauan juga menyeberang laut.
- Bonus: merintis pulau baru 1 poin (hanya di kepulauan), jalur terpanjang (minimal 5 ruas) 2 poin, Laksamana (minimal 3 Kapal Jaga) 2 poin, kartu Pusaka 1 poin rahasia.
- Kabut (`fogOf`): sekitar 45% petak tertutup di awal, dan server tidak mengirim isinya (`map.good` -1, `map.num` 0, daftarnya di `fog`). Terbuka oleh jalur atau kampung yang menyentuhnya, penemunya dapat 1 barang. Bot menilainya rata-rata, dan `blur` mengacak isinya untuk bot Sulit.
- Pesanan raja (`makeOrder`): satu pesanan dua jenis barang untuk semua; penyetor pertama dapat 1 poin, diganti setelah `ORDER_LAST` putaran.
- **Laut** (`ikan`, `hanyut`; `arus`, `topan`, dan `gurita` sudah pindah ke Jagat Rempah, daftarnya di `MOVED`, dan ronde lama yang memakainya tetap jalan) cuma ada di Besar dan Kerajaan (`hasSea`); aturannya di `rempah-laut.ts`, gambarnya di `RempahLaut.tsx`. Kolam memberi 1 ikan ke semua yang menempel saat angkanya keluar (simpanan paling banyak 5; 1 ikan membuat satu petak sendiri panen lagi, sekali tiap giliran, atau otomatis menggantikan barang yang mau dirampas perompak dan gurita), harta hanyut untuk jalur laut pertama di tepinya (isinya baru diundi saat diambil), dan jalur laut di arus cukup 1 kayu. Badai bergeser tiap putaran (jalur laut di dalamnya tambah 1 kayu, kolamnya tutup), dan gurita datang di putaran 3, mengejar pemimpin sambil merenggut barang, sampai ditombak habis (yang menumbangkan dapat 2 poin). Harga tiap ruas jalur selalu lewat `routeCost`, dipakai server, bot, dan client.
- **Keraton** (`keraton`, cuma di Kerajaan): bandar naik jadi keraton seharga 1 kayu, 1 garam, 2 padi, 2 cengkih, 2 pala. Nilainya 3 poin, panennya tetap 2, dan perompak tidak bisa masuk ke petak di sekelilingnya (`guarded`). Syaratnya sudah tinggal di 2 pulau, paling banyak 2 tiap pemain (`PALACE_*`). Di simulasi bot, lama main dan selisih poinnya sama dengan tanpa keraton.
- **Target panjang** (`long` di `SIZES`): Besar sampai 46 dan Kerajaan sampai 70, supaya sempat menjelajah. Di uji bot berdua tersentuh sekitar 90% daratan (61 dan 71 putaran), berempat semuanya (38 dan 44 putaran). **Peta penuh** (`full`): kalau kartunya habis dan tidak ada yang bisa membangun kampung, bandar, atau keraton lagi, permainan selesai `FULL_LAST` putaran kemudian dan poin terbanyak menang. Tanpa ini, target tinggi dengan banyak pemain macet.
- **Empat musim** (`iklim`, `rempah-musim.ts`, gambarnya di `RempahMusim.tsx`): semi, panas, gugur, salju, urutannya tetap dan musim pertamanya diacak. Lamanya 3 putaran di Kecil dan Sedang, 4 di Besar dan Kerajaan (`seasonLen`). Semi: padi dobel, garam mati, kampung tanpa garam. Panas: garam dobel, kayu mati, jalur laut 1 kayu (di peta tanpa laut garam laku 2 banding 1). Gugur: cengkih dan pala dobel, perompak merampas 2. Salju: kayu dobel, padi, cengkih, dan pala mati, jalur darat 1 kayu, lemparan tanpa panen dapat 2 koin. Putaran terakhirnya **Panen Akbar** (`turnSeason`): semua petak barang yang dobel panen tanpa dadu (kampung 1, bandar 2, tidak ikut dobel), yang tidak kebagian dapat 2 koin. Supaya tidak bertabrakan, peristiwa yang mengatur panen (`SEASON_CLASH`) tidak bisa menyala bersamanya (`settle`), dan peristiwa lain berlaku sekali tiap musim, satu putaran sebelum Panen Akbar (`hapTurn`), kecuali yang percuma di musim itu (`suits`). Perompak, tikus, dan abu tetap menghentikan petaknya.
- **Tema** (`THEMES` di `rempah-map.ts`): Musiman, Gunung Berapi, Paceklik, Pasar Ramai, Rebutan Tanah, Penjelajah, Bajak Laut (cuma di peta berlaut), dan Kabar Angin. Satu tema cuma menyalakan sekumpulan aturan di lobby, jadi mode mejanya tetap daftar aturan biasa. Tema dianggap menyala kalau semua isinya menyala (`themesOn`), boleh digabung (`flipTheme`), dan dilengkapi waktu ukuran petanya diganti (`carry`). Warna lautnya di `rempah.css` (`.t-*`).
- **Tanah** (`capek`, `gunung`, `tikus`), angkanya di `rempah-darat.ts`, gambarnya di `RempahDarat.tsx`. Petak yang 3 kali panen turun satu tingkat (5 kali kalau lebih dari 4 pemain), angka yang 4 atau 5 putaran tidak keluar naik, paling tinggi satu tingkat di atas angka awalnya (`wearOf`, `idleOf`, `origin`). Gunung berasap di putaran 3, 8, dan seterusnya, meletus putaran berikutnya (sekitarnya gagal panen, lalu naik). Tikus menghentikan panen satu petak bisa diusir ke sebelahnya dengan 1 padi, dan tiap awal putaran mengambil 1 barang dari yang kampungnya menempel sambil memegang lebih dari 5 (`HOARD`). Aturan yang pernah dihapus (`peti`, `taruhan`, `wabah`) didaftar di `GONE` supaya meja dan ronde lama tetap jalan. Petak yang sedang tidak panen dikirim server di `dry`.
- **Pasar hidup** (`harga`): tiap barang punya harga 1-6 koin yang sama untuk semua, mulai dari 3. Beli 1 naik 1, jual 1 turun 1 dan dibayar separuh harga (`sellPrice`), lalu tiap putaran bergeser 1 ke arah 3. Barang yang baru dibeli tidak bisa dijual di giliran yang sama dan sebaliknya (`dealt`), dan dompetnya muat 10 koin. Ini menggantikan peristiwa Pasar malam.
- **Demam rempah** (`demam`): tiap 3 putaran satu barang jadi rebutan, penjual terbanyak ke pasar dapat 1 poin.
- Empat kartu tambahan cuma ada di Sedang: Tukar Guling, Gudang Rahasia, Bantuan Desa, Telik Sandi (`sizes` di `CARDS`).
- Koin (Jagat Rempah, dan ronde lama dengan Pasar hidup): tiap lemparan tanpa panen dapat 1 (paling banyak 6), dan 3 koin dibelikan satu barang apa saja, kecuali Pasar hidup menyala.
- Angka 7: yang memegang lebih dari 8 barang membuang separuh (di Jalur Rempah lebih dari 7), lalu pelempar memindahkan perompak dan merampas 1 barang.
- Suasananya ada di `RempahLife.tsx` dan `rempah.css`: ombak, awan, pedagang di jalur terpanjang tiap pemain, hewan laut, dadu besar, waktu pagi-siang-senja-malam yang berganti tiap `TURNS_PER_TIME` giliran, asap dan kapal tambat di kampung (`RempahGrow.tsx`), angka dan bunyi panen per barang, serta tanda tegang (tepi jingga, musik lebih cepat) saat ada yang tinggal 2 poin. Semuanya cuma hiasan. Yang bergerak terus hanya boleh `transform` dan `opacity` di elemen HTML, bukan isi SVG, supaya ringan di HP. Berhenti setelah 2 menit tanpa sentuhan, dan mati kalau perangkatnya meminta kurangi gerakan. Hujan, badai, dan musim cuma memudar atau melayang di tempatnya: garis yang meluncur di seluruh layar pernah bikin pemain mual. Pengaturan **Gerakan latar** (`still.ts`) menghentikan semuanya.
- **Mode tim** (`tim`): 2 lawan 2 atau 3 lawan 3, pemain ke-i ada di tim i % 2. Poin satu tim digabung dan targetnya dari `teamGoal`. Sekali tiap giliran boleh mengirim sampai 3 barang ke teman. Teman saling melihat isi tangan, kartu, dan misi; perompak dan Upeti tidak merampas teman, dan kampung teman tidak memutus jalur. Berlima tidak bisa (`minFor`).
- **Kartu tambahan** (bertanda `more` di `CARDS`, dinyalakan satu-satu) dan **Kartu gratis** (`gratis`), bonus tanpa membeli per ukuran (`GIFTS`): Kecil dadu 1-1 atau 6-6; Sedang membangun bandar; Besar bandar dan pulau baru; Kerajaan ditambah kampung di pelabuhan. Harta Karun dan Mandor Jalan ada di semua ukuran, Ekspedisi di Besar dan Kerajaan, Lumbung Raja di Kerajaan.
- **Peristiwa** (opsional, `HAPS`, kumpulannya per ukuran di `HAP_POOL`): satu kejadian berlaku penuh di putaran 3, 6, 9, dan seterusnya, diumumkan satu putaran sebelumnya. Musim Subur dan Kemarau mengacak satu barang. Sebagian menggeser angka petak dan menetap (`shifted`): Tanah berputar (6 tukar 5, 8 tukar 9), Angka besar naik, Angka kecil naik, Pupuk subsidi (tiap pemain menaikkan 1 petaknya di gilirannya), dan Sengketa lahan (menurunkan 1 petak lawan). Rotasi tanam menukar angka petak sendiri dengan sebelahnya, Musyawarah pulau menaikkan semua petak barang pilihan terbanyak, dan Lelang tanah menaikkan petak penawar tertinggi dua tingkat. Serangan wereng dan Panas terik membuat petak angka tertentu gagal panen (`barren`). Yang keluar cuma yang dinyalakan host, diundi menurut bobotnya, dan kejadian yang sama baru bisa keluar lagi setelah separuh yang menyala lewat (`drawable`, yang juga menahan pasangan berlawanan seperti Musim Subur dan Kemarau supaya tidak berurutan). Petak yang baru naik tidak bisa diturunkan kejadian lain selama `HOLD` (6) putaran dan sebaliknya, termasuk oleh capek dan gunung; yang dipilih pemain sendiri selalu jadi. Semua perubahan angka lewat `renumber`.
- **Misi rahasia** (`misi`, `QUESTS`): tiap pemain dapat satu misi berbeda, nilainya 2 poin, dan tidak hilang setelah tuntas. Targetnya per ukuran peta, disetel lewat simulasi supaya tuntas di 22-78% permainan bot berempat. Misi lawan baru dikirim ke client setelah tuntas atau ronde selesai, dan bot juga tidak tahu.
- Barter: ditawarkan ke semua lawan sekaligus. Semua menjawab dulu; kalau lebih dari satu yang mau, penawar memilih. Paling banyak 3 tawaran tiap giliran.

## Jagat Rempah

**Pembuka ronde** di Jalur Rempah punya satu adegan tambahan, pengenalan peta; lihat [Pembuka ronde](arsitektur.md#pembuka-ronde).

Jalur Rempah versi petualangan, game terpisah supaya Jalur Rempah tetap sederhana. 4-6 pemain (bot ikut dihitung), satu peta saja (Samudra): 200 petak darat, satu pulau besar dan 12 pulau kecil yang sebagian besar tertutup kabut. Target 120 poin (atau 100, 150), meja bisa dijeda, disimpan 7 hari sejak orang terakhir keluar. Aturan dasarnya sama, ditambah ini (angkanya di `jagat-data.ts`):

- **Tombol Auto** (di pojok peta), khusus yang punya akun: giliranmu dimainkan bot, tiap langkah diundi antara tingkat Mudah dan Sedang, sampai tombolnya dimatikan atau kamu bermain sendiri. Tamu diajak masuk atau daftar dulu. Giliran otomatis dihitung seperti giliran terlewat, jadi kalau lebih dari separuh, ronde itu tidak dapat poin koleksi.
- **Tujuh barang** (`goodsOf`): selain lima barang Jalur Rempah ada **Batu** dan **Domba**. Banyak petaknya tidak rata (`SHARE`): kayu, batu, dan padi paling banyak, cengkih dan pala paling jarang. Domba cuma di tanah biasa (`grows`). Harganya di `JAGAT_COST`: jalur 1 kayu 1 batu; kampung 2 kayu 1 padi 1 domba; bandar 2 garam 1 padi 2 batu; kartu 1 garam 1 cengkih 1 pala; keraton 1 kayu 2 batu 1 domba 1 besi 1 emas; bengkel 2 kayu 1 batu; benteng 3 batu 1 besi. Tangan aman sampai 10 barang waktu angka 7 (`safeOf`). Ronde lama dipindah ke tujuh barang waktu dibuka (`widen`): sebagian petaknya jadi batu atau domba.
- **Sapi**: 4 kawanan (`HERDS`) di petak padi atau domba yang belum ada bangunannya. Yang punya bangunan di sebelahnya bisa menjinakkan dengan 1 padi: muatan karavan +2 tiap sapi, paling banyak 2 sapi. Kawanan baru muncul 2 putaran kemudian.
- **Ikan** di sini makanan: 1 ikan jadi 1 padi atau 1 domba (perintah `masak`). Tidak bisa memanen petak atau menyogok perompak seperti di Jalur Rempah.
- **Jenis ikan dan kolam berpindah** (`jagat-kapal.ts`): `FISH_KINDS` menentukan ikan, koin, dan isi kolamnya; jenisnya dari angka kolam (`kindOf`, angka jarang isinya lebih bagus). Arwana Purba ada di laut lepas tanpa angka dadu, cuma bisa dijala kapal. Tiap panen mengurangi isi 1 (berapa pun yang ikut panen). Kolam yang habis langsung menandai tujuannya (`next`, 2 sampai 5 petak) dan pindah di awal putaran berikutnya dengan isi penuh.
- **Kapal**: satu tiap pemain, 3 kayu dan 2 domba (`SHIP`), tanpa inflasi, dilepas di laut sebelah bangunan. Perintah `kapal`, `layar`, `jala`. Berlayar sekali tiap giliran sejauh 3 langkah (`SAIL`, petak arus setengah langkah, laut beku tidak bisa). Boleh menuju 1 petak berkabut: petaknya terbuka dan dihitung untuk poin peta, tapi tanpa hadiah barang, dan kalau isinya darat kapalnya berhenti di depannya. Harta di petak tujuan langsung diambil. Menjala tidak butuh dadu, lalu kapalnya istirahat 1 giliran. Kapal yang masih di wilayah badai waktu badainya tiba terseret pulang dan istirahat 1 giliran. Ukuran bot (147 ronde): boleh punya kapal menambah sekitar 2 sampai 4 poin dibanding yang tidak boleh. Ronde lama dilengkapi di `mend`.
- **Armada Kabut Hitam** (`jagat-armada.ts`): mulai babak 2, terlihat 4 putaran sebelum tiba (`FLEET_LEAD`), jeda 7 putaran setelahnya. Bagian tiap pemain dihitung waktu terlihat (`shareOf`: 2 + separuh bandar, keraton dihitung dua), dan kekuatan armada adalah jumlah semua bagian, jadi semua yang membayar bagiannya pasti cukup. Setoran lewat perintah `bela`: batu, besi, perunggu 1, perak 2, emas 3; tiap benteng dihitung 1. Cukup: yang paling banyak melebihi bagiannya 2 poin (1 kalau seri), semua yang memenuhi bagiannya 3 koin. Kurang: yang paling kurang dari bagiannya kehilangan satu bandar (bukan keraton), atau 3 barang kalau tidak punya; kalau seri yang poinnya paling tinggi. Bagian yang kecil melindungi pemain yang tertinggal.
- **Misi penjelajah**: 5 dari 7 (`MISSIONS`) diundi waktu ronde dibuat dan terlihat sejak awal. Yang pertama 2 poin, yang kedua 1, dihitung otomatis di `claim`. Ukuran bot (123 ronde): sekitar 3 armada tiap ronde, 92% dipukul mundur, dan sebaran poin serta panjang ronde tetap. Ronde yang mulai sebelum rilis ini selesai tanpa armada dan misi.
- **Kartu kabar**: beli 1 tiap giliran, pegang paling banyak 5 (Pusaka tidak dihitung), dan harganya naik separuh inflasi (`cardLevy`). Kartu gratis waktu tangan penuh jadi 3 koin. Kartu **Teropong** (3 x `decks`, cuma di enam peta `WORLDS`, sebelum atau sesudah dadu) membuka petak berkabut pilihan pemain dan sampai 3 tetangganya yang berkabut, 2x2 (`scopeOf` di `jagat-peta.ts`, dipakai juga oleh papan untuk menandai petaknya). Dihitung untuk poin peta, tanpa hadiah barang seperti kapal. Kalau kabutnya sudah habis jadi 3 koin.
- **Perompak** cuma menutup petak (`robs = false`), tidak mengambil barang di tangan. Karavan lawan yang berhenti atau lewat di sudut petaknya kecurian 1 muatan untuk yang menaruh perompak itu, barang mentah duluan, sekali tiap perjalanan. Pengawal 3 koin (`GUARD_COINS`) mencegahnya, dan layar kirim memperingatkan kalau jalannya sedang rawan (`danger`).
- **Perompak sewaan** (`RENT_*`): mulai babak 3, 1 emas tiap putaran, sampai 2 putaran, paling banyak 2 sewaan tiap pemain. Cuma petak yang semua penghuninya poinnya di atas penyewa, paling banyak 2 petak tertutup tiap korban, dan petak yang sama aman 2 putaran setelahnya. Kapal Jaga mengusirnya, dan memberi 1 hasil kalau perompak biasa sedang menutup petak sendiri.
- **Catatan ronde** memakai ikon untuk nama barang dan titik warna untuk pemain (`JagatKata.tsx`).
- **Gambar petak** (`petakart.tsx`, dipakai juga di Jalur Rempah): tiap barang punya dua pemandangan penuh yang bisa dicerminkan, dipilih dari nomor petaknya. Benda yang sebaris digabung jadi satu `path` supaya 200 petak tetap ringan. Ikon barangnya jadi lencana kecil di atas angka.
- **Enam peta** (`WORLDS` di `rempah-map.ts`, permintaan Mat: pilihan peta di dalam Jagat Rempah, bukan game baru). Dipilih di lobby (`JagatDunia.tsx`), modenya `<ukuran>-<target>`. Samudra tetap bawaan. Peta lain mengubah satu atau dua hal saja:
- **Barang jadi khas tiap peta** (permintaan Mat, resep dan harganya sama): namanya di `KHAS_JADI` (`rasa.ts`), ikonnya di `jadikhas.tsx`. Bab **Peta ini** di panduan (`PetaIni`) memuat angka peta, ciri khas, barang mentah, resep barang jadi, dan saran, dan peta lain bisa diintip dari deretan di atasnya. Di 93 ronde bot (Samudra, Beku, Perompak) lama mainnya tetap 51 sampai 56 putaran.
- **Barang khas tiap peta** (permintaan Mat: fungsinya sama, cuma ganti label): namanya di `client/src/rasa.ts` (`KHAS`), gambarnya di `petakkhas.tsx`. Server tetap memakai nama biasa (Kayu, Garam, dan seterusnya), jadi aturan, meja lama, dan bot tidak berubah. Layarnya memanggil `pakai(ukuran)` di awal render, nama diambil lewat `goodName` dari `rasa.ts`, dan kalimat dari server atau yang ditulis tangan lewat `kata()` atau `rasa()`. Kalimat baru yang menyebut nama barang harus lewat situ juga. Samudra memakai nama biasa. Jalur Rempah punya daftar sendiri (`DASAR`, nomor gambarnya `rupa`): Garam tampil sebagai Batu, Cengkih sebagai Domba, Pala sebagai Tanah Liat.
- **Catatan UX dari Mat (28 Desember 2026):** tombol Jalur menulis kekurangannya; kampung awal harus menyentuh minimal satu petak yang menghasilkan; kamera awal menuju titik yang bagus dan ramai (`choice` di `Rempah.tsx`), bukan tengah semua titik; ketukan memilih titik terdekat sampai 26 piksel walau petanya masih kecil (`MISS_PX`); waktu diperkecil petanya kembali ke tengah; kabar dan Almanak di layar lebar muncul di atas panel samping, cuma gelar yang tetap di tengah papan.
  - **Samudra** (`segara`): peta bawaan. **Jagat Raya** (`raya`) digabung ke sini karena tanpa monster dan jagoan isinya sama; meja lama yang memilihnya mulai dengan Samudra, dan ronde yang sedang jalan tetap selesai dengan pesanan rajanya berganti jadi permintaan pasar.
  - **Jagat Beku** (`beku`): laut jadi es (`icy`), salju terus (`alwaysAt`), tidak ada kapal dan arus. Jalur di atas es 1 kayu dan tahan badai. Kayu dan batu banyak, padi, domba, dan rempah sedikit, 47 tambang. Air tersisa di 34 lubang tepi pantai (`HOLES`).
  - **Seribu Pulau** (`pulau`): 25 pulau, paling besar 14 petak. Kapal 5 petak (`sailOf`).
  - **Jagat Gersang** (`gersang`): gurun di dua sisi, panas terus. Padi yang menempel ke sungai atau oasis panen 2, sisanya 1.
  - **Benua Tunggal** (`benua`): satu daratan 200 petak tanpa laut, jadi tanpa kapal, ikan, harta, dan armada. Empat barisan gunung panjang, empat sungai.
  - **Zaman Perompak** (`bajak`): dua kapal lanun (`prowl`) pindah tiap 2 putaran ke petak milik dua pemain teratas, tujuannya ditandai dulu. Menutup petak, mencuri 1 muatan karavan, dan bisa diusir Kapal Jaga. Jeda armada 4 putaran, hasil jual karavan x1,5 (`payOf`).
  - Isi alam tiap peta ada di `shape.terrain` (`Lands`), pembagian barangnya di `share`, misinya di `missionsOf`.
  - Contoh ronde bot berempat di target 120 (sekitar 20 ronde tiap peta), rata-rata putaran: Samudra 70, Beku 67, Seribu Pulau 72, Gersang 68, Benua 85, Perompak 62. Di target 150 peta sering keburu penuh (sekitar 100 putaran), lalu poin terbanyak yang menang.
- **Target** (`GOALS`): 120 (bawaan), 100, atau 150. Di Benua Tunggal bawaannya 100, karena titik bangunannya sekitar 25% lebih sedikit dan tidak ada poin merintis pulau: di uji bot berenam dengan target 120, 17 dari 21 ronde berakhir karena peta penuh, dan dengan target 100 tinggal 5 dari 21. Meja lama dengan target 60 atau 80 tetap jalan (`OLD_GOALS`).
- **Mentok** (`STUCK`): kalau 10 putaran berturut-turut tidak ada pemain yang melewati poin tertingginya sendiri, poin terbanyak menang. Diperingatkan 3 putaran sebelumnya (`STUCK_WARN`), dan hitungannya diulang begitu ada yang naik. Gelar yang cuma berpindah tangan tidak dihitung naik.
- **Permintaan pasar** (`WISH_*`, `crave` di `jagat.ts`), pengganti pesanan raja yang menyatu dengan karavan: tiap 6 putaran mulai putaran 3, satu kota minta 3 barang mentah sejenis. Karavan pertama yang sampai membawa ketiganya dapat 1 poin dan 6 koin, sisa muatannya dijual biasa. Paling banyak 4 kali tiap pemain. Bot ikut mengejar, sekitar 5 sampai 8 terpenuhi tiap ronde.
- **Hama** (`HAMA_*`): datang tiap 10 putaran mulai putaran 5 dan tinggal 4 putaran. Petak tujuannya ditandai satu putaran sebelumnya, milik pemain teratas, lalu tiap putaran pindah ke sebelahnya. Petaknya tidak panen, dan yang bangunannya menempel sambil memegang barang di atas batas aman kehilangan 1 barang yang paling banyak dipegang. Bisa diusir ke petak sebelah dengan 1 padi, dan petak di dekat benteng aman. Namanya ikut peta (`HAMA` di `rasa.ts`, gambarnya di `hama.tsx`; nama dari Claude): Tikus (Samudra), Rubah Salju (Beku), Ketam Kenari (Seribu Pulau), Belalang (Gersang), Burung Pipit (Benua), Monyet (Perompak). Di server tetap `tikus`.
- **Kartu gratis** di semua peta cuma untuk yang merintis pulau baru (`GIFTS`).
- **Peta Samudra** (ukuran `segara`): 200 petak darat, satu pulau besar 72 petak (atau lebih) dan 12 pulau kecil paling sedikit 6 petak. Sebarannya memakai rumus, bukan acak penuh (`spread`, `blend`, `tilt` di `rempah-map.ts`): barang sejenis paling banyak 2 petak menyambung di seluruh peta, tiap pulau kecil punya 3-5 jenis sesuai luasnya (`kindsFor`) dan selalu ada bahan bangunan (kayu atau batu) dan pangan (garam, padi, atau domba), pulau besar semua jenis, dan rata-rata peluang angka tiap pulau dibuat hampir sama. 37 petak tambang. Jatah 140 jalur, 40 kampung, 22 bandar, dan tidak ikut naik dengan target.
- **Tepi peta** tidak kotak: pulaunya tumbuh di wilayah berlekuk yang diacak tiap ronde (`realm`), lalu lautnya berhenti 2 petak dari pantai terluar, di beberapa tempat 3 supaya garisnya tidak membocorkan letak pulau (`shore`). Petak kisi di luarnya bernilai `VOID` di `map.island`: tidak digambar, tidak berkabut, dan tidak bisa dilewati. Ukuran `samudra` (bidang kotak) dan `jagat` (120 petak) tinggal untuk ronde yang sudah jalan.
- **Lingkungan** (`jagat-lingkungan.ts`): 50 dari 200 petak daratnya kosong, jadi petak barangnya 150. Ukurannya tetap, letaknya acak: kutub 24 petak (10 kosong) di satu sisi peta, gurun 24 petak (12 kosong, 2 di antaranya oasis) di sisi seberangnya, gunung 14 petak dalam 3 barisan di pulau besar, rimba 14 petak dalam 3 kelompok, dan 3 sungai sepanjang 5-11 sisi dari kaki gunung ke laut. Tiap pulau tetap punya paling sedikit 4 petak barang. Kutub, gurun (`haze`), dan aliran sungai (`streams`) terlihat samar dari balik kabut, isi petaknya tidak.
  - **Gunung**: sisi di antara dua petak gunung tidak bisa dilewati jalur (`passable`). Kampung di kakinya menyingkap semua petak di sekeliling petak yang menempel.
  - **Rimba**: perompak tidak bisa masuk ke situ dan ke petak sebelahnya. Jalur di tepinya tambah 1 kayu.
  - **Gurun**: tidak ada padi. Satu kota dagang selalu berdiri di pasirnya dan membayar +1 koin tiap barang, +3 tiap barang jadi.
  - **Kutub**: sampai 6 tambang ditaruh di sini, tapi bandar dan keraton cuma panen 1 dari petaknya. Laut di sekelilingnya beku: jalurnya 1 kayu dan bukan jembatan, jadi tidak bisa hancur kena badai.
  - **Sungai**: jalur di atasnya tambah 1 kayu, karena jadi jembatan. Menyeberang sungai selalu lewat paling sedikit satu ruasnya.
  - **Karavan** punya 6 tenaga tiap putaran (`STAMINA`): ruas biasa 2, sungai 1, gurun 3 kecuali di tepi oasis. Jalannya dipilih yang paling cepat.
- **Empat musim** (`jagat-musim.ts`, gambarnya di `JagatMusim.tsx`): semi, panas, gugur, salju, berganti tiap 5 putaran (`YEAR_PART`). Urutannya tetap dan terlihat sejak awal, cuma musim pertamanya yang acak. Barang yang naik dipanen 2 oleh semua bangunan, yang turun dipanen 1 oleh semua bangunan, jadi kampung untung saat naik dan bandar rugi saat turun. Satu wilayah juga jadi ramah:
  - **Semi**: padi dan domba naik, garam turun. Jalur di tepi rimba tidak butuh kayu tambahan.
  - **Panas**: garam dan batu naik, padi turun kecuali yang menempel ke sungai. Bandar di kutub panen penuh.
  - **Gugur**: cengkih dan pala naik, domba turun. Karavan di gurun secepat di ruas biasa.
  - **Salju**: kayu naik, cengkih dan pala turun. Jalur di atas sungai tidak butuh kayu tambahan.
  - Ronde yang dimulai sebelum ada musim (`yearFrom` -1) selesai tanpa musim. Contoh bot (target 80, 4 orang) dengan peta baru dan musim: sekitar 57 putaran, rata-rata poin akhir 80/66/55/42.
- **Panduan interaktif** (`JagatCoba.tsx`): bab Untukmu membaca keadaan meja yang sedang jalan dan menunjuk bab yang cocok, bab Mulai berisi giliran contoh yang bisa dimainkan. Bab bisa membuka bab lain lewat `body: (go) => ...` di `panduan.tsx`.
  - Harga jalur cuma dihitung dari lingkungan yang sudah terlihat. Ronde yang mulai sebelum aturan ini tetap tanpa lingkungan.
- **Hoki cuma dari dadu** dan isi kabut yang belum dibuka (permintaan Mat, sasaran strategi 80 banding hoki 20 di luar dadu). Undian lain ditentukan dan ditunjukkan sebelum terjadi: petak dan jembatan yang kena cuaca (`omen`, `doomed`), pertukaran angka Gempa dan Pancaroba (`plan`), isi harta (`lootAt`), dan karavan yang akan kecurian. Beli kartu kabar berarti memilih kartu teratas atau kartu berikutnya yang jenisnya lain (`topCard`), yang lain ke dasar tumpukan. Aturan baru sebaiknya mengikuti pola ini. Ukuran kasarnya dari 40 ronde contoh bot setara: beruntung atau sial dengan dadu menjelaskan sekitar 4% beda poinnya.
- **Bot Sulit** di sini tidak memakai `ponder`: di 8 ronde contoh hasilnya lebih buruk dari Sedang dan jauh lebih lambat. Sekarang dia bermain dengan gaya `STYLE.sulit` langsung, menang sekitar 38% dari 80 ronde melawan tiga bot Sedang (25% berarti setara).
- **Kabut** (`jagat-peta.ts`): sekitar 64% peta tertutup di awal, darat dan laut. Bentuknya acak: gumpalan yang tumbuh dari keempat kota dagang dan titik darat acak (`fogBlobs`). Layar tidak diberi tahu petak tertutup itu darat atau laut, dan tambang, kolam, harta, arus, serta pelabuhan di baliknya disembunyikan. Jalur atau kampung yang menyentuhnya membuka semua petak di ujungnya, dan pembukanya dapat 1 barang kalau ada daratnya.
- **Poin penjelajah**: tiap 10 petak kabut yang disingkap 1 poin (`chartOf`, 8 di peta `samudra` lama). Merintis pulau baru 1 poin, dan yang pertama di pulau itu tambah 1 (`FOUNDER`). Papannya ada di tombol Kabar.
- Contoh ronde bot 4 pemain: target 60 sampai 100 selesai di sekitar 45 sampai 70 putaran.
- **Monster, jagoan, dan gurita tidak ada lagi** di semua peta (permintaan Mat). Kodenya masih disimpan hanya supaya ronde Jagat Raya lama yang sedang jalan bisa selesai (`wildOn`).
- **Petak tambang** menghasilkan empat logam: besi, perunggu, perak, emas, disimpan terpisah dari barang (paling banyak 10 tiap jenis). Kampung di sebelahnya baru dapat hasil setelah **buka galian** (1 kayu, 1 domba, sekali tiap tambang). Hasilnya selalu 1, bandar tidak membuatnya dobel. Isinya dipakai bersama: besi 20 (angka 5, 6, 8, 9), perunggu 14 (4, 5, 9, 10), perak 10 (3, 4, 10, 11), emas 7 (2, 3, 11, 12). Kampung pertama tidak boleh menempel ke perak atau emas.
- **Tambang habis** bisa digali lebih dalam dalam 2 putaran: sampai tingkat 4 (`DEPTHS`), seharga 3 koin + 1 padi, 5 koin + 1 padi + 1 domba, lalu 8 koin + 2 padi + 1 domba. Isinya (besi/perunggu/perak/emas) 15/11/8/6, 11/8/6/5, lalu 8/6/5/5, cuma untuk yang membayar. Kalau tidak digali, atau tingkat 4 habis, petaknya jadi petak rempah dan tambang baru muncul di tempat lain.
- **Nilai logam**: dijual 3, 4, 6, 9 koin. Di pasar 2 besi atau perunggu, atau 1 perak atau emas, jadi 1 barang; membeli besi atau perunggu harganya dua kali. Perak dan emas tidak bisa dibeli. Logam bisa ikut dibarter antar pemain.
- **Jurusan kampung**: selain jadi bandar, kampung bisa jadi **bengkel** (membuat barang jadi) atau **benteng** (petak di sebelahnya aman dari hama dan badai). Bengkel paling banyak 1, benteng paling banyak 2. **Keraton** ada di semua ukuran, seharga 1 kayu, 2 batu, 1 domba, 1 besi, dan 1 emas, bernilai 5 poin, paling banyak 4 tiap pemain (`PALACES`; di Jalur Rempah tetap 3).
- **Kota dagang** (`jagat-dagang.ts`): 4 kota netral di petak yang tidak panen, berjauhan. Tiap kota punya harga sendiri untuk 7 barang (1-3 koin, cengkih dan pala 2-4) dan 6 barang jadi (0,7 sampai 1,3 kali harga rata-rata). Tiap terjual turun 1 (barang) atau 2 (barang jadi), pulih 1 tiap putaran, dan tiap putaran dua kota bisa bertukar selera untuk satu barang.
- **Karavan**: satu tiap pemain, muat 4 (6 mulai babak 2), cuma lewat jalur dan jembatan sendiri dari bangunan terdekat, jalan sendiri 3 ruas tiap awal putaran, tambah 1 koin tiap 3 ruas. Uangnya bisa dibelanjakan sampai 3 hasil kota (mulai 1 koin). Perompak mencuri 1 muatan (lihat di atas). Kalau jalurnya putus, cari jalan lain atau muatannya pulang.
- **Barang jadi**: Perkakas (2 kayu, 1 besi), Gong (1 kayu, 2 perunggu), Cincin Perak (1 cengkih, 2 perak), Kalung Emas (1 pala, 2 emas), Kain (2 domba, 1 garam), Arca (2 batu, 1 padi). Kain dan Arca tidak butuh logam dan laku sekitar 9 koin, supaya yang jauh dari tambang tetap bisa memakai bengkel (disetujui Mat; angkanya dari Claude). Ronde lama dilengkapi lewat `restock` di `jagat.ts`. **Bengkel** punya 3 level (`SMITHY`): level 1 satu barang biasa (Perkakas, Gong, Kain, atau Arca), level 2 (1 kayu, 1 batu, 1 besi, 1 perunggu) tambah satu perhiasan, level 3 (1 kayu, 1 batu, 1 besi, 2 perak) membuat 2 barang tiap giliran dan jadi **ternama**. Nilainya sama dengan levelnya: 1, 2, 3 poin. Yang pertama dibuat di tiap jenis jadi keahliannya selamanya. Biaya membangun dan naik levelnya tidak ikut inflasi. Di ronde lama yang punya dua bengkel, `merge()` menggabungnya jadi satu dan yang lain kembali jadi kampung biasa tanpa mengurangi poin. Dijual lewat karavan atau dibarter, tidak bisa dijual di tempat.
- **Bazaar** tiap 4 putaran di satu kota yang diumumkan sebelumnya: karavan yang sampai di putaran itu dapat dua kali lipat untuk perhiasan, satu setengah kali untuk barang jadi lain. **Pesanan kota**: tiga terbuka, satu selalu cuma minta 1 barang jadi dan sisanya 2 (separuhnya kembar). Hadiahnya 2 poin dan 8 koin, paling banyak 3 kali tiap pemain.
- **Laut** (Besar dan Kerajaan) membawa arus yang dulu ada di Jalur Rempah, selain kolam ikan dan harta hanyut.
- **Perlindungan angka 7**: yang hilang 100% tanpa perlindungan, 85% dengan bandar, 70% dengan benteng, 50% dengan brankas (2 besi + 1 perak, sekali, butuh benteng). Cuma yang terbaik yang dipakai. Persennya mengurangi barang yang hilang dari separuh yang terancam (pegang 16: hilang 8, 7, 6, atau 4).
- **Harga pasar**, cuma di mode beta (`jagat-pasar.ts`, ide Mat; dulu bernama Rempah Learning). Mode beta adalah Jagat Rempah dengan mode berakhiran `-learning` (`LEARNING`), tempat menguji model harga. Dinyalakan dari saklar di lobby, bawaannya mati. Aturannya: harga kampung, bandar, keraton, dan benteng mengikuti keadaan meja, dihitung ulang tiap 5 putaran bareng ganti musim (`MARKET`, `reprice` di `jagat.ts`).
  - **Barang**: perkiraan panen semua pemain (peluang dadu, bangunan, musim) dibanding rata-rata semua barang. Yang langka diminta sampai 1 lebih sedikit, yang melimpah sampai 2 lebih banyak, paling sedikit tetap 1. Harganya sama untuk semua. Panen satu pemain untuk satu barang dihitung paling banyak 1,5 kali jatah ratanya (`MARKET.heap`, `supplyOf`), jadi barang yang menumpuk di satu pemain tidak dianggap melimpah. Harga koin tetap menurut jumlah seluruhnya.
  - **Tambahan umum**: `4,5 x sempit x K^1,9` bahan, dengan sempit = 130 / titik darat per pemain (0,8 sampai 1,6; `tightOf`), jatuh ke bahan resep yang paling melimpah. K = kemajuan ronde 0 sampai 1 dari 4 ciri meja (skor tertinggi, putaran, selisih skor, bandar per pemain) dan 3 ciri map (titik darat dan petak barang per pemain, timpangnya jumlah petak antar barang) lewat 4 fase k-means yang digabung secara fuzzy (`progressOf`). Bobotnya dilatih dari ronde bot, R2 0,966; skrip latihannya di Project Files, `jagat-upgrade/rempah-learning/`.
  - **Kaya dan miskin** (`FAIR`): panen 20% di atas rata-rata bayar 1 bahan lebih, lalu 1 lagi tiap 10%, paling banyak 6. Di bawah rata-rata sebaliknya, dan tiga perempat kekurangan panennya diganti tiap putaran dengan barang yang paling jarang dia punya.
  - **Cegah akal-akalan** (`HELP`, `helpOf`, `aided`, `spares`): potongan harga, bantuan barang, dan bagian Festival dikalikan `(1,1 - poin / rata-rata poin meja) / 0,2`, dibatasi 0 sampai 1. Penuh di 90% rata-rata, habis di 110%. Alasannya: bot yang sengaja membangun di tempat berpanen kecil dulu menang 14 dari 36 ronde berempat (wajarnya 9), dengan aturan ini 1 dari 36. Batas 80% dan 100% juga dicoba, tapi yang memimpin di awal jadi lebih sering menang. Selama dibantu, barter tiap putaran cuma boleh rugi senilai 1 barang, supaya bantuannya tidak dititipkan. Menunda bangunan sebelum harga dihitung dan menghindari Sedekah Bumi sudah diuji dan tidak untung.
  - **Sedekah Bumi** (`BARN`, `gather`): tiap ganti musim, yang panennya 20% atau lebih di atas rata-rata menyerahkan 0 sampai 60% dari kelebihan panen 5 putarannya (dihitung dari 1,1 kali rata-rata) ke **Lumbung**, paling banyak separuh tangan, dari barang terbanyaknya. Tarifnya menurut ramalan selisih skor akhir (`gapOf`, `titheOf`): 0 di 20%, penuh di 45%.
  - **Festival** tiap 10 putaran membagi seluruh isi Lumbung menurut kekurangan panen di bawah 0,9 kali rata-rata, dikali bagian menurut poin di atas. Kalau tidak ada yang kekurangan, isinya disimpan.
  - **Patokan** Mat: skor akhir sekitar 100:90:85:80, terakhir 68-70 masih boleh. Di ronde bot, enam map: berempat 100:91:83:74, berenam 100:90:83:78:72:62.
  - **Grafik** (`market.log`, `JagatPasar.tsx`): satu catatan tiap ganti musim, dibuka dari tombol Pasar dan di halaman hasil. Ronde uji dari sebelum ada Lumbung tetap jalan tanpa Sedekah Bumi (`barn` kosong).
  - **Koin dan tukaran**: harga beli `3 x panen^-0,6` koin, 2 sampai 6. Tukaran = tukaran dasar (4, atau 3 dan 2 di pelabuhan) x harga yang diminta / harga yang dilepas, 2 sampai 6. Logam tidak ikut. Waktu barter nilainya cuma ditampilkan sebagai patokan.
  - **Upeti** cuma ditagih dari lawan yang panennya lebih banyak (`tributary`).
  - Jagat Rempah biasa (`market` kosong) memakai Inflasi dan Penyeimbang harga di bawah.
- **Inflasi** (`risesFor` di `jagat-data.ts`): kampung, bandar, keraton, dan benteng minta barang tambahan menurut putaran, dan jadwalnya dihitung dari target poin. Tambahan ke-k mulai di putaran `target / 2 x (k / 8)^(1 / 1,9)`, dibulatkan ke atas, sampai +8 di putaran setengah target (`RISE`). Target 100: 17, 25, 30, 35, 40, 43, 47, 50. Target 120: 21, 29, 36, 42, 47, 52, 56, 60. Target 150: 26, 37, 45, 53, 59, 65, 70, 75. Alasannya: panen tiap pemain naik dari 3 barang tiap putaran di awal jadi 30 lebih setelah putaran 50, jadi jadwal lama yang tetap (`OLD_RISES`: 10, 17, 25, 33, 41, sampai +5) paling berat di putaran 10-30 dan hampir tidak terasa sesudahnya. Jadwalnya disimpan di ronde (`rises`); ronde yang mulai sebelum rumus ini tetap memakai jadwal lama. Tambahannya barang atau logam apa saja, dipilih pemain (`levy`) atau diusulkan `autoLevy`. Bengkel, jalur, jembatan, galian, brankas, dan bahan barang jadi tidak. Ronde yang mulai sebelum ada inflasi tetap memakai harga lama (`inflates`).
- **Asal poin**: `earned(p)` di `rempah.ts` dan `jagat.ts` mengembalikan daftar sumber poin, dan `open(p)` menjumlahkannya, jadi sumber poin baru cukup ditambah di situ. Layarnya dibuka dengan menekan kotak pemain. Pusaka lawan tidak ikut sampai ronde selesai.
- **Penyeimbang harga** (`EVEN`, `evenOut`): tiap 2 bangunan di atas rata-rata meja tambahannya naik 1, tiap 2 di bawahnya turun 1, paling banyak 3 dan tidak pernah di bawah harga pokok. Bandar dan keraton dihitung satu bangunan. Kartu kabar tidak ikut. Ronde lama tidak memakainya (`evens`).
- **Babak akhir** (`LATE`): Gempa dan Pancaroba baru bisa terjadi setelah ada yang mencapai 60% target, dan itu diumumkan. Yang pertama selalu Gempa. Biasanya cuma sekitar sekali tiap ronde.
- **Gempa**, di layar **Geram Raksasa Bumi** (`jagat-alam.ts`): diumumkan satu putaran sebelumnya dengan retakan di satu wilayah kecil (satu petak dan sekelilingnya), lalu paling banyak 2 pasang petak di situ bertukar angka 3 putaran dan kembali. Tiap pasang ada bangunannya, selisihnya paling sedikit 2 titik, dan yang rugi di peristiwa sebelumnya tidak dirugikan lagi.
- **Pancaroba**, di layar **Tarian Empat Angin**: angka di seluruh peta teracak 3 putaran, misalnya semua petak 12 jadi 5. Tidak pernah bersamaan atau dua kali berturut-turut, jeda antar peristiwa 5-6 putaran. Tambang tidak ikut, dan tambang baru menunggu sampai angkanya kembali. Bot menimbang tempat membangun dari angka aslinya (`lasting`).
- **Kartu Pusaka** paling banyak dihitung 2 tiap pemain (`HEIRLOOMS`).
- **Layar desktop** jadi tampilan utama: panel kanan bawah berisi barang, lalu satu ikon tiap bangunan (`JagatBangun.tsx`), lalu Dagang. Bangunan yang disorot menyalakan bahannya di deretan barang: hijau cukup, merah kurang. Ikon yang belum bisa dipakai tetap ada, redup, dengan jumlah barang yang kurang. Lembar tukar, barter, buang, dan karavan memakai rak dan baki (`RempahRak.tsx`): ketuk barang untuk menaruh, ketuk di baki untuk mengembalikan. Kartu tiap kota menghitung hasil muatan yang sedang disusun.
- **Kartu gelar** (`RempahGelar.tsx`, juga di Jalur Rempah): jalur terpanjang (didapat, direbut, lepas), Laksamana, keraton, bengkel ternama, Perintis, dan pesanan kota diumumkan dengan gambar, penjelasan, dan poinnya. Poin memetakan kabut cuma diumumkan ke yang dapat.
- **Layar HP**: tombol aksi dibagi dua bagian, Bangun dan Dagang. Bagian yang ditekan lagi ditutup supaya petanya lebih luas, dan titik berarti ada yang bisa dilakukan di sana. Tombol kampung, bandar, keraton, galian, bengkel, dan benteng selalu ada, dan mengetuk yang belum bisa dipakai menunjukkan alasannya (`why`) dan menyalakan bahannya.
- **Tiga babak** (`ACTS` di `jagat-alam.ts`): mulai waktu pemimpinnya mencapai 0%, 30%, dan 60% target. Babak 2 membuka muatan karavan 6 dan badai, babak 3 membuka Gempa dan Pancaroba. Babak yang sudah dibuka tidak kembali walau poinnya turun.
- **Babak 3 mode beta** (`jagat-babak3.ts`): pulau baru naik dari laut lepas (`raiseIsles`, tidak menyentuh daratan lama, kolam, harta, arus, atau kapal) dan tiap pemain dapat 2 misi rahasia (`SECRETS`). Misinya cuma dikirim ke layar pemiliknya.
- **Istirahat**: tiap babak baru, setelah giliran yang memulai putaran itu, semua pemain melihat papan skor (fase `rest`). Tidak ada batas waktu (`rests` di kontrak `Game`): lanjut kalau semua orang menekan Aku siap, atau host menekan lanjut untuk semua (pesan `wake`). Yang keluar waktu istirahat tetap memegang kursinya, dan mejanya disimpan 7 hari; kalau host melanjutkan tanpa dia, kursinya dimainkan bot sampai dia kembali.
- **Kabar besar** (`tell` di `jagat.ts`): inflasi (satu putaran sebelumnya dan waktu naik), bazaar, tambang baru atau habis, babak, dan peristiwa alam muncul di tengah papan dengan bentuk masing-masing (`JagatBabak.tsx`), cuma memudar, tidak bergerak. 20 terakhir bisa dibaca lagi lewat tombol Kabar.
- **Cuaca** (`heavens` di `jagat.ts`): mulai putaran 3, jeda 3-5 putaran, lamanya 2 putaran (langit cerah 1), tidak pernah bersamaan dengan Gempa atau Pancaroba. Layarnya cuma berubah warna, tanpa hujan jatuh atau kilat.
  - **Anugerah Dewi Hujan**: petak yang ditandai panen dua kali lipat dari dadu. Petaknya diundi murni dari seluruh peta (`blessed`), 20% dari semua petak barang yang terbuka dan semua petak berkabut (`BLESS`), termasuk yang belum dihuni, supaya yang unggul tidak diutamakan (permintaan Mat). Petak berkabut ikut diundi apa pun isinya, laut juga, jadi tandanya tidak membocorkan daratan. Ditunjukkan satu putaran sebelumnya. Badai tetap dibagi rata menurut panen tiap pemain (`BLIGHT`). Tambang, kartu, dan ikan tidak ikut.
  - **Mata Dewa Langit** (ide Mat): kabutnya menipis 1 putaran untuk semua orang, supaya bisa menyusun strategi. Bentuk daratan dan jenis petak di baliknya terlihat samar; angka, harta, dan isi tambang tetap rahasia, dan petaknya belum terbuka. Isinya baru dikirim ke layar waktu berlaku (`peek`). Menggantikan hujan dengan peluang `CLEAR_ODDS` (45%), tidak pernah dua kali berturut-turut, dan berhenti datang kalau kabutnya tinggal kurang dari `CLEAR_MIN` (12) petak.
  - **Murka Raja Samudra**: mulai babak 2, diumumkan satu putaran sebelumnya. Paling banyak 2 jembatan tiap pemain di wilayah gelap (dua petak ke segala arah) ditandai dan hancur kalau belum berbesi waktu badainya tiba (`WRECKS`), tanpa pengganti. Petak yang ditandai tidak panen, kira-kira 30% panen tiap pemain (`BLIGHT`); tambang dan petak di sebelah benteng aman. Tidak pernah dua kali berturut-turut, dan tidak datang menjelang kenaikan harga. Menggantikan badai keliling (`topan`).
- **Jembatan** (jalur laut) bisa diperkuat 1 besi supaya tahan Murka Raja Samudra. Yang terancam dilingkari merah sejak badainya diumumkan.

## Werewolf

- 6-12 pemain. Serigala: 1 (6-7 orang), 2 (8-10), 3 (11-12). Selalu ada 1 Penerawang dan 1 Penjaga. Susunan **Rame** menambah Pemburu, dan Dukun mulai 7 orang.
- Malam: semua orang memilih bersamaan, warga juga (cuma tebakan, masuk rekap), supaya yang sibuk dengan HP tidak ketahuan perannya. Suara serigala terbanyak yang berlaku; kalau seri, pilihan orang mengalahkan pilihan bot.
- Penjaga tidak boleh menjaga orang yang sama dua malam berturut-turut. Santet Dukun menembus penjagaan dan cuma sekali. Pemburu yang gugur boleh membawa satu orang.
- Siang 1, 2 (bawaan), atau 4 menit, dipercepat kalau semua orang yang hidup menekan "Langsung memilih". Suara terbanyak diusir; imbang atau kebanyakan lewat berarti tidak ada. Peran yang gugur dibuka.
- Warga menang kalau serigala habis, serigala menang kalau jumlahnya sama dengan sisa warga. Yang sudah gugur ikut menang bersama pihaknya. Di simulasi antar bot, warga menang 52-69%.
- Peran orang lain tidak pernah dikirim ke client sebelum dia gugur, termasuk ke pemain yang sudah gugur. Obrolan serigala dan obrolan arwah juga disaring di server.
- Bot tidak membaca obrolan. Mereka memakai tombol "Curigai", pengakuan penerawang, dan catatan pemungutan suara.

## Tebak Gambar

- 3-8 pemain, 1-3 putaran (bawaan 2), 60, 80 (bawaan), atau 120 detik per gambar. Penggambar memilih satu dari tiga kata dalam 15 detik.
- Menebak benar 40-100 poin tergantung sisa waktu, yang pertama +20. Penggambar dapat rata-rata poin semua penebak. Sepertiga huruf dibuka bertahap di separuh dan seperempat waktu terakhir.
- **Tantangan acak** (opsional, ubin di lobby): Satu warna, Irit tinta, Sekali tarik. Tiap gambar mengundi satu dari yang menyala. Batasnya ada di `allow()` di `gambar-data.ts`, dipakai server dan layar penggambar; isi tinta `INK_MAX`, dihitung dari goresan yang masih terlihat, jadi membatalkan goresan mengembalikan tintanya.
- Kanvas kosong selama 25 detik, atau penggambarnya terputus sebelum mulai: gilirannya dilewati.
- Goresan dikirim lewat pesan `live` tiap 80 ms (`quick()` dan `packets()` di kontrak Game), bukan lewat isi meja. Yang baru masuk meminta isi lengkapnya. Kata rahasia hanya ada di `view()` penggambar dan yang sudah menebak benar.
- Bot menggambar 44 benda dari `doodles.ts`, dan menebak dari jumlah huruf serta huruf yang terbuka; bot tidak melihat gambarnya. Kena tantangan, gambarnya disesuaikan (`bend()`) dan dipilih dari yang tetap jelas (`repertoire()`). Kata baru: tambah di `WORDS`.

## Mahjong

Panduan lengkap untuk pemain ada di dalam game (`client/src/Guide.tsx`), dibuka dari lobby atau tombol **Panduan** di meja.

- 136 ubin tanpa bunga. Menang dengan 4 set + 1 pasang, atau 7 pasang. Tidak ada syarat fan minimum.
- RON (menang dari buangan) mengalahkan PON/KAN, dan PON/KAN mengalahkan CHI. CHI hanya dari pemain sebelum kamu. TSUMO = menang dari ubin yang diambil sendiri.
- RIICHI: tangan tertutup dan tinggal menunggu satu ubin. Buangannya direbahkan, tangan terkunci, ubin berikutnya dibuang otomatis, dan menang dapat 1 fan tambahan. Minimal sisa 4 ubin.
- Tidak ada dora dan furiten.
- Satu ronde = satu tangan. Fan hanya dihitung untuk dipamerkan, bukan poin berjalan.

## Gaple

- Domino 28 batu, 7 per orang, tidak ada ambil batu. Balak tertinggi jalan duluan.
- Yang tidak punya batu cocok otomatis lewat. Kalau buntu, titik paling sedikit menang.

## QiuQiu

- 2 sampai 6 orang, domino 28 batu, 10 tangan. Semua menaruh pasang awal (20, dua kali lipat tiap 4 tangan), dapat 3 batu, bertaruh, dapat batu keempat, bertaruh lagi, lalu buka.
- Empat batu dibagi jadi dua pasang, nilai pasang = angka belakang jumlah titiknya. Susunan terbaik dipilih server. Pasang tinggi dibandingkan dulu, lalu pasang rendah, lalu batu tertinggi, jadi tidak pernah seri.
- Tangan spesial, dari yang terkuat: Empat Balak, Murni Besar (total titik 39 ke atas), Murni Kecil (total 9 ke bawah). QiuQiu (9 dan 9) tangan biasa tertinggi.

## Ceme

- 2 sampai 6 orang, 2 batu per orang melawan bandar. Bandar bergantian, tiap orang sama banyak (minimal 2 kali).
- Nilai = angka belakang jumlah titik. Dua balak mengalahkan semua angka. Seri dimenangkan bandar. Bayaran 1 banding 1.
- Taruhan dibatasi chip bandar dibagi jumlah pemasang, supaya bandar pasti sanggup bayar. Bandar yang tidak sanggup dilewati.

## Remi

- 7 kartu. Ambil dari tumpukan atau pungut buangan teratas, lalu buang satu. Tanpa joker.
- Tutup kalau semua 7 kartu masuk seri (minimal 3, satu lambang) atau kembar 3-4. Tumpukan habis: sisa paling kecil menang.
- As bisa di bawah (A-2-3) atau di atas (Q-K-A).

## Poker

- Texas Hold'em no-limit, modal 1000 chip, 12 tangan. Blind 10/20, naik dua kali lipat tiap 4 tangan. Side pot dihitung.

## Ludo

- Satu pion sudah di luar sejak awal. Angka 6, makan, atau sampai rumah = jalan lagi. Tiga kali 6 berturut-turut hangus.
- Petak bintang dan petak keluar aman. Masuk rumah harus pas.

## Congklak

- 7 biji per lubang, searah jarum jam. Berhenti di lubang berisi: ambil dan lanjut. Di lumbung sendiri: jalan lagi. Di lubang kosong sendiri: nembak seberang.
- Langkah pembuka tidak dapat giliran tambahan, dan maksimal 2 tambahan per giliran. Tanpa batas ini, simulasi menunjukkan yang jalan duluan selalu menang.

## XOX

- **Normal**: papan 3x3 klasik. Papan penuh diulang tanpa poin. Duluan 3 poin; setelah 9 papan, poin terbanyak menang.
- **Tanda hilang**: papan 3x3, tiap pemain cuma punya 3 tanda, yang ke-4 menghapus yang paling lama. Duluan 3 poin.
- **Unlimited 5 row**: papan tumbuh terus, 5 berjajar menang.

## Ular Tangga

- Papan 100 petak. Tiap ronde dapat 4-9 tangga dan 4-9 ular dengan letak dan arah acak. Papan yang terlalu cepat atau terlalu lama dibuang.
- Dadu 6 lempar lagi, paling banyak tiga lemparan berturut-turut. Harus pas di 100; kelebihan memantul mundur.
- **Kartu iseng** (opsional, dinyalakan host di lobby): tiap pemain mulai dengan 3 kartu acak dan boleh memainkan satu sebelum tiap lemparan. Berhenti di petak kado memberi satu kartu baru, paling banyak 4 di tangan. Isi tangan orang lain tidak dikirim ke client. Waktu tiap giliran jadi 30 detik.
  - Tukar Posisi, Dorong (lawan mundur 6 petak, ular dan tangga di sana tetap berlaku), Nina Bobo (lawan melewatkan satu giliran), Pasang Ular (turun 10 petak, menggigit siapa pun sekali, paling banyak 6 di papan), Kebal Ular (sekali), Dadu Akal (pilih angkanya), Dobel (maju dua kali lipat).
  - Aturannya di `server/src/ular-kartu.ts`, tampilannya di `client/src/ularkartu.tsx`. Bot punya tingkat hanya di mode ini, dan bedanya tipis karena dadunya tetap menentukan.

## Cangkulan

- 7 kartu per orang, satu kartu dibuka dari tumpukan. Semua wajib mengikuti lambangnya. As tertinggi, 2 terendah.
- Tidak punya lambangnya: cangkul, yaitu ambil dari tumpukan sampai dapat, lalu mainkan kartunya.
- Tumpukan habis: yang tidak punya harus mengangkut semua kartu di meja, dan pemain berikutnya bebas membuka.
- Kartu tertinggi memimpin putaran berikutnya dengan kartu bebas. Yang kartunya habis duluan menang. Setelah tumpukan habis, ronde dibatasi 24 putaran; yang kartunya paling sedikit menang.

## Truf

- 4 pemain, yang duduk berhadapan satu tim. Host menukar pasangan lewat pesan `pairs` (memutar tiga kursi selain host). 4 (bawaan), 8, atau 13 ronde; kalau seri ditambah satu ronde.
- Semua menebak bersamaan dengan satu kartu: angkanya jumlah trik (As 1; J, Q, K nol), lambangnya usul truf. Kartunya kembali ke tangan. Tebakan teman setim dijumlahkan.
- Penebak tertinggi menentukan truf dan membuka trik pertama. Seri: sekop, hati, keriting, wajik. Jumlah tebakan tidak boleh 13: penebak tertinggi menaikkan atau menurunkan tebakannya satu, jadi kedua tim tidak bisa sama-sama pas.
- Wajib mengikuti lambang. Truf baru boleh membuka trik setelah pernah keluar. Truf dimainkan terbuka.
- Pas: 10 + tebakan tim. Meleset: minus selisihnya. Tangan yang isinya cuma angka atau cuma gambar dan As dikocok ulang.
- Bot membagi kartu yang belum terlihat secara acak berkali-kali (6 di tingkat Sedang, 60 di Sulit) lalu memilih langkah yang rata-ratanya terbaik. Dia hanya memakai yang memang terlihat olehnya. Di simulasi, pasangan Sulit menang 67% lawan pasangan Sedang.

## Empat Satu

- 2-4 pemain, 4 kartu. As 11; K, Q, J, 10 bernilai 10. Satu lambang dijumlahkan, lambang lain dikurangkan.
- Ambil dari tumpukan atau buangan terakhir pemain sebelumnya, lalu buang satu. Yang diambil dari buangan tidak boleh langsung dibuang.
- Menutup hanya di awal giliran, dengan empat kartu selambang. Dapat 41 pas langsung mengakhiri ronde. Tumpukan habis: ambil buangan terakhir atau buka kartu.
- Nilai tertinggi menang, bukan yang menutup. Nilai sama: kartu terkecil yang lebih besar, lalu lambangnya.
- 1, 5 (bawaan), atau 10 ronde. Nilai tangan dijumlahkan, termasuk yang minus. Di simulasi bot satu ronde sekitar 5 putaran.

## Kartu Bom

Game orisinal bertema shift malam di gudang paket; nama kartu, teks, dan gambarnya bikinan sendiri.

- 2-6 pemain. Tiap orang mulai dengan 1 Gunting Kabel dan 5 kartu acak. Isi kartu ada di `BOM_CARDS`, tebal tumpukan dan jumlah bom di `pileOf()` (`server/src/bom-cards.ts`).
- Di giliranmu: mainkan kartu sebanyak yang kamu mau, lalu buka satu paket. Bom tanpa gunting berarti keluar. Dengan gunting, bomnya diselipkan lagi ke urutan pilihanmu, dan yang lain tidak tahu letaknya.
- Bom di tumpukan selalu paling sedikit sejumlah pemain dikurangi satu, jadi ronde pasti selesai. **Kilat**: tumpukan lebih tipis dan bom tambah satu. Di simulasi bot berempat sekitar 18 paket dibuka, Normal sekitar 34.
- Oper Shift menumpuk: yang kena 2 giliran lalu mengoper lagi membuat pemain berikutnya kena 4.
- Barang nyasar: 2 kembar mencuri kartu acak, 3 kembar meminta kartu yang disebut.
- Kartu aksi lain: Tunjuk Hidung (pilih korban 2 giliran), Putar Balik (arah berbalik), Rapikan Rak (susun 3 paket teratas, fase `sort`), Tukar Loker (tukar seluruh tangan).
- Kejadian acak (`BOM_EVENTS`): pertama setelah pemain + 1 paket dibuka, lalu tiap pemain tersisa + 2 paket. Gempa, bom susulan, THR, razia, mati lampu, Retur ditutup, arah mundur. Mode berakhiran `-polos` tanpa kejadian.
- Tiap kartu menunggu 3,4 detik sebelum jalan supaya bisa diretur. Jedanya sengaja sama walau tidak ada yang memegang Retur, supaya itu tidak ketahuan.
- Urutan tumpukan tidak pernah dikirim ke client. Hasil Sinar X dan letak bom yang kamu selipkan sendiri hanya dikirim ke kamu (`known`), dan bot memakai catatan yang sama, bukan mengintip.

## Juragan Permata

Game orisinal bertema toko perhiasan; nama, angka, kartu, dan gambarnya bikinan sendiri. Tidak perlu ngobrol. Panduan untuk pemain ada di dalam game.

- 2-4 pemain. Sampai 36 poin (singkat: 20), putarannya diselesaikan, lalu poin terbanyak menang. Kalau sama: kartunya paling sedikit, lalu sisa permatanya paling banyak, lalu yang jalan lebih belakang.
- Satu giliran satu langkah: ambil isi satu nampan (ada pemain + 1 nampan), atau beli satu kartu.
- Nampan yang diambil diisi 2 butir acak. Tiap giliran berakhir, nampan yang paling lama ditinggal dapat 1 butir, sampai 5.
- Perajin memotong harga satu jenis permata 1 butir. Perhiasan bernilai poin. Kurang 1 butir boleh diganti 2 butir apa saja.
- Kartu paling kanan di tiap baris 1 butir lebih murah, naik 1 tiap putaran belum laku, sampai 3.
- Empat keahlian: Pendulang, Penawar, Peti Jati, Penukar. Kotak muat 9 butir.
- Tiga pesanan terbuka (yang pertama 4 poin, menyusul 2) dan satu pesanan rahasia tiap pemain (4 poin). Pesanan rahasia lawan tidak dikirim ke browser sebelum terpenuhi.
- Yang jalan ketiga dan keempat mulai dengan 3 butir, yang lain 2. Di simulasi bot satu permainan sekitar 18 putaran (singkat: 11-12).

## Nasi Padang

Game orisinal: ambil satu hidangan, sisanya digeser ke sebelah. Semua memilih bersamaan, jadi hampir tidak ada yang menunggu, dan tidak perlu ngobrol.

- 2-6 pemain, 3 babak (singkat: 2). Baki berisi 7-9 hidangan menurut jumlah pemain, dan arahnya berbalik tiap babak. 35 detik per pilihan; habis waktu dipilihkan.
- Lauk butuh nasi: satu nasi untuk dua lauk, dan semua mulai dengan satu nasi. Lauk tanpa nasi cuma 1 poin.
- Dendeng 7, Rendang 5, Ayam Pop 4, Kepala Kakap 9 (3 kalau orang lain juga punya). Sambal +1 per lauk bernasi, kerupuk +1 per macam lauk bernasi, es teh 1. Sayur berbeda 1/4/9, perkedel 1/4/9.
- Kuat sampai 3 cabai; tiap lebihnya −2. Es teh menghapus 2 cabai.
- **Tambuah:** sekali per permainan, ambil dua sekaligus. Seri dimenangkan yang cabainya paling sedikit.
- Angka kartu ada di `server/src/padang-cards.ts`. Isi baki yang belum pernah lewat dan pilihan yang belum dibuka tidak dikirim ke siapa pun; bot Sulit menebaknya, bukan mengintip.

## Billiard

Host memilih 8-Ball (bawaan) atau 9-Ball, jumlah babak, dan boleh menyalakan bola kacau. Pilihannya di `server/src/pool-modes.ts`.

### 8-Ball

- Bola pertama yang masuk setelah break menentukan kelompok: polos (1-7) atau belang (9-15). Habiskan kelompokmu, lalu masukkan bola 8.
- Masuk bola sendiri: lanjut. Tidak masuk: giliran lawan. 40 detik per giliran.
- Pelanggaran: bola putih masuk, tidak kena bola, atau salah bola duluan. Kehabisan waktu juga dihitung. Lawan boleh menaruh bola putih di mana saja.
- Bola 8 masuk terlalu cepat atau sambil pelanggaran = kalah. Kalau masuk saat break, bola 8 ditaruh lagi.
- Spin: ketuk bola putih di atas tarikan tenaga lalu geser titik merahnya. Atas = bola putih ikut maju, bawah = ditarik mundur, samping = belok waktu kena bantalan. Kembali ke tengah tiap giliran. Bot selalu menyodok di tengah.
- Aturan "harus kena bantalan" dan "sebut lubang" sengaja tidak dipakai.

### 9-Ball

- Bola 1 sampai 9. Bola putih harus kena angka terkecil di meja duluan; setelah itu bola mana pun yang masuk sah, dan pemainnya lanjut.
- Bola 9 masuk dengan sah langsung menang, termasuk waktu break. Kalau sambil pelanggaran, bola 9 ditaruh lagi. Pelanggaran lainnya sama dengan 8-Ball.

### Bola kacau

- Tiap babak beberapa bola diacak punya efek, ditandai lencana: enam di 8-Ball (tiga tiap kelompok), empat di 9-Ball. Bola 8 dan 9 selalu biasa.
- Bom meledak kalau tersenggol cukup keras (sekali, aman selama break), Besi tiga kali lebih berat, Es meluncur lebih lama, Karet memantul tanpa kehilangan tenaga, Hantu pindah ke tempat acak setiap habis sodokan, Emas memberi bola bebas ke yang memasukkannya dengan sah.
- Efek geraknya dihitung di `simulate()` (`table8.ts`), jadi server dan semua browser melihat gerakan yang sama.

## Catur

- Aturan lengkap: rokade, en passant, promosi pilihan sendiri. Putih ditentukan lempar koin.
- Tingkat bot ada empat (Pemula, Mudah, Sedang, Sulit). Host juga memilih waktu tiap langkah (20 detik, 1 menit, 3 menit). Waktu habis: langkahnya dipilihkan.
- Seri: pat, posisi yang sama tiga kali, 50 langkah tanpa makan atau pion jalan, buah tidak cukup, atau sepakat. Tawaran seri berikutnya menunggu 5 langkah; bot setuju kalau posisinya tidak lebih baik.

## Perang Kapal

- Laut 10x10, armada 5, 4, 3, 3, 2. Kapal boleh bersebelahan. Menyusun paling lama 90 detik, lalu yang belum siap memakai susunan terakhirnya.
- Mode: **Beruntun** (kena = tembak lagi), **Klasik** (bergantian), **Salvo** (tembakan sebanyak kapal yang tersisa).
- Senjata khusus (opsional, ubin di lobby, bisa dipilih satu-satu), masing-masing sekali pakai: **Radar** mengintip 3x3 petak dan tidak menghabiskan giliran, **Bom area** menghantam 3x3 petak, **Torpedo** menyapu satu baris. Bom dan torpedo selalu mengakhiri giliran, juga di mode Beruntun. Mode mejanya jadi seperti `klasik-rbt`. Hasil radar hanya dikirim ke pemakainya.
- Letak kapal lawan baru dikirim ke browser setelah kapalnya tenggelam atau permainan selesai.

## Bangun Kampung

Game menyambung ubin; tema, isi ubin, angka, dan gambarnya bikinan sendiri. 2-5 pemain, bisa lawan bot.

- Tiap giliran: taruh satu ubin yang tepinya cocok, dan boleh menugaskan satu dari 7 warga ke wilayah di ubin itu yang belum dijaga. Keduanya dikirim dalam satu pesan.
- Kampung 2 poin tiap ubin dan sumur, jalan 1 tiap ubin ditambah 2 tiap warung, balai desa 9 kalau sekelilingnya penuh, beringin langsung 1 tiap ubin tetangga. Penjaga terbanyak dapat semuanya; kalau sama banyak semuanya dapat penuh.
- Di akhir, kampung yang belum jadi dihitung 1 tiap ubin, jalan tanpa bonus warung, dan petani 3 tiap kampung jadi yang menempel ke sawahnya.
- Mode **Normal** 64 ubin, **Kilat** 36 ubin acak tanpa petani. Ubin yang tidak muat di mana pun dibuang.
- Bot Sulit menghitung ubin yang belum keluar, seperti yang bisa dihitung siapa pun dari peta. Di simulasi menang sekitar 33% berempat lawan tiga Sedang.

## Halma

- Papan bintang 121 lubang, 2-6 pemain, 6 atau 10 pion. Geser satu lubang atau lompat beruntun, tidak ada yang dimakan.
- Pion yang sudah di sudut tujuan tidak boleh keluar lagi. Mulai putaran 30, pion lawan yang belum pernah keluar dari sudut tujuanmu tidak menghalangi kemenangan.
- Setelah 200 putaran yang paling dekat ke tujuannya menang. Di simulasi bot selesai di putaran 23-45.

## Macanan

Permainan tradisional Jawa; gambarnya bikinan sendiri. 2 pemain, bisa lawan bot.

- Papan kotak 5x5 berdiagonal dengan dua segitiga. Semua bidak bergeser satu titik mengikuti garis.
- Macan menerkam dengan melompati deretan orang dalam satu garis lurus, ganjil (1 macan) atau genap (2 macan), dan mendarat di titik kosong sesudahnya.
- **1 macan** lawan 21 orang (9 sudah di tengah): macan menang kalau orang tinggal 13. **2 macan** lawan 8 orang: macan menang kalau orang tinggal 4. Orang menang kalau semua macan terkepung.
- 80 langkah (dua pihak) tanpa terkaman setelah semua orang turun = seri.
- Host memilih perannya, atau diundi.

## Surakarta

- Papan 6x6 titik, 12 bidak tiap pemain. Geser satu titik ke delapan arah, atau makan.
- Makan: meluncur sepanjang garis melewati paling sedikit satu lingkaran sudut, tanpa melompati bidak, lalu mendarat di lawan.
- Menang kalau bidak lawan habis. 60 langkah tanpa ada yang makan: yang bidaknya lebih banyak menang.

## Mini Soccer

- 5 pion per tim. Bergantian menyentil satu pion sendiri: tarik ke belakang, lepas. 25 detik per giliran. Tenaganya melengkung: setengah tarikan baru sekitar 19%.
- Sebelum pertandingan, kedua pemain menyusun formasi bersamaan (45 detik). Habis gol semua kembali ke susunan itu. Hanya di wilayah sendiri, lingkaran tengah kosong, paling banyak 2 pion di kotak penalti. Susunan lawan baru terlihat setelah keduanya siap.
- Host memilih **Best of** 1-9 babak dan **First to** 1-10 gol per babak. Pertandingan berhenti begitu ada yang menang mayoritas babak; babak baru mulai dari 0-0 dan yang menendang duluan bergantian. Yang kebobolan mulai dari tengah. Satu babak dibatasi 20 + 20 x target gol tendangan; setelah itu gol terbanyak menang.

## Aturan Sevens

3 sampai 6 pemain. Semua kartu dibagi. Pemegang 7 sekop membuka. Tiap giliran keluarkan satu kartu: 7 untuk membuka lambang baru, atau sambungan satu angka di bawah atau di atas baris lambang itu (A paling kecil, K paling besar). Kalau ada yang bisa keluar, wajib keluar; kalau tidak, lewat. Kartu habis duluan menang.

Di casual dan lawan bot lewat gratis. Di hardcore tiap lewat membayar 25 chip ke tengah, dan pemenang mengambil semuanya.

## Mode hardcore

Ada di Poker, Blackjack, Sevens, QiuQiu, Ceme, Samgong, dan Capsa Susun. Poin koleksi dipertaruhkan: 1 poin = 5 chip, sisa chip kembali jadi poin. Tanpa bot, tiap orang menyetujui sendiri. Sehari paling banyak kalah 400 poin dan untung 400 poin. Poin tidak bisa dibeli atau diuangkan.
