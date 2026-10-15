-- ============================================================================
-- CodeLabz Quiz — Migrasi 0003: kolom tambahan pada kuis
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Berkas ini idempoten (aman dijalankan ulang).
--
-- MENGAPA
--   Antarmuka Perpustakaan dan Dasbor menampilkan mata pelajaran, status, dan
--   tanda favorit. Ketiganya belum ada di skema awal, sehingga harus
--   ditambahkan agar halaman dapat memakai data sungguhan.
--
--   Jumlah permainan TIDAK ditambahkan sebagai kolom: angka itu dihitung dari
--   tabel game_sessions supaya tidak pernah berbeda dari kenyataan.
-- ============================================================================

alter table public.quizzes
  add column if not exists subject  text not null default '',
  add column if not exists status   text not null default 'draf',
  add column if not exists favorite boolean not null default false;

-- Batasi nilai status pada dua keadaan yang dikenal antarmuka.
do $$
begin
  begin
    alter table public.quizzes
      add constraint quizzes_status_check check (status in ('aktif', 'draf'));
  exception when duplicate_object then null;
  end;
end;
$$;

-- Memudahkan penyaringan "hanya favorit" dan "hanya milik saya".
create index if not exists quizzes_favorite_idx on public.quizzes (owner_id, favorite)
  where favorite;

-- ----------------------------------------------------------------------------
-- Ringkasan jumlah permainan per kuis
-- ----------------------------------------------------------------------------
-- Dihitung dari data sungguhan, bukan kolom yang bisa basi.
create or replace function public.get_quiz_play_counts()
returns table (quiz_id uuid, plays int)
language sql
security definer
set search_path = public
stable
as $$
  select s.quiz_id, count(*)::int
  from public.game_sessions s
  where s.quiz_id in (select id from public.quizzes)
  group by s.quiz_id;
$$;


-- ============================================================================
-- SELESAI
-- ============================================================================
