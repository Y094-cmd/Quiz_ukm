# Arsitektur Backend — CodeLabz Quiz

Status: **Tahap 4 (rancangan)** · Terakhir diperbarui: 14 Oktober 2026

---

## 1. Keputusan arsitektur

**Backend: Supabase** (PostgreSQL + Auth + Storage + Realtime + Row Level Security).

Ditetapkan oleh pemilik proyek. Keputusan ini dinilai tepat karena Supabase menutup
**seluruh** kebutuhan aplikasi dalam satu layanan:

| Kebutuhan CodeLabz Quiz | Modul Supabase | Catatan |
|---|---|---|
| Simpan kuis, pertanyaan, jawaban | **PostgreSQL** | Skema di `supabase/migrations/0001_skema_awal.sql` |
| Akun pengajar | **Auth** | Email + Google OAuth |
| Peserta tanpa akun | **Auth (Anonymous Sign-In)** | Tiap peserta tetap punya `auth.uid()` sendiri |
| Gambar pertanyaan & sampul | **Storage** | Bucket `quiz-media` |
| Host ↔ peserta langsung | **Realtime** | Broadcast + Presence + Postgres Changes |
| Skor tidak bisa dicurangi | **PostgreSQL trigger + RLS** | Dihitung di database, bukan di peramban |

### Yang TIDAK diperlukan

- **Tidak ada server Node.js terpisah.** Supabase Realtime menggantikan Socket.IO.
- **Tidak ada Edge Function** untuk penilaian. Perhitungan skor ditaruh di trigger
  PostgreSQL sehingga tidak ada layanan tambahan yang harus di-deploy atau dibayar.
- **Tidak ada ORM.** Aplikasi memanggil PostgREST dan RPC lewat SDK Supabase.

Alasan menghindari penambahan layanan: setiap layanan tambahan menambah biaya,
titik gagal, dan kredensial yang harus Anda kelola sendiri. Rancangan ini hanya
memerlukan **satu akun Supabase**.

> **Catatan (19 Oktober 2026).** Sejak kini ada lapisan **Express** di folder
> `server/` sebagai bahan latihan pemisahan tugas (frontend ↔ API server).
> Lapisan itu **opsional dan tidak dipakai produksi** — situs tetap berbicara
> langsung ke Supabase. Rincian: `server/README.md`.

---

## 2. Prinsip keamanan

Lima aturan ini yang membedakan aplikasi kuis yang benar dari yang mudah dicurangi.

1. **Skor dihitung di database, bukan di peramban.**
   Peserta hanya mengirim *pilihan jawaban*. Kolom `is_correct`, `points`,
   `response_ms`, dan `answered_at` diisi oleh trigger `score_answer()`.

2. **Waktu memakai jam server.**
   `question_started_at` diisi server saat host memulai soal. Selisihnya dengan
   `now()` menentukan kecepatan menjawab. Klien tidak dapat memalsukannya.

3. **Satu peserta satu jawaban per soal.**
   Constraint `unique (player_id, question_id)` di tingkat database.

4. **Jawaban hanya diterima saat sesi di tahap `question`.**
   Diperiksa di dalam trigger, bukan di klien.

5. **Row Level Security aktif di semua tabel.**
   Tanpa policy yang cocok, akses ditolak secara default. Peserta hanya bisa
   membaca barisnya sendiri; host membaca seluruh sesinya.

---

## 3. Model data

Tujuh tabel. Berkas SQL lengkap: `supabase/migrations/0001_skema_awal.sql`.

```
auth.users (Supabase)
   │
   ├── profiles              1:1  nama tampilan, peran, tempat kerja
   │
   ├── quizzes               kuis milik pengajar
   │      └── questions      pertanyaan (urutan, tipe, durasi, poin)
   │             └── answer_options   4 pilihan, satu ditandai benar
   │
   └── game_sessions         satu sesi permainan (PIN 6 angka)
          ├── game_players   peserta (tanpa akun, pakai anonymous auth)
          └── game_answers   jawaban — SKOR DIHITUNG DI SINI
```

`game_sessions.quiz_id` boleh menjadi NULL setelah kuis dihapus, sedangkan
`quiz_title_snapshot` menyimpan judul saat sesi dibuat. Dengan begitu laporan
dan skor peserta tetap utuh meski sumbernya sudah tidak ada.

### Tipe pertanyaan

| Nilai | Arti | Cara penilaian |
|---|---|---|
| `ganda` | Pilihan ganda 4 opsi | `selected_option_id` dicocokkan ke opsi `is_correct` |
| `benar-salah` | Dua opsi tetap | Sama seperti pilihan ganda |
| `isian` | Jawaban singkat | `text_answer` dibandingkan dengan `questions.accepted_answer`, mengabaikan huruf besar/kecil dan spasi tepi |

