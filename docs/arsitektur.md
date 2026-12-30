# Arsitektur

Catatan untuk yang mengubah kode.

## Struktur file

| File | Isi |
|---|---|
| `server/src/game.ts` | Kontrak yang dipenuhi tiap game |
| `server/src/satu.ts`, `capsa.ts`, `blackjack.ts`, `juragan.ts`, `rempah.ts`, `mahjong.ts`, `gaple.ts`, `qiuqiu.ts`, `ceme.ts`, `remi.ts`, `holdem.ts`, `ludo.ts`, `congklak.ts`, `xox.ts`, `ular.ts`, `bola.ts`, `pool.ts`, `cangkul.ts`, `catur.ts`, `kapal.ts`, `halma.ts` | Aturan main dan bot tiap game, tanpa socket atau timer |
| `server/src/store.ts`, `snapshot.ts` | Menyimpan meja ke SQLite, dan mengubah isi ronde jadi teks lalu sebaliknya |
| `client/src/sendiri/` | Game sendirian: kerangka layar, simpanan, dan cara main tanpa internet. Satu folder per game di `games/`; cara menambahnya ada di `README.md` di folder itu |
| `client/src/berdua/` | Berdua satu HP. `meja.ts` menjalankan class game server di browser dan memakai layar game yang sama (aksinya lewat `setLocal` di `net.ts`, `view.code` kosong). Game serentak ada di `langsung/`, daftarnya di `list.tsx` |
| `server/src/recap.ts` | Hitungan untuk halaman hasil. Game baru: tambah barisnya di `ROWS` dan `SCORE`, atau isi `recap()` sendiri seperti Tuan Tanah |
| `client/src/Finished.tsx`, `Chart.tsx` | Halaman hasil dan grafiknya |
| `client/src/sound.ts`, `Stickers.tsx`, `fly.ts`, `Tips.tsx` | Suara, stiker, uang terbang, dan tips pertama Tuan Tanah |
| `client/src/music.ts`, `client/src/musik/` | Pemutar musik latar dan lagunya: `lobby.mp3`, `<game>.mp3` (nama game di kode, misalnya `satu` untuk Sikat; Jagat Rempah `jagat.mp3`), dan `juragan-<tema>.mp3` untuk Tuan Tanah |
| `tools/pasang-musik.ts`, `tools/loop.ts` | Memasang lagu jadi: `node tools/pasang-musik.ts lagu.mp3 ludo --bpm=112` memotongnya jadi loop, menyamakan volumenya, dan mencatat panjangnya di `panjang.json`. Butuh Node 22.18 ke atas dan ffmpeg |
| `server/src/seats.ts` | Jumlah pemain tiap game, dipakai room dan menu |
| `server/src/juragan-data.ts` | Papan, harga, dan tema Tuan Tanah (di kode namanya `juragan`) |
| `server/src/terpanjang.ts` | Hitungan Jalur terpanjang, dipakai server (poin) dan client (jalan pedagang). Pencarian penuh dibatasi supaya jaringan rapat tidak macet |
| `server/src/rempah-map.ts` | Peta, harga, dan kartu Jalur Rempah, dipakai server dan client. Gambarnya di `client/src/rempahart.tsx`, pemandangan tiap petak barang di `petakart.tsx` (alat gambarnya `petakalat.tsx`), nama dan gambar barang khas tiap peta Jagat di `rasa.ts` dan `petakkhas.tsx` (barang jadinya `jadikhas.tsx`, hamanya `hama.tsx`), panduannya di `RempahGuide.tsx`, rak dan baki untuk memilih barang di `RempahRak.tsx`, kartu gelar di `RempahGelar.tsx`, gerak kecil di `RempahGerak.ts`, petak yang panen di `RempahPanen.tsx` (lembar terpisah di atas papan supaya papannya tidak digambar ulang), papan yang meredup dan tombol keliling waktu memilih tempat di Jagat di `RempahKeliling.tsx`, ikon bangunan Jagat di `JagatBangun.tsx` |
| `server/src/jagat.ts`, `jagat-data.ts`, `jagat-dagang.ts`, `jagat-alam.ts`, `jagat-peta.ts`, `jagat-lingkungan.ts`, `jagat-musim.ts`, `jagat-kapal.ts`, `jagat-armada.ts`, `jagat-pasar.ts` | Aturan, bot, angka, harga pasar, kota dan karavan, peta dan kabut, lingkungan, musim, kapal dan jenis ikan, armada dan misi, serta babak, cuaca, Gempa, dan Pancaroba di Jagat Rempah, turunan dari `Rempah`. Layarnya memakai `Rempah.tsx` ditambah `client/src/Jagat.tsx`, `Bengkel.tsx`, `RempahPoin.tsx` (kartu stempel asal poin) (lembar bengkel), `JagatDagang.tsx`, `JagatAlam.tsx` (peristiwa alam), `JagatLahan.tsx` (lingkungan), `JagatMusim.tsx` (musim), `JagatDunia.tsx` (pilihan peta dan bab Peta ini), `JagatCoba.tsx` (contoh yang bisa dicoba di panduan), `JagatKapal.tsx` (kapal dan ikan), `JagatArmada.tsx` (armada dan misi), `JagatBabak.tsx` (kabar besar dan istirahat), `JagatPasar.tsx`, `LumbungArt.tsx` (panah harga, patokan barter, Lumbung, dan grafik harga), `JagatKata.tsx` (ikon di catatan ronde), dan `JagatGuide.tsx` |
| `server/src/catur-rules.ts` | Langkah catur dan mesin berpikir botnya, tingkatnya di `LEVELS`. Batas `nodes` menjaga server tidak tertahan: tingkat Sulit paling lama sekitar 0,2 detik tiap langkah |
| `server/src/kapal-map.ts`, `halma-board.ts` | Armada dan laut Perang Kapal, papan bintang dan lompatan Halma; dipakai server dan client |
| `server/src/kampung.ts`, `kampung-tiles.ts` | Aturan dan bot Bangun Kampung, dan isi ubin serta hitungan wilayahnya (dipakai server dan client). Layarnya `client/src/Kampung.tsx`, gambarnya `kampungart.tsx`, kameranya `RempahCamera.tsx` |
| `server/src/macanan.ts`, `surakarta.ts`, `minimax.ts` | Aturan dan bot Macanan dan Surakarta; papannya di `macanan-board.ts` dan `surakarta-board.ts`. Layarnya `client/src/Macanan.tsx` dan `Surakarta.tsx`, gambarnya `jawaart.tsx` |
| `client/src/Papan.tsx`, `papan.css`, `PapanGuides.tsx` | Kerangka layar, gaya, dan panduan Catur, Perang Kapal, dan Halma. Gambarnya di `caturart.tsx`, `kapalart.tsx`, `halmaart.tsx` |
| `server/src/bom.ts`, `bom-cards.ts` | Aturan dan bot Kartu Bom, dan isi deknya (dipakai server dan client). Layarnya `client/src/KartuBom.tsx`, gambarnya `bomart.tsx`, panduannya `BomGuide.tsx`, gayanya `bom.css` |
| `server/src/truf.ts`, `truf-rules.ts`, `truf-bot.ts` | Truf: aturan, hitungan poin (dipakai client juga), dan botnya. Layarnya `client/src/Truf.tsx` |
| `server/src/empatsatu.ts`, `empatsatu-rules.ts` | Empat Satu: aturan dan bot, dan hitungan nilai tangan (dipakai client juga). Layarnya `client/src/EmpatSatu.tsx` |
| `client/src/KartuMeja.tsx`, `KartuGuides.tsx`, `kartumeja.css` | Kerangka layar, panduan, dan gaya Truf dan Empat Satu |
| `server/src/samgong.ts`, `samgong-rules.ts`, `susun.ts`, `susun-rules.ts`, `susun-bot.ts` | Samgong dan Capsa Susun: aturan, hitungan (dipakai client juga), dan bot. Layarnya `client/src/Samgong.tsx` dan `Susun.tsx`, panduannya `RondaGuides.tsx`, gayanya `ronda.css` |
| `server/src/permata.ts`, `permata-cards.ts` | Aturan dan bot Juragan Permata, dan isi dek serta hitungan harganya (dipakai server dan client). Layarnya `client/src/Permata.tsx`, gambarnya `permataart.tsx`, panduannya `PermataGuide.tsx` |
| `server/src/padang.ts`, `padang-cards.ts` | Aturan, bot, dan hitungan piring Nasi Padang (dipakai client juga). Layarnya `client/src/Padang.tsx`, gambarnya `padangart.tsx`, panduannya `PadangGuide.tsx`, gayanya `padang.css` |
| `server/src/tiles.ts` | Hitungan tangan mahjong |
| `client/src/kit3d.ts` | Alat 3D bersama: lampu, kamera, dan pengatur kualitas. Batas fps bawaan ada di `client/src/pace.ts` (30, mini soccer 45); pemain bisa memilih 30, 45, atau 60 di menu Tampilan (localStorage `meja.fps`). Di bawah 25 fps kualitas turun bertahap; kalau tetap di bawah 20 fps, layar pindah ke versi datar dan diingat seminggu (localStorage `meja.kualitas30`) |
| `client/src/mahjong3d.ts`, `ludo3d.ts`, `congklak3d.ts`, `juragan3d.ts`, `useStage.ts` | Panggung 3D tiap game; dadu dan pion bersama ada di `pieces3d.ts`. Hanya digambar saat ada yang bergerak |
| `client/src/stage3d.ts`, `stage.ts` | Panggung 3D mini soccer (three.js, diunduh hanya saat main mini soccer) dan cadangan datarnya |
| `client/src/mjspots.ts` | Letak ubin di meja mahjong. `server/test/mjspots.test.ts` memastikan tidak ada ubin yang saling tembus di semua keadaan; jalankan lagi kalau mengubahnya |
| `client/src/ularart.tsx`, `ularpath.ts` | Papan, ular, tangga, dan pion Ular Tangga (SVG, tanpa 3D) |
| `client/src/pool3d.ts`, `pooltable.ts`, `SpinPad.tsx`, `poolsound.ts` | Panggung 3D billiard, cadangan datarnya, pemilih spin, dan bunyinya (dari `knocks` dan `pots` hasil `simulate()`) |
| `server/src/golf.ts`, `golf-rules.ts`, `boling.ts`, `boling-rules.ts` | Mini Golf dan Bowling: aturan dan bot, lalu lapangan, fisika, dan hitungan skor (dipakai client juga; tanpa sin/cos di `simulate()`). Layarnya `client/src/Golf.tsx` dan `Boling.tsx`, gayanya `sasaran.css`, panduannya `SasaranGuides.tsx` |
| `server/src/table8.ts` | Fisika billiard, dipakai server dan client. Larangan sin/cos di `simulate()` sama dengan mini soccer |
| `server/src/pitch.ts` | Fisika mini soccer, dipakai server dan client. Jangan pakai sin/cos di sini: hasilnya harus sama persis di semua browser |
| `server/src/werewolf.ts`, `werewolf-data.ts` | Moderator Werewolf dan botnya; peran dan susunannya. Gambarnya di `client/src/wolfart.tsx`, layarnya `Werewolf.tsx` |
| `server/src/gambar.ts`, `gambar-data.ts`, `doodles.ts` | Tebak Gambar: aturan, daftar kata dan bentuk goresan, dan gambar yang bisa dibuat bot. Kanvasnya di `client/src/artboard.ts` |
| `client/src/Chat.tsx`, `server/src/talk.ts` | Ruang obrolan di meja, dan pembersih serta pembatas pesannya |
| `server/src/kosmetik-data.ts` | Daftar item, harga peti, peluang, jaminan, dan rumus poin; dipakai server dan client. Lihat "Kosmetik" |
| `server/src/dompet.ts`, `koleksi.ts` | Poin dan koleksi tiap pemain di SQLite, dan alamat `POST /koleksi` |
| `client/src/Koleksi.tsx`, `koleksi.ts`, `koleksi.css` | Halaman koleksi, buka peti, dan kartu poin di halaman hasil |
| `client/src/kosmetikart.ts`, `Dress.tsx` | Gambar semua item (SVG), dan pemasangannya di meja lewat CSS |
| `server/src/mancing-data.ts`, `kolam.ts`, `mancing.ts` | Mancing (`/mancing`): ikan, joran, dan hitungan tarik-ulur (dipakai client juga); undian, AFK, dan peringkat di SQLite; alamat `POST /mancing`. Layarnya di `client/src/mancing/`. Seperti koleksi, hanya menyala kalau `/data` volume. Id ikan dan joran jangan diganti karena tersimpan di database |
| `server/src/combo.ts` | Kombinasi capsa, dipakai server dan client |
| `server/src/games.ts` | Penghubung room dan engine; game baru didaftarkan di sini |
| `server/src/labirin.ts`, `labirin-board.ts`, `balik.ts`, `balik-board.ts` | Pagar Labirin dan Balik Warna: aturan dan bot, dan hitungan papannya (dipakai client juga). Layarnya `client/src/Labirin.tsx` dan `Balik.tsx`, panduannya `DuaGuides.tsx` |
| `server/src/bots.ts`, `ponder.ts` | Tingkat dan nama bot; cara bot Sulit mencoba-coba langkah. Lihat "Tingkat bot" |
| `server/src/CardRoom.ts` | Room: kursi, giliran, timer, bot, reconnect |
| `server/src/protocol.ts` | Tipe pesan yang dipakai server dan client |
| `client/src/Uno.tsx`, `Capsa.tsx`, `Blackjack.tsx`, dan seterusnya | Layar tiap game, masing-masing punya layout `Landscape` dan `Portrait` |
| `client/src/Art.tsx`, `Tiles.tsx` | Ilustrasi tiap game dan kotak 2x3 di halaman depan serta pemilih game. Game baru: tambah satu baris di `ART` |
| `client/src/Rak.tsx`, `SearchBox.tsx`, `cari.ts` | Rak game di halaman depan: pencarian, baris per jenis, dan "Terakhir dimainkan" (localStorage `meja.baru`). Game baru: tambah jenis dan kata pencariannya di `TAGS` (`cari.ts`); tanpa itu gamenya muncul di baris "Lainnya" |
| `client/src/RoundTable.tsx`, `Invite.tsx` | Meja bundar di lobby, dan halaman undangan. Datanya dari `GET /meja/:code` |
| `client/src/parts.tsx` | Bagian meja yang dipakai bersama |
| `client/src/net.ts` | Koneksi dan state client |
| `client/src/part.tsx`, `games.ts` | Unduhan susulan: layar, panduan, dan pemilih game diminta saat pertama dipakai (`part()`). Halaman depan hanya memuat `games.ts`, jadi jangan impor layar, panduan, atau CSS game dari situ. CSS satu game ada di file bernama gamenya (`uno.css`, `pool.css`, dan seterusnya) dan diimpor file yang memakainya; `style.css` hanya untuk yang dipakai bersama, `art.css` untuk gambar di kotak halaman depan |

