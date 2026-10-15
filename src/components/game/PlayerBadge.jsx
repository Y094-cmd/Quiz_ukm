import { cn } from '../../lib/cn.js'

/**
 * Lencana peserta.
 *
 * Warna avatar diturunkan dari nama sehingga setiap peserta selalu
 * mendapat warna yang sama tanpa perlu data tambahan dari server.
 */
const AVATAR_TONES = [
  'bg-accent-blue/20 text-accent-blue border-accent-blue/35',
  'bg-accent-violet/20 text-accent-violet border-accent-violet/35',
  'bg-accent-cyan/20 text-accent-cyan border-accent-cyan/35',
  'bg-accent-coral/20 text-accent-coral border-accent-coral/35',
  'bg-success/20 text-success border-success/35',
]

function toneForName(name = '') {
  let hash = 0
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash + name.charCodeAt(index) * (index + 1)) % 997
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length]
}

export function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export default function PlayerBadge({
  name = '',
  size = 'md',
  trailing = null,
  highlight = false,
  className = '',
}) {
  const sizes = {
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-10 w-10 text-xs',
    lg: 'h-14 w-14 text-base',
  }

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-panel border px-3 py-2',
        highlight
          ? 'border-accent-cyan/40 bg-accent-cyan/8'
          : 'border-hairline bg-surface',
        className
      )}
    >
      <span
        className={cn(
          'grid shrink-0 place-items-center rounded-full border font-extrabold',
          sizes[size],
          toneForName(name)
        )}
        aria-hidden="true"
      >
        {initialsOf(name)}
      </span>

      <span className="min-w-0 flex-1 truncate text-sm font-bold text-chalk">{name}</span>

      {trailing}
    </div>
  )
}
