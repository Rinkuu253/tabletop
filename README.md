# Meja

Game meja multiplayer di browser: **UNO**, **Capsa**, **Blackjack**, **Monopoly** (papan properti, 6 tema), **Jalur Rempah** (dagang dan membangun antar pulau), **Jagat Rempah** (Jalur Rempah versi petualangan: tambang, monster, dan jagoan), **Bangun Kampung** (menyambung ubin), **Mahjong**, **Gaple**, **Remi**, **Poker**, **Ludo**, **Congklak**, **XOX**, **Ular Tangga**, **Gundu** (kelereng), **Mini Soccer**, **Billiard 8-Ball**, **Cangkulan**, **Catur**, **Perang Kapal**, **Halma**, **Pagar Labirin** (balapan sambil memasang pagar), **Balik Warna** (jepit keping lawan), **Macanan** (satu macan lawan orang-orang yang mengepung), **Surakarta** (makan lewat lingkaran sudut), **Duel Pendekar** (adu jurus dengan dek sendiri), **Kartu Bom**, **Juragan Pasar** (kumpulkan lapak), **Bohong Dong** (tuduh yang bohong), **Kartu Receh** (isi kalimat rumpang), **Werewolf** (moderator otomatis), **Tebak Gambar**, **Truf** (2 lawan 2), **Empat Satu**, **Nasi Padang** (pilih hidangan, geser bakinya), **Juragan Permata** (kumpulkan permata, buat perhiasan), **Kereta Nusantara** (bangun jalur antar kota), **Desa Nelayan** (kirim warga, bangun desa, tanpa dadu), dan **Garis Depan** (perang wilayah enam negara, 2-4 jam). Satu server Node (Colyseus) melayani WebSocket sekaligus file client (React), jadi cukup satu container dan satu domain.

- **Main sendiri** (`/sendiri`), dibuat untuk HP dan satu tangan: **2048**, **Susun Balok**, **Tebak Kata**, **Ular**, **Solitaire**, **Sudoku**, **Penyapu Ranjau**, **Sortir Warna**, **Menara Kartu**, dan **Turun Gua**. Langsung main tanpa meja, progres dan rekornya disimpan di perangkat, dan tetap bisa dibuka tanpa internet setelah sekali berkunjung
- Sampai 6 pemain tergantung gamenya (Tebak Gambar 8, Kartu Receh 10, Werewolf 12), bisa diisi bot. Menu menampilkan jumlah pemain tiap game, dan game yang tidak muat tidak bisa dipilih. Kursi kosong Mahjong, Congklak, XOX, Mini Soccer, Billiard, Catur, dan Perang Kapal otomatis diisi bot
- Pemain pertama (bandar, dealer) ditunjuk dua dadu di awal ronde, atau lempar koin kalau cuma berdua. Capsa dan Gaple memakai aturan kartunya sendiri, Blackjack melawan bandar
- Host bisa mengeluarkan pemain kapan saja, dan mengizinkannya masuk lagi. Di tengah ronde kursinya diteruskan bot
- Halaman depan berisi kotak bergambar tiap game; menekannya langsung membuat meja dengan game itu. Host bisa ganti game di lobby dan antar ronde
- Lobby digambar sebagai meja bundar dengan pemain di sekelilingnya; kursi kosong bisa ditekan host untuk menambah bot. Link undangan memperlihatkan meja yang sama (game dan nama pemainnya) sebelum masuk, dan mengarahkan ke halaman depan kalau mejanya sudah bubar
- UNO punya 6 paket aturan (Klasik, Rame, Flip, Reverse, Attack, Tanpa Ampun) dan 9 aturan rumah yang bisa dicentang bebas oleh host. Mainnya satu ronde, atau sampai 200 atau 500 poin
- Dua layout: landscape (laptop/tablet) dan portrait (HP)
- Tema terang dan gelap, mengikuti perangkat atau dipilih manual
- Layar pembuka tiap ronde: dadu, koin, atau kartu menunjuk siapa yang mulai, lalu daftar pemain disusun menurut urutan main. Ronde jalan setelah semua orang menekan siap, paling lama sekitar 9 detik
- Halaman hasil penuh setelah tiap ronde: peringkat, grafik jalannya ronde, rincian per pemain, dan pilihan ronde berikutnya. "Lihat meja" membuka lagi posisi terakhirnya
- Lempar dadu otomatis (opsional, di Pengaturan, per perangkat) untuk Monopoly, Jalur Rempah, Ludo, dan Ular Tangga. Ada jeda 1,2 detik, dan popup yang terbuka menundanya. Game berdadu baru cukup memakai `RollButton.tsx`
- Efek suara (dibuat di browser, tanpa file audio), musik latar per game dan per tema Monopoly (yang belum punya file lagu tetap hening), volume musik dan efek yang terpisah, tombol mute untuk semuanya, dan 6 stiker reaksi
- Selama duduk di meja: layar HP tidak mati, HP bergetar dan judul tab berubah saat giliranmu (`awake.ts`), dan tombol kembali bertanya dulu sebelum keluar (`onBack` di `net.ts`)
- Kode meja di bar atas bisa ditekan kapan saja untuk mengajak teman lewat link atau kode QR (`Share.tsx`). Yang datang di tengah ronde atau saat meja penuh bisa antre, lalu duduk otomatis. Di halaman hasil, yang bukan host bisa menekan "Siap lagi"
- Refresh, koneksi putus, atau tab ditutup: buka lagi link meja dari browser yang sama untuk kembali ke kursi dan kartu yang sama. Membuka halaman depan juga menawarkan "Kembali ke meja". Kalau semua orang hilang, ronde dijeda dan mejanya ditunggu sekitar 10 menit

## Jalankan lokal

Butuh Node 22.13+.

```bash
npm ci
npm run dev        # client http://localhost:5173, server :2567
npm test
npm run typecheck
```

## Deploy ke Coolify

1. Push repo ini ke Gitea/GitHub, lalu di Coolify: **New Resource**, pilih repo-nya
2. **Build Pack**: `Dockerfile`
3. **Ports Exposes**: `2567`
4. **Domain**: `http://game.satuinti.my.id` kalau TLS berhenti di Cloudflare Tunnel, atau `https://...` kalau Traefik yang memegang sertifikat
5. **Configuration > Persistent Storage > Add > Volume Mount**: Name `meja-data`, Destination Path `/data`. Di sini meja yang sedang main disimpan
6. Deploy, lalu cek `https://game.satuinti.my.id/health`. `"simpan":"volume"` berarti meja selamat saat redeploy, `"container"` berarti volumenya belum terpasang, `"tidak"` berarti foldernya tidak bisa ditulis

Tidak ada env yang wajib diisi. `PORT` (default 2567) dan `DATA_DIR` (default `/data` di container; kosong berarti tidak menyimpan) opsional.

Kalau tunnel sudah punya rule wildcard ke Traefik, tidak perlu rule ingress baru. Kalau muncul redirect berulang, domain di Coolify masih `https://` padahal tunnel mengirim ke Traefik lewat HTTP.

**Jalankan satu replica saja.** Meja yang sedang main ada di memory satu server; simpanannya di `/data` untuk pindah server.

### Meja tahan deploy

- Isi tiap meja (kursi, kartu, giliran, skor) ditulis ke SQLite `/data/meja.db` paling lama 1 detik setelah berubah. File ini berisi kartu semua orang dan kunci kursinya, jadi jangan dibagikan.
- Saat deploy, container lama (SIGTERM) menghentikan dan melepas semua mejanya, lalu yang baru langsung mengambilnya. Kalau server mati mendadak, penggantinya mengambil setelah 10 detik.
- Browser menyambung sendiri ke kursi yang sama, dan memuat ulang halamannya kalau versinya berubah. Ronde ditahan sampai semua kembali, paling lama 15 detik sejak orang pertama. Yang tidak kembali dalam 60 detik digantikan bot.
- Ronde yang disimpan dicoba dulu di salinannya sebelum diteruskan. Kalau bentuk gamenya sudah berubah, rondenya dibatalkan dengan kabar dan mejanya kembali ke lobby. Kalau **arti** datanya yang berubah (urutan petak, isi kartu), naikkan `rev` game itu di `GAMES`.
- Game baru: daftarkan class-nya di `CLASSES` (`games.ts`), dan jangan menyimpan fungsi di dalam isian class. `snapshot.test.ts` dan `restart.test.ts` otomatis mengujinya.

## Main tanpa internet

