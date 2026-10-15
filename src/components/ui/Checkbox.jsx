import { cn } from '../../lib/cn.js'
import { CheckIcon } from '../common/Icons.jsx'

/**
 * Kotak centang untuk tema gelap.
 *
 * Memakai <input type="checkbox"> asli yang dibungkus tampilan khusus, sehingga
 * tetap dapat dijangkau keyboard dan pembaca layar.
 */
export default function Checkbox({
  id,
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex cursor-pointer items-start gap-3',
        disabled && 'cursor-not-allowed opacity-50',
        className
      )}
    >
      <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange?.(event.target.checked)}
          className={cn(
            'peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-hairline-strong',
            'bg-surface-soft transition-colors duration-200',
            'checked:border-accent-blue checked:bg-accent-blue',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-blue',
            'disabled:cursor-not-allowed'
          )}
        />
        <CheckIcon
          className="pointer-events-none absolute h-3.5 w-3.5 text-white opacity-0 transition-opacity peer-checked:opacity-100"
        />
      </span>

      {label || description ? (
        <span className="flex flex-col gap-0.5">
          {label ? (
            <span className="text-sm font-semibold leading-relaxed text-chalk-soft">{label}</span>
          ) : null}
          {description ? (
            <span className="text-xs leading-relaxed text-chalk-faint">{description}</span>
          ) : null}
        </span>
      ) : null}
    </label>
  )
}
