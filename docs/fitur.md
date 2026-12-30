# Fitur

Game meja multiplayer di browser: **Sikat**, **Capsa**, **Blackjack**, **Tuan Tanah** (papan properti, 6 tema), **Jalur Rempah** (dagang dan membangun antar pulau), **Jagat Rempah** (Jalur Rempah versi luas: tujuh barang dan enam barang jadi yang beda di tiap peta, sapi, kapal, tambang, bengkel, karavan, perompak sewaan, kota dagang, empat musim, armada penyerbu, misi penjelajah, permintaan pasar, dan enam peta), **Bangun Kampung** (menyambung ubin), **Mahjong**, **Gaple**, **QiuQiu**, **Ceme** (domino melawan bandar), **Remi**, **Poker**, **Ludo**, **Congklak**, **XOX**, **Ular Tangga**, **Gundu** (kelereng), **Mini Golf**, **Bowling**, **Mini Soccer**, **Billiard 8-Ball**, **Cangkulan**, **Catur**, **Perang Kapal**, **Halma**, **Pagar Labirin** (balapan sambil memasang pagar), **Balik Warna** (jepit keping lawan), **Macanan** (satu macan lawan orang-orang yang mengepung), **Surakarta** (makan lewat lingkaran sudut), **Duel Pendekar** (adu jurus dengan dek sendiri), **Kartu Bom**, **Werewolf** (moderator otomatis), **Tebak Gambar**, **Truf** (2 lawan 2), **Empat Satu**, **Nasi Padang** (pilih hidangan, geser bakinya), dan **Juragan Permata** (kumpulkan permata, buat perhiasan). Satu server Node (Colyseus) melayani WebSocket sekaligus file client (React), jadi cukup satu container dan satu domain.

- **Main satu layar** (tab Bareng teman, `/berdua`): **Hoki Meja**, **Adu Tank**, dan **Adu Cepat** yang dimainkan serentak, plus Billiard, Mini Soccer, Gundu, Catur, XOX, Congklak, Balik Warna, Pagar Labirin, Macanan, Surakarta, dan Halma yang bergantian di satu layar
- **Main sendiri** (`/sendiri`), dibuat untuk HP dan satu tangan: **2048**, **Susun Balok**, **Pecah Bata**, **Tembak Gelembung**, **Nonogram**, **Sambung Pipa**, **Tebak Kata**, **Ular**, **Solitaire**, **Sudoku**, **Penyapu Ranjau**, **Sortir Warna**, **Menara Kartu**, **Turun Gua**, **Kepak Lebah**, **Lari Kancil**, **Susun Gedung**, **Geser Ubin**, **Matikan Lampu**, **Dorong Peti**, **Cari Pasangan**, **Banjir Warna**, **Ingat Urutan**, dan **Bongkar Sandi**, dikelompokkan per jenis. Langsung main tanpa meja, progres dan rekornya disimpan di perangkat, dan tetap bisa dibuka tanpa internet setelah sekali berkunjung
- Sampai 6 pemain tergantung gamenya (Tebak Gambar 8, Werewolf 12), bisa diisi bot. Menu menampilkan jumlah pemain tiap game, dan game yang tidak muat tidak bisa dipilih. Kursi kosong Mahjong, Congklak, XOX, Mini Soccer, Billiard, Catur, dan Perang Kapal otomatis diisi bot
- Pemain pertama (bandar, dealer) ditunjuk dua dadu di awal ronde, atau lempar koin kalau cuma berdua. Capsa dan Gaple memakai aturan kartunya sendiri, Blackjack melawan bandar
- Host bisa mengeluarkan pemain kapan saja, dan mengizinkannya masuk lagi. Di tengah ronde kursinya diteruskan bot
- Halaman depan berisi kotak bergambar tiap game; menekannya langsung membuat meja dengan game itu. Host bisa ganti game di lobby dan antar ronde
- Lobby digambar sebagai meja bundar dengan pemain di sekelilingnya; kursi kosong bisa ditekan host untuk menambah bot. Link undangan memperlihatkan meja yang sama (game dan nama pemainnya) sebelum masuk, dan mengarahkan ke halaman depan kalau mejanya sudah bubar
- Sikat punya 6 paket aturan (Klasik, Rame, Flip, Reverse, Attack, Tanpa Ampun) dan 9 aturan rumah yang bisa dicentang bebas oleh host. Mainnya satu ronde, atau sampai 200 atau 500 poin
- Dua layout: landscape (laptop/tablet) dan portrait (HP)
- Tema terang dan gelap, mengikuti perangkat atau dipilih manual
- Layar pembuka tiap ronde: dadu, koin, atau kartu menunjuk siapa yang mulai, lalu daftar pemain disusun menurut urutan main. Ronde jalan setelah semua orang menekan siap, paling lama sekitar 9 detik
- Halaman hasil penuh setelah tiap ronde: peringkat, grafik jalannya ronde, rincian per pemain, dan pilihan ronde berikutnya. "Lihat meja" membuka lagi posisi terakhirnya
- Lempar dadu otomatis (opsional, di Pengaturan, per perangkat) untuk Tuan Tanah, Jalur Rempah, Ludo, dan Ular Tangga. Ada jeda 1,2 detik, dan popup yang terbuka menundanya. Game berdadu baru cukup memakai `RollButton.tsx`
- Efek suara (dibuat di browser, tanpa file audio), musik latar per game dan per tema Tuan Tanah (yang belum punya file lagu tetap hening), volume musik dan efek yang terpisah, tombol mute untuk semuanya, dan 6 stiker reaksi
- Selama duduk di meja: layar HP tidak mati, HP bergetar dan judul tab berubah saat giliranmu (`awake.ts`), dan tombol kembali bertanya dulu sebelum keluar (`onBack` di `net.ts`)
- Kode meja di bar atas bisa ditekan kapan saja untuk mengajak teman lewat link atau kode QR (`Share.tsx`). Yang datang di tengah ronde atau saat meja penuh bisa antre, lalu duduk otomatis. Di halaman hasil, yang bukan host bisa menekan "Siap lagi"
- Refresh, koneksi putus, atau tab ditutup: buka lagi link meja dari browser yang sama untuk kembali ke kursi dan kartu yang sama. Membuka halaman depan juga menawarkan "Kembali ke meja". Kalau semua orang hilang, ronde dijeda dan mejanya ditunggu sekitar 10 menit

