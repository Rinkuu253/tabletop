# Changelog Jagat Rempah

Semua perubahan Jagat Rempah sejak pertama rilis, yang terbaru di atas. Jamnya WIB, dari waktu perubahannya disimpan. Angka di tiap rilis adalah angka waktu itu, dan sebagian sudah diubah lagi sesudahnya. Aturan yang berlaku sekarang ada di [aturan.md](aturan.md).

## Ringkasan

| Tanggal | Garis besar |
|---|---|
| 28 Desember 2026 | Tiga babak, peta 200 petak berkabut, wilayah alam, tujuh barang, kapal, armada, musim, tujuh pilihan peta, barang khas tiap peta |
| 27 Desember 2026 | Rilis pertama, tambang galian, kota dagang dan karavan, Gempa dan Pancaroba, inflasi, bengkel 3 level |

## 28 Desember 2026

### 14:41 · Enam barang jadi dan panduan per peta (`426e020`)

**Baru**
- Dua barang jadi tanpa logam: **Kain** (2 domba, 1 garam) dan **Arca** (2 batu, 1 padi). Totalnya sekarang enam.
- Barang jadi punya nama dan gambar sendiri di lima peta khas. Contohnya Kain jadi Mantel di Jagat Beku. Resep dan harganya sama.
- Bab "Peta ini" di panduan memuat angka peta, ciri khas, barang mentah, resep barang jadi, dan saran main. Peta lain bisa diintip dari situ.

### 14:31 · Barang khas tiap peta dan perbaikan tampilan (`6fd38e5`)

**Baru**
- Barang mentah punya nama dan gambar sendiri di Jagat Beku, Seribu Pulau, Jagat Gersang, Benua Tunggal, dan Zaman Perompak. Fungsinya sama.

**Diperbaiki**
- Tombol Jalur menulis barang yang kurang.
- Kampung awal harus menyentuh minimal satu petak yang menghasilkan barang.
- Kamera awal menuju titik yang bagus, bukan tengah gurun.
- Peta kembali ke tengah waktu diperkecil.
- Ketukan pertama langsung memilih titik terdekat, tidak lagi cuma memperbesar peta.
- Kabar dan Almanak pindah ke panel samping, jadi tidak menutupi peta.

### 14:05 · Tujuh pilihan peta (`388ac7b`)

**Baru**
- Enam peta baru selain Samudra, dipilih waktu membuat meja:
  - **Jagat Raya**: semua aturan menyala, termasuk monster dan jagoan. Target 120.
  - **Jagat Beku**: laut jadi es, salju terus, pangan langka, tambang banyak.
  - **Seribu Pulau**: 25 pulau kecil, kapal berlayar lebih jauh.
  - **Jagat Gersang**: gurun di dua sisi, padi butuh air.
  - **Benua Tunggal**: satu daratan tanpa laut, dengan barisan gunung panjang.
  - **Zaman Perompak**: dua kapal lanun, armada lebih sering, karavan lebih untung.
- Petak digambar sebagai pemandangan penuh, bukan cuma logo barang.
- Panduan mengikuti peta yang dipilih.

### 13:31 · Sebaran peta, musim, dan panduan interaktif (`bd25c32`)

**Baru**
- Empat musim bergantian tiap 5 putaran. Tiap musim ada barang yang panennya naik dan turun.
- Tiga sungai dari kaki gunung ke laut.
- Panduan interaktif: bab "Untukmu" membaca keadaan mejamu, dan bab "Mulai" berisi giliran contoh yang bisa dimainkan.

**Diubah**
- Sebaran barang dan angka memakai rumus: barang sejenis tidak menumpuk, dan peluang angka tiap pulau hampir sama.

### 12:39 · Armada Kabut Hitam dan misi penjelajah (`06587d3`)

**Baru**
- Armada penyerbu mulai babak 2. Semua pemain menyumbang untuk menahannya, dan tibanya terlihat 4 putaran sebelumnya.
- Lima misi penjelajah tiap ronde, diundi dari tujuh. Yang pertama selesai dapat 2 poin, yang kedua 1.

### 12:18 · Kapal dan ikan (`bab2e1d`)

