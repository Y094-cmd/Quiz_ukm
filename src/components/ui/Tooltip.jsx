import { cn } from '../../lib/cn.js'

/**
 * Keterangan singkat saat kursor atau fokus berada di atas elemen.
 * Memakai CSS group-hover/group-focus agar tidak perlu state tambahan.
 */
const PLACEMENTS = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
}

export default function Tooltip({ label, placement = 'top', children, className = '' }) {
  return (
    <span className={cn('group/tt relative inline-flex', className)}>
      {children}

      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute z-tooltip whitespace-nowrap rounded-lg border border-hairline',
          'bg-surface px-2.5 py-1.5 text-xs font-bold text-chalk shadow-panel',
          'opacity-0 transition-opacity duration-150',
          'group-hover/tt:opacity-100 group-focus-within/tt:opacity-100',
          PLACEMENTS[placement]
        )}
      >
        {label}
      </span>
    </span>
  )
}
