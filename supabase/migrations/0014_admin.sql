-- ============================================================================
-- CodeLabz Quiz — Migrasi 0014: akun admin, RLS, dan RPC administrasi
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Berkas ini idempoten (aman dijalankan ulang).
--
-- APA YANG DITAMBAHKAN
--   A. Kolom profiles.is_admin + pelindung agar pengguna tidak dapat
--      menjadikan dirinya admin sendiri.
--   B. Policy SELECT tambahan supaya admin dapat melihat seluruh data.
--   C. RPC admin: ringkasan, daftar kuis, daftar pengguna, daftar sesi,
--      angkat/cabut admin, dan akhiri sesi.
--   D. RPC hapus kuis + perkiraan dampaknya (dipakai guru DAN admin).
--
-- MENGAPA delete_quiz ADA DI SINI, BUKAN DI FRONTEND
--   Menghapus baris `quizzes` langsung dari peramban akan ditolak foreign key
--   `game_sessions.quiz_id ON DELETE RESTRICT`. Fungsi ini menjalankan urutan
--   yang benar dalam SATU transaksi: hentikan sesi yang masih berjalan, lalu
--   hapus kuis. Perubahan foreign key menjadi ON DELETE SET NULL supaya
--   riwayat tetap utuh ada di migrasi 0015.
--
-- MENJADIKAN AKUN PERTAMA SEBAGAI ADMIN
--   Jalankan perintah berikut di SQL Editor, ganti alamat emailnya:
--
--     update public.profiles
--        set is_admin = true
--      where id = (select id from auth.users where email = 'admin@sekolah.id');
--
--   SQL Editor berjalan tanpa auth.uid(), sehingga trigger pelindung
--   mengizinkannya. Jangan pernah membuka jalan "jadikan diri sendiri admin"
--   dari aplikasi.
-- ============================================================================


-- ============================================================================
-- A. Penanda admin dan pelindungnya
-- ============================================================================

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

comment on column public.profiles.is_admin is
  'Akun administrator aplikasi: dapat melihat dan mengelola seluruh data guru.';

create or replace function public.is_admin(p_user_id uuid default auth.uid())
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = p_user_id),
    false
  );
$$;

comment on function public.is_admin(uuid) is
  'True bila pengguna yang diberikan (bawaan: pengguna aktif) adalah admin.';

/*
 * Policy profiles_update_own dan profiles_insert_own mengizinkan pengguna
 * menulis barisnya sendiri. Tanpa pelindung ini, is_admin dapat diubah lewat
 * PATCH, atau disisipkan lewat INSERT bila baris profil belum ada. Trigger
 * menolak penetapan/perubahan is_admin kecuali pelakunya admin (atau tidak
 * ada auth.uid(), yaitu SQL Editor / service role).
 */
create or replace function public.protect_admin_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.is_admin
       and auth.uid() is not null
       and not public.is_admin(auth.uid()) then
      raise exception 'Hanya administrator yang dapat menetapkan status admin';
    end if;
  elsif new.is_admin is distinct from old.is_admin
        and auth.uid() is not null
        and not public.is_admin(auth.uid()) then
    raise exception 'Hanya administrator yang dapat mengubah status admin';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_admin_flag on public.profiles;
create trigger trg_protect_admin_flag
  before insert or update on public.profiles
  for each row execute function public.protect_admin_flag();


-- ============================================================================
-- B. RLS: admin boleh MELIHAT seluruh data
-- ============================================================================
-- Policy bersifat permissive dan digabung dengan OR, sehingga policy lama
-- (pemilik/host/peserta) tetap berlaku. Admin hanya diberi SELECT — perubahan
-- isi kuis dan profil orang lain tetap tidak diizinkan lewat jalur biasa.
-- ============================================================================

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin on public.profiles
  for select using (public.is_admin());

drop policy if exists quizzes_select_admin on public.quizzes;
create policy quizzes_select_admin on public.quizzes
  for select using (public.is_admin());

drop policy if exists questions_select_admin on public.questions;
create policy questions_select_admin on public.questions
  for select using (public.is_admin());

