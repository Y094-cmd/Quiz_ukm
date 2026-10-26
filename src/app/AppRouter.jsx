import { Suspense } from 'react'

import BrandLoader from '../components/common/BrandLoader.jsx'
import RouteLoadingOverlay from '../components/common/RouteLoadingOverlay.jsx'
import ToastHost from '../components/ui/ToastHost.jsx'
import PageTransition from '../components/common/PageTransition.jsx'
import RequireAuth from '../features/auth/RequireAuth.jsx'
import AuthCallbackPage from '../features/auth/AuthCallbackPage.jsx'
import { getRoute } from './routes.js'
import useHashRouter, { AUTH_CALLBACK_PATH } from './useHashRouter.js'
import useRouteLoading from './useRouteLoading.js'
import useTujuanTertunda from './useTujuanTertunda.js'

/**
 * Latar gelap identitas Cyber-Arcade.
 * Seluruh halaman memakai tema gelap, termasuk wizard registrasi.
 */
function DarkLayout({ children }) {
  return <div className="min-h-dvh bg-canvas text-chalk">{children}</div>
}

const LAYOUTS = {
  dev: DarkLayout,
  public: DarkLayout,
}

/**
 * Kelompok route yang WAJIB masuk terlebih dahulu.
 *
 * Ditentukan dari KELOMPOKNYA, bukan satu per satu, supaya halaman baru yang
 * ditambahkan nanti otomatis ikut terkunci dan tidak ada yang terlewat.
 *
 *   aplikasi   Dasbor, Perpustakaan, Studio, Laporan, Profil, Admin
 *   permainan  Host View, Player View, Hasil, Peringkat, Podium
 */
const PROTECTED_GROUPS = new Set(['aplikasi', 'permainan'])

function PageLoader() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <BrandLoader label="Memuat halaman" />
    </div>
  )
}

/**
 * Penentu halaman berdasarkan hash.
 *
 * Setiap halaman menerima prop seragam:
 *   onExit()   kembali ke dasbor
 *   navigate() pindah route
 *   params     parameter dari hash, mis. #/play?pin=123456
 */
export default function AppRouter() {
  const { path, params, navigate } = useHashRouter()
  const routeLoading = useRouteLoading(path)

  /*
   * Kembalikan pengguna ke halaman yang tadi ingin dibuka bila ia mendarat
   * di beranda setelah kembali dari penyedia identitas. Dipanggil sebelum
   * cabang balikan otorisasi di bawah agar urutan hook selalu sama.
   */
  useTujuanTertunda(path)

  /*
   * Balikan otorisasi (mis. dari Google) menaruh token di dalam hash, sehingga
   * hash itu BUKAN nama halaman. Ditangani lebih dulu supaya pengguna tidak
   * melihat 404 tepat setelah berhasil masuk.
   */
  if (path === AUTH_CALLBACK_PATH) {
    return (
      <DarkLayout>
        <AuthCallbackPage />
        <ToastHost />
      </DarkLayout>
    )
  }

  const route = getRoute(path)
  const Page = route.element
  const Layout = LAYOUTS[route.layout] || DarkLayout

  const needsAuth = route.protected || (PROTECTED_GROUPS.has(route.group) && !route.publik)

  const halaman = (
    <Page
      {...(route.props || {})}
      params={params}
      navigate={navigate}
      /*
       * Halaman publik (Masuk, Daftar) harus kembali ke BERANDA. Sebelumnya
       * onExit selalu menuju Dasbor, dan karena pengguna belum masuk,
       * RequireAuth memantulkannya kembali ke halaman Masuk — tombol Kembali
       * jadi terasa menumpuk dan beranda tidak pernah bisa dicapai.
       */
      onExit={() => navigate(route.group === 'publik' ? 'landing' : 'dashboard')}
    />
  )

  return (
    <>
      <Layout>
        <Suspense fallback={<PageLoader />}>
          <PageTransition routeKey={route.id}>
            {needsAuth ? <RequireAuth>{halaman}</RequireAuth> : halaman}
          </PageTransition>
        </Suspense>
      </Layout>

      <RouteLoadingOverlay {...routeLoading} />
      <ToastHost />
    </>
  )
}
