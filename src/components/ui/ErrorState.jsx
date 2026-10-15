import { cn } from '../../lib/cn.js'

/**
 * Tampilan galat.
 * `onRetry` bersifat opsional; tombol coba lagi hanya muncul bila diberikan.
 */
function WarningGlyph({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3.8L2.6 20h18.8z" />
      <path d="M12 9.5v5" />
      <path d="M12 17.4h.01" />
    </svg>
  )
}

export default function ErrorState({
  title = 'Terjadi kesalahan',
  description = 'Data gagal dimuat. Periksa koneksi lalu coba lagi.',
  onRetry,
  retryLabel = 'Coba lagi',
  children,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-card border px-6 py-12 text-center',
        'border-danger/30 bg-danger/8',
        className
      )}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-danger/30 bg-danger/12">
        <WarningGlyph className="h-6 w-6 text-danger" />
      </span>

      <div className="flex max-w-md flex-col gap-1.5">
        <h3 className="font-display text-base font-bold text-chalk">{title}</h3>
        {description ? (
          <p className="text-sm leading-relaxed text-chalk-mute">{description}</p>
        ) : null}
      </div>

      {children}

      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex h-10 items-center rounded-panel border border-danger/40 px-4
            text-sm font-extrabold text-danger transition-colors hover:bg-danger/15"
        >
          {retryLabel}
        </button>
      ) : null}
    </div>
  )
}