drop policy if exists answer_options_select_admin on public.answer_options;
create policy answer_options_select_admin on public.answer_options
  for select using (public.is_admin());

drop policy if exists game_sessions_select_admin on public.game_sessions;
create policy game_sessions_select_admin on public.game_sessions
  for select using (public.is_admin());

drop policy if exists game_players_select_admin on public.game_players;
create policy game_players_select_admin on public.game_players
  for select using (public.is_admin());

drop policy if exists game_answers_select_admin on public.game_answers;
create policy game_answers_select_admin on public.game_answers
  for select using (public.is_admin());


-- ----------------------------------------------------------------------------
-- can_read_quiz ikut mengenal admin
-- ----------------------------------------------------------------------------
-- Dipakai policy questions dan RPC pratinjau/template. Admin perlu membuka
-- kuis guru mana pun lewat jalur yang sama.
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
        or public.is_admin(p_user_id)
      )
  );
$$;


-- ----------------------------------------------------------------------------
-- get_leaderboard: admin boleh membuka papan peringkat sesi mana pun
-- ----------------------------------------------------------------------------
drop function if exists public.get_leaderboard(uuid);

create function public.get_leaderboard(p_session_id uuid)
returns table (rank_no int, player_id uuid, nickname text, score int, character_id text)
language sql
security definer
set search_path = public
stable
as $$
  select
    (row_number() over (order by p.score desc, p.joined_at asc))::int,
    p.id,
    p.nickname,
    p.score,
    p.character_id
  from public.game_players p
  where p.session_id = p_session_id
    and (
      public.is_session_host(p_session_id, auth.uid())
      or public.is_session_player(p_session_id, auth.uid())
      or public.is_admin()
    )
  order by p.score desc, p.joined_at asc;
$$;


-- ============================================================================
-- C. RPC administrasi
-- ============================================================================

drop function if exists public.admin_overview();
create function public.admin_overview()
returns table (
  total_quizzes   int,
  total_teachers  int,
  total_sessions  int,
  active_sessions int,
  total_players   int,
  total_answers   int
)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat membuka data ini';
  end if;

  return query
    select
      (select count(*)::int from public.quizzes q),
      (select count(*)::int
         from public.profiles p
         join auth.users u on u.id = p.id
        where coalesce(u.is_anonymous, false) = false),
      (select count(*)::int from public.game_sessions s),
      (select count(*)::int from public.game_sessions s where s.status <> 'ended'),
      (select count(*)::int from public.game_players p),
      (select count(*)::int from public.game_answers a);
end;
$$;


drop function if exists public.admin_list_quizzes();
create function public.admin_list_quizzes()
returns table (
  quiz_id         uuid,
  title           text,
  owner_id        uuid,
  owner_name      text,
  owner_email     text,
  visibility      text,
  status          text,
  subject         text,
  question_count  int,
  plays           int,
  active_sessions int,
  finished_sessions int,
  created_at      timestamptz,
  updated_at      timestamptz
)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat membuka data ini';
  end if;

  return query
    select
      q.id,
      q.title,
      q.owner_id,
      coalesce(
        nullif(btrim(p.display_name), ''),
        nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
        'Pengguna'
      ),
      coalesce(u.email::text, ''),
      q.visibility,
      q.status,
      coalesce(q.subject, ''),
      (select count(*)::int from public.questions x where x.quiz_id = q.id),
      (select count(*)::int from public.game_sessions s where s.quiz_id = q.id),
      (select count(*)::int
         from public.game_sessions s
        where s.quiz_id = q.id and s.status <> 'ended'),
      (select count(*)::int
         from public.game_sessions s
        where s.quiz_id = q.id and s.status = 'ended'),
      q.created_at,
      q.updated_at
    from public.quizzes q
    left join public.profiles p on p.id = q.owner_id
    left join auth.users u on u.id = q.owner_id
    order by q.updated_at desc;
end;
$$;


