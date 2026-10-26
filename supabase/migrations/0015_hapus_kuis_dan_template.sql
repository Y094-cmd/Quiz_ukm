-- ============================================================================
-- CodeLabz Quiz — Migrasi 0015: hapus kuis tanpa kehilangan riwayat + template
-- ============================================================================
-- CARA PAKAI
--   Jalankan SETELAH 0013 dan 0014. Supabase Dashboard -> SQL Editor -> Run.
--   Berkas ini idempoten (aman dijalankan ulang).
--
-- MASALAH YANG DIPERBAIKI
--   `game_sessions.quiz_id` memakai ON DELETE RESTRICT. Selama sebuah kuis
--   pernah dimainkan, baris kuisnya TIDAK BISA dihapus — meskipun sesinya sudah
--   selesai. Tombol hapus di Perpustakaan hanya menerjemahkan galat foreign key
--   menjadi pesan, sehingga terlihat seperti tombolnya rusak.
--
-- PERBAIKAN
--   1. Judul kuis disalin ke sesi (quiz_title_snapshot) saat sesi dibuat,
--      sehingga laporan tetap punya judul setelah kuis dihapus.
--   2. game_sessions.quiz_id menjadi nullable dan ON DELETE SET NULL.
--   3. game_answers.question_id menjadi nullable dan ON DELETE SET NULL.
--      Skor, waktu jawab, dan ketepatan TIDAK ikut terhapus.
--   4. Ringkasan laporan memakai snapshot lebih dulu.
--
--   Sesi yang masih berjalan tetap dihentikan oleh delete_quiz() (0014)
--   sebelum kuis dihapus, agar tidak ada sesi aktif tanpa kuis.
--
-- ISI LAIN
--   - duplicate_quiz(): menjadikan kuis yang boleh dibaca sebagai template
--     milik pengguna sendiri.
--   - get_quiz_preview(): pratinjau soal + pilihan TANPA jawaban benar.
-- ============================================================================


-- ============================================================================
-- A. Judul kuis disimpan pada sesi
-- ============================================================================

alter table public.game_sessions
  add column if not exists quiz_title_snapshot text;

comment on column public.game_sessions.quiz_title_snapshot is
  'Judul kuis saat sesi dibuat. Tetap ada walau kuis sumbernya dihapus.';

/* Isi sesi lama dari kuis yang masih ada. */
update public.game_sessions s
   set quiz_title_snapshot = coalesce(q.title, 'Kuis tanpa judul')
  from public.quizzes q
 where q.id = s.quiz_id
   and s.quiz_title_snapshot is null;

/* Sesi yang kuisnya sudah tidak ada (seharusnya belum terjadi) tetap diberi judul. */
update public.game_sessions
   set quiz_title_snapshot = 'Kuis tanpa judul'
 where quiz_title_snapshot is null;

alter table public.game_sessions
  alter column quiz_title_snapshot set default 'Kuis tanpa judul';

alter table public.game_sessions
  alter column quiz_title_snapshot set not null;


-- ----------------------------------------------------------------------------
-- Trigger pengisi snapshot
-- ----------------------------------------------------------------------------
-- Diisi server, bukan klien. Saat kuis dihapus, foreign key mengubah quiz_id
-- menjadi NULL dan trigger TIDAK menimpa snapshot yang sudah ada.
create or replace function public.snapshot_quiz_title()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.quiz_id is not null
     and (tg_op = 'INSERT' or new.quiz_id is distinct from old.quiz_id) then
    select q.title
      into new.quiz_title_snapshot
    from public.quizzes q
    where q.id = new.quiz_id;
  end if;

  new.quiz_title_snapshot := coalesce(new.quiz_title_snapshot, 'Kuis tanpa judul');
  return new;
end;
$$;

drop trigger if exists trg_snapshot_quiz_title on public.game_sessions;
create trigger trg_snapshot_quiz_title
  before insert or update of quiz_id on public.game_sessions
  for each row execute function public.snapshot_quiz_title();


-- ============================================================================
-- B. Foreign key: hapus kuis tidak lagi menghapus riwayat
-- ============================================================================

alter table public.game_sessions
  alter column quiz_id drop not null;

/*
 * Nama constraint bawaan biasanya game_sessions_quiz_id_fkey, tetapi bisa
 * berbeda bila skema pernah diubah manual. Constraint FK apa pun yang memakai
 * kolom quiz_id dibuang lewat katalog, lalu diganti satu definisi yang pasti.
 */
do $$
declare
  v_constraint text;
begin
  for v_constraint in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.game_sessions'::regclass
      and c.contype = 'f'
      and c.conkey = array[
        (select a.attnum
           from pg_attribute a
          where a.attrelid = 'public.game_sessions'::regclass
            and a.attname = 'quiz_id')
      ]
  loop
    execute format('alter table public.game_sessions drop constraint %I', v_constraint);
  end loop;
end;
$$;

alter table public.game_sessions
  drop constraint if exists game_sessions_quiz_id_fkey;

alter table public.game_sessions
  add constraint game_sessions_quiz_id_fkey
  foreign key (quiz_id) references public.quizzes(id) on delete set null;

create index if not exists game_sessions_quiz_idx
  on public.game_sessions (quiz_id, created_at desc);


alter table public.game_answers
  alter column question_id drop not null;

do $$
declare
  v_constraint text;
begin
  for v_constraint in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.game_answers'::regclass
      and c.contype = 'f'
      and c.conkey = array[
        (select a.attnum
           from pg_attribute a
          where a.attrelid = 'public.game_answers'::regclass
            and a.attname = 'question_id')
      ]
  loop
    execute format('alter table public.game_answers drop constraint %I', v_constraint);
  end loop;
