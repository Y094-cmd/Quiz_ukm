import { cn } from '../../lib/cn.js'

/**
 * Label status kecil.
 *
 * Tone: neutral, blue, violet, cyan, coral, success, warning, danger.
 */
const TONES = {
  neutral: 'bg-white/6 text-chalk-mute border-hairline',
  blue: 'bg-accent-blue/14 text-accent-blue border-accent-blue/30',
  violet: 'bg-accent-violet/14 text-accent-violet border-accent-violet/30',
  cyan: 'bg-accent-cyan/14 text-accent-cyan border-accent-cyan/30',
  coral: 'bg-accent-coral/14 text-accent-coral border-accent-coral/30',
  success: 'bg-success/14 text-success border-success/30',
  warning: 'bg-warning/14 text-warning border-warning/30',
  danger: 'bg-danger/14 text-danger border-danger/30',
}

const SIZES = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
}

export default function Badge({
  children,
  tone = 'neutral',
  size = 'md',
  icon: Icon = null,
  dot = false,
  className = '',
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border font-bold tracking-tight',
        TONES[tone],
        SIZES[size],
        className
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
      {children}
    </span>
  )
}
