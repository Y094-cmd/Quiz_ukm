import { useEffect, useState } from 'react'

import BrandLoader from '../../components/common/BrandLoader.jsx'
import { supabase } from '../../lib/supabase.js'
import { useAuthSession } from '../../lib/auth.js'

/**
 * Halaman antara saat penyedia identitas (Google) mengembalikan pengguna.
 *
 * MENGAPA PERLU
 * -------------
 * Sebagian alur menaruh token di dalam hash alamat, misalnya
 *   #access_token=eyJ...&token_type=bearer
 * Router aplikasi membaca hash sebagai nama halaman, sehingga tanpa halaman
 * ini pengguna melihat 404 tepat setelah berhasil masuk.
 *
 * Halaman ini menahan sebentar sambil Supabase menukar token menjadi sesi,
 * lalu mengalihkan ke Dasbor. Bila ternyata tidak ada sesi yang terbentuk
 * (pengguna membatalkan, atau tautan kedaluwarsa), pengguna dikembalikan ke
 * halaman masuk — bukan dibiarkan menggantung.
 */
export default function AuthCallbackPage() {
  const { loading, user } = useAuthSession()
  const [pesan, setPesan] = useState('Menyelesaikan proses masuk')

  // Bila Supabase tidak aktif, jangan menggantung di halaman ini.
  useEffect(() => {
    if (!supabase) {
      window.location.replace(`${window.location.pathname}#/login`)
    }
  }, [])

  useEffect(() => {
    if (loading) return undefined

    if (user) {
      setPesan('Berhasil masuk, mengalihkan ke dasbor…')
      window.location.replace(`${window.location.pathname}#/dashboard`)
      return undefined
    }

    /*
     * Tidak ada sesi. Beri jeda singkat lebih dulu — penukaran token bisa
     * sedikit lebih lambat daripada pembacaan hash — baru kembalikan ke
     * halaman masuk supaya tidak terlihat seperti gagal mendadak.
     */
    const timer = setTimeout(() => {
      window.location.replace(`${window.location.pathname}#/login`)
    }, 1500)

    return () => clearTimeout(timer)
  }, [loading, user])

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
      <BrandLoader label={pesan} />
    </div>
  )
}