Service worker (`client/src/sendiri/sw.js`) hanya melayani `/`, `/sendiri`, dan file yang dipakai game sendirian. Halaman selalu diminta ke server dulu, jadi rilis baru langsung terpakai; simpanannya cuma cadangan saat jaringan gagal. `/sw.js` dikirim dengan `no-store` supaya Cloudflare tidak menahannya. Meja bareng teman tidak lewat sini.

Daftar kata Tebak Kata berasal dari hunspell-id (LGPL-3.0) dan FrequencyWords (CC BY-SA 4.0), dicatat di `client/src/sendiri/games/kata/words.ts`.

## Client di Vercel (opsional)

Root Directory `client`, lalu isi env `VITE_SERVER_URL=https://game.satuinti.my.id`.

## Struktur

| File | Isi |
|---|---|
| `server/src/game.ts` | Kontrak yang dipenuhi tiap game |
| `server/src/satu.ts`, `capsa.ts`, `blackjack.ts`, `juragan.ts`, `rempah.ts`, `mahjong.ts`, `gaple.ts`, `remi.ts`, `holdem.ts`, `ludo.ts`, `congklak.ts`, `xox.ts`, `ular.ts`, `bola.ts`, `pool.ts`, `cangkul.ts`, `catur.ts`, `kapal.ts`, `halma.ts` | Aturan main dan bot tiap game, tanpa socket atau timer |
| `server/src/store.ts`, `snapshot.ts` | Menyimpan meja ke SQLite, dan mengubah isi ronde jadi teks lalu sebaliknya |
| `client/src/sendiri/` | Game sendirian: kerangka layar, simpanan, dan cara main tanpa internet. Satu folder per game di `games/`; cara menambahnya ada di `README.md` di folder itu |
| `server/src/recap.ts` | Hitungan untuk halaman hasil. Game baru: tambah barisnya di `ROWS` dan `SCORE`, atau isi `recap()` sendiri seperti Monopoly |
| `client/src/Finished.tsx`, `Chart.tsx` | Halaman hasil dan grafiknya |
| `client/src/sound.ts`, `Stickers.tsx`, `fly.ts`, `Tips.tsx` | Suara, stiker, uang terbang, dan tips pertama Monopoly |
| `client/src/music.ts`, `client/src/musik/` | Pemutar musik latar dan lagunya: `lobby.mp3`, `<game>.mp3` (nama game di kode, misalnya `satu` untuk UNO; Jagat Rempah `jagat.mp3`), dan `juragan-<tema>.mp3` untuk Monopoly |
| `tools/pasang-musik.ts`, `tools/loop.ts` | Memasang lagu jadi: `node tools/pasang-musik.ts lagu.mp3 ludo --bpm=112` memotongnya jadi loop, menyamakan volumenya, dan mencatat panjangnya di `panjang.json`. Butuh Node 22.18 ke atas dan ffmpeg |
| `server/src/seats.ts` | Jumlah pemain tiap game, dipakai room dan menu |
| `server/src/juragan-data.ts` | Papan, harga, dan tema Monopoly (di kode namanya `juragan`) |
| `server/src/rempah-map.ts` | Peta, harga, dan kartu Jalur Rempah, dipakai server dan client. Gambarnya di `client/src/rempahart.tsx`, panduannya di `RempahGuide.tsx` |
| `server/src/jagat.ts`, `jagat-data.ts`, `jagat-dagang.ts`, `jagat-alam.ts` | Aturan, bot, angka, kota dan karavan, serta Gempa dan Pancaroba di Jagat Rempah, turunan dari `Rempah`. Layarnya memakai `Rempah.tsx` ditambah `client/src/Jagat.tsx`, `JagatDagang.tsx`, dan `JagatGuide.tsx` |
| `server/src/catur-rules.ts` | Langkah catur dan mesin berpikir botnya, tingkatnya di `LEVELS`. Batas `nodes` menjaga server tidak tertahan: tingkat Sulit paling lama sekitar 0,2 detik tiap langkah |
| `server/src/kapal-map.ts`, `halma-board.ts` | Armada dan laut Perang Kapal, papan bintang dan lompatan Halma; dipakai server dan client |
| `server/src/kampung.ts`, `kampung-tiles.ts` | Aturan dan bot Bangun Kampung, dan isi ubin serta hitungan wilayahnya (dipakai server dan client). Layarnya `client/src/Kampung.tsx`, gambarnya `kampungart.tsx`, kameranya `RempahCamera.tsx` |
| `server/src/macanan.ts`, `surakarta.ts`, `minimax.ts` | Aturan dan bot Macanan dan Surakarta; papannya di `macanan-board.ts` dan `surakarta-board.ts`. Layarnya `client/src/Macanan.tsx` dan `Surakarta.tsx`, gambarnya `jawaart.tsx` |
| `client/src/Papan.tsx`, `papan.css`, `PapanGuides.tsx` | Kerangka layar, gaya, dan panduan Catur, Perang Kapal, dan Halma. Gambarnya di `caturart.tsx`, `kapalart.tsx`, `halmaart.tsx` |
| `server/src/bom.ts`, `bom-cards.ts` | Aturan dan bot Kartu Bom, dan isi deknya (dipakai server dan client). Layarnya `client/src/KartuBom.tsx`, gambarnya `bomart.tsx`, panduannya `BomGuide.tsx`, gayanya `bom.css` |
| `server/src/truf.ts`, `truf-rules.ts`, `truf-bot.ts` | Truf: aturan, hitungan poin (dipakai client juga), dan botnya. Layarnya `client/src/Truf.tsx` |
| `server/src/empatsatu.ts`, `empatsatu-rules.ts` | Empat Satu: aturan dan bot, dan hitungan nilai tangan (dipakai client juga). Layarnya `client/src/EmpatSatu.tsx` |
| `client/src/KartuMeja.tsx`, `KartuGuides.tsx`, `kartumeja.css` | Kerangka layar, panduan, dan gaya Truf dan Empat Satu |
| `server/src/permata.ts`, `permata-cards.ts` | Aturan dan bot Juragan Permata, dan isi dek serta hitungan harganya (dipakai server dan client). Layarnya `client/src/Permata.tsx`, gambarnya `permataart.tsx`, panduannya `PermataGuide.tsx` |
| `server/src/nelayan.ts`, `nelayan-data.ts` | Aturan dan bot Desa Nelayan; tempat, bangunan, dan angkanya (dipakai server dan client). Layarnya `client/src/Nelayan.tsx`, gambarnya `nelayanart.tsx`, panduannya `NelayanGuide.tsx`, gayanya `nelayan.css` |
| `server/src/pasar.ts`, `pasar-cards.ts` | Aturan dan bot Juragan Pasar, dan isi deknya (dipakai server dan client). Layarnya `client/src/Pasar.tsx`, gambarnya `pasarart.tsx` |
| `server/src/padang.ts`, `padang-cards.ts` | Aturan, bot, dan hitungan piring Nasi Padang (dipakai client juga). Layarnya `client/src/Padang.tsx`, gambarnya `padangart.tsx`, panduannya `PadangGuide.tsx`, gayanya `padang.css` |
| `server/src/bohong.ts`, `bohong-cards.ts` | Aturan dan bot Bohong Dong, dan isi kotak bekalnya. Layarnya `client/src/Bohong.tsx`, gambarnya `bohongart.tsx` |
| `server/src/receh.ts`, `receh-cards.ts` | Aturan dan bot Kartu Receh; kalimat ada di `PROMPTS` dan jawabannya di `ANSWERS`. Layarnya `client/src/Receh.tsx`. Panduan ketiga game ini di `client/src/PasarGuides.tsx` |
| `server/src/kereta.ts`, `kereta-map.ts` | Kereta Nusantara: aturan dan bot; peta, jalur, rute, dan hitungannya (dipakai server dan client). Layarnya `client/src/Kereta.tsx`, gambarnya `keretaart.tsx`, panduannya `KeretaGuide.tsx`, gayanya `kereta.css` |
| `server/src/front.ts`, `front-map.ts` | Garis Depan: perintah serentak, pertempuran, diplomasi, dan bot; peta segi enam, pasukan, dan negara (dipakai server dan client). Layarnya `client/src/Front.tsx`, gambarnya `frontart.tsx`, panduannya `FrontGuide.tsx`, gayanya `front.css` |
| `server/src/tiles.ts` | Hitungan tangan mahjong |
| `client/src/kit3d.ts` | Alat 3D bersama: lampu, kamera, dan pengatur kualitas. Batas fps bawaan ada di `client/src/pace.ts` (30, mini soccer 45); pemain bisa memilih 30, 45, atau 60 di menu Tampilan (localStorage `meja.fps`). Di bawah 25 fps kualitas turun bertahap; kalau tetap di bawah 20 fps, layar pindah ke versi datar dan diingat seminggu (localStorage `meja.kualitas30`) |
| `client/src/mahjong3d.ts`, `ludo3d.ts`, `congklak3d.ts`, `juragan3d.ts`, `useStage.ts` | Panggung 3D tiap game; dadu dan pion bersama ada di `pieces3d.ts`. Hanya digambar saat ada yang bergerak |
| `client/src/stage3d.ts`, `stage.ts` | Panggung 3D mini soccer (three.js, diunduh hanya saat main mini soccer) dan cadangan datarnya |
| `client/src/mjspots.ts` | Letak ubin di meja mahjong. `server/test/mjspots.test.ts` memastikan tidak ada ubin yang saling tembus di semua keadaan; jalankan lagi kalau mengubahnya |
| `client/src/ularart.tsx`, `ularpath.ts` | Papan, ular, tangga, dan pion Ular Tangga (SVG, tanpa 3D) |
| `client/src/pool3d.ts`, `pooltable.ts`, `SpinPad.tsx`, `poolsound.ts` | Panggung 3D billiard, cadangan datarnya, pemilih spin, dan bunyinya (dari `knocks` dan `pots` hasil `simulate()`) |
| `server/src/table8.ts` | Fisika billiard, dipakai server dan client. Larangan sin/cos di `simulate()` sama dengan mini soccer |
| `server/src/pitch.ts` | Fisika mini soccer, dipakai server dan client. Jangan pakai sin/cos di sini: hasilnya harus sama persis di semua browser |
| `server/src/werewolf.ts`, `werewolf-data.ts` | Moderator Werewolf dan botnya; peran dan susunannya. Gambarnya di `client/src/wolfart.tsx`, layarnya `Werewolf.tsx` |
| `server/src/gambar.ts`, `gambar-data.ts`, `doodles.ts` | Tebak Gambar: aturan, daftar kata dan bentuk goresan, dan gambar yang bisa dibuat bot. Kanvasnya di `client/src/artboard.ts` |
| `client/src/Chat.tsx`, `server/src/talk.ts` | Ruang obrolan di meja, dan pembersih serta pembatas pesannya |
| `server/src/kosmetik-data.ts` | Daftar item, harga peti, peluang, jaminan, dan rumus poin; dipakai server dan client. Lihat "Kosmetik" |
| `server/src/dompet.ts`, `koleksi.ts` | Poin dan koleksi tiap pemain di SQLite, dan alamat `POST /koleksi` |
| `client/src/Koleksi.tsx`, `koleksi.ts`, `koleksi.css` | Halaman koleksi, buka peti, dan kartu poin di halaman hasil |
| `client/src/kosmetikart.ts`, `Dress.tsx` | Gambar semua item (SVG), dan pemasangannya di meja lewat CSS |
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