**Baru**
- Satu kapal tiap pemain: membuka kabut, mengambil harta, dan menjala ikan tanpa dadu.
- Beberapa jenis ikan. Kolam yang habis pindah tempat, dan tujuannya ditandai dulu.

### 11:57 · Penyeimbang, kartu gelar, dan lembar dagang desktop (`a575565`)

**Baru**
- Penyeimbang harga: yang bangunannya jauh di atas rata-rata membayar lebih, yang tertinggal membayar lebih murah.
- Jalur terpanjang dan gelar lain diumumkan dengan gambar, penjelasan, dan poinnya.
- Tukar, barter, buang, dan karavan memakai rak dan baki.
- Gerak kecil: barang terbang ke bangunan, selisih barang di tangan, dan popup yang memudar.

**Diubah**
- Hasil karavan untuk barang mentah diturunkan.
- Bengkel bernilai 1 sampai 3 poin menurut level, dan harganya tidak ikut inflasi lagi.
- Keraton naik jadi 5 poin.

### 11:20 · Tujuh barang, sapi, dan perompak sewaan (`9ea3e61`)

**Baru**
- Barang **Batu** dan **Domba**, dan harga bangunan disusun ulang untuk tujuh barang.
- Sapi yang bisa dijinakkan untuk menambah muatan karavan.
- Perompak sewaan dibayar dengan emas, paling banyak 2 tiap pemain.
- Pengawal karavan seharga 3 koin.
- Ikon barang di catatan ronde.

**Diubah**
- Kartu kabar cuma bisa dibeli 1 tiap giliran, dipegang paling banyak 5, dan harganya ikut naik separuh inflasi.
- Perompak cuma menutup petak dan mencuri 1 muatan karavan, tidak mengambil barang di tangan.
- Ikan jadi makanan pengganti padi atau domba.

### 10:45 · Wilayah alam (`b461362`)

**Baru**
- Kutub, gurun, gunung, rimba, dan sungai. Luasnya tetap, letaknya acak, dan masing-masing punya untung dan ruginya.
- Bab "Wilayah" di panduan.

**Diperbaiki**
- Kursi tetap dipegang waktu istirahat walau server baru dihidupkan lagi.

### 10:29 · Tepi peta, kabut awan, dan hoki (`2bfae7c`)

**Diubah**
- Tepi peta mengikuti pantai sampai sekitar 2 petak laut, tidak lagi kotak.
- Kabut digambar sebagai awan.
- Undian selain dadu diganti hal yang terlihat dulu atau bisa dipilih: cuaca, Gempa, harta, rampok, dan kartu kabar.
- Istirahat antar babak tanpa batas waktu, dan host bisa melanjutkan untuk semua.
- Meja yang dijeda disimpan 7 hari.
- Bot Sulit lebih kuat dan lebih ringan.

### 09:54 · Peta samudra 200 petak (`291d013`)

**Baru**
- Peta 200 petak darat: satu pulau besar dan 12 pulau kecil, sebagian besar tertutup kabut acak.
- Poin untuk membuka kabut dan menemukan pulau.

**Diubah**
- Target jadi 60, 80, atau 100 poin.
- Inflasi diregangkan sampai putaran 40.
- Tambang jadi 4 tingkat, besi mulai dari isi 20.

### 09:41 · Tiga babak, kabar besar, dan cuaca (`d8364ac`)

**Baru**
- Tiga babak yang membuka hal baru di 30% dan 60% target, masing-masing diawali istirahat.
- Kabar besar dengan bentuk berbeda tiap jenisnya, bisa dibaca lagi lewat tombol Kabar.
- **Anugerah Dewi Hujan** menggandakan sebagian panen.
- **Murka Raja Samudra** menggantikan badai keliling.

**Diubah**
- Gempa sekarang bernama **Geram Raksasa Bumi**, dan Pancaroba jadi **Tarian Empat Angin**.

## 27 Desember 2026

### 23:45 · Bengkel 3 level dan tambang bertingkat (`8b93d9b`)

**Diubah**
- Satu bengkel tiap pemain, dan levelnya naik di tempat yang sama.
- Tambang bisa digali sampai tingkat 8, dan isinya berkurang dari 8 sampai 3.
- Gambar dan deskripsi game tidak lagi menampilkan monster.

### 23:36 · Inflasi dan alasan di tombol (`36e83e5`)

