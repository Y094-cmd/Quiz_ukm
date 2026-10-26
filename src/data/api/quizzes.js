import { requireClient, unwrap } from '../../lib/supabase.js'

/**
 * Lapisan akses data kuis.
 *
 * Seluruh pemanggilan ke Supabase untuk kuis, pertanyaan, dan pilihan jawaban
 * melewati berkas ini — bukan langsung dari komponen. Dengan begitu, aturan
 * pengambilan data hanya ada di satu tempat.
 *
 * Seluruh izin tetap ditegakkan Row Level Security di database. Fungsi di sini
 * TIDAK menambahkan pemeriksaan izin sendiri; bila RLS menolak, hasilnya kosong
 * atau muncul galat.
 */

/** Kolom yang selalu diambil saat menampilkan daftar kuis. */
const LIST_COLUMNS = [
  'id',
  'owner_id',
  'title',
  'description',
  'cover_url',
  'language',
  'visibility',
  'folder',
  'subject',
  'favorite',
  'created_at',
  'updated_at',
  'questions(count)',
].join(', ')

/** Bentuk baris kuis yang dipakai antarmuka. */
function mapQuiz(row) {
  // PostgREST mengembalikan relasi hitung sebagai array berisi satu objek.
  const questionCount = Array.isArray(row.questions)
    ? row.questions[0]?.count ?? 0
    : row.questions?.count ?? 0

  /*
   * Tanggal untuk manusia, bukan untuk berkas log — "18 Okt 2026", bukan
   * `2026-10-18T02:58:00.94321+00:00`. Angka AM/PM & zona tak perlu di kartu;
   * detail penuh tetap ada di createdAt/updatedAt (ISO) bila dibutuhkan.
   */
  const formatTanggalPendek = (iso) => {
    if (!iso) return ''
    const tanggal = new Date(iso)
    if (Number.isNaN(tanggal.getTime())) return ''
    return tanggal.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description || '',
    cover: row.cover_url || null,
    language: row.language,
    visibility: row.visibility,
    folder: row.folder || '',
    subject: row.subject || '',
    favorite: Boolean(row.favorite),
    plays: row.plays ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    updatedAtTampil: formatTanggalPendek(row.updated_at),
    questionCount,
  }
}

/** Mengambil jumlah permainan tiap kuis, lalu dijadikan peta id -> jumlah. */
async function fetchPlayCounts(client) {
  try {
    const rows = unwrap(await client.rpc('get_quiz_play_counts'))
    return new Map((rows || []).map((row) => [row.quiz_id, row.plays]))
  } catch {
    // Bila gagal, daftar kuis tetap tampil dengan angka 0 — tidak memblokir halaman.
    return new Map()
  }
}

/**
 * Daftar kuis milik pengguna yang sedang masuk.
 *
 * PENTING: penyaringan pemilik WAJIB dilakukan di sini, bukan diserahkan pada
 * RLS. Policy SELECT `quizzes` mengizinkan kuis PUBLIK ikut terbaca, sehingga
 * tanpa `eq('owner_id', ...)` daftar "kuis saya" akan memuat kuis milik
 * pengajar lain. Akibatnya bukan cuma tampilan yang salah: Studio bisa membuka
 * kuis orang lalu gagal menyimpannya (policy UPDATE hanya untuk pemilik), dan
 * halaman Jelajahi bisa salah menganggap kuis publik milik orang lain sebagai
 * "sudah milik saya" sehingga mengecualikannya dari daftar.
 */
export async function listMyQuizzes() {
  const client = requireClient()

  const { data: session } = await client.auth.getUser()
  const ownerId = session?.user?.id
  if (!ownerId) return []

  const rows = unwrap(
    await client
      .from('quizzes')
      .select(LIST_COLUMNS)
      .eq('owner_id', ownerId)
      .order('updated_at', { ascending: false })
  )

  const plays = await fetchPlayCounts(client)
  return rows.map((row) => mapQuiz({ ...row, plays: plays.get(row.id) ?? 0 }))
}

/** Kuis yang boleh dibaca pengguna: milik sendiri atau kuis publik. */
export async function listReadableQuizzes() {
  const client = requireClient()

  const rows = unwrap(
    await client.from('quizzes').select(LIST_COLUMNS).order('updated_at', { ascending: false })
  )

  const plays = await fetchPlayCounts(client)
  return rows.map((row) => mapQuiz({ ...row, plays: plays.get(row.id) ?? 0 }))
}

