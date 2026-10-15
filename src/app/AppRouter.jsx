import { Suspense } from 'react'

import Spinner from '../components/ui/Spinner.jsx'
import ToastHost from '../components/ui/ToastHost.jsx'
import PageTransition from '../components/common/PageTransition.jsx'
import { getRoute } from './routes.js'
import useHashRouter from './useHashRouter.js'

/**
 * Latar gelap identitas Cyber-Arcade.
 *
 * Sejak Phase 2 penyempurnaan, SELURUH halaman sudah memakai tema gelap —
 * termasuk wizard registrasi. Karena itu tidak ada lagi layout berlatar putih.
 */
function DarkLayout({ children }) {
  return <div className="min-h-dvh bg-canvas text-chalk">{children}</div>
}

const LAYOUTS = {
  dev: DarkLayout,
  public: DarkLayout,
}

function PageLoader() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <Spinner size="lg" label="Memuat halaman" />
    </div>
  )
}

/**
 * Penentu halaman berdasarkan hash.
 *
 * Setiap halaman menerima prop seragam:
 *   onExit()   kembali ke dasbor (dipakai wizard registrasi)
 *   navigate() pindah route
 *   params     parameter dari hash, mis. #/play?pin=123456
 *
 * route.props (bila ada) diteruskan lebih dulu sehingga halaman dapat
 * menerima konfigurasi awal, mis. HostView startStage="question".
 */
export default function AppRouter() {
  const { path, params, navigate } = useHashRouter()
  const route = getRoute(path)
  const Page = route.element
  const Layout = LAYOUTS[route.layout] || DarkLayout

  return (
    <>
      <Layout>
        <Suspense fallback={<PageLoader />}>
          <PageTransition routeKey={route.id}>
            <Page
              {...(route.props || {})}
              params={params}
              navigate={navigate}
              onExit={() => navigate('dashboard')}
            />
          </PageTransition>
        </Suspense>
      </Layout>

      <ToastHost />
    </>
  )
}
