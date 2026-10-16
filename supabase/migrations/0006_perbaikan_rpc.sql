-- ============================================================================
-- 0006 — Perbaikan dua fungsi inti permainan yang tidak dapat dijalankan
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Berkas ini idempoten (aman dijalankan ulang).
--
-- MASALAH YANG DIPERBAIKI
-- -----------------------
-- Dua fungsi RPC inti GAGAL TOTAL saat dipanggil, dengan galat:
--
--   42702  column reference "..." is ambiguous
--          It could refer to either a PL/pgSQL variable or a table column.
--
-- Akibatnya alur permainan tidak dapat berjalan sama sekali:
--   - Host View tidak dapat membuat sesi / menampilkan PIN
--   - Peserta tidak dapat bergabung dengan PIN
--
-- PENYEBAB
-- --------
-- Sebuah fungsi `returns table (...)` MENJADIKAN setiap nama kolom keluarannya
-- sebagai VARIABEL di dalam badan fungsi. Bila nama itu sama dengan nama kolom
-- tabel yang dipakai di dalam badan fungsi, PostgreSQL menolak karena tidak
-- bisa menentukan mana yang dimaksud.
--
--   create_game_session  -> kolom keluaran `pin`   vs kolom game_sessions.pin
--                           dipakai di: where pin = v_pin
--
--   join_game_session    -> kolom keluaran `session_id`
--                           vs kolom game_players.session_id
--                           dipakai di: on conflict (session_id, auth_user_id)
--
-- Kedua galat baru muncul saat pernyataan yang bersangkutan benar-benar
-- dijalankan, sehingga tidak terlihat ketika skema pertama kali dibuat —
-- fungsinya berhasil dibuat, tetapi tidak pernah bisa dipanggil.
--
-- MENGAPA TIDAK MENGUBAH NAMA KOLOM KELUARAN
-- ------------------------------------------
-- Nama kolom keluaran menentukan nama kunci pada jawaban JSON yang diterima
-- aplikasi (`row.session_id`, `row.pin`, `row.player_id`). Mengubahnya akan
-- memaksa perubahan di sisi klien. Karena itu yang diperbaiki adalah cara
-- penulisannya di dalam badan fungsi.
--
-- Migrasi ini hanya menyentuh DUA fungsi di atas. Fungsi lain sudah memakai
-- rujukan berkolom-awalan (mis. `s.pin`, `p.session_id`) sehingga aman.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. create_game_session — PIN tidak lagi ambigu
-- ----------------------------------------------------------------------------
-- Perbaikan: tabel diberi awalan `gs`, lalu kolomnya dirujuk sebagai `gs.pin`.
-- Dengan begitu tidak ada lagi nama telanjang yang bisa ditafsirkan ganda.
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
      select 1 from public.game_sessions gs
      where gs.pin = v_pin and gs.status <> 'ended'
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


-- ----------------------------------------------------------------------------
-- 2. join_game_session — peserta dapat bergabung kembali
-- ----------------------------------------------------------------------------
-- Perbaikan: dipakai arahan `#variable_conflict use_column`.
--
-- Pada bagian `on conflict (session_id, auth_user_id)`, nama kolom TIDAK DAPAT
-- diberi awalan tabel — PostgreSQL tidak mengizinkan nama berkolom-awalan di
-- dalam daftar sasaran ON CONFLICT. Jadi satu-satunya jalan adalah memberi tahu
-- plpgsql untuk memilih KOLOM saat sebuah nama bisa ditafsirkan ganda.
--
-- Aman di sini karena di dalam fungsi ini tidak ada nama lain yang bertabrakan,
-- dan pada semua tempat yang bertabrakan memang kolom yang dimaksud.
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


-- ----------------------------------------------------------------------------
-- 3. Pengerasan: get_leaderboard() kini memeriksa keanggotaan sesi
-- ----------------------------------------------------------------------------
-- Tidak wajib, tetapi disarankan.
--
-- Sebelumnya fungsi ini mengembalikan nama dan skor peserta SIAPA PUN yang
-- mengetahui id sesi. Id sesi memang berupa UUID yang sulit diduga, tetapi
-- halaman layar panggung (#/result, #/leaderboard, #/podium) menerima id sesi
-- dari alamat, sehingga id itu bisa muncul di riwayat peramban atau dibagikan.
--
-- Syaratnya disamakan dengan get_session_leaderboard(): pemanggil harus host
-- atau peserta pada sesi tersebut. Host View dan layar panggung tetap berjalan
-- karena keduanya dipakai oleh host pemilik sesi.
create or replace function public.get_leaderboard(p_session_id uuid)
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
    )
  order by p.score desc, p.joined_at asc;
$$;


-- ----------------------------------------------------------------------------
-- 4. Pemeriksaan
-- ----------------------------------------------------------------------------
-- Setelah menjalankan berkas ini, kedua fungsi seharusnya dapat dipanggil.
-- Uji cepat dari SQL Editor (ganti <quiz-id> dengan id kuis milik Anda):
--
--   select * from public.create_game_session('<quiz-id>');
--
-- Bila berhasil, hasilnya satu baris berisi session_id dan PIN 6 angka.
-- ============================================================================
