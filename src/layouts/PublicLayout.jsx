import BrandLogo from '../components/brand/BrandLogo.jsx'
import { cn } from '../lib/cn.js'

/**
 * Layout halaman publik (landing, katalog, halaman informasi).
 *
 * Seluruh permukaan memakai token Cyber-Arcade Dark. Bagian `nav` dan
 * `actions` diisi oleh halaman agar layout tetap netral.
 */
export default function PublicLayout({
  children,
  nav = null,
  actions = null,
  footer = null,
  wide = false,
  className = '',
}) {
  return (
    <div className={cn('min-h-screen bg-canvas text-chalk', className)}>
      <header className="sticky top-0 z-backdrop border-b border-hairline bg-canvas/85 backdrop-blur-md">
        <div
          className={cn(
            'mx-auto flex h-16 items-center gap-4 px-gutter lg:px-gutter-lg',
            wide ? 'max-w-[1400px]' : 'max-w-6xl'
          )}
        >
          <a href="#/landing" className="flex shrink-0 items-center" aria-label="CodeLabz, kembali ke beranda">
            <BrandLogo height={30} />
          </a>

          {nav ? <nav className="hidden items-center gap-1 md:flex">{nav}</nav> : null}

          <div className="ml-auto flex items-center gap-2">{actions}</div>
        </div>
      </header>

      <main>{children}</main>

      {footer}
    </div>
  )
}
