import { requireClient, unwrap } from '../../lib/supabase.js'

/**
 * Lapisan data permainan.
 *
 * Seluruh keputusan penting diambil di database, bukan di sini:
 *   - PIN dibuat dan dijamin unik oleh create_game_session()
 *   - Peserta divalidasi oleh join_game_session()
 *   - SKOR DIHITUNG oleh trigger score_answer() saat jawaban disimpan
 *
 * Klien hanya mengirim: sesi, pertanyaan, dan pilihan jawaban. Klien TIDAK
 * pernah mengirim skor — nilai apa pun yang dikirim akan ditimpa server.
 */

/* --------------------------------- Host --------------------------------- */

/** Membuat sesi permainan baru dari sebuah kuis. Mengembalikan PIN. */
export async function createGameSession(quizId) {
  const client = requireClient()

  const rows = unwrap(await client.rpc('create_game_session', { p_quiz_id: quizId }))
  const row = Array.isArray(rows) ? rows[0] : rows

  if (!row) throw new Error('Sesi gagal dibuat.')

  return { sessionId: row.session_id, pin: row.pin }
}

/**
 * Memindahkan tahap permainan. Hanya host pemilik sesi yang boleh.
 *
 * Saat berpindah ke tahap 'question', server mencatat question_started_at
 * memakai jam server — inilah acuan perhitungan kecepatan menjawab.
 */
export async function advanceSession(sessionId, status, questionIndex = null) {
  const client = requireClient()

  unwrap(
    await client.rpc('advance_session', {
      p_session_id: sessionId,
      p_status: status,
      p_question_idx: questionIndex,
    })
  )

  return true
}

/** Papan peringkat, sudah diurutkan dan diberi nomor oleh server. */
export async function getLeaderboard(sessionId) {
  const client = requireClient()

  const rows = unwrap(await client.rpc('get_leaderboard', { p_session_id: sessionId }))

  return (rows || []).map((row) => ({
    rank: row.rank_no,
    id: row.player_id,
    name: row.nickname,
    score: row.score,
    characterId: row.character_id || null,
  }))
}

/** Sebaran jawaban satu pertanyaan, untuk grafik di layar host. */
export async function getAnswerDistribution(sessionId, questionId) {
  const client = requireClient()

  const rows = unwrap(
    await client.rpc('get_answer_distribution', {
      p_session_id: sessionId,
      p_question_id: questionId,
    })
  )

  return (rows || []).map((row) => ({
    id: row.option_id,
    orderIndex: row.order_index,
    label: row.label,
    correct: row.is_correct,
    count: row.total,
  }))
}

/* Kolom prefs dan quiz_title_snapshot baru ada setelah migrasi dijalankan. */
function kolomOpsionalHilang(issue) {
  const pesan = `${issue?.message || ''} ${issue?.details || ''}`
  return (
    issue?.code === '42703' ||
    issue?.code === 'PGRST204' ||
    /column .*(prefs|quiz_title_snapshot).*does not exist|could not find the ['"]?(prefs|quiz_title_snapshot)['"]? column/i.test(
      pesan
    )
  )
}

/**
 * Data sesi.
 *
 * `prefs` dan `quiz_title_snapshot` dibaca bila kolomnya sudah ada. Bila
 * migrasi belum dijalankan, percobaan diulang tanpa kolom tersebut supaya
 * halaman tidak mati hanya karena server tertinggal satu versi.
 */
export async function getSession(sessionId) {
  const client = requireClient()

  const dasar = 'id, pin, status, current_question_idx, question_started_at, quiz_id'
  const percobaan = [
    dasar + ', quiz_title_snapshot, prefs',
    dasar + ', prefs',
    dasar + ', quiz_title_snapshot',
    dasar,
  ]

  let terakhir = null
  for (const kolom of percobaan) {
    try {
      const row = unwrap(
        await client.from('game_sessions').select(kolom).eq('id', sessionId).single()
      )
      return { ...row, prefs: row.prefs ?? null, quiz_title_snapshot: row.quiz_title_snapshot ?? null }
    } catch (issue) {
      if (!kolomOpsionalHilang(issue)) throw issue
      terakhir = issue
    }
  }

  throw terakhir
}