Aturan rumah UNO dan paketnya ada di `uno-rules.ts`, permainannya di `satu.ts` (id gamenya di kode tetap `satu`). Isi tangan pemain lain tidak pernah dikirim ke client; semua state keluar lewat `viewFor()` di `CardRoom.ts`.

## Kosmetik

- Poin dibagikan server di akhir ronde (`reward()` di `CardRoom.ts`), untuk orang yang main sampai selesai. Dengan minimal dua orang (koleksi berbeda), bot tidak dihitung di peringkat. Melawan bot saja, poinnya dikali bobot tingkat botnya (`BOT_RATE`); bot tambahan di meja menambah bonus lawan sebesar bobotnya. Yang lebih dari separuh gilirannya habis waktu tidak dapat.
- Rumusnya `pointsFor()`: 3 poin tiap menit perkiraan lama main (`minutesOf()`), dikali bonus lawan dan peringkat. Game atau mode baru dihitung 20 menit sampai dicantumkan di `MINUTES`.
- Undian peti ada di `draw()`, dan selalu terjadi di server sebelum animasinya mulai.
- Pemain dikenali dari `meja.device` di localStorage. Itu kunci koleksinya, jadi jangan pernah dikirim ke pemain lain; di database cuma sidik SHA-256-nya. Kode pindah HP membuka koleksi yang sama.
- Seluruh fitur ini mati sendiri kalau `/data` bukan volume, supaya koleksi tidak hilang tiap deploy. `/health` menampilkannya sebagai `koleksi`. Untuk mencoba di komputer sendiri: isi `DATA_DIR` dan `KOSMETIK=1`.
- Akun (`akun.ts`, `Akun.tsx`): nama dan sandi, tanpa email. Tamu bisa main semuanya; mendaftar menjadikan koleksi tamunya milik akun itu. Masuk menautkan browser ke koleksi akun; koleksi tamu digabung kalau dicentang, atau disisihkan (`perangkat.tamu`) dan kembali saat keluar. Sandi disegel dengan scrypt. Lupa sandi memakai kode 12 huruf yang sama dengan kode pindah HP; kodenya berganti dan browser lain keluar tiap sandi diganti. Percobaan dibatasi per alamat dan per nama, di memori.
- Item baru: tambah namanya di `ITEMS` dan gambarnya di `kosmetikart.ts` (kosmetik yang khusus satu game, yaitu warga Kampung, gerbong Kereta, piring Padang, alas Permata, buah catur, dan stik billiard, gambarnya di `kosmetikgame.ts`). Nama yang sudah dirilis jangan diganti, karena id-nya dibuat dari situ. Corak kartu UNO harus tembus pandang supaya warnanya tetap terbaca.
- Alas Permata juga terpasang lewat `Dress.tsx`. Kereta, Nasi Padang, Permata, dan Kampung tidak punya `.plate`, jadi bingkai namanya jadi garis tepi di panel pemain (juga di `Dress.tsx`).
- Punggung kartu, corak UNO, dan bingkai nama terpasang sendiri di layar yang memakai `data-seat`, `.back`, dan `.plate`. Semua bunyi peti dan koleksi ada di `client/src/casesound.ts`. Rumah, pion, dan dadu 3D ada di `client/src/skins3d.ts`; layarnya memakai `wornBy()` dan `dieOf()` dari `worn.ts`. Pion di Ular Tangga memakai gambar yang sama. Papan datar Monopoly dan Ludo (perangkat tanpa 3D) tetap memakai rumah dan pion biasa.

## Tingkat bot

Host memilih **Mudah**, **Sedang** (bawaan), atau **Sulit** di lobby, berlaku untuk semua bot di meja dan tetap saat ganti game. Catur punya satu lagi di bawahnya, Pemula. Ular Tangga tanpa kartu iseng murni untung-untungan dan Kartu Receh soal selera, jadi di sana tidak ada pilihannya. Kursi manusia yang ditinggal selalu dimainkan setingkat Sedang. Nama bot diacak dari daftar di `bots.ts` dan tidak pernah kembar di satu meja.

- Bot Sulit lebih banyak berpikir, bukan mengintip: yang tidak terlihat olehnya diacak ulang dulu (`blur`), baru tiap pilihan dicoba di banyak salinan permainan (`ponder`). Jumlah langkah yang dicoba dibatasi supaya server tidak tertahan; di simulasi keputusan terlama sekitar 0,3 detik.
- Di game yang banyak untung-untungannya bedanya tipis. Di simulasi berempat (25% kalau sama kuat) satu bot Sulit di antara tiga Sedang menang sekitar 31% di UNO dan 29% di Ludo, tapi 55% di Halma.
- `server/test/duel.ts` mengadu dua tingkat di game apa saja; `duel.test.ts` memastikan Sulit mengalahkan Mudah (di UNO: Mudah kalah dari Sedang, karena bedanya tipis).

Menambah game: terima tingkatnya di `bot(id, level)` (juga `react` dan `crew` kalau ada). Mudah biasanya cukup `if (slips(level, this.rng, 0.6))` lalu pilih langkah acak. Untuk Sulit, tulis `blur(id, rng)` yang mengacak semua yang tidak terlihat oleh pemain itu, lalu `ponder(this, id, pilihan, this.rng, { steps })`. Tesnya ikut jalan sendiri untuk game baru. Kalau tingkatnya memang tidak ada artinya, daftarkan alasannya di `NO_LEVEL`.

## Game panjang

