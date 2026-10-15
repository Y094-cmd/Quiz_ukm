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
  }))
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