/** RPC lookup baru dikenal setelah migrasi 0012 dijalankan. */
function rpcLookupHilang(issue) {
  const pesan = `${issue?.message || ''} ${issue?.details || ''}`
  return (
    issue?.code === 'PGRST202' ||
    issue?.code === '42883' ||
    /could not find the .*lookup_game_session|function .*lookup_game_session.* does not exist/i.test(
      pesan
    )
  )
}

/**
 * Sesi dari PIN — dipakai halaman masuk peserta sebelum bergabung.
 *
 * Tabel game_sessions tertutup RLS bagi peserta baru, jadi pembacaan memakai
 * RPC lookup_game_session (migrasi 0012). null berarti PIN tidak ditemukan.
 * Bila RPC belum ada, pemeriksaan awal dilewati dan join_game_session yang
 * memvalidasi PIN — peserta tidak boleh terhalang oleh migrasi yang belum
 * dijalankan.
 */
export async function getSessionByPin(pin) {
  const client = requireClient()
  const bersih = String(pin ?? '').replace(/\D/g, '')

  if (!bersih) throw new Error('Game PIN belum diisi.')

  try {
    const rows = unwrap(await client.rpc('lookup_game_session', { p_pin: bersih }))
    const row = Array.isArray(rows) ? rows[0] : rows

    if (!row) return null

    return { id: row.session_id, status: row.status, prefs: row.prefs || null }
  } catch (issue) {
    if (!rpcLookupHilang(issue)) throw issue
    return { id: null, status: null, prefs: null, belumTersedia: true }
  }
}

/**
 * Menyimpan pengaturan host ke kolom `prefs` milik sesi.
 *
 * Mengembalikan `false` bila kolom belum ada (migrasi SQL belum dijalankan).
 * Pemanggil menentukan sendiri reaksinya supaya alur host tidak pernah macet.
 */
export async function simpanPrefsSesi(sessionId, prefs) {
  const client = requireClient()

  try {
    unwrap(
      await client.from('game_sessions').update({ prefs }).eq('id', sessionId).select('id')
    )
    return true
  } catch {
    return false
  }
}

/** Daftar peserta pada sebuah sesi. */
export async function listPlayers(sessionId) {
  const client = requireClient()

  const ambil = (kolom) =>
    client
      .from('game_players')
      .select(kolom)
      .eq('session_id', sessionId)
      .order('score', { ascending: false })

  /*
   * Kolom `character_id` baru ada setelah migrasi 0005 dijalankan. Bila belum,
   * permintaan akan gagal — ulangi tanpa kolom itu supaya lobi tetap tampil,
   * bukan menampilkan galat.
   */
  let rows
  try {
    rows = unwrap(await ambil('id, nickname, score, joined_at, character_id'))
  } catch {
    rows = unwrap(await ambil('id, nickname, score, joined_at'))
  }

  return (rows || []).map((row) => ({
    id: row.id,
    name: row.nickname,
    score: row.score,
    joinedAt: row.joined_at,
    characterId: row.character_id || null,
  }))
}

/* -------------------------------- Peserta -------------------------------- */

/**
 * Bergabung ke sesi memakai PIN.
 *
 * Server yang memutuskan: PIN ada atau tidak, sesi masih di tahap lobi atau
 * sudah berjalan, dan nama sudah dipakai peserta lain atau belum.
 */
export async function joinGameSession(pin, nickname, characterId = null) {
  const client = requireClient()

  const panggil = (denganKarakter) =>
    client.rpc('join_game_session', {
      p_pin: pin,
      p_nickname: nickname,
      ...(denganKarakter ? { p_character_id: characterId } : {}),
    })

  /*
   * Parameter karakter baru dikenal setelah migrasi 0005. Bila belum
   * dijalankan, fungsi versi lama menolak parameter tambahan — ulangi tanpa
   * karakter agar peserta tetap bisa bergabung.
   */
  let rows
  try {
    rows = unwrap(await panggil(Boolean(characterId)))
  } catch (issue) {
    if (!characterId) throw issue
    rows = unwrap(await panggil(false))
  }

  const row = Array.isArray(rows) ? rows[0] : rows

  if (!row) throw new Error('Gagal bergabung ke sesi.')

  return {
    playerId: row.player_id,
    sessionId: row.session_id,
    quizTitle: row.quiz_title,
  }
}

/** RPC karakter baru dikenal setelah migrasi 0012 dijalankan. */
function rpcKarakterHilang(issue) {
  const pesan = `${issue?.message || ''} ${issue?.details || ''}`
  return (
    issue?.code === 'PGRST202' ||
    issue?.code === '42883' ||
    /could not find the .*update_game_player_character|function .*update_game_player_character.* does not exist/i.test(
      pesan
    )
  )
}