Aturan rumah Sikat dan paketnya ada di `uno-rules.ts`, permainannya di `satu.ts` (id gamenya di kode tetap `satu`). Isi tangan pemain lain tidak pernah dikirim ke client; semua state keluar lewat `viewFor()` di `CardRoom.ts`.

## Tingkat bot

Host memilih **Mudah**, **Sedang** (bawaan), atau **Sulit** di lobby, berlaku untuk semua bot di meja dan tetap saat ganti game. Catur punya satu lagi di bawahnya, Pemula. Ular Tangga tanpa kartu iseng murni untung-untungan jadi di sana tidak ada pilihannya. Kursi manusia yang ditinggal selalu dimainkan setingkat Sedang. Nama bot diacak dari daftar di `bots.ts` dan tidak pernah kembar di satu meja.

- Bot Sulit lebih banyak berpikir, bukan mengintip: yang tidak terlihat olehnya diacak ulang dulu (`blur`), baru tiap pilihan dicoba di banyak salinan permainan (`ponder`). Jumlah langkah yang dicoba dibatasi supaya server tidak tertahan; di simulasi keputusan terlama sekitar 0,3 detik.
- Di game yang banyak untung-untungannya bedanya tipis. Di simulasi berempat (25% kalau sama kuat) satu bot Sulit di antara tiga Sedang menang sekitar 31% di Sikat dan 29% di Ludo, tapi 55% di Halma.
- `server/test/duel.ts` mengadu dua tingkat di game apa saja; `duel.test.ts` memastikan Sulit mengalahkan Mudah (di Sikat: Mudah kalah dari Sedang, karena bedanya tipis).