Garis Depan bisa makan berjam-jam, jadi beberapa hal berbeda dari game lain (`patient` dan `keepMs` di kontrak `Game`): yang koneksinya putus tetap diberi waktu giliran penuh, mejanya disimpan 3 hari, dan bisa dijeda. Meja yang dijeda tidak menjalankan waktu, dan yang pergi tetap memegang kursinya. Satu orang paling banyak memegang 3 meja yang rondenya belum selesai.

## Aturan UNO

- Cocokkan warna atau simbol. Kartu bebas boleh kapan saja. Tidak punya? Ambil satu; kalau cocok boleh langsung dimainkan, atau lewat.
- Sisa satu kartu, tekan **UNO!** Kalau lupa, tombol besar muncul di tengah meja: **UNO!** di layarmu, **Tangkap!** di layar yang lain. Yang duluan menang; kalau tertangkap kamu dapat 2 kartu. Rebutannya habis begitu pemain berikutnya jalan. Bot menunggu 3,4 detik sebelum jalan, dan ikut berebut setelah 1,6 sampai 3,2 detik.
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

## Aturan Gundu

- Berdua. 13 gundu taruhan (atau 7, atau 21) disebar di dalam lingkaran. Sentilan pertama dari garis, boleh di titik mana saja sepanjang garis.
- Gundu yang berhenti di luar lingkaran jadi milik penyentil. Kena gaco lawan: rampas 1 gundunya (sekali tiap giliran).
- Berhasil berarti dapat satu sentilan lagi dari tempat gacomu berhenti, paling banyak 2 sentilan tiap giliran.
- Meleset dan gacomu berhenti di dalam lingkaran (nyangkut): gaco kembali ke garis, dan 1 gundumu balik ke lingkaran.
- Duluan dapat lebih dari separuh menang. Setelah 80 sentilan, yang terbanyak menang.
- Aturan dan bot di `server/src/gundu.ts`, gerak gundunya di `gundu-rules.ts` (dipakai server dan client, tanpa sin/cos di `simulate()`), layarnya `client/src/Gundu.tsx`.

## Aturan Duel Pendekar

Game orisinal: adu jurus satu lawan satu, dek disusun sendiri. Kartu dan aturannya di `server/src/duel-cards.ts` (dipakai server, bot, dan layar, jadi teks kartu selalu cocok), layarnya `client/src/Duel.tsx`.

- Tiap pendekar memilih satu dari empat perguruan (Macan, Penyu, Welang, Elang), lalu menyusun 20 kartu dari jurus perguruan itu dan jurus umum, paling banyak 2 yang sama. Dek terakhir diingat di HP (`meja.dek`).
- Tiap babak keduanya memilih satu kartu diam-diam dan dibuka bersamaan. **Serang** memotong **Siasat**, **Siasat** menembus **Tangkis**, **Tangkis** menahan **Serang**. Atau **tarik napas** untuk tenaga dan kartu tambahan.
- Nyawa 32 (Kilat 20). Di simulasi bot selesai di sekitar 7-12 babak.
- Bot tidak membaca tangan atau pilihan lawan: ia menebak dari kartu yang belum keluar. Sulit mencampur pilihannya supaya tidak bisa ditebak.
- Mengubah angka kartu: cek lagi keseimbangan antar perguruan dengan `duel()` di `server/test/duel.ts`, dan naikkan `rev` di `GAMES`.

## Aturan Capsa

- 13 kartu per orang. Urutan angka 3 sampai A, lalu 2 paling tinggi. Lambang: wajik < keriting < hati < sekop.
- Pemegang 3 wajik membuka dan wajib memakainya. Kalau kurang dari 4 orang, pemegang kartu terendah yang terbagi.
- Kombinasi: satuan, pair, tris, dan 5 kartu (straight < flush < full house < four of a kind < straight flush). Jumlah kartu harus sama dengan yang di meja.
- Kartu 2 tidak bisa masuk straight; yang tertinggi 10-J-Q-K-A.
- Sudah lewat berarti tidak bisa main lagi sampai meja bebas.
- Kartu habis duluan menang. Giliran 40 detik.

## Aturan Blackjack

- Chip virtual, modal 1000. Satu ronde 8 tangan, taruhan 10-500, chip terbanyak menang.
- Bandar berhenti di 17. Blackjack dibayar 3:2. Bisa double dan split sekali. Tidak ada asuransi.

## Aturan Monopoly

- 40 petak: 22 lahan dalam 8 warna, sisanya stasiun, utilitas (sewanya kelipatan dadu), pajak, dan kartu. Tiap tema punya letak, jumlah, dan 18 kartu pasif sendiri (WNI Simulator 40, dibagi dua tumpukan); empat pojoknya sama. Modal 1500, gaji 200 tiap lewat start, kecuali tema yang punya angka sendiri.
- Tema: Normal, WNI Simulator (Easy dan Hardcore), IT Daily, Corporate, Anak Kos, Jalanan Jakarta, dan Map Hidup (Arcade, Gunung Api, Dungeon, Bajak Laut, Kota Zombie, Stasiun Luar Angkasa).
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
- WNI Simulator punya dua mode, masing-masing satu entri di `THEMES` dengan `family` yang sama. **Easy: Juragan Sawit** (`sawit`): modal 2500, gaji 300, pajak 50, kartu Sawit dan Orang Dalam. **Hardcore: Pejuang Tanggal Tua** (`wni`): modal 1000, gaji 150, pajak 150, tertahan sampai 3 giliran, kartu Nasib dan Keluh Kesah. Tiap mode punya dua tumpukan (`decks`), masing-masing 20 kartu pasif ditambah satu lembar tiap kartu aksi. Di teks papan, `C` = tumpukan pertama dan `K` = tumpukan kedua. Efek yang cuma ada di sini: semua lawan dilewati, semua pemain nyasar ke petak acak, uang dua pemain dibagi rata, dan petak kosong termurah diambil negara. Nama mode dan keterangannya di lobby sengaja netral, dan kartunya tidak menyebut orang, partai, atau kasus nyata. Semua teksnya karangan sendiri, jangan menyalin kartu dari game lain.
- Kartu pasif langsung berlaku: dapat atau bayar uang, patungan, pajak kekayaan, gaji, pindah petak, penjara, rumah roboh.
- Tagihan lebih besar dari uang: pemain memilih menjual petak (0,8x sewanya) atau pinjam. Pinjam cuma sekali seumur permainan: semua uangnya jadi milik penagih, sisa tagihan lunas, uangnya 0. Kalau menjual semua petak pun tidak cukup dan pinjaman sudah dipakai, dia bangkrut: uangnya ke penagih, petaknya kembali ke bank. Ada tombol jual otomatis yang menjual petak secukupnya. Kalau waktunya habis, otomatis pinjam; petak baru dijual otomatis kalau pinjaman sudah dipakai.
- Tema baru: tambah satu entri di `THEMES`. Papannya ditulis per sisi sebagai teks, lihat `lay()`.

## Aturan Jalur Rempah

