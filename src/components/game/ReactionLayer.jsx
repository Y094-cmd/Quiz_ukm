import { cn } from '../../lib/cn.js'

/** Emoji reaksi yang melayang naik di layar. */
export default function ReactionLayer({ reaksi = [], className = '', ukuran = 'text-3xl sm:text-4xl' }) {
  if (reaksi.length === 0) return null

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none fixed inset-0 z-20 overflow-hidden', className)}
    >
      {reaksi.map((item) => (
        <span
          key={item.id}
          className={cn('reaksi-terbang absolute bottom-6 select-none drop-shadow', ukuran)}
          style={{
            left: `${item.left}%`,
            '--arah': item.arah,
            '--durasi': item.durasi,
          }}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  )
}