Menambah game: terima tingkatnya di `bot(id, level)` (juga `react` dan `crew` kalau ada). Mudah biasanya cukup `if (slips(level, this.rng, 0.6))` lalu pilih langkah acak. Untuk Sulit, tulis `blur(id, rng)` yang mengacak semua yang tidak terlihat oleh pemain itu, lalu `ponder(this, id, pilihan, this.rng, { steps })`. Tesnya ikut jalan sendiri untuk game baru. Kalau tingkatnya memang tidak ada artinya, daftarkan alasannya di `NO_LEVEL`.

## Kosmetik dan akun

- Poin dibagikan server di akhir ronde (`reward()` di `CardRoom.ts`), untuk orang yang main sampai selesai. Dengan minimal dua orang (koleksi berbeda), bot tidak dihitung di peringkat. Melawan bot saja, poinnya dikali bobot tingkat botnya (`BOT_RATE`); bot tambahan di meja menambah bonus lawan sebesar bobotnya. Yang lebih dari separuh gilirannya habis waktu tidak dapat.
- Rumusnya `pointsFor()`: 3 poin tiap menit perkiraan lama main (`minutesOf()`), dikali bonus lawan dan peringkat. Game atau mode baru dihitung 20 menit sampai dicantumkan di `MINUTES`.
- Undian peti ada di `draw()`, dan selalu terjadi di server sebelum animasinya mulai.
- Pemain dikenali dari `meja.device` di localStorage. Itu kunci koleksinya, jadi jangan pernah dikirim ke pemain lain; di database cuma sidik SHA-256-nya. Kode pindah HP membuka koleksi yang sama.
- Seluruh fitur ini mati sendiri kalau `/data` bukan volume, supaya koleksi tidak hilang tiap deploy. `/health` menampilkannya sebagai `koleksi`. Untuk mencoba di komputer sendiri: isi `DATA_DIR` dan `KOSMETIK=1`.
- Akun (`akun.ts`, `Akun.tsx`): nama dan sandi, tanpa email. Tamu bisa main semuanya; mendaftar menjadikan koleksi tamunya milik akun itu. Masuk menautkan browser ke koleksi akun; koleksi tamu digabung kalau dicentang, atau disisihkan (`perangkat.tamu`) dan kembali saat keluar. Sandi disegel dengan scrypt. Lupa sandi memakai kode 12 huruf yang sama dengan kode pindah HP; akun cuma melihatnya saat daftar atau ganti sandi (bukan lewat browser yang masih masuk), kodenya berganti saat daftar dan tiap sandi diganti, dan browser lain keluar tiap sandi diganti. Percobaan dibatasi per alamat dan per nama, di memori.\n- Pembatas per alamat (`batas.ts`), di memori: matchmaking 120 panggilan per menit dan 60 meja baru per 10 menit; 60 kode meja berbeda yang tidak ada per 10 menit (`/meja/:code` dan `joinById`); 60 pemain baru per jam lewat `/koleksi` dan `/mancing`.
- Item baru: tambah namanya di `ITEMS` dan gambarnya di `kosmetikart.ts` (kosmetik yang khusus satu game, yaitu warga Kampung, piring Padang, alas Permata, buah catur, dan stik billiard, gambarnya di `kosmetikgame.ts`). Nama yang sudah dirilis jangan diganti, karena id-nya dibuat dari situ. Corak kartu Sikat harus tembus pandang supaya warnanya tetap terbaca.
- Alas Permata juga terpasang lewat `Dress.tsx`. Nasi Padang, Permata, dan Kampung tidak punya `.plate`, jadi bingkai namanya jadi garis tepi di panel pemain (juga di `Dress.tsx`).
- Punggung kartu, corak Sikat, dan bingkai nama terpasang sendiri di layar yang memakai `data-seat`, `.back`, dan `.plate`. Semua bunyi peti dan koleksi ada di `client/src/casesound.ts`. Rumah, pion, dan dadu 3D ada di `client/src/skins3d.ts`; layarnya memakai `wornBy()` dan `dieOf()` dari `worn.ts`. Pion di Ular Tangga memakai gambar yang sama. Papan datar Tuan Tanah dan Ludo (perangkat tanpa 3D) tetap memakai rumah dan pion biasa.

