import { cn } from '../../lib/cn.js'
import Field from './Field.jsx'

/** Kolom teks panjang (mis. deskripsi kuis). */
export default function Textarea({
  id,
  label,
  hint,
  error,
  required = false,
  rows = 4,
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
      <textarea
        id={id}
        rows={rows}
        required={required}
        aria-invalid={isError || undefined}
        aria-describedby={hint || error ? `${id}-message` : undefined}
        className={cn(
          'w-full resize-y rounded-panel border bg-surface-soft px-4 py-3 text-sm font-semibold text-chalk',
          'placeholder:font-medium placeholder:text-chalk-faint',
          'transition-colors duration-200',
          'focus:outline-none focus:ring-2 focus:ring-accent-blue/45 focus:border-accent-blue',
          'disabled:cursor-not-allowed disabled:opacity-50',
          isError ? 'border-danger/60' : 'border-hairline hover:border-hairline-strong',
          className
        )}
        {...rest}
      />
    </Field>
  )
}
