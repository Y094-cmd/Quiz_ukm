/**
 * Integrasi data Supabase untuk sisi server.
 *
 * Memakai REST API (PostgREST) dengan kunci anon — sama seperti yang dipakai
 * frontend. Row Level Security tetap menjadi penjaga: server hanya sampai ke
 * data yang memang dibolehkan untuk kebutuhan publik (kuis ber-visibility
 * 'publik' lewat policy `quizzes_select`).
 *
 * DUA ATURAN TETAP di modul ini:
 *   1. TIDAK pernah memakai kunci service_role — kunci itu tidak boleh ada di
 *      proyek ini.
 *   2. TIDAK membaca `game_sessions` berdasarkan PIN — policy tabel itu
 *      (`game_sessions_host_all`, `game_sessions_player_select`) hanya membuka
 *      baris untuk host dan peserta yang sudah bergabung, sehingga pemeriksaan
 *      "PIN ada atau tidak" tetap menjadi wewenang database lewat RPC
 *      `join_game_session`.
 */

const url = () => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '')
const anonKey = () => String(process.env.SUPABASE_ANON_KEY || '')

/** Sudahkah server punya konfigurasi Supabase? */
export function supabaseConfigured() {
  return Boolean(url() && anonKey())
}

/**
 * Daftar kuis publik (terbaru dulu) untuk katalog umum.
 * Hanya baris yang diizinkan RLS yang kembali.
 *
 * Melempar Error dengan pesan yang mudah dibaca — rute penelepon yang
 * memutuskan balasan HTTP-nya.
 */
export async function daftarKuisPublik({ limit = 20 } = {}) {
  if (!supabaseConfigured()) {
    throw new Error('server/.env belum mengisi SUPABASE_URL dan SUPABASE_ANON_KEY.')
  }

  const endpoint =
    `${url()}/rest/v1/quizzes` +
    `?select=id,title,description,language,created_at` +
    `&visibility=eq.publik&order=created_at.desc&limit=${limit}`

  const headers = {
    apikey: anonKey(),
    Authorization: `Bearer ${anonKey()}`,
    Accept: 'application/json',
  }

  const respons = await fetch(endpoint, { headers, signal: AbortSignal.timeout(8000) })

  if (!respons.ok) {
    const teks = await respons.text().catch(() => '')
    throw new Error(`Supabase membalas HTTP ${respons.status}. ${teks.slice(0, 140)}`)
  }

  const rows = await respons.json()
  return Array.isArray(rows) ? rows : []
}
