-- ============================================================================
-- CodeLabz Quiz — Migrasi 0010: kolom rata-rata skor pada ringkasan sesi
-- ============================================================================
-- MENGAPA
--   Panel "Lihat detail" pada halaman Laporan menampilkan pungutan "Rata-rata
--   skor" dan "Durasi", tetapi get_session_summaries() tidak pernah
--   mengembalikan keduanya. Akibatnya `detail.averageScore` tidak terdefinisi —
--   `.toLocaleString()` melempar pengecualian dan seluruh layar Laporan kosong
--   ketika tombol "Lihat detail" ditekan.
--
--   Fungsi ini menggantikan definisi 0002/0006 dengan SATU kolom tambahan:
--   average_score (rata-rata skor peserta sesi itu). Durasi tidak perlu ada di
--   database: selisih started_at/ended_at cukup dihitung di lapisan data
--   (lihat src/data/api/reports.js: formatDurasi).
-- ============================================================================

drop function if exists public.get_session_summaries(integer);

create function public.get_session_summaries(p_limit int default 60)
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
  top_player      text,
  average_score   int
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
      where p.session_id = s.id order by p.score desc, p.joined_at asc limit 1),
    coalesce((
      select round(avg(p.score))::int from public.game_players p where p.session_id = s.id
    ), 0)
  from public.game_sessions s
  left join public.quizzes q on q.id = s.quiz_id
  where s.host_id = auth.uid()
  order by s.created_at desc
  limit greatest(1, least(p_limit, 200));
$$;

-- ============================================================================
-- SELESAI
-- ============================================================================