## Quest tutorial (`/belajar`)

Untuk game yang aturannya banyak; game lain cukup panduan interaktifnya. Ada 37 quest yang dimainkan di papan asli melawan bot, dituntun satu langkah demi satu langkah: Jalur Rempah (dasar), Jagat Rempah (dan enam petanya), Mahjong, Sikat, Truf, Catur, dan Tuan Tanah. Tombolnya di halaman depan terlihat oleh tamu juga, tapi quest-nya baru bisa dimainkan sesudah masuk akun, tempat progresnya disimpan.

## Mode beta Jagat Rempah

Saklar **Mode beta** di lobby Jagat Rempah, bawaannya mati, cuma host yang bisa mengubahnya, dan berlaku mulai ronde berikutnya. Kalau nyala, mejanya memakai harga dari model (dulu bernama Rempah Learning), untuk mengujinya dengan pemain sungguhan. Kalau mati, aturannya persis Jagat Rempah biasa. Alamat `/rempah-learning` tetap ada: mejanya langsung dibuat dengan saklar menyala. Panduan di lobby ikut saklarnya; latihan dan quest memakai aturan biasa. Isinya juga Sedekah Bumi, Lumbung, Festival, dan grafik harga tiap 5 putaran. Aturannya di `aturan.md`, bagian Harga pasar.

## Latihan Jagat Rempah (`/latihan`)

Main Jagat Rempah sendirian, tanpa bot, akun, atau batas waktu. Sakelar **Cheat** di dalamnya membuka alat coba-coba: tambah barang, pilih hasil dadu, munculkan cuaca dan kejadian, buka kabut, dan urungkan langkah. Satu latihan tersimpan di perangkat. Latihan tidak ditutup karena petanya penuh atau poinnya lama tidak naik. Tidak memberi poin koleksi.

## Mancing santai (`/mancing`)

Lempar kail, tunggu disambar, lalu tahan untuk menarik dan lepas saat ikan berontak. Ada 32 ikan di 4 lokasi (terbuka setelah 25, 100, dan 300 ikan), buku ikan, dan 11 joran dari gacha berbayar koin hasil mancing (150 sekali, 1.350 sepuluh; pasti epik dalam 25 dan legenda dalam 80 tarikan). Joran kembar jadi serpihan untuk menaikkan joran pilihan sampai tingkat 5. **AFK** menambah satu ikan tiap 5 menit (lebih cepat dengan joran bagus). Ember AFK muat 24 ikan lalu berhenti, dan jatahnya 48 ikan sehari (WIB). Dihitung di server saat diangkat, jadi browser boleh ditutup. Papan peringkat ikan terberat dan terbanyak, mingguan dan selamanya, hanya untuk akun; hasil AFK tidak ikut. Koin mancing terpisah dari poin koleksi. Ikan dan beratnya diundi server, tapi tarik-ulurnya di browser, jadi script yang memancing otomatis tidak dicegah.

## Game panjang

Jagat Rempah bisa makan berjam-jam, jadi beberapa hal berbeda dari game lain (`keepMs` di kontrak `Game`): mejanya disimpan 7 hari sejak orang terakhir keluar, dan bisa dijeda. Meja yang dijeda tidak menjalankan waktu, dan yang pergi tetap memegang kursinya. Satu orang paling banyak memegang 3 meja yang rondenya belum selesai. Di halaman depan, ronde Jagat Rempah yang masih kamu pegang muncul di daftar **Meja aktif**.
