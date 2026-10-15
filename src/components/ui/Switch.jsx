import { cn } from '../../lib/cn.js'

/**
 * Sakelar on/off.
 * Dipakai untuk pengaturan biner (mis. acak urutan pertanyaan).
 */
export default function Switch({
  id,
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}) {
  const toggle = () => {
    if (!disabled && onChange) onChange(!checked)
  }

  return (
    <div className={cn('flex items-start gap-3', className)}>
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={toggle}
        className={cn(
          'relative mt-0.5 h-6 w-11 shrink-0 rounded-pill border transition-colors duration-200',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-blue',
          'disabled:cursor-not-allowed disabled:opacity-45',
          checked
            ? 'border-accent-blue/60 bg-accent-blue'
            : 'border-hairline-strong bg-surface-soft'
        )}
      >
        <span
          className={cn(
            'absolute top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 rounded-full bg-white',
            'shadow transition-all duration-200 ease-smooth',
            checked ? 'left-[1.375rem]' : 'left-0.5'
          )}
        />
      </button>

      {label || description ? (
        <span className="flex flex-col gap-0.5">
          {label ? (
            <span className="text-sm font-bold text-chalk-soft">{label}</span>
          ) : null}
          {description ? (
            <span className="text-xs font-medium text-chalk-faint">{description}</span>
          ) : null}
        </span>
      ) : null}
    </div>
  )
}
