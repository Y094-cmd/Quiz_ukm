-- ============================================================================
-- CodeLabz Quiz — Migrasi 0005: data halaman hasil
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Berkas ini idempoten (aman dijalankan ulang).
--
-- MENGAPA FUNGSI-FUNGSI INI ADA
--
--   1. Halaman Hasil Soal butuh angka ringkas (jumlah jawaban, jumlah benar,
--      rata-rata waktu). Bila dihitung di peramban, seluruh baris jawaban
--      harus diunduh lebih dulu — lambat dan boros. Perhitungan dipindahkan
--      ke database.
--
--   2. Halaman Hasil, Peringkat, dan Podium dibuka langsung lewat alamat
--      (#/result?session=...) sehingga tidak punya konteks sesi dari halaman
--      sebelumnya. Fungsi get_session_detail() menyediakan konteks itu dalam
--      satu panggilan: PIN, judul kuis, jumlah soal, jumlah peserta.
--
--   3. Jawaban benar satu soal hanya boleh diketahui HOST dan hanya setelah
--      soal itu selesai dijawab. Fungsi list_session_questions() menegakkan
--      syarat itu di dalam database, bukan di klien.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. Ringkasan satu pertanyaan
-- ----------------------------------------------------------------------------
-- Hanya boleh dipanggil host pemilik sesi ATAU peserta sesi itu. Jawaban benar
-- baru dibuka setelah sesi meninggalkan tahap 'question', sehingga peserta
-- tidak dapat mengintipnya lebih awal.
create or replace function public.get_question_stats(
  p_session_id  uuid,
  p_question_id uuid
)
returns table (
  total_answers   int,
  correct_answers int,
  average_ms      int,
  prompt          text,
  time_limit      int
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_is_host   boolean;
  v_is_player boolean;
  v_session   public.game_sessions%rowtype;
begin
  v_is_host   := public.is_session_host(p_session_id, auth.uid());
  v_is_player := public.is_session_player(p_session_id, auth.uid());

  if not v_is_host and not v_is_player then
    raise exception 'Anda tidak terdaftar pada sesi ini';
  end if;

  select * into v_session from public.game_sessions where id = p_session_id;
  if not found then
    raise exception 'Sesi tidak ditemukan';
  end if;

  -- Peserta hanya boleh melihat ringkasan setelah soal ditutup.
  if v_is_player and not v_is_host and v_session.status = 'question' then
    raise exception 'Soal masih berlangsung';
  end if;

  return query
    select
      count(a.id)::int,
      count(a.id) filter (where a.is_correct)::int,
      coalesce(round(avg(a.response_ms))::int, 0),
      q.prompt,
      q.time_limit
    from public.questions q
    left join public.game_answers a
           on a.question_id = q.id
          and a.session_id = p_session_id
    where q.id = p_question_id
    group by q.id, q.prompt, q.time_limit;
end;
$$;


-- ----------------------------------------------------------------------------
-- 2. Daftar soal satu sesi (untuk host)
-- ----------------------------------------------------------------------------
-- Dipakai halaman Hasil Soal dan Peringkat agar bisa menampilkan "Soal 3 dari 5"
-- tanpa harus tahu isi kuis sebelumnya.
--
-- Jawaban benar HANYA disertakan bila sesi sudah melewati tahap 'question'.
-- Dengan begitu peserta yang mencoba memanggil fungsi ini tidak mendapat apa pun.
create or replace function public.list_session_questions(p_session_id uuid)
returns table (
  question_id       uuid,
  question_index    int,
  total_questions   int,
  prompt            text,
  time_limit        int,
  correct_option_id uuid,
  correct_answer    text
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_session  public.game_sessions%rowtype;
  v_reveal   boolean;
begin
  if not public.is_session_host(p_session_id, auth.uid())
     and not public.is_session_player(p_session_id, auth.uid()) then
    raise exception 'Anda tidak terdaftar pada sesi ini';
  end if;

  select * into v_session from public.game_sessions where id = p_session_id;
  if not found then
    raise exception 'Sesi tidak ditemukan';
  end if;

  -- Jawaban benar hanya dibuka setelah soal tidak lagi berlangsung.
  v_reveal := v_session.status <> 'question';

  return query
    select
      q.id,
      q.order_index,
      (select count(*)::int from public.questions x where x.quiz_id = v_session.quiz_id),
      q.prompt,
      q.time_limit,
      case when v_reveal then (
        select o.id from public.answer_options o
        where o.question_id = q.id and o.is_correct
        limit 1
      ) end,
      case when v_reveal then coalesce((
        select case when q.type = 'isian' then q.accepted_answer
                    else o.text end
        from public.answer_options o
        where o.question_id = q.id and o.is_correct
        limit 1
      ), q.accepted_answer) end
    from public.questions q
    where q.quiz_id = v_session.quiz_id
    order by q.order_index asc;
end;
$$;


-- ----------------------------------------------------------------------------
-- 3. Konteks satu sesi dalam satu panggilan
-- ----------------------------------------------------------------------------
create or replace function public.get_session_detail(p_session_id uuid)
returns table (
  session_id           uuid,
  pin                  char(6),
  status               text,
  quiz_title           text,
  question_count       int,
  participant_count    int,
  current_question_idx int
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_session public.game_sessions%rowtype;
begin
  if not public.is_session_host(p_session_id, auth.uid())
     and not public.is_session_player(p_session_id, auth.uid()) then
    raise exception 'Anda tidak terdaftar pada sesi ini';
  end if;

  select * into v_session from public.game_sessions where id = p_session_id;
  if not found then
    return;
  end if;

  return query
    select
      v_session.id,
      v_session.pin,
      v_session.status,
      coalesce((select q.title from public.quizzes q where q.id = v_session.quiz_id), 'Kuis'),
      (select count(*)::int from public.questions q where q.quiz_id = v_session.quiz_id),
      (select count(*)::int from public.game_players p where p.session_id = v_session.id),
      v_session.current_question_idx;
end;
$$;


-- ============================================================================
-- SELESAI
-- ============================================================================
