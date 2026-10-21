# CodeLabz Quiz — Backend Express (opsional)

Lapisan API Node.js + Express sebagai contoh **pemisahan tugas**
(separation of concerns): frontend fokus pada UI/state/form, backend fokus
pada API request, validasi server, dan integrasi data.

> **Penting.** Lapisan ini bersifat **tambahan dan tidak dipakai produksi**.
> Situs di Vercel tetap berbicara langsung ke Supabase. Backend ini tidak
> di-deploy dan tidak diperlukan agar situs berjalan.

## Menjalankan

```bash
# dari root proyek — Vite + Express sekaligus (lewat concurrently)
npm run dev

# khusus backend saja (nodemon, memuat ulang saat berkas berubah)
npm run dev:server

# atau langsung dari folder server
npm start          # node biasa
```

Server berjalan di `http://localhost:5000` (ubah lewat `server/.env`).

## Konfigurasi

Salin `server/.env.example` menjadi `server/.env`, lalu isi. Berkas `.env`
tidak akan ikut ter-commit (gitignore + penjaga rahasia); yang boleh ikut
hanya templat `.env.example` yang kosong.

| Variabel | Contoh | Catatan |
|---|---|---|
| `PORT` | `5000` | port server |
| `CORS_ORIGIN` | `http://localhost:5173` | origin yang diizinkan (koma = beberapa) |
| `SUPABASE_URL` | `https://xxx.supabase.co` | dipakai hanya untuk katalog kuis publik |
| `SUPABASE_ANON_KEY` | `eyJ...` | kunci **anon** — publik, aman; `service_role` tidak boleh ada di proyek ini |

## Endpoint

| Metode | Rute | Fungsi |
|---|---|---|
| `GET` | `/api/health` | status server |
| `POST` | `/api/game/join` | validasi PIN + nama untuk form "Gabung" (bentuk masukan saja — lihat catatan di bawah) |
| `GET` | `/api/quizzes` | contoh integrasi data: katalog kuis **publik** via kunci anon (kuis privat/grup tertutup RLS) |

Contoh uji:

```bash
curl -s http://localhost:5000/api/health

curl -s -X POST http://localhost:5000/api/game/join \
  -H "Content-Type: application/json" \
  -d '{"pin":"123456","nickname":"Budi"}'

curl -s http://localhost:5000/api/quizzes
```

Balasan selalu berbentuk seragam:
`{ "success": boolean, "message": string, "data"?: ..., "errors"?: ... }`.

## Hubungan dengan frontend

Form **Gabung** (`src/features/player/JoinPage.jsx`) memanggil
`POST /api/game/join` sebagai **validasi tambahan** ketika backend aktif:

- Mode pengembangan: alamat `http://localhost:5000` dipakai otomatis.
- Produksi: nonaktif, kecuali `VITE_API_URL` diisi saat build.
- Server tidak terjangkau → alur lama (langsung ke Supabase) tetap berjalan.
  Backend tidak boleh memblokir peserta.

### Kenapa backend TIDAK mengecek PIN ke database

Policy RLS pada `game_sessions` hanya membuka baris untuk **host** dan
**peserta yang sudah bergabung** (`game_sessions_host_all`,
`game_sessions_player_select`). Peserta baru tidak bisa membaca sesi apa pun
— jadi dari luar database, "PIN salah" dan "PIN ada tapi tak terlihat"
tidak bisa dibedakan. Kalau server mengecek dengan kunci anon, PIN yang
valid bisa salah ditolak. Karena itu keabsahan PIN tetap ditangani
**database** lewat RPC `join_game_session` saat peserta benar-benar bergabung,
seperti rancangan di `docs/ARSITEKTUR-BACKEND.md`. Server menambahkan nilai
di lapisan lain: validasi bentuk, format balasan seragam, dan penanganan
galat terpusat.

## Struktur

```
server/
  server.js             # bootstrap: middleware, rute, pendengar port
  routes/game.js        # rute /api/game/*
  routes/kuis.js        # rute /api/quizzes (katalog kuis publik)
  lib/supabase.js       # integrasi data (REST Supabase, kunci anon)
  middleware/errors.js  # 404 + penangkap galat terpusat (selalu JSON)
  .env.example          # templat konfigurasi
```
