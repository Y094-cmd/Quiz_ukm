-- ============================================================================
-- CodeLabz Quiz — Migrasi 0004: soal untuk peserta
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--
-- MENGAPA FUNGSI INI ADA
--
--   1. Peserta TIDAK boleh membaca tabel `questions` langsung. Policy RLS di
--      tabel itu hanya mengizinkan pemilik kuis. Peserta anonim tidak termasuk,
--      sehingga tanpa fungsi ini peserta tidak akan bisa melihat soal sama sekali.
--
--   2. Peserta juga TIDAK BOLEH tahu jawaban benar sebelum menjawab. Bila
--      `answer_options` dikirim apa adanya, kolom is_correct ikut terkirim dan
--      siapa pun bisa membukanya lewat Network tab. Karena itu jawaban benar
--      sengaja TIDAK disertakan di sini.
--
--   3. Fungsi ini hanya melayani peserta yang benar-benar terdaftar pada sesi
--      tersebut, dan hanya saat sesi berada di tahap 'question'.
-- ============================================================================

create or replace function public.get_current_question(p_session_id uuid)
returns table (
  question_id     uuid,
  question_index  int,
  total_questions int,
  prompt          text,
  media_url       text,
  time_limit      int,
  question_type   text,
  started_at      timestamptz,
  options         jsonb
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_session  public.game_sessions%rowtype;
  v_question public.questions%rowtype;
begin
  -- Peserta harus benar-benar terdaftar pada sesi ini.
  if not public.is_session_player(p_session_id, auth.uid())
     and not public.is_session_host(p_session_id, auth.uid()) then
    raise exception 'Anda tidak terdaftar pada sesi ini';
  end if;

  select * into v_session from public.game_sessions where id = p_session_id;
  if not found then
    raise exception 'Sesi tidak ditemukan';
  end if;

  -- Soal hanya dibuka saat tahap pertanyaan berlangsung.
  if v_session.status <> 'question' then
    return;
  end if;

  select * into v_question
  from public.questions
  where quiz_id = v_session.quiz_id
    and order_index = v_session.current_question_idx;

  if not found then
    return;
  end if;

  return query
    select
      v_question.id,
      v_question.order_index,
      (select count(*)::int from public.questions q where q.quiz_id = v_session.quiz_id),
      v_question.prompt,
      v_question.media_url,
      v_question.time_limit,
      v_question.type,
      v_session.question_started_at,
      coalesce(
        (
          select jsonb_agg(
                   jsonb_build_object(
                     'id', o.id,
                     'orderIndex', o.order_index,
                     'text', o.text
                     -- is_correct SENGAJA TIDAK disertakan
                   )
                   order by o.order_index
                 )
          from public.answer_options o
          where o.question_id = v_question.id
        ),
        '[]'::jsonb
      );
end;
$$;


-- ----------------------------------------------------------------------------
-- Riwayat jawaban peserta sendiri, dipakai halaman hasil
-- ----------------------------------------------------------------------------
create or replace function public.get_my_answers(p_session_id uuid)
returns table (
  question_id uuid,
  is_correct  boolean,
  points      int,
  response_ms int,
  answered_at timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select a.question_id, a.is_correct, a.points, a.response_ms, a.answered_at
  from public.game_answers a
  join public.game_players p on p.id = a.player_id
  where a.session_id = p_session_id
    and p.auth_user_id = auth.uid()
  order by a.answered_at asc;
$$;


-- ----------------------------------------------------------------------------
-- Peringkat yang boleh dilihat peserta
-- ----------------------------------------------------------------------------
-- Peserta tidak boleh memakai get_leaderboard() milik host karena fungsi itu
-- tidak memeriksa keanggotaan. Fungsi ini memeriksa bahwa pemanggil benar-benar
-- peserta atau host pada sesi tersebut.
create or replace function public.get_session_leaderboard(p_session_id uuid)
returns table (rank_no int, player_id uuid, nickname text, score int)
language sql
security definer
set search_path = public
stable
as $$
  select
    (row_number() over (order by p.score desc, p.joined_at asc))::int,
    p.id,
    p.nickname,
    p.score
  from public.game_players p
  where p.session_id = p_session_id
    and (
      public.is_session_player(p_session_id, auth.uid())
      or public.is_session_host(p_session_id, auth.uid())
    )
  order by p.score desc, p.joined_at asc;
$$;


-- ============================================================================
-- SELESAI
-- ============================================================================
