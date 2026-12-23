# Meja

Game kartu multiplayer di browser: **Satu!** (cocokkan warna/angka) dan **Capsa** banting. Satu server Node (Colyseus) melayani WebSocket sekaligus file client (React), jadi cukup satu container dan satu domain.

- 2-6 pemain (Capsa 2-4), bisa diisi bot
- Host memilih game di lobby, dan bisa ganti antar ronde
- Satu! punya tiga mode: Normal, Reverse, Attack
- Dua layout: landscape (laptop/tablet) dan portrait (HP)
- Refresh atau koneksi putus: kursi dan kartu tetap ada

## Jalankan lokal

Butuh Node 22+.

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
5. Deploy, lalu cek `https://game.satuinti.my.id/health`

Tidak ada env yang wajib diisi. `PORT` opsional (default 2567).

Kalau tunnel sudah punya rule wildcard ke Traefik, tidak perlu rule ingress baru. Kalau muncul redirect berulang, domain di Coolify masih `https://` padahal tunnel mengirim ke Traefik lewat HTTP.

**Jalankan satu replica saja.** State room ada di memory: redeploy atau restart membubarkan meja yang sedang main.

## Client di Vercel (opsional)

Root Directory `client`, lalu isi env `VITE_SERVER_URL=https://game.satuinti.my.id`.

## Struktur

| File | Isi |
|---|---|
| `server/src/satu.ts`, `capsa.ts` | Aturan main tiap game, pure function, tanpa socket atau timer |
| `server/src/combo.ts` | Kombinasi capsa, dipakai server dan client |
| `server/src/games.ts` | Penghubung room dan engine; game baru didaftarkan di sini |
| `server/src/CardRoom.ts` | Room: kursi, giliran, timer, bot, reconnect |
| `server/src/protocol.ts` | Tipe pesan yang dipakai server dan client |
| `client/src/Satu.tsx`, `Capsa.tsx` | Layar tiap game, masing-masing punya layout `Landscape` dan `Portrait` |
| `client/src/parts.tsx` | Bagian meja yang dipakai bersama |
| `client/src/net.ts` | Koneksi dan state client |

Aturan tiap mode Satu! ada di `RULES` di `satu.ts`. Isi tangan pemain lain tidak pernah dikirim ke client; semua state keluar lewat `viewFor()` di `CardRoom.ts`.

## Aturan Satu!

- Cocokkan warna atau simbol. Kartu bebas boleh kapan saja.
- Tidak punya? Ambil satu. Kalau cocok boleh langsung dimainkan, atau lewat.
- Sisa satu kartu, tekan **SATU!** Kalau lupa, pemain lain bisa menekan **Tangkap!** dan kamu dapat 2 kartu.
- Giliran 25 detik. Kalau habis, otomatis ambil kartu.
- **Reverse**: kartu balik dobel, dan +2/+4 bisa dipantulkan ke pengirimnya.
- **Attack**: +2/+4 bisa ditumpuk (+2 di atas +2, +4 di atas keduanya). Ambil kartu lewat mesin, isinya 0-5.

## Aturan Capsa

- 13 kartu per orang. Urutan angka 3 sampai A, lalu 2 paling tinggi. Lambang: wajik < keriting < hati < sekop.
- Pemegang 3 wajik membuka dan wajib memakainya. Kalau kurang dari 4 orang, pemegang kartu terendah yang terbagi.
- Kombinasi: satuan, pair, tris, dan 5 kartu (straight < flush < full house < four of a kind < straight flush). Jumlah kartu harus sama dengan yang di meja.
- Kartu 2 tidak bisa masuk straight; yang tertinggi 10-J-Q-K-A.
- Sudah lewat berarti tidak bisa main lagi sampai meja bebas.
- Kartu habis duluan menang. Giliran 40 detik.
