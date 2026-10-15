import { useEffect } from 'react'

import { ambilTujuanTertunda, useAuthSession } from '../lib/auth.js'

/**
 * Mengembalikan pengguna ke halaman yang tadi ingin dibuka.
 *
 * MENGAPA PERLU
 * -------------
 * Setelah pengguna kembali dari penyedia identitas (Google), sebagian alur
 * mendaratkan mereka di halaman bawaan — yaitu beranda — alih-alih halaman
 * tujuan. Penyebabnya di luar kendali aplikasi: bila Supabase menganggap
 * tujuan pengalihan tidak cocok dengan daftar izin, ia memakai Site URL
 * sebagai gantinya, dan hash tujuan ikut hilang.
 *
 * Karena itu tujuan disimpan lebih dulu di perangkat SEBELUM dialihkan ke
 * penyedia. Begitu aplikasi dimuat ulang dengan sesi aktif, pengguna
 * dikembalikan ke tujuan itu.
 */
export default function useTujuanTertunda(path) {
  const { loading, user } = useAuthSession()

  useEffect(() => {
    if (loading || !user) return

    const tujuan = ambilTujuanTertunda()
    if (!tujuan) return

    // Hanya bertindak bila kita benar-benar mendarat di halaman bawaan.
    // Bila tujuan sudah tercapai (hash bertahan), tidak ada yang perlu
    // dilakukan — tujuan sudah dihapus saat dibaca.
    if (path !== 'landing') return

    window.location.replace(`${window.location.pathname}#/${tujuan}`)
  }, [loading, user, path])
}