drop function if exists public.admin_list_users();
create function public.admin_list_users()
returns table (
  user_id      uuid,
  display_name text,
  email        text,
  role         text,
  workplace    text,
  is_admin     boolean,
  quiz_count   int,
  session_count int,
  created_at   timestamptz
)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat membuka data ini';
  end if;

  return query
    select
      p.id,
      p.display_name,
      coalesce(u.email::text, ''),
      coalesce(p.role, ''),
      coalesce(p.workplace, ''),
      p.is_admin,
      (select count(*)::int from public.quizzes q where q.owner_id = p.id),
      (select count(*)::int from public.game_sessions s where s.host_id = p.id),
      p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    where coalesce(u.is_anonymous, false) = false
    order by p.is_admin desc, p.created_at asc;
end;
$$;


drop function if exists public.admin_list_sessions();
create function public.admin_list_sessions()
returns table (
  session_id  uuid,
  quiz_id     uuid,
  quiz_title  text,
  owner_name  text,
  pin         char(6),
  status      text,
  participants int,
  answers     int,
  created_at  timestamptz,
  ended_at    timestamptz
)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat membuka data ini';
  end if;

  return query
    select
      s.id,
      s.quiz_id,
      coalesce(q.title, 'Kuis tanpa judul'),
      coalesce(p.display_name, 'Pengguna'),
      s.pin,
      s.status,
      (select count(*)::int from public.game_players gp where gp.session_id = s.id),
      (select count(*)::int from public.game_answers a where a.session_id = s.id),
      s.created_at,
      s.ended_at
    from public.game_sessions s
    left join public.quizzes q on q.id = s.quiz_id
    left join public.profiles p on p.id = s.host_id
    order by s.created_at desc
    limit 300;
end;
$$;


