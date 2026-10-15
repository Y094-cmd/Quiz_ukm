import { cn } from '../../lib/cn.js'

/**
 * Navigasi tab terkendali.
 *
 * `items` menerima array { id, label, icon?, badge? }.
 */
export default function Tabs({ items = [], value, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center gap-1 rounded-panel border border-hairline bg-elevated p-1',
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.id === value
        const Icon = item.icon

        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(item.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-[0.7rem] px-3.5 py-2 text-sm font-bold',
              'transition-colors duration-200',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-blue',
              isActive
                ? 'bg-surface text-chalk shadow-panel'
                : 'text-chalk-mute hover:bg-white/5 hover:text-chalk'
            )}
          >
            {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
            {item.label}
            {item.badge !== undefined ? (
              <span
                className={cn(
                  'rounded-pill px-1.5 py-0.5 text-[11px] font-bold',
                  isActive ? 'bg-accent-blue/18 text-accent-blue' : 'bg-white/8 text-chalk-faint'
                )}
              >
                {item.badge}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