end;
$$;

alter table public.game_answers
  drop constraint if exists game_answers_question_id_fkey;

alter table public.game_answers
  add constraint game_answers_question_id_fkey
  foreign key (question_id) references public.questions(id) on delete set null;


-- ============================================================================
-- C. Laporan memakai judul snapshot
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
    coalesce(nullif(s.quiz_title_snapshot, ''), q.title, 'Kuis tanpa judul'),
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


/* Versi admin juga harus menampilkan judul arsip setelah kuis dihapus. */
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
      coalesce(nullif(s.quiz_title_snapshot, ''), q.title, 'Kuis tanpa judul'),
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

revoke all on function public.admin_list_sessions() from public;
grant execute on function public.admin_list_sessions() to authenticated;


-- ============================================================================
-- D. Template: menduplikat kuis yang boleh dibaca
-- ============================================================================
-- Duplikasi TIDAK dapat dilakukan dari peramban untuk kuis orang lain karena
-- policy SELECT answer_options hanya mengizinkan pemilik. Fungsi SECURITY
-- DEFINER ini membaca soal + pilihan dengan izin server, setelah memastikan
-- kuisnya memang boleh dibaca pemanggil.
--
-- Hasil salinan selalu Privat + Draf. Dengan begitu memakai template tidak
-- pernah tiba-tiba menerbitkan kuis ke publik.
-- ============================================================================

drop function if exists public.duplicate_quiz(uuid);
create function public.duplicate_quiz(p_quiz_id uuid)
returns table (quiz_id uuid, title text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_src      public.quizzes%rowtype;
  v_new      uuid := gen_random_uuid();
  v_title    text;
  v_question record;
  v_new_q    uuid;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk terlebih dahulu';
  end if;

  select * into v_src
  from public.quizzes q
  where q.id = p_quiz_id;

  if not found then
    raise exception 'Kuis tidak ditemukan atau sudah dihapus';
  end if;

  if not (
    v_src.owner_id = auth.uid()
    or v_src.visibility = 'publik'
    or public.is_admin()
  ) then
    raise exception 'Kuis ini tidak dapat dijadikan template';
  end if;

  v_title := left(v_src.title || ' (salinan)', 120);

  insert into public.quizzes (
    id, owner_id, title, description, cover_url, language,
    visibility, folder, subject, status, favorite
  )
  values (
    v_new, auth.uid(), v_title, coalesce(v_src.description, ''), v_src.cover_url,
    v_src.language, 'privat', '', coalesce(v_src.subject, ''), 'draf', false
  );

  for v_question in
    select *
    from public.questions x
    where x.quiz_id = p_quiz_id
    order by x.order_index
  loop
    v_new_q := gen_random_uuid();

    insert into public.questions (
      id, quiz_id, order_index, type, prompt, media_url,
      time_limit, points_mode, accepted_answer
    )
    values (
      v_new_q, v_new, v_question.order_index, v_question.type, v_question.prompt,
      v_question.media_url, v_question.time_limit, v_question.points_mode,
      v_question.accepted_answer
    );

    insert into public.answer_options (question_id, order_index, text, is_correct)
    select v_new_q, o.order_index, o.text, o.is_correct
    from public.answer_options o
    where o.question_id = v_question.id
    order by o.order_index;
  end loop;

  return query select v_new, v_title;
end;
$$;

revoke all on function public.duplicate_quiz(uuid) from public;
grant execute on function public.duplicate_quiz(uuid) to authenticated;


-- ============================================================================
-- E. Pratinjau kuis tanpa membocorkan jawaban benar
-- ============================================================================

create or replace function public.get_quiz_preview(p_quiz_id uuid)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'id', q.id,
    'title', q.title,
    'description', coalesce(q.description, ''),
    'subject', coalesce(q.subject, ''),
    'visibility', q.visibility,
    'ownerName', coalesce(p.display_name, 'Pengajar'),
    'questionCount', (
      select count(*)::int from public.questions x where x.quiz_id = q.id
    ),
    'questions', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', x.id,
          'type', x.type,
          'prompt', x.prompt,
          'mediaUrl', x.media_url,
          'timeLimit', x.time_limit,
          'pointsMode', x.points_mode,
          'options', coalesce((
            select jsonb_agg(
              jsonb_build_object('id', o.id, 'text', o.text)
              order by o.order_index
            )
            from public.answer_options o
            where o.question_id = x.id
          ), '[]'::jsonb)
        )
        order by x.order_index
      )
      from public.questions x
      where x.quiz_id = q.id
    ), '[]'::jsonb)
  )
  from public.quizzes q
  left join public.profiles p on p.id = q.owner_id
  where q.id = p_quiz_id
    and public.can_read_quiz(q.id, auth.uid());
$$;

revoke all on function public.get_quiz_preview(uuid) from public;
grant execute on function public.get_quiz_preview(uuid) to authenticated;


-- ============================================================================
-- SELESAI
-- ============================================================================
-- Pemeriksaan setelah menjalankan 0013, 0014, dan 0015:
--   1. Hapus kuis yang sudah pernah dimainkan. Harus berhasil.
--   2. Buka Laporan. Sesi kuis itu tetap ada beserta skor peserta dan judulnya.
--   3. Buka Jelajahi -> pilih kuis publik -> "Gunakan sebagai template".
--      Studio terbuka dengan salinan berstatus Privat + Draf.
--   4. Masuk sebagai akun admin. Menu Admin muncul dan seluruh kuis guru
--      terlihat.
-- ============================================================================
