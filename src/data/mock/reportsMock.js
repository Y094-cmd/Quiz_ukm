/**
 * ============================================================================
 * DATA SIMULASI — BUKAN DATA PRODUKSI
 * ============================================================================
 * Riwayat sesi kuis untuk halaman Laporan. Saat backend tersedia (Phase 6+),
 * isi berkas ini digantikan hasil query dari server.
 * ============================================================================
 */

export const MOCK_SESSIONS = [
  {
    id: 's-1',
    quizTitle: 'Dasar Pemrograman',
    playedAt: 'Hari ini, 14:02',
    participants: 12,
    averageScore: 3820,
    topScore: 4820,
    topPlayer: 'Rani',
    accuracy: 71,
    duration: '9 menit',
    mode: 'langsung',
  },
  {
    id: 's-2',
    quizTitle: 'Struktur Data & Algoritma',
    playedAt: 'Kemarin, 09:15',
    participants: 24,
    averageScore: 3410,
    topScore: 5210,
    topPlayer: 'Bagas',
    accuracy: 64,
    duration: '16 menit',
    mode: 'langsung',
  },
  {
    id: 's-3',
    quizTitle: 'Keamanan Jaringan Dasar',
    playedAt: '12 Okt, 15:40',
    participants: 18,
    averageScore: 4120,
    topScore: 4980,
    topPlayer: 'Sinta',
    accuracy: 78,
    duration: '12 menit',
    mode: 'tugas',
  },
  {
    id: 's-4',
    quizTitle: 'Basis Data Relasional',
    playedAt: '10 Okt, 10:05',
    participants: 9,
    averageScore: 2760,
    topScore: 3640,
    topPlayer: 'Dimas',
    accuracy: 52,
    duration: '7 menit',
    mode: 'langsung',
  },
  {
    id: 's-5',
    quizTitle: 'Dasar Pemrograman',
    playedAt: '8 Okt, 13:30',
    participants: 30,
    averageScore: 3990,
    topScore: 5310,
    topPlayer: 'Ayu',
    accuracy: 69,
    duration: '18 menit',
    mode: 'langsung',
  },
  {
    id: 's-6',
    quizTitle: 'Pengenalan Kecerdasan Buatan',
    playedAt: '5 Okt, 16:00',
    participants: 22,
    averageScore: 3640,
    topScore: 4620,
    topPlayer: 'Fajar',
    accuracy: 61,
    duration: '14 menit',
    mode: 'tugas',
  },
]

/** Ringkasan angka di bagian atas halaman Laporan. */
export const MOCK_REPORT_SUMMARY = {
  totalSessions: 638,
  totalParticipants: 11482,
  averageAccuracy: 66,
  averageDuration: '13 menit',
}

/** Rentang waktu untuk penyaring laporan. */
export const MOCK_REPORT_RANGES = [
  { id: '7hari', label: '7 hari terakhir' },
  { id: '30hari', label: '30 hari terakhir' },
  { id: 'semua', label: 'Semua' },
]

/** Hitung ringkasan dari daftar sesi yang diberikan. */
export function summarizeSessions(sessions) {
  if (sessions.length === 0) {
    return { sessions: 0, participants: 0, averageAccuracy: 0, averageTop: 0 }
  }

  const participants = sessions.reduce((sum, item) => sum + item.participants, 0)
  const accuracy = Math.round(
    sessions.reduce((sum, item) => sum + item.accuracy, 0) / sessions.length
  )
  const averageTop = Math.round(
    sessions.reduce((sum, item) => sum + item.topScore, 0) / sessions.length
  )

  return { sessions: sessions.length, participants, averageAccuracy: accuracy, averageTop }
}