Game orisinal bergaya dagang dan membangun di papan segi enam; nama, tema, peta, kartu, dan gambarnya bikinan sendiri. Panduan untuk pemain ada di dalam game, dari lobby atau tombol **Panduan** di meja.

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
- Barang: kayu, garam, padi, cengkih, pala. Harganya di `COST`. Kampung 1 poin, bandar 2 poin, jalur lewat sisi petak, dan di kepulauan juga menyeberang laut.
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
- Koin: tiap lemparan tanpa panen dapat 1 (paling banyak 6), dan 3 koin dibelikan satu barang apa saja, kecuali Pasar hidup menyala.
- Angka 7: yang memegang lebih dari 8 barang membuang separuh, lalu pelempar memindahkan perompak dan merampas 1 barang.
- Suasananya ada di `RempahLife.tsx` dan `rempah.css`: ombak, awan, pedagang di jalur terpanjang tiap pemain, hewan laut, dadu besar, waktu pagi-siang-senja-malam yang berganti tiap `TURNS_PER_TIME` giliran, asap dan kapal tambat di kampung (`RempahGrow.tsx`), angka dan bunyi panen per barang, serta tanda tegang (tepi jingga, musik lebih cepat) saat ada yang tinggal 2 poin. Semuanya cuma hiasan. Yang bergerak terus hanya boleh `transform` dan `opacity` di elemen HTML, bukan isi SVG, supaya ringan di HP. Berhenti setelah 2 menit tanpa sentuhan, dan mati kalau perangkatnya meminta kurangi gerakan. Hujan, badai, dan musim cuma memudar atau melayang di tempatnya: garis yang meluncur di seluruh layar pernah bikin pemain mual. Pengaturan **Gerakan latar** (`still.ts`) menghentikan semuanya.
- **Mode tim** (`tim`): 2 lawan 2 atau 3 lawan 3, pemain ke-i ada di tim i % 2. Poin satu tim digabung dan targetnya dari `teamGoal`. Sekali tiap giliran boleh mengirim sampai 3 barang ke teman. Teman saling melihat isi tangan, kartu, dan misi; perompak dan Upeti tidak merampas teman, dan kampung teman tidak memutus jalur. Berlima tidak bisa (`minFor`).
- **Kartu tambahan** (bertanda `more` di `CARDS`, dinyalakan satu-satu) dan **Kartu gratis** (`gratis`), bonus tanpa membeli per ukuran (`GIFTS`): Kecil dadu 1-1 atau 6-6; Sedang membangun bandar; Besar bandar dan pulau baru; Kerajaan ditambah kampung di pelabuhan. Harta Karun dan Mandor Jalan ada di semua ukuran, Ekspedisi di Besar dan Kerajaan, Lumbung Raja di Kerajaan.
- **Peristiwa** (opsional, `HAPS`, kumpulannya per ukuran di `HAP_POOL`): satu kejadian berlaku penuh di putaran 3, 6, 9, dan seterusnya, diumumkan satu putaran sebelumnya. Musim Subur dan Kemarau mengacak satu barang. Sebagian menggeser angka petak dan menetap (`shifted`): Tanah berputar (6 tukar 5, 8 tukar 9), Angka besar naik, Angka kecil naik, Pupuk subsidi (tiap pemain menaikkan 1 petaknya di gilirannya), dan Sengketa lahan (menurunkan 1 petak lawan). Rotasi tanam menukar angka petak sendiri dengan sebelahnya, Musyawarah pulau menaikkan semua petak barang pilihan terbanyak, dan Lelang tanah menaikkan petak penawar tertinggi dua tingkat. Serangan wereng dan Panas terik membuat petak angka tertentu gagal panen (`barren`). Yang keluar cuma yang dinyalakan host, diundi menurut bobotnya, dan kejadian yang sama baru bisa keluar lagi setelah separuh yang menyala lewat (`drawable`, yang juga menahan pasangan berlawanan seperti Musim Subur dan Kemarau supaya tidak berurutan). Petak yang baru naik tidak bisa diturunkan kejadian lain selama `HOLD` (6) putaran dan sebaliknya, termasuk oleh capek dan gunung; yang dipilih pemain sendiri selalu jadi. Semua perubahan angka lewat `renumber`.
- **Misi rahasia** (`misi`, `QUESTS`): tiap pemain dapat satu misi berbeda, nilainya 2 poin, dan tidak hilang setelah tuntas. Targetnya per ukuran peta, disetel lewat simulasi supaya tuntas di 22-78% permainan bot berempat. Misi lawan baru dikirim ke client setelah tuntas atau ronde selesai, dan bot juga tidak tahu.
- Barter: ditawarkan ke semua lawan sekaligus. Semua menjawab dulu; kalau lebih dari satu yang mau, penawar memilih. Paling banyak 3 tawaran tiap giliran.

## Aturan Jagat Rempah

Jalur Rempah versi petualangan, game terpisah supaya Jalur Rempah tetap sederhana. 4-6 pemain (bot ikut dihitung), satu peta saja (Kerajaan): 120 petak darat, dua kali Kerajaan di Jalur Rempah, berupa pulau-pulau besar yang dipisah selat selebar satu petak. Target 40 poin (atau 30, 55), meja bisa dijeda 3 hari. Aturan dasarnya sama, ditambah ini (angkanya di `jagat-data.ts`):

- **Tombol Auto** (di pojok peta), khusus yang punya akun: giliranmu dimainkan bot, tiap langkah diundi antara tingkat Mudah dan Sedang, sampai tombolnya dimatikan atau kamu bermain sendiri. Tamu diajak masuk atau daftar dulu. Giliran otomatis dihitung seperti giliran terlewat, jadi kalau lebih dari separuh, ronde itu tidak dapat poin koleksi.
- **Sarang monster**: 6 petak bergambar gua. Monster cuma keluar dari sana (naga dari sarang di pulau terbesar), dan kampung pertama tidak boleh di dekatnya.
- **Jagoan** berjalan 3 petak darat. Ke pulau lain cuma lewat jembatannya sendiri.
- **Petak tambang** menghasilkan empat logam: besi, perunggu, perak, emas, disimpan terpisah dari barang (paling banyak 10 tiap jenis). Kampung di sebelahnya baru dapat hasil setelah **buka galian** (1 kayu, 1 padi, sekali tiap tambang). Hasilnya selalu 1, bandar tidak membuatnya dobel. Isinya dipakai bersama: besi 8 (angka 5, 6, 8, 9), perunggu 6 (4, 5, 9, 10), perak 5 (3, 4, 10, 11), emas 4 (2, 3, 11, 12). Kampung pertama tidak boleh menempel ke perak atau emas.
- **Tambang habis** bisa digali lebih dalam dalam 2 putaran: tingkat 2 seharga 3 koin + 1 padi, tingkat 3 seharga 5 koin + 2 padi (bisa membangunkan genderuwo). Isinya separuh dan cuma untuk yang membayar. Kalau tidak, atau tingkat 3 habis, petaknya jadi petak rempah dan tambang baru muncul di tempat lain.
- **Nilai logam**: dijual 3, 4, 6, 9 koin. Di pasar 2 besi atau perunggu, atau 1 perak atau emas, jadi 1 barang; membeli besi atau perunggu harganya dua kali. Perak dan emas tidak bisa dibeli. Logam bisa ikut dibarter antar pemain.
- **Jagoan bisa gugur**: nyawanya cuma pulih di petak sebelah bangunan sendiri atau dengan ramuan. Kalau habis, level dan perlengkapannya hilang, dan yang baru direkrut seharga 1 garam dan 1 padi.
- **Area serang monster** ditandai merah dan dihantam di awal putaran berikutnya (babi 1 petak, genderuwo 3 petak berselang, naga 2 petak menyerong, gurita sekelilingnya): jagoan terluka. Selain babi, hantamannya juga mengambil 1 barang dari pemilik bangunan di situ yang memegang lebih dari 6, paling banyak sekali tiap putaran.
- **Jurusan kampung**: selain jadi bandar, kampung bisa jadi **bengkel** (membuat tombak, zirah, ramuan, dan satu jenis barang jadi) atau **benteng** (monster tidak bisa masuk dan yang dekat dipanah). Masing-masing paling banyak 2. **Keraton** ada di semua ukuran, seharga 2 padi, 1 cengkih, 1 pala, 1 besi, dan 1 emas.
- **Jagoan** berjalan di papan, melawan babi hutan, genderuwo, dan naga, lalu naik level. Monster menghentikan panen petak yang ditempatinya.
- **Kota dagang** (`jagat-dagang.ts`): 4 kota netral di petak yang tidak panen, berjauhan. Tiap kota punya harga sendiri untuk 5 barang (1-4 koin) dan 4 barang jadi (0,7 sampai 1,3 kali harga rata-rata). Tiap terjual turun 1 (barang) atau 2 (barang jadi), pulih 1 tiap putaran, dan tiap putaran dua kota bisa bertukar selera untuk satu barang.
- **Karavan**: satu tiap pemain, muat 4, cuma lewat jalur dan jembatan sendiri dari bangunan terdekat, jalan sendiri 3 ruas tiap awal putaran, tambah 1 koin tiap 2 ruas. Uangnya bisa dibelanjakan sampai 3 hasil kota (mulai 1 koin). Kalau berhenti di dekat petak hantaman monster separuh muatannya hilang, dan perompak yang mendarat di dekatnya mengambil 1. Aman kalau jagoannya mengawal atau ada di sebelahnya. Kalau jalurnya putus, cari jalan lain atau muatannya pulang.
- **Barang jadi**: Perkakas (2 kayu, 1 besi), Gong (1 garam, 2 perunggu), Cincin Perak (1 cengkih, 2 perak), Kalung Emas (1 pala, 2 emas). Barang pertama yang dibuat jadi keahlian bengkel itu selamanya. Bisa dibarter, atau dijual di tempat separuh harga.
- **Bazaar** tiap 4 putaran di satu kota yang diumumkan sebelumnya: karavan yang sampai di putaran itu dapat dua kali lipat untuk perhiasan, satu setengah kali untuk barang jadi lain. **Pesanan kota**: tiga terbuka, masing-masing 2 barang jadi (separuhnya kembar), 2 poin, paling banyak 3 kali tiap pemain. 20 koin bisa ditukar 1 poin gelar (paling banyak 3).
- **Laut** (Besar dan Kerajaan) membawa arus, badai keliling, dan gurita yang dulu ada di Jalur Rempah, selain kolam ikan dan harta hanyut.
- **Perlindungan rampok**: yang kena 100% tanpa perlindungan, 85% dengan bandar, 70% dengan benteng, 50% dengan brankas (2 besi + 1 perak, sekali, butuh benteng). Cuma yang terbaik yang dipakai. Untuk angka 7 persennya mengurangi barang yang hilang dari separuh yang terancam (pegang 16: hilang 8, 7, 6, atau 4), untuk perompak jadi peluang berhasilnya. Hantaman monster dan pencegatan karavan tidak terpengaruh.
- **Gempa** (`jagat-alam.ts`): diumumkan satu putaran sebelumnya dengan retakan di satu wilayah, lalu 3 pasang petak di situ bertukar angka 3 putaran dan kembali. Tiap pasang ada bangunannya, selisihnya paling sedikit 2 titik, dan yang rugi di peristiwa sebelumnya tidak dirugikan lagi.
- **Pancaroba**: angka di seluruh peta teracak 3 putaran, misalnya semua petak 12 jadi 5. Tidak pernah bersamaan atau dua kali berturut-turut, jeda antar peristiwa 2-3 putaran. Tambang tidak ikut, dan tambang baru menunggu sampai angkanya kembali. Bot menimbang tempat membangun dari angka aslinya (`lasting`).
- **Badai** di peta ini selebar dua petak ke segala arah.
- **Jembatan** (jalur laut) yang berada di dalam badai bisa hanyut di akhir putaran, peluangnya 40%, atau 8% kalau diperkuat 1 besi.

