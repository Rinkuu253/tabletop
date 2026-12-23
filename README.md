# Meja

Game kartu multiplayer di browser. Satu server Node (Colyseus) melayani WebSocket sekaligus file client (React), jadi cukup satu container dan satu domain.

- 2-6 pemain, bisa diisi bot
- Tiga mode: Normal, Reverse, Attack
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
| `server/src/engine.ts` | Aturan main, pure function, tanpa socket atau timer |
| `server/src/CardRoom.ts` | Room: kursi, giliran, timer, bot, reconnect |
| `server/src/protocol.ts` | Tipe pesan yang dipakai server dan client |
| `client/src/Table.tsx` | Meja, layout `Landscape` dan `Portrait` |
| `client/src/net.ts` | Koneksi dan state client |

Aturan tiap mode ada di `RULES` di `engine.ts`. Isi tangan pemain lain tidak pernah dikirim ke client; semua state keluar lewat `viewFor()` di `CardRoom.ts`.

## Aturan

- Cocokkan warna atau simbol. Kartu bebas boleh kapan saja.
- Tidak punya? Ambil satu. Kalau cocok boleh langsung dimainkan, atau lewat.
- Sisa satu kartu, tekan **SATU!** Kalau lupa, pemain lain bisa menekan **Tangkap!** dan kamu dapat 2 kartu.
- Giliran 25 detik. Kalau habis, otomatis ambil kartu.
- **Reverse**: kartu balik dobel, dan +2/+4 bisa dipantulkan ke pengirimnya.
- **Attack**: +2/+4 bisa ditumpuk (+2 di atas +2, +4 di atas keduanya). Ambil kartu lewat mesin, isinya 0-5.
