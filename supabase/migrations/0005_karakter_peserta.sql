-- ============================================================================
-- 0005 — Karakter peserta
-- ============================================================================
-- !!! JANGAN DIJALANKAN LAGI !!!
-- Berkas ini sudah DIGANTIKAN SEPENUHNYA oleh 0006_perbaikan_rpc.sql.
-- Menjalankannya kembali akan MERUSAK ulang join_game_session: definisi di
-- berkas ini memakai `on conflict (session_id, auth_user_id)` yang ambigu
-- dengan kolom keluaran fungsi, sehingga peserta tidak bisa bergabung lagi.
-- Jalankan 0006 (dan 0007) saja.
-- ============================================================================
-- Menyimpan karakter yang dipakai tiap peserta, supaya layar host dapat
-- menampilkan nama BESERTA karakternya di lobi dan ruang tunggu.
--
-- Sebelumnya karakter hanya tersimpan di peramban peserta, sehingga host
-- tidak punya cara mengetahuinya.
--
-- Idempoten: aman dijalankan berulang kali.
-- ============================================================================

-- -------------------------------- 1. Kolom baru --------------------------------
alter table public.game_players
  add column if not exists character_id text;

comment on column public.game_players.character_id is
  'Id karakter peserta (mis. rubah, panda). Null bila belum dipilih.';

-- ------------------------- 2. Simpan karakter saat bergabung -------------------------
-- Parameter karakter diberi nilai bawaan supaya pemanggilan lama tanpa
-- parameter tetap berjalan.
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

  insert into public.game_players (session_id, auth_user_id, nickname, character_id)
  values (v_session.id, auth.uid(), v_nick, nullif(btrim(coalesce(p_character_id, '')), ''))
  on conflict (session_id, auth_user_id)
  do update set
    last_seen_at = now(),
    character_id = coalesce(
      nullif(btrim(coalesce(excluded.character_id, '')), ''),
      public.game_players.character_id
    )
  returning id into v_player;

  return query
    select v_player, v_session.id, q.title
    from public.quizzes q
    where q.id = v_session.quiz_id;
end;
$$;

-- ------------------- 3. Papan peringkat ikut membawa karakter -------------------
-- Podium dan Peringkat memakai ini agar bisa menampilkan karakter pemenang.
create or replace function public.get_leaderboard(p_session_id uuid)
returns table (rank_no int, player_id uuid, nickname text, score int, character_id text)
language sql
security definer
set search_path = public
stable
as $$
  select
    (row_number() over (order by p.score desc, p.joined_at asc))::int as rank_no,
    p.id,
    p.nickname,
    p.score,
    p.character_id
  from public.game_players p
  where p.session_id = p_session_id
  order by p.score desc, p.joined_at asc;
$$;

-- ------------------- 3b. Papan peringkat versi peserta -------------------
-- Versi ini memeriksa bahwa pemanggil benar-benar peserta/host sesi tersebut
-- (peserta tidak boleh memakai get_leaderboard milik host).
create or replace function public.get_session_leaderboard(p_session_id uuid)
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
      public.is_session_player(p_session_id, auth.uid())
      or public.is_session_host(p_session_id, auth.uid())
    )
  order by p.score desc, p.joined_at asc;
$$;

-- --------------------------------- 4. Verifikasi ---------------------------------
-- Jalankan ini untuk memastikan kolom dan fungsi sudah terpasang:
--   select column_name from information_schema.columns
--    where table_name = 'game_players' and column_name = 'character_id';