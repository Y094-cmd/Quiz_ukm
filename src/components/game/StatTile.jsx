import { cn } from '../../lib/cn.js'

/**
 * Kartu statistik ringkas untuk dasbor.
 * `tone` mengubah warna ikon dan cincin aksen, bukan nilai datanya.
 */
const TONES = {
  blue: 'text-accent-blue bg-accent-blue/12 border-accent-blue/25',
  violet: 'text-accent-violet bg-accent-violet/12 border-accent-violet/25',
  cyan: 'text-accent-cyan bg-accent-cyan/12 border-accent-cyan/25',
  coral: 'text-accent-coral bg-accent-coral/12 border-accent-coral/25',
  success: 'text-success bg-success/12 border-success/25',
}

export default function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'blue',
  className = '',
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-card border border-hairline bg-surface p-5 shadow-panel',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-chalk-faint">{label}</p>

        {Icon ? (
          <span className={cn('grid h-9 w-9 place-items-center rounded-panel border', TONES[tone])}>
            <Icon className="h-[18px] w-[18px]" />
          </span>
        ) : null}
      </div>

      <p className="font-display text-3xl font-bold leading-none tracking-tight text-chalk">
        {value}
      </p>

      {hint ? <p className="text-xs font-semibold text-chalk-mute">{hint}</p> : null}
    </div>
  )
}
