-- ============================================================================
-- 0007 — Perbaikan SEBENARNYA: penyimpanan kuis yang meminta barisnya kembali
-- ============================================================================
-- CARA PAKAI
--   Supabase Dashboard -> SQL Editor -> tempel seluruh berkas ini -> Run.
--   Idempoten: aman dijalankan berulang kali.
--
-- GEJALA
-- ------
--   Halaman Studio menampilkan:
--     "Gagal memuat kuis — new row violates row-level security policy for
--      table \"quizzes\""
--
--   Terjadi ketika kuis baru disimpan DAN barisnya diminta kembali sekaligus
--   (INSERT ... RETURNING). Bila RETURNING tidak dipakai, penyimpanan berhasil.
--   Sudah diuji langsung di database: pernyataan yang sama, pengguna yang sama,
--   hanya beda ada/tidaknya RETURNING.
--
-- SEBAB SEBENARNYA
-- ----------------
--   Policy SELECT pada `quizzes` berbunyi:
--
--       using (public.can_read_quiz(id, auth.uid()))
--
--   Fungsi itu MEMBACA TABEL `quizzes` untuk memeriksa kepemilikan:
--
--       select exists (select 1 from public.quizzes q where q.id = p_quiz_id ...)
--
--   Untuk `INSERT ... RETURNING`, PostgreSQL harus memeriksa apakah baris yang
--   baru saja dimasukkan boleh DIBACA. Pemeriksaan itu terjadi di dalam
--   pernyataan yang sama — dan baris yang ditulis oleh sebuah pernyataan BARU
--   TERLIHAT pada pernyataan berikutnya, belum pada pernyataan itu sendiri.
--   Akibatnya `can_read_quiz()` tidak menemukan barisnya, mengembalikan false,
--   dan PostgreSQL membatalkan seluruh pernyataan.
--
--   Ini BUKAN soal STABLE/VOLATILE. Mengubah fungsi menjadi VOLATILE sudah
--   dicoba dan TERBUKTI TIDAK MENOLONG, karena tidak ada snapshot apa pun yang
--   dapat melihat baris milik pernyataan yang sedang berjalan. Karena itu
--   can_read_quiz() dikembalikan ke STABLE seperti semula.
--
-- PERBAIKANNYA
-- ------------
--   Policy SELECT diubah supaya TIDAK PERLU membaca tabel `quizzes` lagi.
--   Kolom yang sudah ada pada baris itu langsung dibandingkan
--   (`owner_id`, `visibility`), dan untuk kuis berbagi grup dipakai fungsi
--   bantu yang hanya membaca tabel grup — bukan tabel kuis.
--
--   Dengan begitu baris yang baru dimasukkan dapat diperiksa tanpa membaca
--   tabel, sehingga INSERT ... RETURNING berhasil.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. can_read_quiz dikembalikan ke STABLE
-- ----------------------------------------------------------------------------
-- Tetap dipakai oleh policy SELECT pada tabel `questions`, yang tidak terkena
-- masalah ini karena kuis induknya sudah ada lebih dulu.
create or replace function public.can_read_quiz(p_quiz_id uuid, p_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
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


-- ----------------------------------------------------------------------------
-- 2. Fungsi bantu baru: apakah kuis dibagikan ke grup tempat saya menjadi anggota
-- ----------------------------------------------------------------------------
-- Hanya membaca group_quizzes dan group_members — TIDAK membaca `quizzes`.
-- SECURITY DEFINER supaya rantai policy terputus (aturan yang sama dipakai
-- fungsi bantu lain seperti is_group_member).
create or replace function public.is_quiz_shared_with_me(p_quiz_id uuid, p_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.group_quizzes gq
    join public.group_members gm on gm.group_id = gq.group_id
    where gq.quiz_id = p_quiz_id
      and gm.user_id = p_user_id
  );
$$;


-- ----------------------------------------------------------------------------
-- 3. Policy SELECT kuis tidak lagi membaca tabel kuis
-- ----------------------------------------------------------------------------
-- Semantiknya SAMA seperti sebelumnya:
--   pemilik  -> boleh
--   publik   -> boleh
--   grup     -> boleh bila saya anggota salah satu grup tempat kuis dibagikan
drop policy if exists quizzes_select on public.quizzes;

create policy quizzes_select on public.quizzes
  for select using (
    owner_id = auth.uid()
    or visibility = 'publik'
    or (
      visibility = 'grup'
      and public.is_quiz_shared_with_me(id, auth.uid())
    )
  );


-- ============================================================================
-- SELESAI
-- ============================================================================
-- Pemeriksaan setelah menjalankan berkas ini:
--   Simpan kuis dari halaman Studio. Galat "new row violates row-level security
--   policy" seharusnya tidak muncul lagi.
-- ============================================================================