## Taruhan (mode hardcore)

Host memilih Casual atau Hardcore di lobby. Casual tidak berubah. Hardcore: tanpa bot, tiap orang menyetujui sendiri, poinnya dititipkan saat ronde mulai (`Dompet.hold`) dan dibayar dari sisa chip saat selesai (`Dompet.settle`). Ronde hardcore tidak memberi poin main. Titipan dari meja yang hilang dikembalikan (`Dompet.orphans`). Kurs, batas harian, dan bawaan tiap game ada di `server/src/taruhan-data.ts`.

Memasang hardcore di game baru:

1. Tambah barisnya di `TARUHAN` (`bawa` dan `paling`, dalam poin; 1 poin = 5 chip).
2. Di `games.ts`, teruskan argumen ke-5 `create` (`stacks`, chip tiap kursi sejajar dengan `ids`) ke class-nya. `undefined` = casual, pakai chip gratis. Chipnya bisa beda-beda dan bukan kelipatan tetap.
3. Di class-nya, isi `chips()`: chip tiap pemain (kunci = id kursi), tanpa yang sudah ditaruh di tangan yang belum selesai.

Tidak perlu mode baru atau apa pun di layar game. Kursi yang ditinggal di meja hardcore tidak dimainkan bot: room memanggil `timeout()`, jadi itu harus langkah yang paling aman.

