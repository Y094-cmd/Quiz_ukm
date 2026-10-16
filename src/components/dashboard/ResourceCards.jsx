import { ChevronRightIcon } from '../common/Icons.jsx'
import { cn } from '../../lib/cn.js'

/**
 * Tiga kartu panduan, diadaptasi dari "Explore more recommended resources".
 *
 * Pada referensi setiap kartu memuat ilustrasi berwarna, judul tebal, satu
 * paragraf keterangan, dan tautan biru di bagian bawah. Ilustrasi diganti panel
 * bergradasi berisi ikon — proyek ini tidak memakai gambar pemasaran.
 *
 * Di ponsel kartu menumpuk satu kolom; tidak ada yang dipaksa sejajar.
 */
const PANELS = {
  violet: 'from-accent-violet/25 to-accent-violet/5 text-accent-violet',
  cyan: 'from-accent-cyan/25 to-accent-cyan/5 text-accent-cyan',
  coral: 'from-accent-coral/25 to-accent-coral/5 text-accent-coral',
}

export default function ResourceCards({ items = [], className = '' }) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-3', className)}>
      <h3 className="font-display text-base font-bold tracking-tight text-chalk sm:text-lg">
        Jelajahi lebih lanjut
      </h3>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon

          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onSelect}
              className="group flex min-w-0 flex-col overflow-hidden rounded-card border border-hairline
                bg-surface text-left transition-colors hover:border-hairline-strong"
            >
              <span
                className={cn(
                  'grid h-28 w-full place-items-center bg-gradient-to-br',
                  PANELS[item.tone] || PANELS.violet
                )}
              >
                <Icon className="h-10 w-10" />
              </span>

              <span className="flex min-w-0 flex-1 flex-col gap-2 p-5">
                <span className="text-base font-bold text-chalk">{item.title}</span>
                <span className="flex-1 text-sm leading-relaxed text-chalk-mute">
                  {item.description}
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-accent-blue">
                  {item.actionLabel || 'Buka'}
                  <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