## Aturan Werewolf

- 6-12 pemain. Serigala: 1 (6-7 orang), 2 (8-10), 3 (11-12). Selalu ada 1 Penerawang dan 1 Penjaga. Susunan **Rame** menambah Pemburu, dan Dukun mulai 7 orang.
- Malam: semua orang memilih bersamaan, warga juga (cuma tebakan, masuk rekap), supaya yang sibuk dengan HP tidak ketahuan perannya. Suara serigala terbanyak yang berlaku; kalau seri, pilihan orang mengalahkan pilihan bot.
- Penjaga tidak boleh menjaga orang yang sama dua malam berturut-turut. Santet Dukun menembus penjagaan dan cuma sekali. Pemburu yang gugur boleh membawa satu orang.
- Siang 1, 2 (bawaan), atau 4 menit, dipercepat kalau semua orang yang hidup menekan "Langsung memilih". Suara terbanyak diusir; imbang atau kebanyakan lewat berarti tidak ada. Peran yang gugur dibuka.
- Warga menang kalau serigala habis, serigala menang kalau jumlahnya sama dengan sisa warga. Yang sudah gugur ikut menang bersama pihaknya. Di simulasi antar bot, warga menang 52-69%.
- Peran orang lain tidak pernah dikirim ke client sebelum dia gugur, termasuk ke pemain yang sudah gugur. Obrolan serigala dan obrolan arwah juga disaring di server.
- Bot tidak membaca obrolan. Mereka memakai tombol "Curigai", pengakuan penerawang, dan catatan pemungutan suara.

## Aturan Tebak Gambar

- 3-8 pemain, 1-3 putaran (bawaan 2), 60, 80 (bawaan), atau 120 detik per gambar. Penggambar memilih satu dari tiga kata dalam 15 detik.
- Menebak benar 40-100 poin tergantung sisa waktu, yang pertama +20. Penggambar dapat rata-rata poin semua penebak. Sepertiga huruf dibuka bertahap di separuh dan seperempat waktu terakhir.
- **Tantangan acak** (opsional, ubin di lobby): Satu warna, Irit tinta, Sekali tarik. Tiap gambar mengundi satu dari yang menyala. Batasnya ada di `allow()` di `gambar-data.ts`, dipakai server dan layar penggambar; isi tinta `INK_MAX`, dihitung dari goresan yang masih terlihat, jadi membatalkan goresan mengembalikan tintanya.
- Kanvas kosong selama 25 detik, atau penggambarnya terputus sebelum mulai: gilirannya dilewati.
- Goresan dikirim lewat pesan `live` tiap 80 ms (`quick()` dan `packets()` di kontrak Game), bukan lewat isi meja. Yang baru masuk meminta isi lengkapnya. Kata rahasia hanya ada di `view()` penggambar dan yang sudah menebak benar.
- Bot menggambar 44 benda dari `doodles.ts`, dan menebak dari jumlah huruf serta huruf yang terbuka; bot tidak melihat gambarnya. Kena tantangan, gambarnya disesuaikan (`bend()`) dan dipilih dari yang tetap jelas (`repertoire()`). Kata baru: tambah di `WORDS`.

## Aturan Mahjong

Panduan lengkap untuk pemain ada di dalam game (`client/src/Guide.tsx`), dibuka dari lobby atau tombol **Panduan** di meja.

- 136 ubin tanpa bunga. Menang dengan 4 set + 1 pasang, atau 7 pasang. Tidak ada syarat fan minimum.
- RON (menang dari buangan) mengalahkan PON/KAN, dan PON/KAN mengalahkan CHI. CHI hanya dari pemain sebelum kamu. TSUMO = menang dari ubin yang diambil sendiri.
- RIICHI: tangan tertutup dan tinggal menunggu satu ubin. Buangannya direbahkan, tangan terkunci, ubin berikutnya dibuang otomatis, dan menang dapat 1 fan tambahan. Minimal sisa 4 ubin.
- Tidak ada dora dan furiten.
- Satu ronde = satu tangan. Fan hanya dihitung untuk dipamerkan, bukan poin berjalan.

## Aturan Gaple

- Domino 28 batu, 7 per orang, tidak ada ambil batu. Balak tertinggi jalan duluan.
- Yang tidak punya batu cocok otomatis lewat. Kalau buntu, titik paling sedikit menang.

## Aturan Remi

- 7 kartu. Ambil dari tumpukan atau pungut buangan teratas, lalu buang satu. Tanpa joker.
- Tutup kalau semua 7 kartu masuk seri (minimal 3, satu lambang) atau kembar 3-4. Tumpukan habis: sisa paling kecil menang.
- As bisa di bawah (A-2-3) atau di atas (Q-K-A).

## Aturan Poker

- Texas Hold'em no-limit, modal 1000 chip, 12 tangan. Blind 10/20, naik dua kali lipat tiap 4 tangan. Side pot dihitung.

## Aturan Ludo

- Satu pion sudah di luar sejak awal. Angka 6, makan, atau sampai rumah = jalan lagi. Tiga kali 6 berturut-turut hangus.
- Petak bintang dan petak keluar aman. Masuk rumah harus pas.

## Aturan Congklak

- 7 biji per lubang, searah jarum jam. Berhenti di lubang berisi: ambil dan lanjut. Di lumbung sendiri: jalan lagi. Di lubang kosong sendiri: nembak seberang.
- Langkah pembuka tidak dapat giliran tambahan, dan maksimal 2 tambahan per giliran. Tanpa batas ini, simulasi menunjukkan yang jalan duluan selalu menang.

## Aturan XOX

- **Normal**: papan 3x3 klasik. Papan penuh diulang tanpa poin. Duluan 3 poin; setelah 9 papan, poin terbanyak menang.
- **Tanda hilang**: papan 3x3, tiap pemain cuma punya 3 tanda, yang ke-4 menghapus yang paling lama. Duluan 3 poin.
- **Unlimited 5 row**: papan tumbuh terus, 5 berjajar menang.

## Aturan Ular Tangga

