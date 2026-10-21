-- ============================================================================
-- 0012 — Keamanan sesi: kunci lobi, karakter, dan batas waktu jawaban
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Idempoten: aman dijalankan ulang.
--
-- ISI
--   A. join_game_session           — menolak peserta BARU saat lobi terkunci
--   B. lookup_game_session         — membaca PIN + pengaturan lobi sebelum
--                                    peserta bergabung
--   C. update_game_player_character — menyimpan pilihan karakter peserta
--   D. score_answer                — menolak jawaban terlambat dan jawaban
--                                    untuk soal yang belum ditampilkan
-- ============================================================================


-- ----------------------------------------------------------------------------
-- A. Kunci lobi ditegakkan di server
-- ----------------------------------------------------------------------------
-- Sebelumnya kunci lobi hanya diperiksa halaman masuk peserta. Siapa pun yang
-- memanggil RPC ini langsung tetap bisa bergabung. Pemeriksaan di sini adalah
-- batas keamanan yang sebenarnya; pemeriksaan di peramban hanya untuk pesan
-- yang lebih cepat.

-- Versi dua parameter dari 0001 dibuang bila 0006 belum sempat dijalankan,
-- supaya pemanggilan dua parameter tidak menjadi ambigu.
drop function if exists public.join_game_session(text, text);

create or replace function public.join_game_session(
  p_pin text,
  p_nickname text,
  p_character_id text default null
)
returns table (player_id uuid, session_id uuid, quiz_title text)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_session   public.game_sessions%rowtype;
  v_player    uuid;
  v_nick      text := btrim(p_nickname);
  v_character text := nullif(btrim(coalesce(p_character_id, '')), '');
begin
  if auth.uid() is null then
    raise exception 'Sesi peserta tidak valid';
  end if;

  if length(v_nick) < 2 or length(v_nick) > 20 then
    raise exception 'Nama tampilan harus 2 sampai 20 karakter';
  end if;

  if v_character is not null and length(v_character) > 48 then
    raise exception 'Karakter tidak valid';
  end if;

  select * into v_session
  from public.game_sessions s
  where s.pin = btrim(p_pin) and s.status <> 'ended'
  order by s.created_at desc
  limit 1;

  if not found then
    raise exception 'PIN tidak ditemukan atau sesi sudah berakhir';
  end if;

  if v_session.status <> 'lobby' then
    raise exception 'Sesi sudah dimulai, tidak bisa bergabung';
  end if;

  /*
   * Peserta LAMA yang memuat ulang halaman tetap boleh kembali walau lobi
   * terkunci; kunci hanya menolak peserta BARU. Tanpa pengecualian ini,
   * peserta yang penyimpanan perambannya terhapus tidak bisa masuk lagi.
   */
  select gp.id into v_player
  from public.game_players gp
  where gp.session_id = v_session.id
    and gp.auth_user_id = auth.uid();

  if v_player is null
     and coalesce((v_session.prefs ->> 'kunciLobi')::boolean, false) then
    raise exception 'Lobi terkunci. Host menutup sesi untuk peserta baru.';
  end if;

  /* Host mematikan karakter: peserta baru tidak membawa karakter. */
  if coalesce((v_session.prefs ->> 'karakter')::boolean, true) = false then
    v_character := null;
  end if;

  insert into public.game_players (session_id, auth_user_id, nickname, character_id)
  values (v_session.id, auth.uid(), v_nick, v_character)
  on conflict (session_id, auth_user_id)
  do update set
    last_seen_at = now(),
    character_id = coalesce(excluded.character_id, public.game_players.character_id)
  returning id into v_player;

  return query
    select v_player, v_session.id, q.title
    from public.quizzes q
    where q.id = v_session.quiz_id;
end;
$$;


-- ----------------------------------------------------------------------------
-- B. Membaca sesi dari PIN sebelum peserta bergabung
-- ----------------------------------------------------------------------------
-- Tabel game_sessions hanya terbaca oleh host dan peserta yang SUDAH
-- bergabung (RLS). Halaman masuk peserta tetap butuh tahu apakah lobi
-- dikunci, apakah karakter dimatikan, dan apakah soal tampil di perangkat
-- SEBELUM memanggil join. Fungsi ini menjadi pintu sempit: hanya id, status,
-- dan pengaturan yang memang dikonsumsi halaman peserta.
create or replace function public.lookup_game_session(p_pin text)
returns table (session_id uuid, status text, prefs jsonb)
language sql
security definer
set search_path = public
stable
as $$
  select
    s.id,
    s.status,
    jsonb_build_object(
      'kunciLobi',     coalesce(s.prefs -> 'kunciLobi',     'false'::jsonb),
      'karakter',      coalesce(s.prefs -> 'karakter',      'true'::jsonb),
      'tampilkanSoal', coalesce(s.prefs -> 'tampilkanSoal', 'true'::jsonb)
    )
  from public.game_sessions s
  where s.pin = btrim(p_pin) and s.status <> 'ended'
  order by s.created_at desc
  limit 1;