### Rumus poin

```
poin = 600 + 400 × (1 − waktu_jawab / batas_waktu)     → jawaban benar
poin = 0                                               → jawaban salah
poin × 2                                               → bila points_mode = 'double'
poin = 0                                               → bila points_mode = 'none'
```

Angka 600 dan 400 ada di dalam fungsi `score_answer()` dan mudah diubah.

---

## 4. Alur satu sesi permainan

```
HOST                                    PESERTA
 │
 ├─ create_game_session(quiz_id) ───────►  server membuat PIN unik
 │  ◄── { session_id, pin }
 │
 │  [host menampilkan PIN]
 │                                        ├─ signInAnonymously()
 │                                        ├─ join_game_session(pin, nama)
 │  ◄── Presence + Postgres Changes ──────┤  server menolak bila PIN salah
 │      (peserta muncul di lobi)          │  atau sesi sudah berjalan
 │
 ├─ advance_session(id, 'question', 0)
 │  ◄── Broadcast "question:start" ──────►  semua peserta pindah ke soal
 │      (server mencatat question_started_at)
 │                                        ├─ submit_answer(session, soal, pilihan)
 │  ◄── Postgres Changes (game_answers) ──┤  server menghitung & menyimpan skor
 │      (host melihat jumlah jawaban)     │
 │
 ├─ advance_session(id, 'result')
 │  ◄── Broadcast "question:end" ────────►  peserta melihat benar/salah
 │      get_answer_distribution()            dan skor masing-masing
 │
 ├─ advance_session(id, 'leaderboard') ──►  get_leaderboard()
 ├─ advance_session(id, 'podium')
 └─ advance_session(id, 'ended')
```

---

## 5. Kontrak API

### 5.1 Fungsi RPC (dipanggil lewat `supabase.rpc(...)`)

| Fungsi | Dipanggil oleh | Masukan | Keluaran |
|---|---|---|---|
| `create_game_session` | Host | `p_quiz_id` | `session_id`, `pin` |
| `join_game_session` | Peserta | `p_pin`, `p_nickname` | `player_id`, `session_id`, `quiz_title` |
| `submit_answer` | Peserta | `p_session_id`, `p_question_id`, `p_selected_option_id`, `p_text_answer` | `is_correct`, `points`, `response_ms` |
| `advance_session` | Host | `p_session_id`, `p_status`, `p_question_idx` | — |
| `get_leaderboard` | Host & peserta | `p_session_id` | `rank`, `player_id`, `nickname`, `score` |
| `get_answer_distribution` | Host | `p_session_id`, `p_question_id` | `option_id`, `position`, `label`, `is_correct`, `total` |
| `delete_quiz` | Pemilik kuis / admin | `p_quiz_id` | `quiz_id`, `title`, jumlah sesi aktif/selesai |
| `get_quiz_delete_impact` | Pemilik kuis / admin | `p_quiz_id` | judul, pemilik, jumlah soal, sesi aktif/selesai, peserta |
| `duplicate_quiz` | Pengguna yang boleh membaca kuis | `p_quiz_id` | `quiz_id`, `title` salinan |
| `get_quiz_preview` | Pengguna yang boleh membaca kuis | `p_quiz_id` | JSON soal + pilihan tanpa jawaban benar |
| `admin_overview`, `admin_list_quizzes`, `admin_list_users`, `admin_list_sessions` | Admin | — | Data seluruh pengguna |
| `admin_set_admin` | Admin | `p_user_id`, `p_is_admin` | — |
| `admin_end_session` | Admin | `p_session_id` | — |

Semua fungsi memakai `security definer` dan memeriksa `auth.uid()` sendiri,
sehingga aturan tetap berlaku walau RLS tabel dilonggarkan.

### 5.2 Tabel lewat PostgREST (CRUD biasa)

```
quizzes          select / insert / update / delete   (dibatasi RLS per pemilik)
questions        select / insert / update / delete   (mengikuti izin kuis induk)
answer_options   select / insert / update / delete   (mengikuti izin kuis induk)
game_players     select saja                          (tulis lewat RPC)
game_answers     select saja                          (tulis lewat RPC)
```

**Catatan penting:** `game_answers` sengaja **tidak** punya policy INSERT.
Satu-satunya jalan menulis jawaban adalah lewat RPC `submit_answer`, sehingga
penilaian di server tidak dapat dilewati.

---

## 6. Event real-time

Semua lewat satu kanal per sesi: **`session:{session_id}`**.