/** Satu kuis lengkap beserta pertanyaan dan pilihan jawabannya. */
export async function getQuizWithQuestions(quizId) {
  const client = requireClient()

  const quiz = unwrap(await client.from('quizzes').select('*').eq('id', quizId).single())

  const questions = unwrap(
    await client
      .from('questions')
      .select('*, answer_options(*)')
      .eq('quiz_id', quizId)
      .order('order_index', { ascending: true })
  )

  return {
    ...mapQuiz(quiz),
    questions: questions.map((question) => ({
      id: question.id,
      type: question.type,
      text: question.prompt,
      media: question.media_url,
      time: String(question.time_limit),
      points: question.points_mode,
      acceptedAnswer: question.accepted_answer || '',
      answers: (question.answer_options || [])
        .sort((a, b) => a.order_index - b.order_index)
        .map((option) => ({
          id: option.id,
          text: option.text,
          correct: option.is_correct,
        })),
    })),
  }
}

/** Judul satu kuis saja — untuk layar yang hanya perlu menampilkannya. */
export async function getQuizTitle(quizId) {
  const client = requireClient()
  const row = unwrap(await client.from('quizzes').select('title').eq('id', quizId).single())
  return row.title
}

/**
 * Id acak untuk baris baru.
 *
 * Dibuat di sisi klien supaya penyimpanan tidak perlu meminta barisnya
 * dikembalikan server — lihat penjelasan di createQuiz().
 */
function buatId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const acak = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, '0')
  return `${acak()}${acak()}-${acak()}-4${acak().slice(1)}-a${acak().slice(1)}-${acak()}${acak()}${acak()}`
}

/**
 * Membuat kuis kosong milik pengguna yang sedang masuk.
 *
 * MENGAPA ID DIBUAT DI SINI, BUKAN DIMINTA BALIK DARI SERVER
 * ---------------------------------------------------------
 * Versi sebelumnya memakai `.insert(...).select('id, title')`, yaitu meminta
 * baris yang baru disimpan dikembalikan (RETURNING). Itu SELALU GAGAL dengan
 * galat "new row violates row-level security policy for table quizzes",
 * termasuk untuk pengajar yang sudah masuk — sehingga pengguna tanpa kuis
 * sama sekali tidak bisa membuat kuis pertamanya dari Studio.
 *
 * Sebabnya halus. Policy SELECT pada `quizzes` memanggil fungsi bantu
 * `can_read_quiz()`. Fungsi itu ditandai STABLE, sehingga memakai snapshot
 * pada saat pernyataan dimulai — dan baris yang baru saja dimasukkan oleh
 * pernyataan ITU SENDIRI belum ada di snapshot tersebut. PostgreSQL lalu
 * menganggap baris baru itu tidak boleh dibaca dan membatalkan seluruh
 * pernyataan.
 *
 * Tabel yang policy-nya membandingkan kolomnya sendiri (mis. `profiles` memakai
 * `owner_id = auth.uid()`) tidak terkena masalah ini. Jadi masalahnya khusus
 * tabel kuis, dan satu-satunya jalan keluar dari sisi klien adalah tidak
 * memakai RETURNING di sini.
 */
export async function createQuiz({ title = 'Kuis tanpa judul', description = '' } = {}) {
  const client = requireClient()

  const { data: session } = await client.auth.getUser()
  const ownerId = session?.user?.id
  if (!ownerId) throw new Error('Harus masuk terlebih dahulu untuk membuat kuis.')

  const id = buatId()

  unwrap(await client.from('quizzes').insert({ id, owner_id: ownerId, title, description }))

  return { id, title }
}

/** Memperbarui kolom kuis. */
export async function updateQuiz(quizId, patch) {
  const client = requireClient()

  const payload = {}
  if (patch.title !== undefined) payload.title = patch.title
  if (patch.description !== undefined) payload.description = patch.description
  if (patch.cover !== undefined) payload.cover_url = patch.cover
  if (patch.language !== undefined) payload.language = patch.language
  if (patch.visibility !== undefined) payload.visibility = patch.visibility
  if (patch.folder !== undefined) payload.folder = patch.folder
  if (patch.subject !== undefined) payload.subject = patch.subject
  if (patch.favorite !== undefined) payload.favorite = patch.favorite

  if (Object.keys(payload).length === 0) return null

  return unwrap(
    await client.from('quizzes').update(payload).eq('id', quizId).select('id').single()
  )
}

/** Menandai atau melepas tanda favorit. */
export async function setQuizFavorite(quizId, favorite) {
  return updateQuiz(quizId, { favorite })
}

