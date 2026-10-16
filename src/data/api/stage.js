import { getSession, getAnswerDistribution, getLeaderboard, listPlayers } from './game.js'
import { getQuizWithQuestions, getQuizTitle } from './quizzes.js'

/**
 * Lapisan data untuk layar panggung mandiri: #/result, #/leaderboard, #/podium.
 *
 * Halaman-halaman itu hanya MEMBACA satu sesi yang ditunjuk lewat parameter
 * `session` pada alamat. Berbeda dari Host View yang menjalankan sesi secara
 * langsung, di sini tidak ada tahap yang dipindahkan dan tidak ada yang ditulis.
 * Karena itu halaman yang sama juga bisa dipakai untuk meninjau sesi yang sudah
 * selesai — misalnya dari tombol "Lihat podium" di halaman Laporan.
 *
 * URUTAN PEMANGGILAN ITU PENTING
 * ------------------------------
 * `getStageSession` selalu dipanggil lebih dulu, BERURUTAN, dan tidak digabung
 * dengan panggilan lain memakai Promise.all. Alasannya keamanan: pembacaan tabel
 * `game_sessions` dijaga RLS `game_sessions_host_all` yang hanya mengizinkan
 * host pemilik sesi. Dengan urutan ini, sesi milik orang lain gagal lebih awal
 * sehingga panggilan berikutnya (yang membaca nama dan skor peserta) tidak
 * pernah terjadi. Menggabungkannya akan melewati penjagaan itu.
 */

/** Ringkasan sesi yang sudah dibentuk untuk layar panggung. */
export async function getStageSession(sessionId) {
  const row = await getSession(sessionId)

  return {
    id: row.id,
    pin: row.pin,
    status: row.status,
    quizId: row.quiz_id,
    questionIndex: row.current_question_idx ?? 0,
  }
}

/**
 * Data layar Hasil Soal untuk soal nomor `nomor` (berbasis 1).
 *
 * Nomor dijepit ke rentang soal yang benar-benar ada, sehingga alamat dengan
 * `q` berlebihan tetap menampilkan sesuatu alih-alih halaman kosong.
 */
export async function getStageResult(sessionId, nomor = 1) {
  const sesi = await getStageSession(sessionId)
  const kuis = await getQuizWithQuestions(sesi.quizId)

  if (kuis.questions.length === 0) {
    return { sesi, kuis, soal: null, nomor: 0, total: 0, sebaran: [], jumlahPeserta: 0 }
  }

  const urut = Math.min(Math.max(1, Number(nomor) || 1), kuis.questions.length)
  const soal = kuis.questions[urut - 1]

  const sebaran = await getAnswerDistribution(sessionId, soal.id)
  const peserta = await listPlayers(sessionId)

  return {
    sesi,
    kuis,
    soal,
    nomor: urut,
    total: kuis.questions.length,
    sebaran,
    jumlahPeserta: peserta.length,
  }
}

/** Data layar Peringkat dan Podium. */
export async function getStageLeaderboard(sessionId) {
  const sesi = await getStageSession(sessionId)

  /*
   * Judul kuis diambil terpisah (bukan lewat getQuizWithQuestions) karena layar
   * ini tidak memerlukan pertanyaan sama sekali — mengambil seluruh pohon kuis
   * hanya untuk satu judul akan boros.
   */
  const judul = await getQuizTitle(sesi.quizId)
  const papan = await getLeaderboard(sessionId)

  return { sesi, judul, papan }
}

export default { getStageSession, getStageResult, getStageLeaderboard }