## Quest tutorial

- `client/src/quest/`: `run.ts` menjalankan class game server di browser (kamu melawan bot, dadu bisa diatur) dan mengecek langkah. Isinya satu file per bab (`dasar.ts`, `mod.ts`, `jagat.ts`, `peta.ts`, `mahjong.ts`, `uno.ts`, `truf.ts`, `catur.ts`, `monopoly.ts`); alat menyiapkan meja Rempah di `alat.ts`; layarnya `Belajar.tsx`, memakai layar game yang sama dengan meja biasa. Menambah game: satu file bab, gambarnya di `art.tsx`, dan layarnya di `SCREENS`.
- Peta tiap quest diacak dengan benih tetap. Tiap langkah punya `solve`, dan `client/test/quest.test.ts` menamatkan semua quest: kalau aturan salah satu game ini berubah, tes ini yang memberi tahu quest mana yang rusak. Petunjuk yang menyebut nama tombol harus ikut diubah kalau tombolnya ganti nama.
- Progres disimpan di tabel `quest` (`dompet.ts`), lewat `POST /koleksi` (`belajar`, `lulus`). Tidak memberi poin atau hadiah.

## Urutan barang Rempah

- Nomor barang (`GOODS`) tetap, tapi urutan tampilnya menurut guna: `DERET`, `deret()`, dan `urut()` di `client/src/rasa.ts`. Daftar barang baru di layar harus memakainya, juga di Jalur Rempah.

