import { cn } from '../../lib/cn.js'
import Field from './Field.jsx'

/**
 * Kolom input teks.
 * Mendukung ikon di depan, elemen tambahan di belakang, serta status galat.
 */
export default function Input({
  id,
  label,
  hint,
  error,
  required = false,
  leadingIcon: LeadingIcon = null,
  trailing = null,
  className = '',
  wrapperClassName = '',
  ...rest
}) {
  const isError = Boolean(error)

  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      <div className="relative">
        {LeadingIcon ? (
          <LeadingIcon
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-chalk-faint"
            aria-hidden="true"
          />
        ) : null}

        <input
          id={id}
          required={required}
          aria-invalid={isError || undefined}
          aria-describedby={hint || error ? `${id}-message` : undefined}
          className={cn(
            'h-11 w-full rounded-panel border bg-surface-soft text-sm font-semibold text-chalk',
            'placeholder:font-medium placeholder:text-chalk-faint',
            'transition-colors duration-200',
            'focus:outline-none focus:ring-2 focus:ring-accent-blue/45 focus:border-accent-blue',
            'disabled:cursor-not-allowed disabled:opacity-50',
            LeadingIcon ? 'pl-10' : 'pl-4',
            trailing ? 'pr-11' : 'pr-4',
            isError ? 'border-danger/60' : 'border-hairline hover:border-hairline-strong',
            className
          )}
          {...rest}
        />

        {trailing ? (
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2">{trailing}</span>
        ) : null}
      </div>
    </Field>
  )
}
