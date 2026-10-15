import { cn } from '../../lib/cn.js'

/**
 * Spinner / indikator proses.
 *
 * Ukuran mengikuti kelas Tailwind yang diberikan lewat `className`,
 * sehingga mudah dipasang di dalam tombol maupun di tengah halaman.
 */
const SIZES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-10 w-10 border-[3px]',
}

const TONES = {
  brand: 'border-chalk/25 border-t-accent-blue',
  light: 'border-white/25 border-t-white',
  dark: 'border-canvas/25 border-t-canvas',
}

export default function Spinner({ size = 'md', tone = 'brand', className = '', label }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2.5', className)}
    >
      <span
        className={cn('animate-spin rounded-full', SIZES[size], TONES[tone])}
        aria-hidden="true"
      />
      {label ? <span className="text-sm text-chalk-mute">{label}</span> : null}
      <span className="sr-only">{label || 'Memuat'}</span>
    </span>
  )
}