- Papan 100 petak. Tiap ronde dapat 4-9 tangga dan 4-9 ular dengan letak dan arah acak. Papan yang terlalu cepat atau terlalu lama dibuang.
- Dadu 6 lempar lagi, paling banyak tiga lemparan berturut-turut. Harus pas di 100; kelebihan memantul mundur.
- **Kartu iseng** (opsional, dinyalakan host di lobby): tiap pemain mulai dengan 3 kartu acak dan boleh memainkan satu sebelum tiap lemparan. Berhenti di petak kado memberi satu kartu baru, paling banyak 4 di tangan. Isi tangan orang lain tidak dikirim ke client. Waktu tiap giliran jadi 30 detik.
  - Tukar Posisi, Dorong (lawan mundur 6 petak, ular dan tangga di sana tetap berlaku), Nina Bobo (lawan melewatkan satu giliran), Pasang Ular (turun 10 petak, menggigit siapa pun sekali, paling banyak 6 di papan), Kebal Ular (sekali), Dadu Akal (pilih angkanya), Dobel (maju dua kali lipat).
  - Aturannya di `server/src/ular-kartu.ts`, tampilannya di `client/src/ularkartu.tsx`. Bot punya tingkat hanya di mode ini, dan bedanya tipis karena dadunya tetap menentukan.

## Aturan Cangkulan

- 7 kartu per orang, satu kartu dibuka dari tumpukan. Semua wajib mengikuti lambangnya. As tertinggi, 2 terendah.
- Tidak punya lambangnya: cangkul, yaitu ambil dari tumpukan sampai dapat, lalu mainkan kartunya.
- Tumpukan habis: yang tidak punya harus mengangkut semua kartu di meja, dan pemain berikutnya bebas membuka.
- Kartu tertinggi memimpin putaran berikutnya dengan kartu bebas. Yang kartunya habis duluan menang. Setelah tumpukan habis, ronde dibatasi 24 putaran; yang kartunya paling sedikit menang.

## Aturan Truf

- 4 pemain, yang duduk berhadapan satu tim. Host menukar pasangan lewat pesan `pairs` (memutar tiga kursi selain host). 4 (bawaan), 8, atau 13 ronde; kalau seri ditambah satu ronde.
- Semua menebak bersamaan dengan satu kartu: angkanya jumlah trik (As 1; J, Q, K nol), lambangnya usul truf. Kartunya kembali ke tangan. Tebakan teman setim dijumlahkan.
- Penebak tertinggi menentukan truf dan membuka trik pertama. Seri: sekop, hati, keriting, wajik. Jumlah tebakan tidak boleh 13: penebak tertinggi menaikkan atau menurunkan tebakannya satu, jadi kedua tim tidak bisa sama-sama pas.
- Wajib mengikuti lambang. Truf baru boleh membuka trik setelah pernah keluar. Truf dimainkan terbuka.
- Pas: 10 + tebakan tim. Meleset: minus selisihnya. Tangan yang isinya cuma angka atau cuma gambar dan As dikocok ulang.
- Bot membagi kartu yang belum terlihat secara acak berkali-kali (6 di tingkat Sedang, 60 di Sulit) lalu memilih langkah yang rata-ratanya terbaik. Dia hanya memakai yang memang terlihat olehnya. Di simulasi, pasangan Sulit menang 67% lawan pasangan Sedang.

## Aturan Empat Satu

- 2-4 pemain, 4 kartu. As 11; K, Q, J, 10 bernilai 10. Satu lambang dijumlahkan, lambang lain dikurangkan.
- Ambil dari tumpukan atau buangan terakhir pemain sebelumnya, lalu buang satu. Yang diambil dari buangan tidak boleh langsung dibuang.
- Menutup hanya di awal giliran, dengan empat kartu selambang. Dapat 41 pas langsung mengakhiri ronde. Tumpukan habis: ambil buangan terakhir atau buka kartu.
- Nilai tertinggi menang, bukan yang menutup. Nilai sama: kartu terkecil yang lebih besar, lalu lambangnya.
- 1, 5 (bawaan), atau 10 ronde. Nilai tangan dijumlahkan, termasuk yang minus. Di simulasi bot satu ronde sekitar 5 putaran.

## Aturan Kartu Bom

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


## Aturan Desa Nelayan

Game orisinal penempatan warga, tanpa dadu. 2-4 pemain, 8 putaran (singkat: 6).

- Tiap pemain 3 warga. Bergantian mengirim satu warga ke satu tempat; tempat yang terisi tidak bisa dipakai sampai besok. Pantai selalu bisa dipakai, tapi hasilnya cuma 1.
- Satu tempat baru dibuka tiap putaran, urutannya diacak. Tempat hasil yang dibiarkan kosong menumpuk.
- Malam hari tiap warga makan 1 ikan atau padi; yang tidak kebagian mengurangi 3 poin.
- Delapan bangunan di Balai Desa memberi poin, dan sebagian menambah hasil atau warga. Yang pertama membangun dapat tambahan 2 poin.
- Angka (biaya, koin awal tiap urutan jalan) disetel lewat simulasi bot, ada di `nelayan-data.ts`.

## Aturan Juragan Permata

Game orisinal bertema toko perhiasan; nama, angka, kartu, dan gambarnya bikinan sendiri. Tidak perlu ngobrol. Panduan untuk pemain ada di dalam game.

- 2-4 pemain. Sampai 36 poin (singkat: 20), putarannya diselesaikan, lalu poin terbanyak menang. Kalau sama: kartunya paling sedikit, lalu sisa permatanya paling banyak, lalu yang jalan lebih belakang.
- Satu giliran satu langkah: ambil isi satu nampan (ada pemain + 1 nampan), atau beli satu kartu.
- Nampan yang diambil diisi 2 butir acak. Tiap giliran berakhir, nampan yang paling lama ditinggal dapat 1 butir, sampai 5.
- Perajin memotong harga satu jenis permata 1 butir. Perhiasan bernilai poin. Kurang 1 butir boleh diganti 2 butir apa saja.
- Kartu paling kanan di tiap baris 1 butir lebih murah, naik 1 tiap putaran belum laku, sampai 3.
- Empat keahlian: Pendulang, Penawar, Peti Jati, Penukar. Kotak muat 9 butir.
- Tiga pesanan terbuka (yang pertama 4 poin, menyusul 2) dan satu pesanan rahasia tiap pemain (4 poin). Pesanan rahasia lawan tidak dikirim ke browser sebelum terpenuhi.
- Yang jalan ketiga dan keempat mulai dengan 3 butir, yang lain 2. Di simulasi bot satu permainan sekitar 18 putaran (singkat: 11-12).

## Aturan Juragan Pasar

Game orisinal bertema pasar; nama barang, teks, dan gambarnya bikinan sendiri. Bisa dimainkan tanpa ngobrol, begitu juga Bohong Dong dan Kartu Receh.

- 2-5 pemain. Yang duluan punya 3 lapak lengkap menang (varian singkat: 2 lapak), dan menangnya di giliran sendiri.
- Tiap giliran: ambil 2 kartu (5 kalau tangan kosong), mainkan sampai 3 kartu, lalu sisakan paling banyak 7.
- Membayar dari laci atau barang di lapak, tanpa kembalian. Kalau kurang, serahkan semuanya. `payment()` di `pasar-cards.ts` mengusulkan bayaran yang paling hemat.
- Ogah! menolak tagihan atau serangan, dan boleh dibalas Ogah lagi.
- Isi tangan hanya dikirim ke pemiliknya. Bot berempat menyelesaikan satu permainan dalam 6-9 putaran (singkat: 4-6).

## Aturan Nasi Padang

Game orisinal: ambil satu hidangan, sisanya digeser ke sebelah. Semua memilih bersamaan, jadi hampir tidak ada yang menunggu, dan tidak perlu ngobrol.

- 2-6 pemain, 3 babak (singkat: 2). Baki berisi 7-9 hidangan menurut jumlah pemain, dan arahnya berbalik tiap babak. 35 detik per pilihan; habis waktu dipilihkan.
- Lauk butuh nasi: satu nasi untuk dua lauk, dan semua mulai dengan satu nasi. Lauk tanpa nasi cuma 1 poin.
- Dendeng 7, Rendang 5, Ayam Pop 4, Kepala Kakap 9 (3 kalau orang lain juga punya). Sambal +1 per lauk bernasi, kerupuk +1 per macam lauk bernasi, es teh 1. Sayur berbeda 1/4/9, perkedel 1/4/9.
- Kuat sampai 3 cabai; tiap lebihnya −2. Es teh menghapus 2 cabai.
- **Tambuah:** sekali per permainan, ambil dua sekaligus. Seri dimenangkan yang cabainya paling sedikit.
- Angka kartu ada di `server/src/padang-cards.ts`. Isi baki yang belum pernah lewat dan pilihan yang belum dibuka tidak dikirim ke siapa pun; bot Sulit menebaknya, bukan mengintip.

