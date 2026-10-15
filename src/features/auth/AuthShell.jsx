import BrandLogo from '../../components/brand/BrandLogo.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { ArrowLeftIcon, GlobeIcon } from '../../components/common/Icons.jsx'

/**
 * Kerangka bersama semua langkah registrasi.
 * Memakai identitas Cyber-Arcade Dark yang sama dengan halaman lain.
 */
export default function AuthShell({ onBack, width = 'max-w-[460px]', stepKey, children }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-canvas text-chalk">
      {/* Latar bertema */}
      <div className="pointer-events-none absolute inset-0 cyber-grid opacity-50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-glow-violet" />
      <div className="pointer-events-none absolute -left-40 bottom-0 h-[380px] w-[380px] rounded-full bg-glow-blue" />

      <header className="relative z-10 flex items-start justify-between gap-4 px-5 py-6 sm:px-8">
        <div className="flex flex-col items-start gap-5">
          <a href="#/landing" aria-label="Kembali ke beranda">
            <BrandLogo height={28} />
          </a>

          <Button variant="secondary" size="sm" leadingIcon={ArrowLeftIcon} onClick={onBack}>
            Kembali
          </Button>
        </div>

        <Badge tone="neutral" size="sm" icon={GlobeIcon}>
          ID
        </Badge>
      </header>

      <main className="relative z-10 flex flex-1 items-start justify-center px-4 pb-16 sm:items-center sm:px-6">
        <Card key={stepKey} padding="lg" className={'w-full animate-slide-up ' + width}>
          {children}
        </Card>
      </main>
    </div>
  )
}
