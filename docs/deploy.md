# Deploy

## Coolify

1. Push repo ini ke Gitea/GitHub, lalu di Coolify: **New Resource**, pilih repo-nya
2. **Build Pack**: `Dockerfile`
3. **Ports Exposes**: `2567`
4. **Domain**: `http://game.satuinti.my.id` kalau TLS berhenti di Cloudflare Tunnel, atau `https://...` kalau Traefik yang memegang sertifikat
5. **Configuration > Persistent Storage > Add > Volume Mount**: Name `meja-data`, Destination Path `/data`. Di sini meja yang sedang main disimpan
6. Deploy, lalu cek `https://game.satuinti.my.id/health`. `"simpan":"volume"` berarti meja selamat saat redeploy, `"container"` berarti volumenya belum terpasang, `"tidak"` berarti foldernya tidak bisa ditulis

Tidak ada env yang wajib diisi. `PORT` (default 2567) dan `DATA_DIR` (default `/data` di container; kosong berarti tidak menyimpan) opsional.

Kalau tunnel sudah punya rule wildcard ke Traefik, tidak perlu rule ingress baru. Kalau muncul redirect berulang, domain di Coolify masih `https://` padahal tunnel mengirim ke Traefik lewat HTTP.

**Jalankan satu replica saja.** Meja yang sedang main ada di memory satu server; simpanannya di `/data` untuk pindah server.

## Meja tahan deploy

- Isi tiap meja (kursi, kartu, giliran, skor) ditulis ke SQLite `/data/meja.db` paling lama 1 detik setelah berubah. File ini berisi kartu semua orang dan kunci kursinya, jadi jangan dibagikan.
- Saat deploy, container lama (SIGTERM) menghentikan dan melepas semua mejanya, lalu yang baru langsung mengambilnya. Kalau server mati mendadak, penggantinya mengambil setelah 10 detik.
- Browser menyambung sendiri ke kursi yang sama, dan memuat ulang halamannya kalau versinya berubah. Ronde ditahan sampai semua kembali, paling lama 15 detik sejak orang pertama. Yang tidak kembali dalam 60 detik digantikan bot.
- Ronde yang disimpan dicoba dulu di salinannya sebelum diteruskan. Kalau bentuk gamenya sudah berubah, rondenya dibatalkan dengan kabar dan mejanya kembali ke lobby. Kalau **arti** datanya yang berubah (urutan petak, isi kartu), naikkan `rev` game itu di `GAMES`.
- Game baru: daftarkan class-nya di `CLASSES` (`games.ts`), dan jangan menyimpan fungsi di dalam isian class. `snapshot.test.ts` dan `restart.test.ts` otomatis mengujinya. `isian-aneh.test.ts` mengirim isian ngawur ke tiap game: periksa semua isian pesan (`need`) sebelum mengubah apa pun, dan pakai `Number.isInteger` untuk nomor.

## Client di Vercel (opsional)

Root Directory `client`, lalu isi env `VITE_SERVER_URL=https://game.satuinti.my.id`.
