import { useEffect } from 'react'

import { useAuthSession } from '../../lib/auth.js'
import { CONFIG_HINT, isSupabaseConfigured } from '../../lib/supabase.js'
import BrandLoader from '../../components/common/BrandLoader.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Button from '../../components/ui/Button.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import { GroupsIcon, HelpIcon } from '../../components/common/Icons.jsx'

/**
 * Kunci akses halaman kerja.
 *
 * MENGAPA INI PERLU
 * -----------------
 * Tanpa kunci ini, siapa pun dapat membuka #/studio atau #/dashboard tanpa
 * masuk. Halaman itu lalu memanggil database, ditolak Row Level Security, dan
 * pengguna melihat pesan galat mentah seperti "Harus masuk terlebih dahulu" —
 * membingungkan, karena tidak ada jalan keluar yang jelas.
 *
 * Dengan kunci ini, pengguna diarahkan ke halaman masuk lebih dulu, dan setelah
 * berhasil masuk dikembalikan ke halaman yang tadi ingin dibuka.
 *
 * DUA JENIS PENGGUNA
 * ------------------
 * Pengajar  : punya akun, boleh membuka seluruh halaman kerja.
 * Peserta   : masuk ANONIM untuk ikut kuis. Mereka BUKAN pengajar, jadi tidak
 *             boleh membuka Dasbor/Studio — dan diberi penjelasan, bukan galat.
 */
export default function RequireAuth({ children }) {
  const { loading, user, isAnonymous } = useAuthSession()

  // Arahkan ke halaman masuk, sambil mengingat tujuan semula.
  useEffect(() => {
    if (loading || user) return
    const tujuan = window.location.hash.replace(/^#\/?/, '') || 'dashboard'
    window.location.hash = `/login?next=${encodeURIComponent(tujuan)}`
  }, [loading, user])

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
        <ErrorState
          title="Konfigurasi belum lengkap"
          description={CONFIG_HINT}
          className="max-w-lg"
        />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <BrandLoader label="Memeriksa sesi" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <BrandLoader label="Mengarahkan ke halaman masuk" />
      </div>
    )
  }

  /*
   * Peserta anonim tidak boleh masuk ke area kerja. Mereka bergabung lewat
   * halaman Player View, bukan lewat Dasbor.
   */
  if (isAnonymous) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
        <EmptyState
          icon={GroupsIcon}
          title="Ini akun peserta"
          description="Anda sedang masuk sebagai peserta kuis, sehingga belum bisa membuka area pengajar. Masuk dengan akun pengajar untuk membuat dan mengelola kuis."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="brand"
                onClick={() => {
                  window.location.hash = '/login'
                }}
              >
                Masuk sebagai pengajar
              </Button>
              <Button
                variant="ghost"
                leadingIcon={HelpIcon}
                onClick={() => {
                  window.location.hash = '/play'
                }}
              >
                Kembali ke halaman peserta
              </Button>
            </div>
          }
          className="max-w-lg"
        />
      </div>
    )
  }

  return children
}
