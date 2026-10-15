import { cn } from '../../lib/cn.js'
import { ChevronDownIcon } from '../common/Icons.jsx'
import Field from './Field.jsx'

/**
 * Pilihan tunggal (dropdown).
 *
 * `options` menerima array dengan bentuk:
 *   { value: 'id', label: 'Teks' }  atau string biasa.
 */
export default function Select({
  id,
  label,
  hint,
  error,
  required = false,
  options = [],
  placeholder,
  className = '',
  wrapperClassName = '',
  ...rest
}) {
  const isError = Boolean(error)
  const normalized = options.map((option) =>
    typeof option === 'string' ? { value: option, label: option } : option
  )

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
        <select
          id={id}
          required={required}
          aria-invalid={isError || undefined}
          aria-describedby={hint || error ? `${id}-message` : undefined}
          className={cn(
            'h-11 w-full appearance-none rounded-panel border bg-surface-soft pl-4 pr-10',
            'text-sm font-semibold text-chalk',
            'transition-colors duration-200',
            'focus:outline-none focus:ring-2 focus:ring-accent-blue/45 focus:border-accent-blue',
            'disabled:cursor-not-allowed disabled:opacity-50',
            isError ? 'border-danger/60' : 'border-hairline hover:border-hairline-strong',
            className
          )}
          {...rest}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}

          {normalized.map((option) => (
            <option key={option.value} value={option.value} className="bg-surface text-chalk">
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDownIcon
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-chalk-faint"
          aria-hidden="true"
        />
      </div>
    </Field>
  )
}
