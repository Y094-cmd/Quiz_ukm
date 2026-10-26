import { requireClient, unwrap } from '../../lib/supabase.js'

/**
 * Lapisan data halaman Admin.
 *
 * Seluruh fungsi memanggil RPC SECURITY DEFINER yang memeriksa ulang
 * `is_admin()` di server. Menyembunyikan halaman dari pengajar biasa hanyalah
 * kenyamanan tampilan; batas izin sebenarnya ada di database.
 */

async function panggil(nama, args) {
  const client = requireClient()
  try {
    return unwrap(await client.rpc(nama, args))
  } catch (issue) {
    const pesan = String(issue.message || '')
    if (/could not find the .*function|function .* does not exist/i.test(pesan)) {
      throw new Error(
        'Fitur admin belum tersedia di server. Jalankan migrasi 0013-0016 di Supabase SQL Editor.'
      )
    }
    throw new Error(pesan || 'Permintaan admin gagal.')
  }
}

export async function getAdminOverview() {
  const rows = await panggil('admin_overview')
  const row = Array.isArray(rows) ? rows[0] : rows
  return {
    totalQuizzes: row?.total_quizzes ?? 0,
    totalTeachers: row?.total_teachers ?? 0,
    totalSessions: row?.total_sessions ?? 0,
    activeSessions: row?.active_sessions ?? 0,
    totalPlayers: row?.total_players ?? 0,
    totalAnswers: row?.total_answers ?? 0,
  }
}

export async function listAllQuizzes() {
  const rows = await panggil('admin_list_quizzes')
  return (rows || []).map((row) => ({
    id: row.quiz_id,
    title: row.title,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    visibility: row.visibility,
    subject: row.subject || '',
    questionCount: row.question_count ?? 0,
    plays: row.plays ?? 0,
    activeSessions: row.active_sessions ?? 0,
    finishedSessions: row.finished_sessions ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }))
}

export async function listAllUsers() {
  const rows = await panggil('admin_list_users')
  return (rows || []).map((row) => ({
    id: row.user_id,
    displayName: row.display_name || 'Pengguna',
    email: row.email || '',
    role: row.role || '',
    workplace: row.workplace || '',
    isAdmin: Boolean(row.is_admin),
    quizCount: row.quiz_count ?? 0,
    sessionCount: row.session_count ?? 0,
    createdAt: row.created_at,
  }))
}

export async function listAllSessions() {
  const rows = await panggil('admin_list_sessions')
  return (rows || []).map((row) => ({
    id: row.session_id,
    quizId: row.quiz_id,
    quizTitle: row.quiz_title || 'Kuis tanpa judul',
    ownerName: row.owner_name || 'Pengguna',
    pin: String(row.pin || '').trim(),
    status: row.status,
    participants: row.participants ?? 0,
    answers: row.answers ?? 0,
    createdAt: row.created_at,
    endedAt: row.ended_at,
  }))
}

/** Angkat atau cabut status admin. Server menolak pencabutan milik sendiri. */
export async function setUserAdmin(userId, isAdmin) {
  await panggil('admin_set_admin', { p_user_id: userId, p_is_admin: isAdmin })
  return true
}

export async function endSessionAsAdmin(sessionId) {
  await panggil('admin_end_session', { p_session_id: sessionId })
  return true
}

/**
 * Menghapus akun pengguna beserta data miliknya.
 *
 * Server menolak akun sendiri dan akun yang masih berstatus admin. Kuis milik
 * akun ikut terhapus; sesi yang di-hosting akun tersebut juga ikut terhapus
 * karena foreign key host_id memakai ON DELETE CASCADE.
 */
export async function deleteUserAsAdmin(userId) {
  const rows = await panggil('admin_delete_user', { p_user_id: userId })
  const row = Array.isArray(rows) ? rows[0] : rows
  return {
    id: row?.user_id || userId,
    displayName: row?.display_name || '',
    quizzesDeleted: row?.quizzes_deleted ?? 0,
    sessionsDeleted: row?.sessions_deleted ?? 0,
  }
}

export default {
  getAdminOverview,
  listAllQuizzes,
  listAllUsers,
  listAllSessions,
  setUserAdmin,
  endSessionAsAdmin,
  deleteUserAsAdmin,
}