$$;

comment on function public.lookup_game_session(text) is
  'Membaca status dan pengaturan lobi dari PIN tanpa membuka seluruh baris sesi.';

revoke all on function public.lookup_game_session(text) from public;
grant execute on function public.lookup_game_session(text) to authenticated;


-- ----------------------------------------------------------------------------
-- C. Simpan pilihan karakter peserta
-- ----------------------------------------------------------------------------
-- Sebelumnya pilihan di ruang tunggu hanya disimpan di sessionStorage, sehingga
-- layar host tetap menampilkan karakter acak dari saat bergabung.
create or replace function public.update_game_player_character(
  p_session_id uuid,
  p_character_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session   public.game_sessions%rowtype;
  v_character text := nullif(btrim(coalesce(p_character_id, '')), '');
begin
  if auth.uid() is null then
    raise exception 'Sesi peserta tidak valid';
  end if;

  if v_character is not null and length(v_character) > 48 then
    raise exception 'Karakter tidak valid';
  end if;

  select * into v_session
  from public.game_sessions s
  where s.id = p_session_id;

  if not found then
    raise exception 'Sesi tidak ditemukan';
  end if;

  /* Karakter adalah bagian dari identitas lobi, bukan pilihan saat bermain. */
  if v_session.status <> 'lobby' then
    raise exception 'Karakter hanya dapat diganti sebelum permainan dimulai';
  end if;

  if coalesce((v_session.prefs ->> 'karakter')::boolean, true) = false then
    raise exception 'Host mematikan karakter untuk sesi ini';
  end if;

  update public.game_players gp
     set character_id = v_character,
         last_seen_at = now()
   where gp.session_id = p_session_id
     and gp.auth_user_id = auth.uid();

  if not found then
    raise exception 'Anda tidak terdaftar pada sesi ini';
  end if;
end;
$$;

comment on function public.update_game_player_character(uuid, text) is
  'Menyimpan pilihan karakter peserta selama sesi masih di lobi.';

revoke all on function public.update_game_player_character(uuid, text) from public;
grant execute on function public.update_game_player_character(uuid, text) to authenticated;


-- ----------------------------------------------------------------------------
-- D. Jawaban terlambat & soal yang belum ditampilkan
-- ----------------------------------------------------------------------------
-- Dua celah yang ditutup:
--   1. Jawaban setelah waktu habis masih diterima dan diberi poin (waktu
--      jawab dipotong ke batas, bukan ditolak).
--   2. Peserta dapat mengirim jawaban untuk soal ber-order_index lain selama
--      status sesi masih 'question' — termasuk soal yang belum ditampilkan.
--
-- Toleransi 2 detik diberikan untuk keterlambatan jaringan. Di luar itu,
-- server menolak jawaban; poin hanya dihitung untuk waktu yang benar-benar
-- tersedia.
create or replace function public.score_answer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_question       public.questions%rowtype;
  v_session        public.game_sessions%rowtype;
  v_elapsed_raw_ms int;
  v_elapsed_ms     int;
  v_limit_ms       int;
  v_grace_ms       int := 2000;
  v_is_correct     boolean := false;
  v_points         int := 0;
  v_base           int := 500;   -- poin minimum untuk jawaban benar (mepet batas waktu)
  v_bonus          int := 500;   -- tambahan bila menjawab seketika -> maksimum 1000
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

  /*
   * Hanya soal yang SEDANG ditampilkan. Tanpa pemeriksaan ini, klien dapat
   * menjawab soal jauh di depan dan mengumpulkan poin sebelum soalnya muncul
   * di layar peserta mana pun.
   */
  if v_question.order_index <> v_session.current_question_idx then
    raise exception 'Pertanyaan bukan pertanyaan yang sedang berlangsung';
  end if;

  -- Waktu dihitung dari jam server, bukan dari klien.
  v_limit_ms := v_question.time_limit * 1000;
  v_elapsed_raw_ms := greatest(
    0,
    (extract(epoch from (now() - coalesce(v_session.question_started_at, now()))) * 1000)::int
  );

  if v_elapsed_raw_ms > v_limit_ms + v_grace_ms then
    raise exception 'Waktu menjawab sudah habis';
  end if;

  v_elapsed_ms := least(v_limit_ms, v_elapsed_raw_ms);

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


-- ============================================================================
-- SELESAI
-- ============================================================================
-- Pemeriksaan setelah menjalankan berkas ini:
--   1. Kunci lobi di Layar Host -> Pengaturan. Peserta baru harus ditolak
--      dengan pesan "Lobi terkunci...". PIN yang valid tetap lolos
--      pemeriksaan awal halaman masuk.
--   2. Peserta yang sudah bergabung boleh masuk kembali setelah memuat ulang.
--   3. Ganti karakter di ruang tunggu; dalam ±3 detik karakter di layar host
--      ikut berubah.
--   4. Jawab soal setelah waktu habis (lebih dari 2 detik); server harus
--      menolak dengan pesan "Waktu menjawab sudah habis".
-- ============================================================================
