import { cn } from '../../lib/cn.js'

/**
 * Bilah kemajuan.
 * Dipakai untuk progres kuis, pengisian waktu, atau kelengkapan data.
 */
const TONES = {
  blue: 'bg-accent-blue',
  violet: 'bg-accent-violet',
  cyan: 'bg-accent-cyan',
  coral: 'bg-accent-coral',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

export default function ProgressBar({
  value = 0,
  max = 100,
  tone = 'blue',
  size = 'md',
  showValue = false,
  label,
  className = '',
}) {
  const safeMax = max > 0 ? max : 1
  const percent = Math.min(100, Math.max(0, (value / safeMax) * 100))

  const heights = { sm: 'h-1.5', md: 'h-2.5', lg: 'h-4' }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label || showValue ? (
        <div className="flex items-center justify-between gap-3 text-xs font-bold">
          {label ? <span className="text-chalk-mute">{label}</span> : null}
          {showValue ? (
            <span className="font-mono text-chalk-soft">{Math.round(percent)}%</span>
          ) : null}
        </div>
      ) : null}

      <div
        role="progressbar"
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn('w-full overflow-hidden rounded-pill bg-surface-soft', heights[size])}
      >
        <div
          className={cn('h-full rounded-pill transition-[width] duration-500 ease-smooth', TONES[tone])}
          style={{ width: percent + '%' }}
        />
      </div>
    </div>
  )
}
