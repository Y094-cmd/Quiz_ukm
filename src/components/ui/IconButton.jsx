import { cn } from '../../lib/cn.js'

/**
 * Tombol ikon saja (tanpa label teks).
 * Wajib memakai prop `label` sebagai nama aksesibilitas.
 */
const VARIANTS = {
  solid: 'bg-surface-soft text-chalk border border-hairline hover:border-hairline-strong',
  ghost: 'bg-transparent text-chalk-mute hover:bg-white/5 hover:text-chalk',
  danger: 'bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25',
}

const SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
}

export default function IconButton({
  icon: Icon,
  label,
  variant = 'ghost',
  size = 'md',
  className = '',
  ...rest
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center rounded-panel transition-colors duration-200',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-blue',
        'disabled:cursor-not-allowed disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...rest}
    >
      <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
    </button>
  )
}
