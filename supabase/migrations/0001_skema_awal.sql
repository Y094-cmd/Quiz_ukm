-- ============================================================================
-- CodeLabz Quiz — Skema awal untuk Supabase
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> New query -> tempel SELURUH berkas ini
--   -> Run.
--   Berkas ini idempoten (aman dijalankan ulang).
--
-- PRINSIP KEAMANAN YANG DIPAKAI
--   1. Skor TIDAK PERNAH dihitung di peramban. Server yang menghitung, lewat
--      trigger di dalam database, memakai jam server sebagai acuan waktu.
--   2. Pemain tidak dapat memalsukan waktu menjawab. Kolom answered_at diisi
--      server, dan trigger menimpa (overwrite) nilai apa pun yang dikirim klien.
--   3. Satu pemain hanya bisa menjawab satu kali per pertanyaan (unique).
--   4. Jawaban hanya diterima saat sesi berada di tahap 'question'.
--   5. Row Level Security aktif di SEMUA tabel; tanpa policy, akses ditolak.
-- ============================================================================


-- ============================================================================
-- 1. TABEL
-- ============================================================================

-- ------------------------------ 1.1 Profil ------------------------------
-- Melengkapi auth.users bawaan Supabase dengan data tampilan.
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Pengguna',
  role         text check (role in ('pengajar', 'profesional', 'pelajar', 'keluarga')),
  workplace    text,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ------------------------------ 1.2 Kuis ------------------------------
