import { cn } from '../../lib/cn.js'
import { LibraryIcon } from '../common/Icons.jsx'

/**
 * Tampilan saat data kosong.
 * Selalu sertakan aksi lanjutan agar pengguna tidak berhenti di jalan buntu.
 */
export default function EmptyState({
  icon: Icon = LibraryIcon,
  title = 'Belum ada data',
  description,
  action = null,
  className = '',
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-card border border-dashed',
        'border-hairline-strong bg-elevated/60 px-6 py-14 text-center',
        className
      )}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-hairline bg-surface">
        <Icon className="h-6 w-6 text-chalk-faint" />
      </span>

      <div className="flex max-w-md flex-col gap-1.5">
        <h3 className="font-display text-base font-bold text-chalk">{title}</h3>
        {description ? (
          <p className="text-sm leading-relaxed text-chalk-mute">{description}</p>
        ) : null}
      </div>

      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  )
}
