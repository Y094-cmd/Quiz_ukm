import { cn } from '../../lib/cn.js'

/**
 * Pembungkus label + kontrol + pesan bantuan/kesalahan.
 * Dipakai oleh Input, Textarea, dan Select agar tampilannya seragam.
 */
export default function Field({
  id,
  label,
  hint,
  error,
  required = false,
  children,
  className = '',
}) {
  const message = error || hint
  const isError = Boolean(error)

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={id} className="flex items-center gap-1 text-sm font-bold text-chalk-soft">
          {label}
          {required ? (
            <span className="text-accent-coral" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}

      {children}

      {message ? (
        <p
          id={id ? `${id}-message` : undefined}
          className={cn('text-xs font-semibold', isError ? 'text-danger' : 'text-chalk-faint')}
          role={isError ? 'alert' : undefined}
        >
          {message}
        </p>
      ) : null}
    </div>
  )
}
