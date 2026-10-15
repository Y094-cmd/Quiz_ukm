/**
 * ============================================================================
 * DATA SIMULASI — BUKAN DATA PRODUKSI
 * ============================================================================
 * Seluruh isi berkas ini adalah data palsu untuk mengembangkan dan menguji
 * antarmuka sebelum backend tersedia (Phase 4+).
 *
 * Aturan pemakaian:
 *   - Jangan pernah mencampur data ini dengan hasil panggilan API.
 *   - Saat backend siap, ganti impor dari berkas ini dengan pemanggilan API.
 *   - Nama variabel sengaja diawali MOCK agar mudah dilacak saat migrasi.
 * ============================================================================
 */

/** Slot jawaban: warna dan bentuk tetap mengikuti konvensi kuadran. */
export const MOCK_ANSWER_SLOTS = [
  { id: 0, shape: 'triangle', tone: 'coral', label: 'Segitiga' },
  { id: 1, shape: 'diamond', tone: 'blue', label: 'Wajik' },
  { id: 2, shape: 'circle', tone: 'warning', label: 'Lingkaran' },
  { id: 3, shape: 'square', tone: 'success', label: 'Persegi' },
]

/** Sesi permainan yang sedang berjalan. */
export const MOCK_SESSION = {
  pin: '463223',
  quizTitle: 'Dasar Pemrograman',
  questionCount: 5,
  joinUrl: 'codelabz.id/join',
}

/** Peserta yang sudah bergabung di lobi. */
export const MOCK_PLAYERS = [
  { id: 'p1', name: 'Rani', score: 4820, streak: 3, joinedAt: '14:02' },
  { id: 'p2', name: 'Bagas', score: 4310, streak: 1, joinedAt: '14:02' },
  { id: 'p3', name: 'Sinta', score: 3980, streak: 2, joinedAt: '14:03' },
  { id: 'p4', name: 'Dimas', score: 3640, streak: 0, joinedAt: '14:03' },
  { id: 'p5', name: 'Ayu', score: 3310, streak: 4, joinedAt: '14:04' },
  { id: 'p6', name: 'Fajar', score: 2980, streak: 0, joinedAt: '14:04' },
  { id: 'p7', name: 'Nadia', score: 2650, streak: 1, joinedAt: '14:05' },
  { id: 'p8', name: 'Rizky', score: 2410, streak: 0, joinedAt: '14:05' },
  { id: 'p9', name: 'Putri', score: 2180, streak: 2, joinedAt: '14:06' },
  { id: 'p10', name: 'Yoga', score: 1930, streak: 0, joinedAt: '14:06' },
  { id: 'p11', name: 'Laras', score: 1670, streak: 1, joinedAt: '14:07' },
  { id: 'p12', name: 'Hendra', score: 1420, streak: 0, joinedAt: '14:07' },
]

/** Daftar pertanyaan beserta sebaran jawaban peserta. */
export const MOCK_QUESTIONS = [
  {
    id: 'q1',
    index: 1,
    text: 'Apa kepanjangan dari HTML?',
    time: 20,
    answers: [
      { text: 'Hyper Text Markup Language', correct: true, responses: 7 },
      { text: 'High Text Machine Language', correct: false, responses: 3 },
      { text: 'Hyperlink Text Marking Language', correct: false, responses: 2 },
      { text: 'Home Tool Markup Language', correct: false, responses: 0 },
    ],
  },
  {
    id: 'q2',
    index: 2,
    text: 'Struktur data mana yang memakai prinsip LIFO?',
    time: 20,
    answers: [
      { text: 'Queue', correct: false, responses: 2 },
      { text: 'Stack', correct: true, responses: 6 },
      { text: 'Array', correct: false, responses: 3 },
      { text: 'Linked List', correct: false, responses: 1 },
    ],
  },
  {
    id: 'q3',
    index: 3,
    text: 'Perintah Git untuk menyimpan perubahan secara lokal adalah?',
    time: 20,
    answers: [
      { text: 'git push', correct: false, responses: 1 },
      { text: 'git clone', correct: false, responses: 2 },
      { text: 'git commit', correct: true, responses: 8 },
      { text: 'git status', correct: false, responses: 1 },
    ],
  },
  {
    id: 'q4',
    index: 4,
    text: 'Berapa nilai keluaran dari 2 ** 3 pada JavaScript?',
    time: 15,
    answers: [
      { text: '6', correct: false, responses: 3 },
      { text: '8', correct: true, responses: 5 },
      { text: '9', correct: false, responses: 3 },
      { text: '23', correct: false, responses: 1 },
    ],
  },
  {
    id: 'q5',
    index: 5,
    text: 'Apa fungsi utama sebuah API?',
    time: 20,
    answers: [
      { text: 'Menyimpan berkas gambar', correct: false, responses: 1 },
      { text: 'Menghubungkan dua sistem agar dapat bertukar data', correct: true, responses: 9 },
      { text: 'Mempercepat koneksi internet', correct: false, responses: 2 },
      { text: 'Mengubah tampilan situs', correct: false, responses: 0 },
    ],
  },
]

/**
 * Sebaran jawaban satu pertanyaan dalam format siap pakai untuk grafik.
 * `responses` = jumlah peserta yang memilih jawaban tersebut.
 */
export function buildAnswerDistribution(question) {
  const total = question.answers.reduce((sum, answer) => sum + answer.responses, 0) || 1

  return question.answers.map((answer, index) => ({
    id: index,
    label: answer.text,
    correct: answer.correct,
    count: answer.responses,
    percent: Math.round((answer.responses / total) * 100),
    slot: MOCK_ANSWER_SLOTS[index],
  }))
}

/** Hasil jawaban peserta pada satu pertanyaan. */
export const MOCK_PLAYER_RESULT = {
  playerName: 'Rani',
  correct: true,
  earned: 940,
  totalScore: 4820,
  rank: 1,
  answeredIn: 4.2,
}

/** Statistik ringkas setelah pertanyaan selesai. */
export const MOCK_QUESTION_STATS = {
  totalAnswers: 12,
  correctAnswers: 7,
  averageTime: 8.4,
}
