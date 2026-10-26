-- ============================================================================
-- CodeLabz Quiz — Migrasi 0013: hapus seluruh fitur grup
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Berkas ini idempoten (aman dijalankan ulang).
--
-- YANG DIHAPUS
--   - Tabel groups, group_members, group_quizzes beserta policy RLS-nya.
--   - RPC get_my_groups() dan get_group_members().
--   - Fungsi bantu is_group_member(), is_group_owner(),
--     is_quiz_shared_with_me().
--   - Pilihan visibilitas 'grup' pada kuis.
--
-- CATATAN PENTING
--   Kuis yang sebelumnya dibagikan ke grup diubah menjadi 'privat'. Kuiz itu
--   TIDAK otomatis menjadi publik — keputusan membuka kuis tetap milik
--   pemiliknya. Dengan begitu penghapusan fitur grup tidak diam-diam
--   membocorkan soal ke semua pengguna.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. RPC yang hanya dipakai halaman Grup
-- ----------------------------------------------------------------------------
drop function if exists public.get_group_members(uuid);
drop function if exists public.get_my_groups();


-- ----------------------------------------------------------------------------
-- 2. Normalisasi data lama sebelum batasan baru dipasang
-- ----------------------------------------------------------------------------
update public.quizzes
   set visibility = 'privat'
 where visibility = 'grup';


-- ----------------------------------------------------------------------------
-- 3. can_read_quiz tanpa cabang grup
-- ----------------------------------------------------------------------------
-- Dipakai policy SELECT pada tabel questions. Semantiknya kini sama dengan
-- daftar kuis: milik sendiri atau publik.
create or replace function public.can_read_quiz(p_quiz_id uuid, p_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.quizzes q
    where q.id = p_quiz_id
      and (
        q.owner_id = p_user_id
        or q.visibility = 'publik'
      )
  );
$$;


-- ----------------------------------------------------------------------------
-- 4. Policy SELECT kuis tanpa cabang grup
-- ----------------------------------------------------------------------------
-- Tetap membandingkan kolom baris itu sendiri (bukan membaca tabel lewat
-- fungsi) supaya INSERT ... RETURNING tetap berhasil — lihat 0007.
drop policy if exists quizzes_select on public.quizzes;
create policy quizzes_select on public.quizzes
  for select using (
    owner_id = auth.uid()
    or visibility = 'publik'
  );


-- ----------------------------------------------------------------------------
-- 5. Tabel grup
-- ----------------------------------------------------------------------------
-- Policy pada tabel ikut terhapus bersama tabelnya.
drop table if exists public.group_quizzes;
drop table if exists public.group_members;
drop table if exists public.groups;


-- ----------------------------------------------------------------------------
-- 6. Fungsi bantu grup
-- ----------------------------------------------------------------------------
drop function if exists public.is_quiz_shared_with_me(uuid, uuid);
drop function if exists public.is_group_member(uuid, uuid);
drop function if exists public.is_group_owner(uuid, uuid);


-- ----------------------------------------------------------------------------
-- 7. Batasan nilai visibility
-- ----------------------------------------------------------------------------
alter table public.quizzes
  drop constraint if exists quizzes_visibility_check;

alter table public.quizzes
  add constraint quizzes_visibility_check
  check (visibility in ('privat', 'publik'));


-- ============================================================================
-- SELESAI
-- ============================================================================
-- Pemeriksaan setelah menjalankan berkas ini:
--   1. Halaman #/groups tidak lagi ada di aplikasi.
--   2. Studio hanya menawarkan Privat dan Publik.
--   3. Kuis yang tadinya 'grup' sekarang tampil sebagai Privat.
-- ============================================================================
