-- ============================================================================
-- CodeLabz Quiz — Migrasi 0016: admin mengelola semua kuis + hapus akun
-- ============================================================================
-- CARA PAKAI
--   Jalankan SETELAH 0013, 0014, dan 0015.
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Berkas ini idempoten (aman dijalankan ulang).
--
-- ISI
--   A. RLS: admin boleh MENGUBAH kuis, soal, dan pilihan jawaban semua guru.
--      Sebelumnya admin hanya diberi izin SELECT oleh 0014.
--   B. create_game_session: admin boleh menjalankan kuis guru lain.
--   C. admin_delete_user: hapus akun pengguna beserta data miliknya.
--
-- CATATAN PENTING
--   - Hapus KUIS tetap lewat RPC delete_quiz (0014) agar sesi dan laporan
--     tidak ikut hilang.
--   - Hapus AKUN bersifat menyeluruh: kuis milik akun ikut terhapus, dan sesi
--     yang di-hosting akun tersebut ikut terhapus karena foreign key
--     `game_sessions.host_id` memakai ON DELETE CASCADE. Sesi milik pengajar
--     lain yang memakai kuis akun ini tetap tersimpan tanpa kuis sumber
--     (quiz_id menjadi NULL, judul diambil dari quiz_title_snapshot).
--   - Akun admin lain harus dicabut status adminnya lebih dulu sebelum dapat
--     dihapus. Akun sendiri tidak dapat dihapus dari RPC ini.
-- ============================================================================


-- ============================================================================
-- A. RLS: admin boleh mengubah konten kuis semua pengajar
-- ============================================================================
-- Policy bersifat permissive dan digabung dengan OR. Policy lama (pemilik)
-- tetap berlaku; policy ini hanya MENAMBAH izin untuk admin.
-- ============================================================================

drop policy if exists quizzes_admin_update on public.quizzes;
create policy quizzes_admin_update on public.quizzes
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists questions_admin_write on public.questions;
create policy questions_admin_write on public.questions
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists answer_options_admin_write on public.answer_options;
create policy answer_options_admin_write on public.answer_options
  for all using (public.is_admin()) with check (public.is_admin());


-- ============================================================================
-- B. Admin boleh menjalankan kuis guru lain
-- ============================================================================
-- Sesi tetap tercatat atas nama admin yang menekan tombol Mainkan (host_id =
-- auth.uid()), sehingga laporan dan kontrol jalannya sesi tetap konsisten.
-- ============================================================================

create or replace function public.create_game_session(p_quiz_id uuid)
returns table (session_id uuid, pin char(6))
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin      char(6);
  v_attempts int := 0;
  v_session  uuid;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk terlebih dahulu';
  end if;

  if not exists (
    select 1
    from public.quizzes q
    where q.id = p_quiz_id
      and (q.owner_id = auth.uid() or public.is_admin())
  ) then
    raise exception 'Kuis tidak ditemukan atau bukan milik Anda';
  end if;

  loop
    v_attempts := v_attempts + 1;
    v_pin := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (
      select 1 from public.game_sessions gs
      where gs.pin = v_pin and gs.status <> 'ended'
    );
    if v_attempts > 40 then
      raise exception 'Gagal membuat PIN unik, coba lagi';
    end if;
  end loop;

  insert into public.game_sessions (quiz_id, host_id, pin)
  values (p_quiz_id, auth.uid(), v_pin)
  returning id into v_session;

  return query select v_session, v_pin;
end;
$$;


-- ============================================================================
-- C. Hapus akun pengguna
-- ============================================================================
-- Menghapus baris auth.users memicu cascade ke profil, kuis, soal, pilihan
-- jawaban, dan sesi yang di-hosting akun tersebut.
-- ============================================================================

drop function if exists public.admin_delete_user(uuid);
create function public.admin_delete_user(p_user_id uuid)
returns table (
  user_id          uuid,
  display_name     text,
  quizzes_deleted  int,
  sessions_deleted int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name     text;
  v_is_admin boolean;
  v_quizzes  int;
  v_sessions int;
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat menghapus akun';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'Anda tidak dapat menghapus akun sendiri';
  end if;

  select
    coalesce(
      nullif(btrim(p.display_name), ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Pengguna'
    ),
    coalesce(p.is_admin, false)
  into v_name, v_is_admin
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.id = p_user_id
    and coalesce(u.is_anonymous, false) = false;

  if not found then
    raise exception 'Akun pengguna tidak ditemukan';
  end if;

  if v_is_admin then
    raise exception 'Cabut akses admin pengguna ini sebelum menghapus akunnya';
  end if;

  select count(*)::int into v_quizzes
  from public.quizzes q
  where q.owner_id = p_user_id;

  select count(*)::int into v_sessions
  from public.game_sessions s
  where s.host_id = p_user_id;

  delete from auth.users u where u.id = p_user_id;

  return query select p_user_id, v_name, v_quizzes, v_sessions;
end;
$$;

revoke all on function public.admin_delete_user(uuid) from public;
grant execute on function public.admin_delete_user(uuid) to authenticated;


-- ============================================================================
-- SELESAI
-- ============================================================================
-- Pemeriksaan setelah menjalankan 0016:
--   1. Masuk sebagai admin, buka Perpustakaan: kuis guru lain memiliki tombol
--      Mainkan, Ubah, dan Hapus.
--   2. Ubah satu soal pada kuis guru lain lalu simpan. Harus berhasil.
--   3. Mainkan kuis guru lain. Sesi dibuat dan PIN muncul.
--   4. Di Admin -> Pengguna, akun non-admin memiliki tombol "Hapus akun".
--      Konfirmasi menghapus akun beserta kuis dan sesi yang di-hosting-nya.
-- ============================================================================
