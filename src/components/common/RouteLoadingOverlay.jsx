import BrandLoader from './BrandLoader.jsx'
import { cn } from '../../lib/cn.js'

/**
 * Tirai loading antar-halaman.
 *
 * Menutup seluruh layar dengan latar identitas aplikasi, lalu memudar setelah
 * durasi minimum tercapai. Selama memudar, tirai tidak lagi menangkap klik
 * supaya pengguna bisa langsung berinteraksi dengan halaman di baliknya.
 */
export default function RouteLoadingOverlay({ open, fading, label }) {
  if (!open) return null

  return (
    <div
      data-route-loading="true"
      className={cn(
        'fixed inset-0 z-modal flex items-center justify-center overflow-hidden bg-canvas transition-opacity duration-200 ease-smooth motion-reduce:transition-none',
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 cyber-grid opacity-50" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-glow-blue"
      />

      <div className="relative">
        <BrandLoader label={label} />
      </div>
    </div>
  )
}
