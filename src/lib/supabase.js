import { createClient } from '@supabase/supabase-js'

/**
 * Klien Supabase.
 *
 * Nilai konfigurasi diambil dari berkas .env:
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY
 *
 * Keduanya memang AMAN berada di kode frontend. Kunci `anon` tidak memberi izin
 * apa pun dengan sendirinya — seluruh izin ditegakkan oleh Row Level Security di
 * database, berdasarkan identitas pengguna yang sedang masuk.
 *
 * Kunci `service_role` TIDAK BOLEH berada di sini. Kunci itu melewati RLS.
 */

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** Apakah konfigurasi Supabase sudah terisi. */
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * Pesan yang dipakai antarmuka ketika konfigurasi belum diisi, supaya
 * kegagalannya jelas dan tidak tampak seperti kerusakan misterius.
 */
export const CONFIG_HINT =
  'Supabase belum dikonfigurasi. Salin .env.example menjadi .env lalu isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.'

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        /*
         * PKCE: kode balikan ditaruh di QUERY (?code=...), bukan di dalam hash.
         *
         * Ini penting karena aplikasi memakai routing hash. Pada alur lama
         * (implicit), Supabase MENIMPA hash dengan token
         * (#access_token=...&token_type=bearer), sehingga #/dashboard hilang
         * dan router membacanya sebagai nama halaman — pengguna melihat
         * halaman 404 tepat setelah berhasil masuk.
         */
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'codelabz-quiz-auth',
      },
    })
  : null

/**
 * Membungkus pemanggilan Supabase agar galat selalu berbentuk Error dengan
 * pesan berbahasa Indonesia, bukan objek mentah dari pustaka.
 */
export function unwrap({ data, error }) {
  if (error) {
    const issue = new Error(error.message || 'Terjadi kesalahan pada server.')
    issue.code = error.code
    issue.details = error.details
    issue.hint = error.hint
    throw issue
  }
  return data
}

/** Memastikan klien tersedia sebelum dipakai. */
export function requireClient() {
  if (!supabase) throw new Error(CONFIG_HINT)
  return supabase
}

export default supabase