create table if not exists public.quizzes (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  title       text not null check (length(btrim(title)) between 1 and 120),
  description text default '',
  cover_url   text,
  language    text not null default 'id' check (language in ('id', 'en')),
  visibility  text not null default 'privat' check (visibility in ('privat', 'grup', 'publik')),
  folder      text default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists quizzes_owner_idx on public.quizzes (owner_id, updated_at desc);

-- ---------------------------- 1.3 Pertanyaan ----------------------------
create table if not exists public.questions (
  id              uuid primary key default gen_random_uuid(),
  quiz_id         uuid not null references public.quizzes(id) on delete cascade,
  order_index     int  not null check (order_index >= 0),
  type            text not null default 'ganda' check (type in ('ganda', 'benar-salah', 'isian')),
  prompt          text not null default '',
  media_url       text,
  time_limit      int  not null default 20 check (time_limit between 5 and 300),
  points_mode     text not null default 'standard' check (points_mode in ('standard', 'double', 'none')),
  -- Hanya dipakai untuk tipe 'isian'. Pencocokan mengabaikan huruf besar/kecil.
  accepted_answer text,
  created_at      timestamptz not null default now(),
  unique (quiz_id, order_index)
);

create index if not exists questions_quiz_idx on public.questions (quiz_id, order_index);

-- --------------------------- 1.4 Pilihan jawaban ---------------------------
create table if not exists public.answer_options (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  order_index int  not null check (order_index between 0 and 3),
  text        text not null default '',
  is_correct  boolean not null default false,
  unique (question_id, order_index)
);

create index if not exists answer_options_question_idx on public.answer_options (question_id, order_index);

-- ------------------------------- 1.5 Grup -------------------------------
create table if not exists public.groups (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  name        text not null check (length(btrim(name)) between 3 and 80),
  description text default '',
  created_at  timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id  uuid not null references public.groups(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  role      text not null default 'anggota' check (role in ('pemilik', 'pengelola', 'anggota')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.group_quizzes (
  group_id   uuid not null references public.groups(id) on delete cascade,
  quiz_id    uuid not null references public.quizzes(id) on delete cascade,
  shared_at  timestamptz not null default now(),
  primary key (group_id, quiz_id)
);

-- ---------------------------- 1.6 Sesi permainan ----------------------------
create table if not exists public.game_sessions (
  id                   uuid primary key default gen_random_uuid(),
  quiz_id              uuid not null references public.quizzes(id) on delete restrict,
  host_id              uuid not null references auth.users(id) on delete cascade,
  pin                  char(6) not null unique check (pin ~ '^[0-9]{6}$'),
  status               text not null default 'lobby'
                       check (status in ('lobby', 'question', 'result', 'leaderboard', 'podium', 'ended')),
  current_question_idx int not null default 0,
  -- Diisi server saat host memulai pertanyaan. Menjadi acuan perhitungan waktu.
  question_started_at  timestamptz,
  settings             jsonb not null default '{"shuffle": false, "showRank": true}'::jsonb,
  created_at           timestamptz not null default now(),
  ended_at             timestamptz
);

create index if not exists game_sessions_host_idx on public.game_sessions (host_id, created_at desc);
create index if not exists game_sessions_pin_idx on public.game_sessions (pin);

-- ---------------------------- 1.7 Peserta ----------------------------
-- Peserta TIDAK perlu akun. Supabase Anonymous Sign-In memberi setiap peserta
-- auth.uid() sendiri sehingga RLS tetap dapat membatasi aksesnya.
create table if not exists public.game_players (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.game_sessions(id) on delete cascade,
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  nickname     text not null check (length(btrim(nickname)) between 2 and 20),
  score        int  not null default 0 check (score >= 0),
  joined_at    timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (session_id, auth_user_id),
  unique (session_id, nickname)
);

create index if not exists game_players_session_idx on public.game_players (session_id, score desc);

-- ---------------------------- 1.8 Jawaban ----------------------------
create table if not exists public.game_answers (
  id                 uuid primary key default gen_random_uuid(),
  session_id         uuid not null references public.game_sessions(id) on delete cascade,
  player_id          uuid not null references public.game_players(id) on delete cascade,
  question_id        uuid not null references public.questions(id) on delete cascade,
  selected_option_id uuid references public.answer_options(id) on delete set null,
  text_answer        text,
  -- Tiga kolom berikut DIISI SERVER dan tidak dapat dipalsukan klien.
  is_correct         boolean not null default false,
  response_ms        int not null default 0,
  points             int not null default 0,
  answered_at        timestamptz not null default now(),
  -- Satu peserta hanya boleh menjawab satu kali per pertanyaan.
  unique (player_id, question_id)
);

create index if not exists game_answers_session_idx on public.game_answers (session_id, question_id);


-- ============================================================================
-- 2. FUNGSI BANTU
-- ============================================================================

-- Memperbarui kolom updated_at secara otomatis.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_quizzes_touch on public.quizzes;
create trigger trg_quizzes_touch
  before update on public.quizzes
  for each row execute function public.touch_updated_at();

-- Membuat baris profil otomatis setiap ada pengguna baru.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      split_part(coalesce(new.email, 'Pengguna'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ============================================================================
-- 3. PENILAIAN DI SISI SERVER (INTI KEAMANAN)
-- ============================================================================
-- Trigger ini berjalan SEBELUM baris jawaban disimpan dan MENIMPA seluruh nilai
-- yang dihitung klien. Peserta hanya boleh mengirim: sesi, pertanyaan, pilihan.
-- Kolom is_correct, points, response_ms, dan answered_at ditentukan di sini.
-- ============================================================================

create or replace function public.score_answer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_question   public.questions%rowtype;
  v_session    public.game_sessions%rowtype;
  v_elapsed_ms int;
  v_limit_ms   int;
  v_is_correct boolean := false;
  v_points     int := 0;
  v_base       int := 500;   -- poin minimum untuk jawaban benar (mepet batas waktu)
  v_bonus      int := 500;   -- tambahan bila menjawab seketika -> total maksimum 1000
begin
  select * into v_question from public.questions where id = new.question_id;
  if not found then
    raise exception 'Pertanyaan tidak ditemukan';
  end if;

  select * into v_session from public.game_sessions where id = new.session_id;
  if not found then
    raise exception 'Sesi tidak ditemukan';
  end if;

  -- Jawaban hanya diterima saat sesi benar-benar sedang menampilkan pertanyaan.
  if v_session.status <> 'question' then
    raise exception 'Sesi tidak sedang menerima jawaban';
  end if;

  if v_question.quiz_id <> v_session.quiz_id then
    raise exception 'Pertanyaan bukan milik kuis pada sesi ini';
  end if;

  -- Waktu dihitung dari jam server, bukan dari klien.
  v_limit_ms := v_question.time_limit * 1000;
  v_elapsed_ms := greatest(
    0,
    least(
      v_limit_ms,
      (extract(epoch from (now() - coalesce(v_session.question_started_at, now()))) * 1000)::int
    )
  );

  -- Kebenaran jawaban ditentukan di server.
  if v_question.type = 'isian' then
    v_is_correct :=
      coalesce(btrim(new.text_answer), '') <> ''
      and lower(btrim(new.text_answer)) = lower(btrim(coalesce(v_question.accepted_answer, '')));
  else
    v_is_correct := exists (
      select 1
      from public.answer_options o
      where o.id = new.selected_option_id
        and o.question_id = new.question_id
        and o.is_correct
    );
  end if;

  -- Poin: makin cepat menjawab, makin besar. Dihitung di server.
  if v_is_correct and v_question.points_mode <> 'none' then
    v_points := v_base + round(v_bonus * (1 - (v_elapsed_ms::numeric / v_limit_ms)));
    if v_question.points_mode = 'double' then
      v_points := v_points * 2;
    end if;
  end if;

  new.is_correct   := v_is_correct;
  new.points       := v_points;
  new.response_ms  := v_elapsed_ms;
  new.answered_at  := now();
  new.text_answer  := nullif(btrim(coalesce(new.text_answer, '')), '');

  return new;
end;
$$;

drop trigger if exists trg_score_answer on public.game_answers;
create trigger trg_score_answer
  before insert on public.game_answers
  for each row execute function public.score_answer();

-- Menambahkan poin ke peserta setelah jawaban tersimpan.
create or replace function public.apply_score()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.game_players
     set score        = score + new.points,
         last_seen_at = now()
   where id = new.player_id;

  return new;
end;
$$;

drop trigger if exists trg_apply_score on public.game_answers;
create trigger trg_apply_score
  after insert on public.game_answers
  for each row execute function public.apply_score();


-- ============================================================================
-- 4. RPC (fungsi yang dipanggil aplikasi)
-- ============================================================================

-- 4.1 Host membuat sesi baru. PIN dibuat dan dijamin unik di server.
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

  if not exists (select 1 from public.quizzes where id = p_quiz_id and owner_id = auth.uid()) then
    raise exception 'Kuis tidak ditemukan atau bukan milik Anda';
  end if;

  loop
    v_attempts := v_attempts + 1;
    v_pin := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (
      select 1 from public.game_sessions
      where pin = v_pin and status <> 'ended'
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

-- 4.2 Peserta bergabung memakai PIN.
create or replace function public.join_game_session(p_pin text, p_nickname text)
returns table (player_id uuid, session_id uuid, quiz_title text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.game_sessions%rowtype;
  v_player  uuid;
  v_nick    text := btrim(p_nickname);
begin
  if auth.uid() is null then
    raise exception 'Sesi peserta tidak valid';
  end if;

  if length(v_nick) < 2 or length(v_nick) > 20 then
    raise exception 'Nama tampilan harus 2 sampai 20 karakter';
  end if;

  select * into v_session
  from public.game_sessions
  where pin = btrim(p_pin) and status <> 'ended'
  order by created_at desc
  limit 1;

  if not found then
    raise exception 'PIN tidak ditemukan atau sesi sudah berakhir';
  end if;

  if v_session.status <> 'lobby' then
    raise exception 'Sesi sudah dimulai, tidak bisa bergabung';
  end if;

  insert into public.game_players (session_id, auth_user_id, nickname)
  values (v_session.id, auth.uid(), v_nick)
  on conflict (session_id, auth_user_id)
  do update set last_seen_at = now()
  returning id into v_player;

  return query
    select v_player, v_session.id, q.title
    from public.quizzes q
    where q.id = v_session.quiz_id;
end;
$$;

-- 4.3 Peserta mengirim jawaban. Klien TIDAK mengirim skor.
create or replace function public.submit_answer(
  p_session_id uuid,
  p_question_id uuid,
  p_selected_option_id uuid default null,
  p_text_answer text default null
)
returns table (is_correct boolean, points int, response_ms int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player uuid;
  v_row    public.game_answers%rowtype;
begin
  select id into v_player
  from public.game_players
  where session_id = p_session_id and auth_user_id = auth.uid();

  if v_player is null then
    raise exception 'Anda tidak terdaftar pada sesi ini';
  end if;

  insert into public.game_answers (session_id, player_id, question_id, selected_option_id, text_answer)
  values (p_session_id, v_player, p_question_id, p_selected_option_id, p_text_answer)
  returning * into v_row;

  return query select v_row.is_correct, v_row.points, v_row.response_ms;
end;
$$;

-- 4.4 Host memindahkan tahap permainan. Hanya host pemilik sesi.
create or replace function public.advance_session(p_session_id uuid, p_status text, p_question_idx int default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quiz_id uuid;
begin
  select quiz_id into v_quiz_id
  from public.game_sessions
  where id = p_session_id and host_id = auth.uid();

  if v_quiz_id is null then
    raise exception 'Sesi tidak ditemukan atau bukan milik Anda';
  end if;

  if p_status not in ('lobby', 'question', 'result', 'leaderboard', 'podium', 'ended') then
    raise exception 'Tahap tidak dikenal';
  end if;

  update public.game_sessions
     set status               = p_status,
         current_question_idx = coalesce(p_question_idx, current_question_idx),
         -- Jam mulai pertanyaan hanya diisi server.
         question_started_at  = case when p_status = 'question' then now() else question_started_at end,
         ended_at             = case when p_status = 'ended' then now() else ended_at end
   where id = p_session_id;
end;
$$;

-- 4.5 Papan peringkat. Memakai kolom skor yang sudah dihitung server.
create or replace function public.get_leaderboard(p_session_id uuid)
returns table (rank_no int, player_id uuid, nickname text, score int)
language sql
security definer
set search_path = public
stable
as $$
  select
    (row_number() over (order by p.score desc, p.joined_at asc))::int as rank_no,
    p.id, p.nickname, p.score
  from public.game_players p
  where p.session_id = p_session_id
  order by p.score desc, p.joined_at asc;
$$;

-- 4.6 Sebaran jawaban satu pertanyaan, untuk grafik di layar host.
create or replace function public.get_answer_distribution(p_session_id uuid, p_question_id uuid)
returns table (option_id uuid, order_index int, label text, is_correct boolean, total int)
language sql
security definer
set search_path = public
stable
as $$
  select
    o.id, o.order_index, o.text, o.is_correct,
    count(a.id)::int as total
  from public.answer_options o
  left join public.game_answers a
         on a.selected_option_id = o.id and a.session_id = p_session_id
  where o.question_id = p_question_id
  group by o.id, o.order_index, o.text, o.is_correct
  order by o.order_index;
$$;


-- ============================================================================
-- 4B. FUNGSI BANTU UNTUK ROW LEVEL SECURITY
-- ============================================================================
-- MENGAPA FUNGSI INI ADA
--
-- Policy RLS yang berisi subquery ke tabel lain akan IKUT menjalankan policy
-- tabel tersebut. Bila dua tabel saling memeriksa — misalnya `groups` memeriksa
-- `group_members`, dan `group_members` memeriksa `groups` — PostgreSQL berhenti
-- dengan galat:
--
--   ERROR: infinite recursion detected in policy for relation "group_members"
--
-- Fungsi di bawah ditulis SECURITY DEFINER sehingga pemeriksaan izin di
-- dalamnya BERJALAN DI LUAR RLS. Inilah yang memutus rantai pemanggilan itu.
-- Policy tidak boleh lagi berisi subquery langsung ke tabel lain; gunakan
-- fungsi-fungsi ini.
-- ============================================================================

create or replace function public.is_group_member(p_group_id uuid, p_user_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = p_group_id and m.user_id = p_user_id
  );
$$;

create or replace function public.is_group_owner(p_group_id uuid, p_user_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.groups g
    where g.id = p_group_id and g.owner_id = p_user_id
  );
$$;

create or replace function public.owns_quiz(p_quiz_id uuid, p_user_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.quizzes q
    where q.id = p_quiz_id and q.owner_id = p_user_id
  );
$$;

create or replace function public.owns_question(p_question_id uuid, p_user_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.questions q
    join public.quizzes z on z.id = q.quiz_id
    where q.id = p_question_id and z.owner_id = p_user_id
  );
$$;

-- Boleh dibaca bila: milik sendiri, publik, atau dibagikan ke grup yang diikuti.
create or replace function public.can_read_quiz(p_quiz_id uuid, p_user_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.quizzes q
    where q.id = p_quiz_id
      and (
        q.owner_id = p_user_id
        or q.visibility = 'publik'
        or (
          q.visibility = 'grup'
          and exists (
            select 1
            from public.group_quizzes gq
            join public.group_members gm on gm.group_id = gq.group_id
            where gq.quiz_id = q.id and gm.user_id = p_user_id
          )
        )
      )
  );
$$;

create or replace function public.is_session_host(p_session_id uuid, p_user_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.game_sessions s
    where s.id = p_session_id and s.host_id = p_user_id
  );
$$;

create or replace function public.is_session_player(p_session_id uuid, p_user_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.game_players p
    where p.session_id = p_session_id and p.auth_user_id = p_user_id
  );
$$;

create or replace function public.owns_player_row(p_player_id uuid, p_user_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.game_players p
    where p.id = p_player_id and p.auth_user_id = p_user_id
  );
$$;


-- ============================================================================
-- 5. ROW LEVEL SECURITY
-- ============================================================================

alter table public.profiles       enable row level security;
alter table public.quizzes        enable row level security;
alter table public.questions      enable row level security;
alter table public.answer_options enable row level security;
alter table public.groups         enable row level security;
alter table public.group_members  enable row level security;
alter table public.group_quizzes  enable row level security;
alter table public.game_sessions  enable row level security;
alter table public.game_players   enable row level security;
alter table public.game_answers   enable row level security;

-- ------------------------------- Profil -------------------------------
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert with check (auth.uid() = id);

-- -------------------------------- Kuis --------------------------------
-- Pemilik: akses penuh. Orang lain: hanya kuis publik, atau kuis yang
-- dibagikan ke grup tempat ia menjadi anggota.
drop policy if exists quizzes_select on public.quizzes;
create policy quizzes_select on public.quizzes
  for select using (public.can_read_quiz(id, auth.uid()));

drop policy if exists quizzes_insert_own on public.quizzes;
create policy quizzes_insert_own on public.quizzes
  for insert with check (owner_id = auth.uid());

drop policy if exists quizzes_update_own on public.quizzes;
create policy quizzes_update_own on public.quizzes
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists quizzes_delete_own on public.quizzes;
create policy quizzes_delete_own on public.quizzes
  for delete using (owner_id = auth.uid());

-- ----------------------- Pertanyaan & pilihan jawaban -----------------------
-- Mengikuti izin kuis induknya.
drop policy if exists questions_select on public.questions;
create policy questions_select on public.questions
  for select using (public.can_read_quiz(quiz_id, auth.uid()));

drop policy if exists questions_write_own on public.questions;
create policy questions_write_own on public.questions
  for all using (public.owns_quiz(quiz_id, auth.uid()))
  with check (public.owns_quiz(quiz_id, auth.uid()));

drop policy if exists answer_options_select on public.answer_options;
create policy answer_options_select on public.answer_options
  for select using (public.owns_question(question_id, auth.uid()));

drop policy if exists answer_options_write_own on public.answer_options;
create policy answer_options_write_own on public.answer_options
  for all using (public.owns_question(question_id, auth.uid()))
  with check (public.owns_question(question_id, auth.uid()));

-- -------------------------------- Grup --------------------------------
drop policy if exists groups_select_member on public.groups;
create policy groups_select_member on public.groups
  for select using (
    owner_id = auth.uid() or public.is_group_member(id, auth.uid())
  );

drop policy if exists groups_insert_own on public.groups;
create policy groups_insert_own on public.groups
  for insert with check (owner_id = auth.uid());

drop policy if exists groups_update_owner on public.groups;
create policy groups_update_owner on public.groups
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists groups_delete_owner on public.groups;
create policy groups_delete_owner on public.groups
  for delete using (owner_id = auth.uid());

drop policy if exists group_members_select on public.group_members;
create policy group_members_select on public.group_members
  for select using (
    user_id = auth.uid() or public.is_group_owner(group_id, auth.uid())
  );

drop policy if exists group_members_manage on public.group_members;
create policy group_members_manage on public.group_members
  for all using (public.is_group_owner(group_id, auth.uid()))
  with check (public.is_group_owner(group_id, auth.uid()));

drop policy if exists group_quizzes_select on public.group_quizzes;
create policy group_quizzes_select on public.group_quizzes
  for select using (public.is_group_member(group_id, auth.uid()));

drop policy if exists group_quizzes_manage on public.group_quizzes;
create policy group_quizzes_manage on public.group_quizzes
  for all using (public.is_group_owner(group_id, auth.uid()))
  with check (public.is_group_owner(group_id, auth.uid()));

-- ---------------------------- Sesi permainan ----------------------------
-- Host: akses penuh. Peserta: hanya boleh MELIHAT sesi tempat ia terdaftar.
drop policy if exists game_sessions_host_all on public.game_sessions;
create policy game_sessions_host_all on public.game_sessions
  for all using (host_id = auth.uid()) with check (host_id = auth.uid());

drop policy if exists game_sessions_player_select on public.game_sessions;
create policy game_sessions_player_select on public.game_sessions
  for select using (public.is_session_player(id, auth.uid()));

-- -------------------------------- Peserta --------------------------------
-- Peserta boleh melihat daftar peserta pada sesi yang ia ikuti (untuk lobi),
-- dan host melihat semuanya. Penulisan hanya lewat RPC join_game_session.
drop policy if exists game_players_select on public.game_players;
create policy game_players_select on public.game_players
  for select using (
    auth_user_id = auth.uid() or public.is_session_host(session_id, auth.uid())
  );

-- -------------------------------- Jawaban --------------------------------
-- Peserta hanya melihat jawabannya sendiri. Host melihat seluruh jawaban
-- pada sesinya (dipakai untuk grafik sebaran).
drop policy if exists game_answers_select on public.game_answers;
create policy game_answers_select on public.game_answers
  for select using (
    public.owns_player_row(player_id, auth.uid())
    or public.is_session_host(session_id, auth.uid())
  );

-- Tidak ada policy INSERT/UPDATE/DELETE untuk peserta: seluruh penulisan
-- jawaban WAJIB lewat RPC submit_answer agar penilaian tidak dapat dilewati.


-- ============================================================================
-- 6. REALTIME
-- ============================================================================
-- Aktifkan publikasi realtime untuk tabel yang perlu disiarkan ke host.
-- Pesan Broadcast & Presence tidak butuh ini; Postgres Changes butuh.

do $$
begin
  begin
    alter publication supabase_realtime add table public.game_players;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.game_answers;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.game_sessions;
  exception when duplicate_object then null;
  end;
end;
$$;


-- ============================================================================
-- SELESAI
-- ============================================================================
-- Langkah berikutnya ada di docs/ARSITEKTUR-BACKEND.md:
--   1. Aktifkan Anonymous Sign-In (Authentication > Providers).
--   2. Salin Project URL dan anon key ke berkas .env.
--   3. Buat bucket Storage bernama "quiz-media" untuk gambar pertanyaan.
-- ============================================================================