/**
 * Menyimpan pilihan karakter peserta ke server agar layar host ikut berubah.
 *
 * Mengembalikan `false` bila RPC belum tersedia (migrasi 0012 belum
 * dijalankan). Penolakan sungguhan — sesi sudah berjalan, karakter dimatikan
 * host, peserta tidak terdaftar — tetap dilempar ke pemanggil.
 */
export async function updatePlayerCharacter(sessionId, characterId) {
  const client = requireClient()

  try {
    unwrap(
      await client.rpc('update_game_player_character', {
        p_session_id: sessionId,
        p_character_id: characterId,
      })
    )
    return true
  } catch (issue) {
    if (rpcKarakterHilang(issue)) return false
    throw issue
  }
}

/**
 * Mengirim jawaban.
 *
 * Yang dikembalikan adalah hasil PENILAIAN SERVER — bukan hitungan peramban.
 */
export async function submitAnswer({ sessionId, questionId, optionId = null, textAnswer = null }) {
  const client = requireClient()

  const rows = unwrap(
    await client.rpc('submit_answer', {
      p_session_id: sessionId,
      p_question_id: questionId,
      p_selected_option_id: optionId,
      p_text_answer: textAnswer,
    })
  )

  const row = Array.isArray(rows) ? rows[0] : rows

  return {
    correct: Boolean(row?.is_correct),
    points: row?.points ?? 0,
    responseMs: row?.response_ms ?? 0,
  }
}

/** Skor peserta sendiri pada sebuah sesi. */
export async function getMyPlayer(sessionId) {
  const client = requireClient()

  const { data: user } = await client.auth.getUser()
  if (!user?.user?.id) return null

  const rows = unwrap(
    await client
      .from('game_players')
      .select('id, nickname, score')
      .eq('session_id', sessionId)
      .eq('auth_user_id', user.user.id)
  )

  const row = rows?.[0]
  return row ? { id: row.id, name: row.nickname, score: row.score } : null
}

/**
 * Soal yang sedang berjalan, untuk peserta.
 *
 * PENTING: jawaban benar SENGAJA TIDAK disertakan. Bila ikut terkirim, siapa
 * pun dapat membukanya lewat Network tab dan kuis jadi tidak bermakna.
 */
export async function getCurrentQuestion(sessionId) {
  const client = requireClient()

  const rows = unwrap(await client.rpc('get_current_question', { p_session_id: sessionId }))
  const row = Array.isArray(rows) ? rows[0] : rows

  if (!row) return null

  return {
    id: row.question_id,
    index: row.question_index,
    total: row.total_questions,
    text: row.prompt,
    media: row.media_url,
    time: row.time_limit,
    type: row.question_type,
    startedAt: row.started_at,
    options: row.options || [],
  }
}

/** Riwayat jawaban peserta sendiri pada sebuah sesi. */
export async function getMyAnswers(sessionId) {
  const client = requireClient()

  const rows = unwrap(await client.rpc('get_my_answers', { p_session_id: sessionId }))

  return (rows || []).map((row) => ({
    questionId: row.question_id,
    correct: row.is_correct,
    points: row.points,
    responseMs: row.response_ms,
    answeredAt: row.answered_at,
  }))
}

/**
 * Papan peringkat untuk peserta.
 * Berbeda dari getLeaderboard() milik host: fungsi ini memeriksa keanggotaan
 * sesi, sehingga peserta tidak dapat membaca sesi orang lain.
 */
export async function getSessionLeaderboard(sessionId) {
  const client = requireClient()

  const rows = unwrap(await client.rpc('get_session_leaderboard', { p_session_id: sessionId }))

  return (rows || []).map((row) => ({
    rank: row.rank_no,
    id: row.player_id,
    name: row.nickname,
    score: row.score,
    characterId: row.character_id || null,
  }))
}

export default {
  createGameSession,
  advanceSession,
  getLeaderboard,
  getAnswerDistribution,
  getSession,
  getSessionByPin,
  simpanPrefsSesi,
  listPlayers,
  joinGameSession,
  updatePlayerCharacter,
  submitAnswer,
  getMyPlayer,
  getCurrentQuestion,
  getMyAnswers,
  getSessionLeaderboard,
}
