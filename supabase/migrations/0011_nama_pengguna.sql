-- ============================================================================
-- 0011. Nama & pilihan pengguna dari pendaftaran
-- ============================================================================
-- Akun Google hanya membawa metadata `name`/`full_name` — tanpa `display_name`.
-- Sebelum ini, baris profil (dan sapaan dasbor) jatuh ke awalan email.
-- Sekaligus: pilihan "paling sesuai" dan "tempat pemakaian" dari wizard kini
-- ikut tersimpan ke profil saat akun dibuat.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role, workplace)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, 'Pengguna'), '@', 1)
    ),
    nullif(btrim(new.raw_user_meta_data ->> 'role'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'workplace'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Backfill: akun lama yang memakai awalan email padahal punya nama asli.
update public.profiles p
   set display_name = btrim(coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''),
                                     nullif(u.raw_user_meta_data ->> 'name', '')))
  from auth.users u
 where u.id = p.id
   and u.email is not null
   and coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''),
                nullif(u.raw_user_meta_data ->> 'name', '')) is not null
   and (p.display_name is null
        or p.display_name = ''
        or p.display_name = split_part(u.email, '@', 1));

-- Sinkronkan metadata sesi agar sapaan cepat (sebelum jaringan) juga benar.
update auth.users u
   set raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb)
       || jsonb_build_object('display_name', p.display_name)
  from public.profiles p
 where p.id = u.id
   and u.email is not null
   and coalesce(u.raw_user_meta_data ->> 'display_name', '') = ''
   and p.display_name <> ''
   and p.display_name <> split_part(u.email, '@', 1);