**Baru**
- Harga bangunan naik mulai putaran 6. Barang tambahannya dipilih pemain sendiri.
- Tombol bangunan yang belum bisa dipakai tetap tampil redup dan menulis syaratnya.
- Penjelasan keraton di panduan, dan peringatan bahwa bengkel dan benteng permanen.

**Diubah**
- Harga ditulis sebagai ikon dan angka.

### 18:48 · Monster dan jagoan dimatikan dulu (`85608b5`)

**Diubah**
- Monster dan jagoan dimatikan. Sejak 28 Desember keduanya ada lagi, cuma di Jagat Raya.
- Gempa baru bisa terjadi di babak akhir, wilayahnya lebih kecil, dan lebih jarang.

### 10:17 · Keraton, bengkel ternama, dan pesanan kota (`4f6470a`)

**Diubah**
- Keraton jadi 4 poin.
- Bengkel yang sudah membuat 4 barang jadi bernilai 2 poin.
- Satu dari tiga pesanan kota selalu cuma minta 1 barang jadi. Hadiahnya 2 poin dan 8 koin.

**Dihapus**
- Gelar bangsawan. Yang sudah dibeli tetap dihitung.

### 09:14 · Tata letak desktop (`6377ad3`)

**Diubah**
- Panel kanan dikelompokkan jadi Bangun, Jagoan, dan Dagang.
- Harga empat kota tampil berdampingan, dan lembar bengkel jadi dua kolom.

**Diperbaiki**
- Tombol tidak lagi menutupi barang di layar laptop.

### 08:37 · Tombol HP dan penyesuaian aturan (`af2ba3c`)

**Diubah**
- Tombol di HP dibagi tiga bagian.
- Genderuwo tidak merampas barang.
- Kartu Pusaka dihitung paling banyak 2 tiap pemain.

**Dihapus**
- Menjual barang jadi langsung di tempat. Sekarang lewat karavan atau barter.

### 08:09 · Gempa, Pancaroba, dan perlindungan rampok (`d457b2a`)

**Baru**
- **Gempa**: beberapa petak bertukar angka untuk sementara.
- **Pancaroba**: angka di seluruh peta teracak selama 3 putaran.
- Bandar, benteng, dan brankas mengurangi barang yang hilang waktu angka 7 keluar.

### 07:48 · Kota dagang dan karavan (`d99562c`)

**Baru**
- Empat kota netral dengan harga yang bergerak.
- Karavan yang jalan sendiri lewat jalur pemain, dan bisa dicegat atau dikawal.
- Empat barang jadi: Perkakas, Gong, Cincin Perak, dan Kalung Emas. Tiap bengkel punya satu keahlian.

**Diubah**
- Tombol Auto cuma untuk yang punya akun.

### 03:48 · Tombol Auto (`91fd329`)

**Baru**
- Giliran bisa dimainkan bot dengan tingkat antara Mudah dan Sedang.

### 03:32 · Lagu sendiri (`8603f50`)

**Baru**
- Jagat Rempah memakai lagu "Archipelago Quest" dari Mat.

### 03:26 · Penyesuaian setelah tes (`6dd542d`)

**Diubah**
- Minimal 4 pemain, bot ikut dihitung.
- Wilayah badai lebih luas.
- Pesanan bernilai 2 poin.
- Kamera di HP mulai dari kampung sendiri.

### 03:13 · Peta Kerajaan dan tambang galian (`461bd8f`)

**Baru**
- Satu ukuran peta, 120 petak dengan selat sempit. Target 40 poin.
- Tambang harus dibuka galiannya, dan isinya bisa habis.
- Sarang monster dan area serangnya.
- Logam bisa dibarter, dan meja bisa dijeda.

**Diubah**
- Jagoan bisa gugur.

**Diperbaiki**
- Jagoan tidak bisa lagi melompat atau berdiri di laut.

### 00:40 · Rilis pertama (`db9d870`)

**Baru**
- Jagat Rempah jadi game terpisah dari Jalur Rempah.
- Tambang besi, perunggu, perak, dan emas.
- Bengkel, benteng, jagoan, dan monster.
- Bazaar dan perhiasan.
- Jembatan yang bisa diperkuat besi.
- Arus, badai, dan gurita pindah ke sini dari Jalur Rempah.