### Broadcast (pesan langsung, latensi rendah)

| Arah | Nama event | Isi |
|---|---|---|
| Host → peserta | `question:start` | `questionId`, `index`, `startedAt`, `timeLimit` |
| Host → peserta | `question:end` | `questionId`, `correctOptionId` |
| Host → peserta | `session:state` | `status`, `currentIndex` |
| Host → peserta | `session:end` | — |
| Peserta → host | `player:answered` | `playerId`, `nickname` |

### Presence

Peserta melacak kehadiran pada kanal sesi. Host memakai ini untuk menampilkan
jumlah peserta yang **benar-benar terhubung**, terpisah dari daftar peserta
yang sudah terdaftar.

### Postgres Changes (langganan perubahan tabel)

| Tabel | Untuk siapa | Kegunaan |
|---|---|---|
| `game_players` | Host | Daftar peserta di lobi bertambah langsung |
| `game_answers` | Host | Menghitung jawaban yang masuk secara langsung |
| `game_sessions` | Peserta | Cadangan bila Broadcast terlewat |

> **Catatan teknis:** Postgres Changes memerlukan `alter publication
> supabase_realtime add table ...` — sudah disertakan di akhir berkas migrasi.

---

## 7. Konfigurasi yang diperlukan

### 7.1 Variabel environment frontend

Disimpan di `.env` (tidak ikut masuk repositori). Hanya **dua** yang dibutuhkan:

| Variabel | Sumber di dashboard Supabase |
|---|---|
| `VITE_SUPABASE_URL` | Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Settings → API → Project API keys → `anon` `public` |

Keduanya **aman** berada di kode frontend. `anon key` tidak memberi izin apa pun
dengan sendirinya — seluruh izin ditegakkan oleh RLS.

> `service_role` key **TIDAK BOLEH** masuk ke kode frontend. Rancangan ini tidak
> memerlukannya sama sekali.

### 7.2 Pengaturan di dashboard Supabase

| Langkah | Lokasi | Alasan |
|---|---|---|
| Jalankan `0001_skema_awal.sql` | SQL Editor | Membuat tabel, RLS, RPC, dan trigger |
| Aktifkan **Anonymous Sign-In** | Authentication → Providers | Peserta bergabung tanpa membuat akun |
| Aktifkan provider **Email** | Authentication → Providers | Akun pengajar |
| Aktifkan provider **Google** (opsional) | Authentication → Providers | Tombol "Lanjutkan dengan Google" |
| Buat bucket **`quiz-media`** | Storage | Menyimpan gambar pertanyaan & sampul |
| Tambahkan URL aplikasi ke **Redirect URLs** | Authentication → URL Configuration | Agar tautan konfirmasi email kembali ke aplikasi |

### 7.3 Kebijakan Storage

Bucket `quiz-media` disarankan **publik untuk dibaca**, dengan penulisan dibatasi
ke pemilik berkas:

- `SELECT` untuk semua orang (gambar perlu tampil di layar host dan ponsel peserta)
- `INSERT` hanya untuk pengguna yang sudah masuk, dan hanya ke folder bernama `auth.uid()`

Batas ukuran berkas 2 MB, jenis `image/png`, `image/jpeg`, `image/webp`, `image/gif` —
sama dengan yang sudah divalidasi di frontend (`src/lib/imageFile.js`).

---

## 8. Yang belum diputuskan

| Hal | Pilihan | Rekomendasi |
|---|---|---|
| Penghapusan sesi lama | Manual / terjadwal | Fungsi terjadwal Supabase (`pg_cron`) menghapus sesi `ended` lebih dari 30 hari |
| Batas peserta per sesi | Tak terbatas / dibatasi | Batasi 200 untuk melindungi kuota Realtime |
| Mode tugas (asinkron) | Belum dirancang | Tunda sampai setelah mode langsung stabil |
| Penyimpanan gambar di Storage vs data URL | Storage | Pindah ke Storage; data URL sekarang hanya untuk prototipe |

---

## 9. Pemetaan ke tahapan berikutnya

| Tahap | Isi | Bergantung pada |
|---|---|---|
| **5** | Berkas `.env` lokal, panduan konfigurasi, kredensial Anda | Dokumen ini |
| **6** | Pasang SDK, modul klien Supabase, sambungkan Studio/Dasbor/Perpustakaan/Laporan ke data nyata, autentikasi | Migrasi dijalankan + kredensial |
| **7** | Sambungkan Host View & Player View ke Realtime; hapus simulasi timer | Tahap 6 |
| **8** | Uji dua peramban sungguhan, uji beban, perbaikan | Tahap 7 |