## Aturan Bohong Dong

- 3-6 pemain, 8 kartu tiap orang (Kilat 6). Yang kartunya habis duluan menang.
- Pembuka kotak memilih pengakuannya, dan semua kiriman 1-4 kartu berikutnya harus mengaku sama sampai kotaknya kosong. Nasi Campur cocok untuk pengakuan apa pun.
- Setelah tiap kiriman, siapa pun bisa menekan **Bohong!** selama 8 detik (Kilat 5). Yang salah mengangkut seisi kotak, yang benar memulai kotak berikutnya.
- Kartu di dalam kotak tidak dikirim ke siapa pun. Yang dibuka saat ada tuduhan cuma kiriman terakhir. Bot menebak dari kartunya sendiri dan jumlah kartu, bukan mengintip.

## Aturan Kartu Receh

- 3-10 pemain, sampai 3, 5, atau 8 poin. Jurinya bergantian tiap ronde; yang lain mengisi kalimat rumpang dengan satu atau dua dari 7 kartunya.
- Server mengacak urutan jawaban dan tidak mengirim pemiliknya ke siapa pun, termasuk juri, sampai pemenangnya dipilih.
- Pemain selain juri bisa menekan muka ketawa di jawaban orang lain. Sekali tiap permainan boleh mengganti seluruh kartu di tangan.
- Menambah kartu: hindari agama, suku, orang sungguhan, partai, dan kalimat yang bisa memancing emosi.

## Aturan Billiard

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

## Aturan Catur

- Aturan lengkap: rokade, en passant, promosi pilihan sendiri. Putih ditentukan lempar koin.
- Tingkat bot ada empat (Pemula, Mudah, Sedang, Sulit). Host juga memilih waktu tiap langkah (20 detik, 1 menit, 3 menit). Waktu habis: langkahnya dipilihkan.
- Seri: pat, posisi yang sama tiga kali, 50 langkah tanpa makan atau pion jalan, buah tidak cukup, atau sepakat. Tawaran seri berikutnya menunggu 5 langkah; bot setuju kalau posisinya tidak lebih baik.

## Aturan Perang Kapal

- Laut 10x10, armada 5, 4, 3, 3, 2. Kapal boleh bersebelahan. Menyusun paling lama 90 detik, lalu yang belum siap memakai susunan terakhirnya.
- Mode: **Beruntun** (kena = tembak lagi), **Klasik** (bergantian), **Salvo** (tembakan sebanyak kapal yang tersisa).
- Senjata khusus (opsional, ubin di lobby, bisa dipilih satu-satu), masing-masing sekali pakai: **Radar** mengintip 3x3 petak dan tidak menghabiskan giliran, **Bom area** menghantam 3x3 petak, **Torpedo** menyapu satu baris. Bom dan torpedo selalu mengakhiri giliran, juga di mode Beruntun. Mode mejanya jadi seperti `klasik-rbt`. Hasil radar hanya dikirim ke pemakainya.
- Letak kapal lawan baru dikirim ke browser setelah kapalnya tenggelam atau permainan selesai.

## Aturan Bangun Kampung

Game menyambung ubin; tema, isi ubin, angka, dan gambarnya bikinan sendiri. 2-5 pemain, bisa lawan bot.

- Tiap giliran: taruh satu ubin yang tepinya cocok, dan boleh menugaskan satu dari 7 warga ke wilayah di ubin itu yang belum dijaga. Keduanya dikirim dalam satu pesan.
- Kampung 2 poin tiap ubin dan sumur, jalan 1 tiap ubin ditambah 2 tiap warung, balai desa 9 kalau sekelilingnya penuh, beringin langsung 1 tiap ubin tetangga. Penjaga terbanyak dapat semuanya; kalau sama banyak semuanya dapat penuh.
- Di akhir, kampung yang belum jadi dihitung 1 tiap ubin, jalan tanpa bonus warung, dan petani 3 tiap kampung jadi yang menempel ke sawahnya.
- Mode **Normal** 64 ubin, **Kilat** 36 ubin acak tanpa petani. Ubin yang tidak muat di mana pun dibuang.
- Bot Sulit menghitung ubin yang belum keluar, seperti yang bisa dihitung siapa pun dari peta. Di simulasi menang sekitar 33% berempat lawan tiga Sedang.

## Aturan Halma

- Papan bintang 121 lubang, 2-6 pemain, 6 atau 10 pion. Geser satu lubang atau lompat beruntun, tidak ada yang dimakan.
- Pion yang sudah di sudut tujuan tidak boleh keluar lagi. Mulai putaran 30, pion lawan yang belum pernah keluar dari sudut tujuanmu tidak menghalangi kemenangan.
- Setelah 200 putaran yang paling dekat ke tujuannya menang. Di simulasi bot selesai di putaran 23-45.

## Aturan Macanan

Permainan tradisional Jawa; gambarnya bikinan sendiri. 2 pemain, bisa lawan bot.

- Papan kotak 5x5 berdiagonal dengan dua segitiga. Semua bidak bergeser satu titik mengikuti garis.
- Macan menerkam dengan melompati deretan orang dalam satu garis lurus, ganjil (1 macan) atau genap (2 macan), dan mendarat di titik kosong sesudahnya.
- **1 macan** lawan 21 orang (9 sudah di tengah): macan menang kalau orang tinggal 13. **2 macan** lawan 8 orang: macan menang kalau orang tinggal 4. Orang menang kalau semua macan terkepung.
- 80 langkah (dua pihak) tanpa terkaman setelah semua orang turun = seri.
- Host memilih perannya, atau diundi.

## Aturan Surakarta

- Papan 6x6 titik, 12 bidak tiap pemain. Geser satu titik ke delapan arah, atau makan.
- Makan: meluncur sepanjang garis melewati paling sedikit satu lingkaran sudut, tanpa melompati bidak, lalu mendarat di lawan.
- Menang kalau bidak lawan habis. 60 langkah tanpa ada yang makan: yang bidaknya lebih banyak menang.

## Aturan Mini Soccer

- 5 pion per tim. Bergantian menyentil satu pion sendiri: tarik ke belakang, lepas. 25 detik per giliran. Tenaganya melengkung: setengah tarikan baru sekitar 19%.
- Sebelum pertandingan, kedua pemain menyusun formasi bersamaan (45 detik). Habis gol semua kembali ke susunan itu. Hanya di wilayah sendiri, lingkaran tengah kosong, paling banyak 2 pion di kotak penalti. Susunan lawan baru terlihat setelah keduanya siap.
- Host memilih **Best of** 1-9 babak dan **First to** 1-10 gol per babak. Pertandingan berhenti begitu ada yang menang mayoritas babak; babak baru mulai dari 0-0 dan yang menendang duluan bergantian. Yang kebobolan mulai dari tengah. Satu babak dibatasi 20 + 20 x target gol tendangan; setelah itu gol terbanyak menang.

## Aturan Kereta Nusantara

Game orisinal bertema kereta barang; peta, kota, muatan, rute, teks, dan gambarnya bikinan sendiri.

- 2-5 pemain. Poin terbanyak menang. Di awal semua memilih rute rahasia bersamaan, paling sedikit 2 (dari 4; Kilat 3).
- Tiap giliran pilih satu: ambil semua kartu di satu dari tiga peron (lalu tiap peron bertambah satu, paling banyak 3), ambil 2 kartu tertutup, bangun satu jalur, atau lihat 3 rute baru dan simpan minimal 1.
- Jalur berwarna dibayar muatan sewarna, abu-abu satu jenis bebas, laut boleh campur tapi satu kartu lebih banyak. Masinis menggantikan apa pun. Poin jalur 1-5 petak: 1, 2, 4, 6, 9.
- Berempat atau berlima tiap jalur muat dua pemain, yang kedua membayar satu lebih.
- Dua **pesanan kilat** terbuka: yang duluan menyambung dapat poinnya.
- Rute rahasia yang tidak tersambung mengurangi poin. Yang cuma kurang satu jalur boleh numpang di jalur lawan dengan bayar 3 poin ke pemiliknya.
- Bonus keliling wilayah untuk jaringan terluas. Rel tinggal 2 atau kurang membunyikan peluit: putaran itu selesai, lalu satu putaran penuh lagi.
- Yang jalan ketiga sampai kelima mulai dengan 5 kartu, bukan 4. Di simulasi bot satu permainan 16-23 putaran (Kilat 11-15).
