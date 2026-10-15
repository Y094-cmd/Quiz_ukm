import { requireClient, unwrap } from '../../lib/supabase.js'

/**
 * Lapisan data untuk halaman Grup.
 *
 * Jumlah anggota dan jumlah kuis dihitung di database lewat get_my_groups(),
 * dan daftar anggota lewat get_group_members(). Keduanya sudah memeriksa izin
 * di dalam fungsinya masing-masing.
 * Lihat supabase/migrations/0002_laporan.sql.
 */

/** Grup yang dimiliki atau diikuti pengguna yang sedang masuk. */
export async function listMyGroups() {
  const client = requireClient()

  const rows = unwrap(await client.rpc('get_my_groups'))

  return (rows || []).map((row) => ({
    id: row.group_id,
    name: row.name,
    description: row.description || '',
    role: row.role,
    members: row.member_count,
    sharedQuizzes: row.quiz_count,
    createdAt: row.created_at,
  }))
}

/** Anggota sebuah grup. Hanya boleh diakses pemilik atau anggotanya. */
export async function listGroupMembers(groupId) {
  const client = requireClient()

  const rows = unwrap(await client.rpc('get_group_members', { p_group_id: groupId }))

  return (rows || []).map((row) => ({
    id: row.user_id,
    name: row.display_name,
    role: row.role,
    joinedAt: row.joined_at,
  }))
}

/** Membuat grup baru. Pemiliknya adalah pengguna yang sedang masuk. */
export async function createGroup({ name, description = '' }) {
  const client = requireClient()

  const { data: session } = await client.auth.getUser()
  const ownerId = session?.user?.id
  if (!ownerId) throw new Error('Harus masuk terlebih dahulu untuk membuat grup.')

  const row = unwrap(
    await client
      .from('groups')
      .insert({ owner_id: ownerId, name: name.trim(), description })
      .select('id, name')
      .single()
  )

  // Pembuat grup otomatis menjadi anggotanya dengan peran pemilik.
  await client
    .from('group_members')
    .insert({ group_id: row.id, user_id: ownerId, role: 'pemilik' })

  return row
}

export default { listMyGroups, listGroupMembers, createGroup }
