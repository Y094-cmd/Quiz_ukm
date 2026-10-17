-- ============================================================================
-- 0008 — Pengaturan host Tahap F + jumlah petak jawaban (sisa TAHAP E)
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Idempoten: aman dijalankan dua kali.
--
-- BAGIAN A — kolom prefs (pengaturan host di halaman host baru)
-- BAGIAN B — batasan order_index hingga 5 (dari TAHAP E, mungkin belum dijalankan)
-- ============================================================================


-- ----------------------------------------------------------------------------
-- A. Kolom `prefs` pada game_sessions
-- ----------------------------------------------------------------------------
-- Menyimpan pengaturan host yang dikonsumsi halaman PESERTA:
--   tampilkanSoal : boolean — pertanyaan ikut tampil di ponsel peserta
--                             (mati = petak warna polos, ala Kahoot)
--   karakter      : boolean — peserta boleh membawa karakter
--                             (mati = hanya nama, tanpa pemilih karakter)
--   kunciLobi     : boolean — lobi terkunci; peserta baru ditolak
--
-- Format JSON supaya pengaturan lain bisa ditambah tanpa migrasi baru.
alter table public.game_sessions
  add column if not exists prefs jsonb not null default '{}'::jsonb;

-- Sesi lama tetap memakai bawaan: tampilkanSoal = true, karakter = true,
-- kunciLobi = false. Kode klien memperlakukan '{}', null, dan absennya kunci
-- sebagai bawaan, jadi tidak perlu mengisi baris lama.


-- ----------------------------------------------------------------------------
-- B. Batasan order_index ke 0..5 (dari TAHAP E — dulu meminta 0..3)
-- ----------------------------------------------------------------------------
-- Diperlukan agar Studio bisa menyimpan kuis dengan 5–6 petak jawaban
-- (pentagon & heksagon). Idempoten: constraint lama dijatuhkan lalu dibuat
-- ulang dengan batas yang benar.
alter table public.answer_options
  drop constraint if exists answer_options_order_index_check;

alter table public.answer_options
  add constraint answer_options_order_index_check
  check (order_index >= 0 and order_index <= 5);


-- ============================================================================
-- SELESAI
-- ============================================================================
-- Pemeriksaan setelah menjalankan berkas ini:
--   1. Halaman host -> Pengaturan -> "Atur waktu otomatis" TIDAK BOLEH
--      menampilkan pesan peringatan "kolom prefs belum ada".
--   2. Studio: buat soal Ganda dengan 6 petak, simpan. Tidak ada galat
--      answer_options_order_index_check.
-- ============================================================================
