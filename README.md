# Meja

Game meja dan kartu multiplayer di browser. Buat meja, bagikan link atau kode QR, lalu main bareng teman atau bot, tanpa memasang apa pun.

**Main di [game.satuinti.my.id](https://game.satuinti.my.id)**

![Halaman depan Meja](docs/gambar/halaman-depan.png)

## Fitur

- 43 game multiplayer, 14 game berdua satu HP, dan 24 game solo
- Bot dengan tingkat Mudah, Sedang, dan Sulit untuk mengisi kursi kosong
- Undangan lewat link, kode meja, atau QR
- Putus koneksi atau refresh bisa kembali ke kursi yang sama, dan meja tetap ada saat server di-deploy ulang
- Layout untuk HP dan laptop, tampilan gelap
- Obrolan meja, stiker, efek suara, dan musik latar
- Akun opsional (tanpa email) dan koleksi kosmetik

Rincian lengkapnya di [docs/fitur.md](docs/fitur.md).

## Daftar game

### Multiplayer

| Jenis | Game |
|---|---|
| Kartu dan ubin | UNO, Capsa, Blackjack, Poker, Remi, Cangkulan, Truf, Empat Satu, Gaple, Mahjong, Kartu Bom, Juragan Pasar, Bohong Dong, Kartu Receh, Nasi Padang, Juragan Permata, Duel Pendekar |
| Papan dan strategi | Monopoly, Jalur Rempah, Jagat Rempah, Bangun Kampung, Desa Nelayan, Kereta Nusantara, Garis Depan, Catur, Halma, Perang Kapal, Ludo, Ular Tangga, Congklak, XOX, Macanan, Surakarta, Pagar Labirin, Balik Warna |
| Rame-rame | Werewolf, Tebak Gambar |
| Ketangkasan | Billiard, Mini Soccer, Gundu, Mini Golf, Bowling, Perang Petasan |

Jumlah pemain tiap game terlihat di menu. Aturannya ada di [docs/aturan.md](docs/aturan.md).

### Main satu layar, berdua di satu HP (`/berdua`)

Hoki Meja, Adu Tank, Adu Cepat, Billiard, Mini Soccer, Gundu, Catur, XOX, Congklak, Balik Warna, Pagar Labirin, Macanan, Surakarta, dan Halma. Tanpa meja dan tanpa server, jadi bisa dimainkan tanpa internet.

### Main sendiri (`/sendiri`)

2048, Susun Balok, Pecah Bata, Tembak Gelembung, Nonogram, Sambung Pipa, Tebak Kata, Ular, Solitaire, Sudoku, Penyapu Ranjau, Sortir Warna, Menara Kartu, Turun Gua, Kepak Lebah, Lari Kancil, Susun Gedung, Geser Ubin, Matikan Lampu, Dorong Peti, Cari Pasangan, Banjir Warna, Ingat Urutan, dan Bongkar Sandi. Progres disimpan di perangkat, dan setelah sekali dibuka bisa dimainkan tanpa internet.

## Teknologi

- **Server:** Node.js, TypeScript, Colyseus (WebSocket), Express, SQLite
- **Client:** React, Vite, three.js untuk tampilan 3D
- **Deploy:** satu container Docker yang melayani API, WebSocket, dan file client

## Menjalankan di komputer sendiri

Butuh Node.js 22.13 ke atas.

```bash
npm ci
npm run dev
```

Client berjalan di http://localhost:5173 dan server di port 2567.

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server dan client dengan muat ulang otomatis |
| `npm test` | Tes server dan client |
| `npm run typecheck` | Pemeriksaan tipe |
| `npm run format` | Merapikan semua kode pakai Prettier |
| `npm run build` | Build produksi |
| `npm start` | Menjalankan hasil build |

### Variabel lingkungan

Semuanya opsional.

| Nama | Fungsi |
|---|---|
| `PORT` | Port server, bawaan 2567 |
| `DATA_DIR` | Folder penyimpanan meja dan koleksi. Di Docker bawaannya `/data`; kalau kosong tidak ada yang disimpan |
| `KOSMETIK` | Isi `1` untuk mencoba fitur koleksi di komputer sendiri (butuh `DATA_DIR`) |
| `VITE_SERVER_URL` | Alamat server, hanya kalau client di-host terpisah |

## Deploy

Build `Dockerfile`, buka port 2567, dan pasang volume di `/data` supaya meja dan koleksi tidak hilang saat redeploy. Jalankan satu replica saja. Langkah untuk Coolify ada di [docs/deploy.md](docs/deploy.md).

## Struktur proyek

```
server/   aturan game, bot, room, penyimpanan, dan tesnya
client/   antarmuka React; game solo di client/src/sendiri/
tools/    skrip pembuat soal dan pemasang musik
docs/     dokumentasi
```

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [Fitur](docs/fitur.md) | Semua yang bisa dilakukan di meja |
| [Aturan game](docs/aturan.md) | Aturan dan catatan implementasi tiap game |
| [Changelog Jagat Rempah](docs/changelog-jagat-rempah.md) | Riwayat perubahan Jagat Rempah, ditambah tiap rilis |
| [Arsitektur](docs/arsitektur.md) | Struktur file, tingkat bot, kosmetik dan akun, mode tanpa internet |
| [Deploy](docs/deploy.md) | Coolify, meja tahan deploy, client di Vercel |
| [Game solo](client/src/sendiri/README.md) | Cara menambah game solo |

Sebelum commit, jalankan `npm run format` supaya semua kode bergaya sama (Prettier, setelan bawaan).

Game baru: daftarkan di `server/src/games.ts`, tambah aturannya di `docs/aturan.md`, lalu lihat [Arsitektur](docs/arsitektur.md).
