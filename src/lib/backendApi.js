/**
 * Klien backend Express (opsional).
 *
 * FRONTEND tetap berbicara langsung ke Supabase untuk semua data. Modul ini
 * hanya jembatan ke server Express — dipakai form "Gabung" sebagai validasi
 * tambahan agar pemisahan tugas (SoC) terlihat nyata.
 *
 * Alamat backend:
 *   1. `VITE_API_URL` bila diisi (mis. kelak backend benar-benar di-deploy), atau
 *   2. `http://localhost:5000` — HANYA pada mode pengembangan.
 * Pada build produksi tanpa `VITE_API_URL`, backend dinonaktifkan dan alur
 * lama berjalan apa adanya.
 */
const BASE = String(
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')
).replace(/\/+$/, '')

/** Apakah backend aktif pada build ini. */
export const backendEnabled = Boolean(BASE)

/** Galat dari backend. `status` 0 berarti server tidak terjangkau. */
export class BackendError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'BackendError'
    this.status = status
  }
}

/**
 * Mengirim JSON ke backend dengan batas waktu.
 * Galat jaringan maupun HTTP dinormalkan menjadi BackendError yang siap
 * ditampilkan ke pengguna.
 */
export async function postJson(path, body, { timeoutMs = 5000 } = {}) {
  if (!backendEnabled) throw new BackendError('Backend belum dikonfigurasi.')

  let respons
  try {
    respons = await fetch(BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch {
    throw new BackendError(
      'Server backend tidak terjangkau. Jalankan `npm run dev` agar Vite dan Express berjalan bersama.'
    )
  }

  let payload = null
  try {
    payload = await respons.json()
  } catch {
    /* badan bukan JSON — biarkan null */
  }

  if (!respons.ok) {
    throw new BackendError(
      payload?.message || `Backend membalas HTTP ${respons.status}.`,
      respons.status
    )
  }

  return payload
}

/** Validasi "Gabung" di server (kontrak: server/routes/game.js). */
export function checkJoinOnServer({ pin, nickname }) {
  return postJson('/api/game/join', { pin, nickname })
}
