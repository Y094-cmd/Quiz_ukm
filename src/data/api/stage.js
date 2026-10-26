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
    quizTitle: row.quiz_title_snapshot || '',
    questionIndex: row.current_question_idx ?? 0,
  }
}

/**
 * Data layar Hasil Soal untuk soal nomor `nomor` (berbasis 1).
 *
 * Nomor dijepit ke rentang soal yang benar-benar ada, sehingga alamat dengan
 * `q` berlebihan tetap menampilkan sesuatu alih-alih halaman kosong.
 *
 * Bila kuis sumbernya sudah dihapus, `quiz_id` sesi bernilai null. Riwayat
 * sesi tetap ada (skor dan peserta tidak ikut terhapus), tetapi soal tidak
 * dapat ditampilkan lagi — hasilnya ditandai `arsip` agar halaman menjelaskan
 * keadaan itu alih-alih menampilkan galat.
 */
export async function getStageResult(sessionId, nomor = 1) {
  const sesi = await getStageSession(sessionId)

  if (!sesi.quizId) {
    const peserta = await listPlayers(sessionId)
    return {
      sesi,
      arsip: true,
      kuis: { id: null, title: sesi.quizTitle || 'Kuis tanpa judul', questions: [] },
      soal: null,
      nomor: 0,
      total: 0,
      sebaran: [],
      jumlahPeserta: peserta.length,
    }
  }

  const kuis = await getQuizWithQuestions(sesi.quizId)

  if (kuis.questions.length === 0) {
    return { sesi, arsip: false, kuis, soal: null, nomor: 0, total: 0, sebaran: [], jumlahPeserta: 0 }
  }

  const urut = Math.min(Math.max(1, Number(nomor) || 1), kuis.questions.length)
  const soal = kuis.questions[urut - 1]

  const sebaran = await getAnswerDistribution(sessionId, soal.id)
  const peserta = await listPlayers(sessionId)

  return {
    sesi,
    arsip: false,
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
   * Judul diambil dari salinan pada sesi supaya riwayat tetap punya nama
   * setelah kuis sumbernya dihapus. Kuis yang masih ada dipakai sebagai
   * cadangan untuk sesi lama yang belum memiliki snapshot.
   */
  const judul =
    sesi.quizTitle || (sesi.quizId ? await getQuizTitle(sesi.quizId) : 'Kuis tanpa judul')
  const papan = await getLeaderboard(sessionId)

  return { sesi, judul, papan }
}

export default { getStageSession, getStageResult, getStageLeaderboard }