## Latihan Jagat Rempah

- `client/src/latihan/`: `meja.ts` menjalankan class `Jagat` di browser dengan satu pemain, `Latihan.tsx` layarnya, dan `simpan.ts` menyimpan satu meja di IndexedDB. Semua cheat ada di `meja.ts` dan mengubah isi meja dari luar; server tidak mengenal cheat sama sekali. Karena memakai nama field yang tertutup di `Jagat` (`sky`, `shift`, `fleet`, `stir()`, `heavens()`, `invade()`), ganti nama di sana harus diikuti di sini; `client/test/latihan.test.ts` yang memberi tahu.

## Main tanpa internet

Service worker (`client/src/sendiri/sw.js`) hanya melayani `/`, `/sendiri`, `/berdua`, dan file yang dipakai game sendirian dan berdua. Halaman selalu diminta ke server dulu, jadi rilis baru langsung terpakai; simpanannya cuma cadangan saat jaringan gagal. `/sw.js` dikirim dengan `no-store` supaya Cloudflare tidak menahannya. Meja bareng teman tidak lewat sini.

Daftar kata Tebak Kata berasal dari hunspell-id (LGPL-3.0) dan FrequencyWords (CC BY-SA 4.0), dicatat di `client/src/sendiri/games/kata/words.ts`.

## Pembuka ronde

Semua game multiplayer dibuka dengan `GameIntro.tsx`: nama game dan tiga kalimat pemanis (`introteks.ts`, sengaja bukan aturan), lalu kompas yang menunjuk siapa mulai. Game yang tidak mengundi urutan (tanpa `opener` dan `why` di `games.ts`) berhenti di layar judul. Jalur dan Jagat Rempah menambah pengenalan peta. Lama adegannya di `INTRO_MS` (`protocol.ts`); ronde mulai begitu semua orang menekan Siap main atau waktunya habis, dan waktu giliran pertama ditambah selama pembuka. Yang berputar cuma jarum kompas, dan diam kalau **Gerakan latar** dimatikan.
