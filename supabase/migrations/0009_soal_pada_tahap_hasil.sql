-- ============================================================================
-- 0009 — Soal perjalan diizinkan dibaca juga pada tahap "result"
-- ============================================================================
-- LATAR
--   Saat peserta MEMUAT ULANG halaman tepat ketika host berada di tahap
--   "result" (hasil soal), RPC get_current_question menolak membaca soal
--   karena hanya melayani status 'question'. Akibatnya halaman peserta tidak
--   bisa membangun ulang konteks (daftar sebaran + kartu hasil pribadi) dan
--   tampil kosong sampai host melanjutkan ke tahap berikutnya.
--
-- PERUBAHAN
--   Status 'result' ikut diperbolehkan membaca soal berjalan.
--
-- KENAPA AMAN
--   - Fungsi ini TIDAK PERNAH mengirim is_correct; kunci jawaban tetap rahasia.
--   - Pada tahap "result", pertanyaan dan pilihan jawaban memang sudah publik:
--     ditampilkan di layar host dan di kartu "Berapa yang memilih" peserta
--     (get_answer_distribution mengembalikan label + is_correct). membaca
--     prompt tidak menambah kebocoran apa pun.
--   - Status lain ('lobby', 'leaderboard', 'podium', 'ended') tetap ditolak.
--
-- Idempoten: create or replace.
-- ============================================================================

create or replace function public.get_current_question(p_session_id uuid)
returns table (
  question_id uuid,
  question_index integer,
  total_questions integer,
  prompt text,
  media_url text,
  time_limit integer,
  question_type text,
  started_at timestamptz,
  options jsonb
)
language plpgsql
stable
security definer
set search_path = public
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

  -- Soal dibuka saat tahap pertanyaan berlangsung DAN saat hasil ditampilkan
  -- (lihat komentar header). Peserta memuat ulang halaman pada tahap hasil
  -- tetap bisa membangun layar sebaran tanpa berakhir kosong.
  if v_session.status not in ('question', 'result') then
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
