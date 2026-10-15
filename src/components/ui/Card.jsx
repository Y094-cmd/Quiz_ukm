import { cn } from '../../lib/cn.js'

/**
 * Kartu / panel serbaguna.
 *
 * Varian:
 *   solid  permukaan padat (default)
 *   glass  glassmorphism, dipakai selektif untuk elemen di atas latar ramai
 *   plain  tanpa latar, hanya garis
 */
const VARIANTS = {
  solid: 'bg-surface border border-hairline shadow-panel',
  glass: 'glass-panel shadow-panel',
  plain: 'bg-transparent border border-hairline',
}

const PADDINGS = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

const ACCENTS = {
  none: '',
  blue: 'hover:border-accent-blue/45 hover:shadow-glow-blue',
  violet: 'hover:border-accent-violet/45 hover:shadow-glow-violet',
  cyan: 'hover:border-accent-cyan/45 hover:shadow-glow-cyan',
  coral: 'hover:border-accent-coral/45 hover:shadow-glow-coral',
}

export default function Card({
  children,
  variant = 'solid',
  padding = 'md',
  accent = 'none',
  interactive = false,
  className = '',
  as = 'div',
  ...rest
}) {
  const Tag = as

  return (
    <Tag
      className={cn(
        'rounded-card transition-all duration-200 ease-smooth',
        VARIANTS[variant],
        PADDINGS[padding],
        ACCENTS[accent],
        interactive && 'cursor-pointer hover:-translate-y-0.5',
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  )
}
