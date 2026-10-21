# CodeLabz Quiz

Kuis real-time bergaya Kahoot untuk kelas: layar host, perangkat peserta, studio
soal, papan peringkat, laporan sesi, dan podium. Semua fitur yang tersedia
gratis tanpa paket premium.

## Stack

- React 18 + Vite 5
- Tailwind CSS 3
- Supabase (PostgreSQL, Auth, Realtime, RPC)
- three.js + @react-three/fiber untuk panggung 3D
- Express 5 opsional di `server/` untuk validasi tambahan saat pengembangan

## Kebutuhan

- Node.js 18 atau lebih baru
- npm
- Project Supabase

## Menjalankan secara lokal

1. Pasang dependensi:

   ```bash
   npm install --no-audit --no-fund
   ```

2. Salin templat environment, lalu isi nilainya:

   ```bash
   cp .env.example .env
   ```

   Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari dasbor Supabase
   (Project Settings > API). Jangan pernah memakai kunci `service_role` di
   frontend.

3. Jalankan migrasi database. Buka SQL Editor Supabase, lalu jalankan berkas di
   `supabase/migrations/` secara berurutan mulai `0001` sampai `0012`. Periksa
   migrasi yang sudah pernah dipasang sebelum mengulanginya.

   Migrasi `0012` mengaktifkan penegakan kunci lobi, penyimpanan karakter
   peserta ke server, dan penolakan jawaban yang terlambat atau bukan untuk
   soal yang sedang berjalan.

4. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

   Vite berjalan di `http://localhost:5173`; server Express opsional berjalan di
   `http://localhost:5000`.

Jika hanya ingin menjalankan frontend:

```bash
npm run dev:client
```

## Variabel environment

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Ya | URL project Supabase |
| `VITE_SUPABASE_ANON_KEY` | Ya | Kunci anon publik; izin dibatasi RLS |
| `VITE_API_URL` | Tidak | Alamat backend Express. Kosongkan bila tidak dipakai |

Berkas `.env` dan `.env.*` sudah di-ignore. Hanya `.env.example` yang boleh
masuk Git.

## Script

| Perintah | Keterangan |
| --- | --- |
| `npm run dev` | Jalankan Vite dan server Express bersama |
| `npm run dev:client` | Jalankan Vite saja |
| `npm run dev:server` | Jalankan server Express saja |
| `npm run build` | Build produksi ke `dist/` |
| `npm run preview` | Pratinjau hasil build |
| `npm run check:secrets` | Periksa berkas yang di-stage dari pola rahasia |
| `npm run hooks:install` | Pasang pre-commit hook penjaga rahasia |

## Struktur

```text
src/
├─ app/          routing dan daftar route
├─ assets/       logo dan model 3D
├─ components/   komponen UI, game, brand, dan layout
├─ data/         API Supabase, hook data, registry karakter
├─ features/     halaman per domain: landing, auth, dashboard, creator,
│                host, player, reports, groups, profile, system
└─ lib/          Supabase, auth, audio, gambar, sesi peserta, util
```

Project memakai struktur feature-based karena halaman dan domain permainannya
saling berbagi komponen, API, serta aturan permainan. Folder `server/` bersifat
opsional; frontend tetap berbicara langsung ke Supabase.

## Keamanan

- Jangan commit `.env`, kunci `service_role`, token Supabase, atau kunci API.
- Skor, waktu jawaban, dan jawaban benar ditentukan server; klien tidak mengirim
  skor.
- Pasang pre-commit hook dengan `npm run hooks:install` agar berkas rahasia
  tertahan sebelum masuk commit.
- RLS adalah batas keamanan utama. Tinjau policy setiap kali menambah tabel atau
  RPC baru.

## Deploy

Project ini disiapkan untuk Vercel:

- Build command: `npm run build`
- Output directory: `dist`
- Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` pada Environment
  Variables Vercel.
- `vercel.json` sudah mengatur rewrite SPA dan cache aset.

## Batasan saat ini

- Fitur yang belum didukung server ditandai "Menyusul — tetap gratis", bukan
  dikunci di balik premium.
- Sebagian tipe soal dan mode permainan belum aktif.
- "Acak soal" dan "Waktu tanpa batas" masih ditandai "Menyusul — tetap gratis";
  keduanya membutuhkan dukungan server agar urutan soal dan timer tetap sama
  di layar host dan peserta.
- Pencegahan dua peserta memakai karakter yang sama belum ditegakkan server;
  pemilih karakter baru menandai karakter yang terlihat sudah dipakai.
- Belum ada rangkaian test otomatis; verifikasi dilakukan dengan build dan uji
  manual di peramban.
