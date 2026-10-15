-- ============================================================================
-- CodeLabz Quiz — Migrasi 0002: ringkasan laporan
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Berkas ini idempoten (aman dijalankan ulang).
--
-- MENGAPA FUNGSI INI ADA
--   Halaman Laporan butuh angka gabungan per sesi: jumlah peserta, ketepatan,
--   skor tertinggi. Bila dihitung di peramban, seluruh baris jawaban harus
--   diunduh lebih dulu — lambat dan boros. Perhitungan dipindahkan ke database.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. Ringkasan seluruh sesi milik host yang sedang masuk
-- ----------------------------------------------------------------------------
create or replace function public.get_session_summaries(p_limit int default 60)
returns table (
  session_id      uuid,
  quiz_title      text,
  pin             char(6),
  status          text,
  started_at      timestamptz,
  ended_at        timestamptz,
  participants    int,
  total_answers   int,
  correct_answers int,
  accuracy        int,
  top_score       int,
  top_player      text
)
language sql
security definer
set search_path = public
stable
as $$
  select
    s.id,
    coalesce(q.title, 'Kuis tanpa judul'),
    s.pin,
    s.status,
    s.created_at,
    s.ended_at,
    (select count(*)::int from public.game_players p where p.session_id = s.id),
    (select count(*)::int from public.game_answers a where a.session_id = s.id),
    (select count(*)::int from public.game_answers a where a.session_id = s.id and a.is_correct),
    coalesce((
      select round(100.0 * count(*) filter (where a.is_correct) / nullif(count(*), 0))::int
      from public.game_answers a
      where a.session_id = s.id
    ), 0),
    coalesce((select max(p.score) from public.game_players p where p.session_id = s.id), 0),
    (select p.nickname from public.game_players p
      where p.session_id = s.id order by p.score desc, p.joined_at asc limit 1)
  from public.game_sessions s
  left join public.quizzes q on q.id = s.quiz_id
  where s.host_id = auth.uid()
  order by s.created_at desc
  limit greatest(1, least(p_limit, 200));
$$;


-- ----------------------------------------------------------------------------
-- 2. Ringkasan angka untuk kartu di bagian atas halaman Laporan
-- ----------------------------------------------------------------------------
create or replace function public.get_report_overview()
returns table (
  total_sessions    int,
  total_participants int,
  average_accuracy  int,
  average_top_score int
)
language sql
security definer
set search_path = public
stable
as $$
  with milik_saya as (
    select s.id
    from public.game_sessions s
    where s.host_id = auth.uid()
  ),
  jawaban as (
    select a.session_id, a.is_correct
    from public.game_answers a
    where a.session_id in (select id from milik_saya)
  ),
  peserta as (
    select p.session_id, p.score
    from public.game_players p
    where p.session_id in (select id from milik_saya)
  )
  select
    (select count(*)::int from milik_saya),
    (select count(*)::int from peserta),
    coalesce((
      select round(100.0 * count(*) filter (where is_correct) / nullif(count(*), 0))::int
      from jawaban
    ), 0),
    coalesce((
      select round(avg(tertinggi))::int
      from (
        select max(score) as tertinggi
        from peserta
        group by session_id
      ) t
    ), 0);
$$;


-- ----------------------------------------------------------------------------
-- 3. Anggota sebuah grup
-- ----------------------------------------------------------------------------
-- Dipakai panel detail grup. Hanya boleh diakses pemilik grup atau anggotanya.
create or replace function public.get_group_members(p_group_id uuid)
returns table (user_id uuid, display_name text, role text, joined_at timestamptz)
language sql
security definer
set search_path = public
stable
as $$
  select m.user_id,
         coalesce(pr.display_name, 'Pengguna'),
         m.role,
         m.joined_at
  from public.group_members m
  left join public.profiles pr on pr.id = m.user_id
  where m.group_id = p_group_id
    and (
      public.is_group_owner(p_group_id, auth.uid())
      or public.is_group_member(p_group_id, auth.uid())
    )
  order by
    case m.role when 'pemilik' then 0 when 'pengelola' then 1 else 2 end,
    m.joined_at asc;
$$;


-- ----------------------------------------------------------------------------
-- 4. Daftar grup milik pengguna beserta jumlah anggotanya
-- ----------------------------------------------------------------------------
create or replace function public.get_my_groups()
returns table (
  group_id     uuid,
  name         text,
  description  text,
  role         text,
  member_count int,
  quiz_count   int,
  created_at   timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select
    g.id,
    g.name,
    coalesce(g.description, ''),
    case when g.owner_id = auth.uid() then 'pemilik' else 'anggota' end,
    (select count(*)::int from public.group_members m where m.group_id = g.id),
    (select count(*)::int from public.group_quizzes q where q.group_id = g.id),
    g.created_at
  from public.groups g
  where g.owner_id = auth.uid()
     or public.is_group_member(g.id, auth.uid())
  order by g.created_at desc;
$$;


-- ============================================================================
-- SELESAI
-- ============================================================================
