import { requireClient, unwrap } from '../../lib/supabase.js'

/**
 * Lapisan data untuk halaman Laporan.
 *
 * Seluruh perhitungan gabungan dilakukan di database lewat fungsi
 * get_session_summaries() dan get_report_overview(), bukan di peramban.
 * Lihat supabase/migrations/0002_laporan.sql.
 */

/** Daftar sesi milik host yang sedang masuk, terbaru lebih dulu. */
export async function listSessionSummaries(limit = 60) {
  const client = requireClient()

  const rows = unwrap(await client.rpc('get_session_summaries', { p_limit: limit }))

  return (rows || []).map((row) => ({
    id: row.session_id,
    quizTitle: row.quiz_title,
    pin: row.pin,
    status: row.status,
    playedAt: row.started_at,
    endedAt: row.ended_at,
    participants: row.participants,
    totalAnswers: row.total_answers,
    correctAnswers: row.correct_answers,
    accuracy: row.accuracy,
    topScore: row.top_score,
    topPlayer: row.top_player || '—',
    averageScore: row.average_score ?? 0,
    duration: formatDurasi(row.started_at, row.ended_at),
  }))
}

/**
 * Lamanya sesi, dibentuk dari waktu mulai dan selesai.
 *
 * Mengapa di sini: get_session_summaries mengirim rentang waktu, bukan nama
 * durasi — dan peserta dapat melihat kartu sesi yang BELUM berjalan (durasi
 * kosong). Nilai kosong ditampilkan sebagai em-dash, bukan fragmen kosong
 * yang membuat kolom "Durasi" tampak rusak. Segmen "0" tidak ditampilkan:
 * "35 mnt", bukan "35 mnt 0 dtk".
 */
export function formatDurasi(mulaiISO, selesaiISO) {
  if (!mulaiISO || !selesaiISO) return '—'

  const mulai = new Date(mulaiISO)
  const selesai = new Date(selesaiISO)
  if (Number.isNaN(mulai.getTime()) || Number.isNaN(selesai.getTime())) return '—'

  const totalDetik = Math.max(0, Math.round((selesai.getTime() - mulai.getTime()) / 1000))
  const jam = Math.floor(totalDetik / 3600)
  const menit = Math.floor((totalDetik % 3600) / 60)
  const detik = totalDetik % 60

  return [jam > 0 ? `${jam} jam` : null, menit > 0 ? `${menit} mnt` : null, detik > 0 ? `${detik} dtk` : null]
    .filter(Boolean)
    .slice(0, 2)
    .join(' ') || '0 dtk'
}

/** Angka ringkas untuk kartu di bagian atas halaman Laporan. */
export async function getReportOverview() {
  const client = requireClient()

  const rows = unwrap(await client.rpc('get_report_overview'))
  const row = Array.isArray(rows) ? rows[0] : rows

  return {
    totalSessions: row?.total_sessions ?? 0,
    totalParticipants: row?.total_participants ?? 0,
    averageAccuracy: row?.average_accuracy ?? 0,
    averageTopScore: row?.average_top_score ?? 0,
  }
}

export default { listSessionSummaries, getReportOverview }
