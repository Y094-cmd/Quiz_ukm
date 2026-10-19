import { requireClient, unwrap } from '../../lib/supabase.js'

/**
 * Lapisan data profil pengguna.
 *
 * Profil melengkapi auth.users bawaan Supabase dengan data tampilan: nama,
 * peran, tempat kerja, dan gambar avatar.
 *
 * Baris profil dibuat OTOMATIS oleh trigger handle_new_user() saat pengguna
 * mendaftar. Karena itu fungsi di sini tidak membuat baris baru — hanya membaca
 * dan memperbarui.
 */

/** Profil pengguna yang sedang masuk. */
export async function getMyProfile() {
  const client = requireClient()

  const { data: auth } = await client.auth.getUser()
  const user = auth?.user
  if (!user) throw new Error('Harus masuk terlebih dahulu.')

  const rows = unwrap(
    await client
      .from('profiles')
      .select('id, display_name, role, workplace, avatar_url, created_at')
      .eq('id', user.id)
  )

  const row = rows?.[0]

  /*
   * Bila baris profil belum ada (misalnya akun dibuat sebelum trigger dipasang),
   * buat sekarang agar halaman tidak menampilkan data kosong.
   */
  if (!row) {
    const dibuat = unwrap(
      await client
        .from('profiles')
        .insert({
          id: user.id,
          display_name:
            user.user_metadata?.display_name ||
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email?.split('@')[0] ||
            'Pengguna',
        })
        .select('id, display_name, role, workplace, avatar_url, created_at')
        .single()
    )
    return mapProfile(dibuat, user)
  }

  return mapProfile(row, user)
}

function mapProfile(row, user) {
  return {
    id: row.id,
    displayName: row.display_name || '',
    role: row.role || '',
    workplace: row.workplace || '',
    avatarUrl: row.avatar_url || null,
    createdAt: row.created_at,
    email: user.email || '',
    isAnonymous: Boolean(user.is_anonymous),
  }
}

/** Memperbarui profil pengguna yang sedang masuk. */
export async function updateMyProfile(patch) {
  const client = requireClient()

  const { data: auth } = await client.auth.getUser()
  const user = auth?.user
  if (!user) throw new Error('Harus masuk terlebih dahulu.')

  const payload = {}
  if (patch.displayName !== undefined) payload.display_name = patch.displayName.trim()
  if (patch.role !== undefined) payload.role = patch.role || null
  if (patch.workplace !== undefined) payload.workplace = patch.workplace || null
  if (patch.avatarUrl !== undefined) payload.avatar_url = patch.avatarUrl

  if (Object.keys(payload).length === 0) return null

  /*
   * SINKRON DUA SISI — metadata sesi adalah sapaan cepat (dibaca tanpa
   * menunggu jaringan di dasbor), tabel profiles adalah data profil tetap.
   * Bila hanya tabel yang diperbarui, dua halaman menampilkan dua nama
   * berbeda (itulah bug "dasbor menyapa nama lain" yang pernah dilapor).
   */
  if (payload.display_name) {
    try {
      await client.auth.updateUser({ data: { display_name: payload.display_name } })
    } catch {
      /* Gagal membarui metadata tidak membatalkan penyimpanan profil. */
    }
  }

  return unwrap(
    await client.from('profiles').update(payload).eq('id', user.id).select('id').single()
  )
}

export default { getMyProfile, updateMyProfile }