/**
 * Dampak penghapusan kuis, untuk dialog konfirmasi.
 *
 * Server yang menghitung sesi aktif/selesai dan peserta, lalu memastikan
 * pemanggil memang berhak menghapus kuis ini (pemilik atau admin).
 */
export async function getQuizDeleteImpact(quizId) {
  const client = requireClient()

  const rows = unwrap(
    await client.rpc('get_quiz_delete_impact', { p_quiz_id: quizId })
  )
  const row = Array.isArray(rows) ? rows[0] : rows
  if (!row) throw new Error('Kuis tidak ditemukan atau sudah dihapus.')

  return {
    title: row.title,
    ownerName: row.owner_name,
    questionCount: row.question_count ?? 0,
    activeSessions: row.active_sessions ?? 0,
    finishedSessions: row.finished_sessions ?? 0,
    participants: row.participants ?? 0,
  }
}

/**
 * Menghapus kuis lewat RPC server.
 *
 * Menghapus baris kuis langsung dari peramban SELALU gagal selama kuis pernah
 * dimainkan: `game_sessions.quiz_id` memakai ON DELETE RESTRICT. RPC
 * delete_quiz() menghentikan sesi yang masih berjalan lalu menghapus kuis
 * dalam satu transaksi. Judul dan skor sesi tetap tersimpan karena sesi
 * memakai salinan judul dan foreign key-nya ON DELETE SET NULL.
 */
export async function deleteQuiz(quizId) {
  const client = requireClient()

  try {
    const rows = unwrap(await client.rpc('delete_quiz', { p_quiz_id: quizId }))
    const row = Array.isArray(rows) ? rows[0] : rows
    return {
      id: row?.quiz_id || quizId,
      title: row?.title || '',
      activeSessions: row?.active_sessions ?? 0,
      finishedSessions: row?.finished_sessions ?? 0,
    }
  } catch (issue) {
    if (/could not find the .*delete_quiz|function .*delete_quiz.* does not exist/i.test(issue.message || '')) {
      throw new Error(
        'Server belum diperbarui. Jalankan migrasi 0013-0016 di Supabase SQL Editor, lalu coba lagi.'
      )
    }
    throw issue
  }
}

/**
 * Menjadikan kuis yang boleh dibaca sebagai template milik sendiri.
 *
 * Salinan berisi seluruh soal dan pilihan jawaban, selalu berstatus Privat +
 * Draf. Duplikasi dijalankan RPC karena kuis publik milik guru lain tidak dapat
 * dibaca lengkap (termasuk pilihan jawabannya) lewat RLS dari peramban.
 */
export async function duplicateQuiz(quizId) {
  const client = requireClient()

  try {
    const rows = unwrap(await client.rpc('duplicate_quiz', { p_quiz_id: quizId }))
    const row = Array.isArray(rows) ? rows[0] : rows
    if (!row) throw new Error('Kuis gagal disalin.')
    return { id: row.quiz_id, title: row.title }
  } catch (issue) {
    if (/could not find the .*duplicate_quiz|function .*duplicate_quiz.* does not exist/i.test(issue.message || '')) {
      throw new Error(
        'Fitur template belum tersedia di server. Jalankan migrasi 0013-0016 di Supabase SQL Editor.'
      )
    }
    throw issue
  }
}

/**
 * Pratinjau kuis dari server.
 *
 * Jawaban benar SENGAJA tidak dikembalikan server. Pratinjau hanya untuk
 * melihat soal dan pilihan, termasuk kuis publik milik guru lain.
 */
export async function getQuizPreview(quizId) {
  const client = requireClient()

  try {
    const data = unwrap(await client.rpc('get_quiz_preview', { p_quiz_id: quizId }))
    const row = Array.isArray(data) ? data[0] : data
    if (!row) throw new Error('Kuis tidak ditemukan atau tidak dapat dibaca.')

    return {
      id: row.id,
      title: row.title,
      description: row.description || '',
      subject: row.subject || '',
      visibility: row.visibility,
      ownerName: row.ownerName || 'Pengajar',
      questionCount: row.questionCount ?? 0,
      questions: (row.questions || []).map((question) => ({
        id: question.id,
        type: question.type,
        text: question.prompt,
        media: question.mediaUrl,
        time: String(question.timeLimit ?? 20),
        points: question.pointsMode,
        answers: (question.options || []).map((option) => ({
          id: option.id,
          text: option.text,
          correct: false,
        })),
      })),
    }
  } catch (issue) {
    if (/could not find the .*get_quiz_preview|function .*get_quiz_preview.* does not exist/i.test(issue.message || '')) {
      throw new Error(
        'Pratinjau server belum tersedia. Jalankan migrasi 0013-0016 di Supabase SQL Editor.'
      )
    }
    throw issue
  }
}

