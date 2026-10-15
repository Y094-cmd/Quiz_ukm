import { cn } from '../../lib/cn.js'

/**
 * Penghitung waktu melingkar untuk layar pertanyaan.
 *
 * Angka di tengah memakai font mono agar lebarnya tidak berubah-ubah saat
 * hitungan mundur berjalan.
 */
export default function TimerRing({
  remaining = 20,
  total = 20,
  size = 96,
  label = 'detik',
  className = '',
}) {
  const safeTotal = total > 0 ? total : 1
  const ratio = Math.max(0, Math.min(1, remaining / safeTotal))
  const radius = 44
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - ratio)

  const urgent = remaining <= 5
  const strokeColor = urgent ? 'var(--cl-danger)' : 'var(--cl-cyan)'

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg viewBox="0 0 100 100" width={size} height={size} className="-rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.18)"
          strokeWidth="7"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 900ms linear, stroke 300ms ease' }}
        />
      </svg>

      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={cn(
            'font-mono text-2xl font-bold leading-none',
            urgent ? 'text-danger' : 'text-chalk'
          )}
        >
          {remaining}
        </span>
        {label ? <span className="mt-0.5 text-[10px] font-bold text-chalk-faint">{label}</span> : null}
      </span>
    </div>
  )
}
