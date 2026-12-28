# Game sendirian

Tiap game satu folder di `games/<id>/`. Tidak ada daftar yang perlu diubah: folder yang berisi `info.tsx` dan `main.tsx` langsung muncul di halaman depan (`/sendiri`), punya alamat sendiri (`/sendiri/<id>`), dan ikut disimpan `sw.js` untuk main tanpa internet. `games/2048/` contoh lengkapnya.

| File | Isi |
|---|---|
| `info.tsx` | Kotak di halaman depan: `export default {...} satisfies SoloInfo` (lihat `list.ts`; `kind` menentukan kelompoknya di halaman depan). Ikut diunduh semua pengunjung, jadi hanya impor `Art.tsx`, `save.ts`, `num.ts`; jangan `kit.tsx` atau data besar |
| `main.tsx` | Layar gamenya, `export default` sebuah komponen tanpa props. Baru diunduh saat dibuka |
| `rules.ts` | Aturan murni tanpa DOM dan React, dites di `client/test/<id>.test.ts` (`npm test -w client`) |
| `style.css` | Gaya, dengan awalan kelas sendiri supaya tidak bentrok. Ikuti variabel warna di `style.css` utama supaya tema gelap ikut jalan |

## Dari `kit.tsx`

- `<Frame id nums guide onNew ask onHold tools>`: kerangka layar. Papan (children) ada di kotak `container-type: size`, ukur dengan `cqw`/`cqh`. Tombol utama masuk `tools`, di jangkauan jempol. Bab pertama `guide` terbuka sendiri sekali saja.
- `<Result title score record nums party again onAgain>`: hasil akhir, ditaruh di dalam `<Frame>`.
- `load(id, RUN, cek)`, `save(id, RUN, x)`: permainan yang sedang jalan. Simpan tiap langkah; `cek` membuang simpanan yang bentuknya tidak dikenal. Selama ada, kotaknya bertuliskan "Lanjutkan".
- `finish(id, { mode, score, won, low })`: panggil sekali di akhir. Mencatat rekor dan rentetan menang, menghapus `RUN`, dan mengembalikan `record`. `stats(id, mode)` membacanya.
- `useSwipe(ref, arah, { chain })`: geser jari dan tombol panah. `useClock(jalan, mulai)`: jam yang berhenti saat tab ditinggal. `rng(benih)`, `today()`: acak harian.
- `fx((tone, noise) => ...)` dan `play("win")` untuk bunyi, `buzz(ms)` untuk getar, `shareText(teks)`, `Confirm`, `Modal`, `oops(pesan)`, `angka(n)`, `jam(ms)`, `calm()`.

Game arkade di kanvas pakai `useField` di `kanvas.ts`. Alat kecil lain: `shuffle` di `acak.ts`, `useSize` (ukuran papan dalam piksel) di `ukuran.ts`.

Lagu: taruh `client/src/musik/sendiri-<id>.mp3` lewat `tools/pasang-musik.ts`. Musik tidak ikut disimpan untuk dipakai tanpa internet.

## Tanpa internet

`sw.js` selalu meminta halaman ke server dulu dan hanya memakai simpanan kalau jaringannya gagal, jadi rilis baru langsung terpakai. Daftar filenya diisi `vite.config.ts` saat build. Semua yang dibutuhkan game harus ikut bundel (impor biasa atau `import()`); jangan `fetch` ke server. Ini hanya jalan di hasil build, bukan `npm run dev`.