/**
 * Menyimpan seluruh pohon kuis: kuis, pertanyaan, dan pilihan jawaban.
 *
 * CARA KERJA
 * ----------
 * Supabase tidak menyediakan transaksi lintas tabel dari sisi klien, jadi
 * penyimpanan dilakukan bertahap dengan urutan yang aman:
 *   1. perbarui kuis,
 *   2. hapus pertanyaan yang sudah tidak ada,
 *   3. simpan setiap pertanyaan lalu pilihan jawabannya.
 *
 * Risiko yang perlu diketahui: bila koneksi terputus di tengah proses, sebagian
 * perubahan bisa tersimpan. Untuk menghilangkan risiko itu sepenuhnya, langkah
 * berikutnya adalah memindahkan penyimpanan ke satu fungsi RPC di database.
 */
export async function saveQuizTree(quizId, quiz, questions) {
  const client = requireClient()

  await updateQuiz(quizId, quiz)

  const existingIds = unwrap(
    await client.from('questions').select('id').eq('quiz_id', quizId)
  ).map((row) => row.id)

  const keptIds = questions.map((question) => question.id).filter((id) => existingIds.includes(id))
  const removedIds = existingIds.filter((id) => !keptIds.includes(id))

  if (removedIds.length > 0) {
    unwrap(await client.from('questions').delete().in('id', removedIds).select('id'))
  }

  /*
   * GESER DULU soal lama ke nomor urut yang jauh di atas.
   *
   * Tabel `questions` punya batas unik (quiz_id, order_index). Bila sebuah soal
   * disisipkan di TENGAH daftar — itu yang terjadi ketika soal diduplikat —
   * menulisnya langsung pada urutan akhirnya akan menabrak soal lama yang
   * masih memegangi nomor urut tersebut. PostgreSQL menolak dengan 409
   * "duplicate key value violates unique constraint", dan SELURUH penyimpanan
   * gagal padahal datanya sah.
   *
   * Dengan menggeser semua soal lama ke 1.000.000+ lebih dulu, daerah 0..N-1
   * menjadi kosong sehingga setiap penulisan urutan akhir aman. Nomor urut
   * akhir tetap 0..N-1 seperti sebelumnya; pergeseran hanya terjadi di dalam
   * satu proses penyimpanan ini.
   */
  for (let position = 0; position < keptIds.length; position += 1) {
    const geser = await client
      .from('questions')
      .update({ order_index: 1000000 + position })
      .eq('id', keptIds[position])
    if (geser.error) throw new Error(geser.error.message)
  }

  for (let index = 0; index < questions.length; index += 1) {
    const question = questions[index]

    const payload = {
      quiz_id: quizId,
      order_index: index,
      type: question.type,
      prompt: question.text,
      media_url: question.media || null,
      time_limit: Number(question.time) || 20,
      points_mode: question.points,
      accepted_answer: question.type === 'isian' ? question.answers[0]?.text || null : null,
    }

    let questionId = question.id
    const isExisting = existingIds.includes(questionId)

    if (isExisting) {
      unwrap(
        await client.from('questions').update(payload).eq('id', questionId).select('id').single()
      )
    } else {
      const inserted = unwrap(
        await client.from('questions').insert(payload).select('id').single()
      )
      questionId = inserted.id
    }

    // Pilihan jawaban selalu ditulis ulang agar urutannya pasti benar.
    unwrap(await client.from('answer_options').delete().eq('question_id', questionId).select('id'))

    const options = question.answers
      .map((answer, position) => ({
        question_id: questionId,
        order_index: position,
        text: answer.text,
        is_correct: Boolean(answer.correct),
      }))
      .filter((option) => option.text.trim() !== '')

    if (options.length > 0) {
      unwrap(await client.from('answer_options').insert(options).select('id'))
    }
  }

  return true
}

export default {
  listMyQuizzes,
  listReadableQuizzes,
  getQuizWithQuestions,
  getQuizTitle,
  getQuizPreview,
  getQuizDeleteImpact,
  createQuiz,
  updateQuiz,
  setQuizFavorite,
  deleteQuiz,
  duplicateQuiz,
  saveQuizTree,
}
