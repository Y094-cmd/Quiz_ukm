import BrandLogo from '../../components/brand/BrandLogo.jsx'
import Button from '../../components/ui/Button.jsx'
import { ArrowLeftIcon, HomeIcon } from '../../components/common/Icons.jsx'

/**
 * Halaman 404 untuk route yang tidak dikenali.
 * Hanya menampilkan tautan kembali; tidak ada logika permainan di sini.
 */
export default function NotFoundPage({ navigate }) {
  const goHome = () => {
    if (typeof navigate === 'function') navigate('landing')
    else window.location.hash = '/landing'
  }

  return (
    <div className="cyber-grid relative flex min-h-screen items-center justify-center px-gutter">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

      <div className="relative flex w-full max-w-md flex-col items-center gap-6 text-center">
        <BrandLogo variant="full" height={40} />

        <p className="font-mono text-5xl font-bold tracking-tight text-brand-gradient">404</p>

        <div className="flex flex-col gap-2">
          <h1 className="font-display text-2xl font-bold tracking-tight text-chalk">
            Halaman tidak ditemukan
          </h1>
          <p className="text-sm leading-relaxed text-chalk-mute">
            Alamat yang Anda tuju tidak tersedia atau sudah dipindahkan.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="brand" leadingIcon={HomeIcon} onClick={goHome}>
            Kembali ke beranda
          </Button>
          <Button
            variant="ghost"
            leadingIcon={ArrowLeftIcon}
            onClick={() => window.history.back()}
          >
            Halaman sebelumnya
          </Button>
        </div>
      </div>
    </div>
  )
}
