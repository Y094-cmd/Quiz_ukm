/*
 * Membuat (atau menyiapkan ulang) akun admin khusus.
 *
 * Kredensial dibaca HANYA dari .env lokal yang sudah di-gitignore:
 *   SUPABASE_SERVICE_ROLE_KEY=...
 *   ADMIN_EMAIL=...
 *   ADMIN_PASSWORD=...
 *   ADMIN_NAME=...            (opsional, default "Administrator")
 *
 * Skrip ini tidak pernah mencetak service key maupun kata sandi. Setelah akun
 * berhasil dibuat dan diuji login, hapus SUPABASE_SERVICE_ROLE_KEY dan
 * ADMIN_PASSWORD dari .env.
 *
 * Prasyarat: migrasi 0013–0015 sudah dijalankan di SQL Editor Supabase.
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function muatEnv() {
  const berkas = path.join(akar, '.env')
  if (!fs.existsSync(berkas)) return

  for (const baris of fs.readFileSync(berkas, 'utf8').split(/\r?\n/)) {
    const cocok = baris.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!cocok) continue
    let nilai = cocok[2].trim()
    if (
      (nilai.startsWith('"') && nilai.endsWith('"')) ||
      (nilai.startsWith("'") && nilai.endsWith("'"))
    ) {
      nilai = nilai.slice(1, -1)
    }
    if (process.env[cocok[1]] === undefined) process.env[cocok[1]] = nilai
  }
}

function wajib(nama) {
  const nilai = (process.env[nama] || '').trim()
  if (!nilai) {
    console.error(`\n✗ ${nama} belum diisi di .env`)
    process.exit(1)
  }
  return nilai
}

function hentikan(pesan) {
  console.error(`\n✗ ${pesan}`)
  process.exit(1)
}

muatEnv()

const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim()
const anonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim()
const serviceKey = wajib('SUPABASE_SERVICE_ROLE_KEY')
const email = wajib('ADMIN_EMAIL')
const password = wajib('ADMIN_PASSWORD')
const nama = (process.env.ADMIN_NAME || 'Administrator').trim() || 'Administrator'

if (!url) hentikan('SUPABASE_URL / VITE_SUPABASE_URL belum diisi di .env')
if (!anonKey) hentikan('VITE_SUPABASE_ANON_KEY belum diisi di .env')
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) hentikan('ADMIN_EMAIL bukan alamat email yang valid')
if (password.length < 8) hentikan('ADMIN_PASSWORD minimal 8 karakter')

const opsiAuth = { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } }
const admin = createClient(url, serviceKey, opsiAuth)
const publik = createClient(url, anonKey, opsiAuth)

async function cariPengguna() {
  for (let halaman = 1; halaman <= 50; halaman++) {
    const { data, error } = await admin.auth.admin.listUsers({ page: halaman, perPage: 200 })
    if (error) hentikan(`Gagal membaca daftar pengguna: ${error.message}`)

    const ketemu = data.users.find(
      (pengguna) => (pengguna.email || '').toLowerCase() === email.toLowerCase()
    )
    if (ketemu) return ketemu
    if (data.users.length < 200) return null
  }
  return null
}

async function pastikanProfil(user) {
  const { error: galatAdmin } = await admin
    .from('profiles')
    .update({ is_admin: true })
    .eq('id', user.id)

  if (galatAdmin) {
    if (/is_admin/i.test(galatAdmin.message)) {
      hentikan(
        'Kolom profiles.is_admin belum ada. Jalankan migrasi 0014_admin.sql di SQL Editor Supabase terlebih dahulu.'
      )
    }
    hentikan(`Gagal menjadikan admin: ${galatAdmin.message}`)
  }

  const { data: profil } = await admin
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()

  if (profil) return

  const { error: galatSisip } = await admin.from('profiles').insert({
    id: user.id,
    display_name: nama,
    role: 'pengajar',
    is_admin: true,
  })

  if (galatSisip) hentikan(`Gagal membuat profil admin: ${galatSisip.message}`)
}

async function main() {
  console.log(`\nMenyiapkan akun admin: ${email}`)

  let pengguna = await cariPengguna()

  if (!pengguna) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: nama },
    })
    if (error) hentikan(`Gagal membuat akun: ${error.message}`)
    pengguna = data.user
    console.log('✓ Akun auth dibuat dan email dikonfirmasi')
  } else {
    const { error } = await admin.auth.admin.updateUserById(pengguna.id, {
      password,
      email_confirm: true,
      user_metadata: { ...(pengguna.user_metadata || {}), display_name: nama },
    })
    if (error) hentikan(`Gagal memperbarui akun: ${error.message}`)
    console.log('✓ Akun sudah ada — kata sandi disetel ulang dan email dikonfirmasi')
  }

  await pastikanProfil(pengguna)
  console.log('✓ profiles.is_admin = true')

  const { data: masuk, error: galatMasuk } = await publik.auth.signInWithPassword({
    email,
    password,
  })
  if (galatMasuk) hentikan(`Akun dibuat, tetapi uji login gagal: ${galatMasuk.message}`)

  const { data: profil, error: galatProfil } = await publik
    .from('profiles')
    .select('is_admin, display_name')
    .eq('id', masuk.user.id)
    .single()

  if (galatProfil || !profil?.is_admin) {
    hentikan('Uji login berhasil, tetapi profil admin tidak terbaca. Periksa migrasi 0014.')
  }

  const { error: galatRingkas } = await publik.rpc('admin_overview')
  await publik.auth.signOut()

  console.log(
    galatRingkas
      ? `\n⚠ Login admin berhasil, tetapi admin_overview belum tersedia (${galatRingkas.message}).\n  Jalankan migrasi 0013–0015 di SQL Editor Supabase.`
      : '\n✓ Login admin berhasil dan admin_overview dapat diakses.'
  )
  console.log(`  Nama tampilan: ${profil.display_name}`)
  console.log('\nLangkah akhir: hapus SUPABASE_SERVICE_ROLE_KEY dan ADMIN_PASSWORD dari .env.\n')
}

main().catch((galat) => hentikan(galat?.message || String(galat)))