drop function if exists public.admin_set_admin(uuid, boolean);
create function public.admin_set_admin(p_user_id uuid, p_is_admin boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat mengubah status admin';
  end if;

  /* Mencegah admin terakhir mengunci dirinya sendiri di luar halaman admin. */
  if p_user_id = auth.uid() and not p_is_admin then
    raise exception 'Anda tidak dapat mencabut status admin milik sendiri';
  end if;

  if not exists (
    select 1
    from auth.users u
    where u.id = p_user_id
      and coalesce(u.is_anonymous, false) = false
  ) then
    raise exception 'Akun pengguna tidak ditemukan';
  end if;

  update public.profiles p
     set is_admin = p_is_admin
   where p.id = p_user_id;

  if not found then
    raise exception 'Profil pengguna tidak ditemukan';
  end if;
end;
$$;


drop function if exists public.admin_end_session(uuid);
create function public.admin_end_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat mengakhiri sesi';
  end if;

  if not exists (select 1 from public.game_sessions s where s.id = p_session_id) then
    raise exception 'Sesi tidak ditemukan';
  end if;

  update public.game_sessions s
     set status   = 'ended',
         ended_at = coalesce(s.ended_at, now())
   where s.id = p_session_id
     and s.status <> 'ended';
end;
$$;


-- ============================================================================
-- D. Hapus kuis (guru: milik sendiri; admin: semua kuis)
-- ============================================================================
-- Fungsi ini hanya menghapus baris kuis. Pada 0015 foreign key diubah menjadi
-- ON DELETE SET NULL sehingga sesi dan jawaban lama TETAP ADA. Sesi yang masih
-- berjalan dihentikan lebih dulu agar PIN-nya tidak menggantung.
-- ============================================================================

drop function if exists public.delete_quiz(uuid);
create function public.delete_quiz(p_quiz_id uuid)
returns table (
  quiz_id         uuid,
  title           text,
  active_sessions int,
  finished_sessions int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quiz     public.quizzes%rowtype;
  v_active   int;
  v_finished int;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk terlebih dahulu';
  end if;

  select * into v_quiz
  from public.quizzes q
  where q.id = p_quiz_id;

  if not found then
    raise exception 'Kuis tidak ditemukan atau sudah dihapus';
  end if;

  /*
   * Batas izin yang sebenarnya. RLS tidak dapat dipakai sebagai satu-satunya
   * penjaga di sini karena fungsi berjalan SECURITY DEFINER; pemeriksaan harus
   * ditulis eksplisit.
   */
  if v_quiz.owner_id <> auth.uid() and not public.is_admin() then
    raise exception 'Anda hanya dapat menghapus kuis milik sendiri';
  end if;

  select count(*)::int into v_active
  from public.game_sessions s
  where s.quiz_id = p_quiz_id
    and s.status <> 'ended';

  select count(*)::int into v_finished
  from public.game_sessions s
  where s.quiz_id = p_quiz_id
    and s.status = 'ended';

  /* Hentikan sesi berjalan; skor dan peserta tetap tersimpan. */
  update public.game_sessions s
     set status   = 'ended',
         ended_at = coalesce(s.ended_at, now())
   where s.quiz_id = p_quiz_id
     and s.status <> 'ended';

  delete from public.quizzes q
  where q.id = p_quiz_id;

  return query select p_quiz_id, v_quiz.title, v_active, v_finished;
end;
$$;


drop function if exists public.get_quiz_delete_impact(uuid);
create function public.get_quiz_delete_impact(p_quiz_id uuid)
returns table (
  title           text,
  owner_name      text,
  question_count  int,
  active_sessions int,
  finished_sessions int,
  participants    int
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_quiz  public.quizzes%rowtype;
  v_owner text;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk terlebih dahulu';
  end if;

  select * into v_quiz
  from public.quizzes q
  where q.id = p_quiz_id;

  if not found then
    raise exception 'Kuis tidak ditemukan atau sudah dihapus';
  end if;

  if v_quiz.owner_id <> auth.uid() and not public.is_admin() then
    raise exception 'Anda hanya dapat menghapus kuis milik sendiri';
  end if;

  select coalesce(p.display_name, 'Pengguna')
    into v_owner
  from public.profiles p
  where p.id = v_quiz.owner_id;

  return query
    select
      v_quiz.title,
      coalesce(v_owner, 'Pengguna'),
      (select count(*)::int from public.questions x where x.quiz_id = p_quiz_id),
      (select count(*)::int
         from public.game_sessions s
        where s.quiz_id = p_quiz_id and s.status <> 'ended'),
      (select count(*)::int
         from public.game_sessions s
        where s.quiz_id = p_quiz_id and s.status = 'ended'),
      (select count(*)::int
         from public.game_players gp
         join public.game_sessions s on s.id = gp.session_id
        where s.quiz_id = p_quiz_id);
end;
$$;


-- ============================================================================
-- E. Izin eksekusi
-- ============================================================================
-- Fungsi bantu is_admin() dan can_read_quiz() dibiarkan dapat dieksekusi publik
-- karena dipakai di dalam policy RLS. RPC admin sendiri memeriksa is_admin()
-- di awal, tetapi tetap dibatasi ke pengguna yang sudah masuk.
revoke all on function public.admin_overview() from public;
grant execute on function public.admin_overview() to authenticated;

revoke all on function public.admin_list_quizzes() from public;
grant execute on function public.admin_list_quizzes() to authenticated;

revoke all on function public.admin_list_users() from public;
grant execute on function public.admin_list_users() to authenticated;

revoke all on function public.admin_list_sessions() from public;
grant execute on function public.admin_list_sessions() to authenticated;

revoke all on function public.admin_set_admin(uuid, boolean) from public;
grant execute on function public.admin_set_admin(uuid, boolean) to authenticated;

revoke all on function public.admin_end_session(uuid) from public;
grant execute on function public.admin_end_session(uuid) to authenticated;

revoke all on function public.delete_quiz(uuid) from public;
grant execute on function public.delete_quiz(uuid) to authenticated;

revoke all on function public.get_quiz_delete_impact(uuid) from public;
grant execute on function public.get_quiz_delete_impact(uuid) to authenticated;


-- ============================================================================
-- SELESAI
-- ============================================================================
-- Langkah berikutnya WAJIB: jalankan 0015_hapus_kuis_dan_template.sql.
-- Tanpa 0015, hapus kuis masih ditolak foreign key RESTRICT.
--
-- Menjadikan akun admin (ganti emailnya):
--   update public.profiles set is_admin = true
--    where id = (select id from auth.users where email = 'admin@sekolah.id');
-- ============================================================================
