import { ChevronRightIcon } from '../common/Icons.jsx'
import { cn } from '../../lib/cn.js'

/**
 * Deretan kartu pintasan untuk pekerjaan yang paling sering dilakukan pengajar.
 *
 * Diadaptasi dari "Educator toolbar" pada referensi: empat kartu sejajar, masing-
 * masing berisi ikon, judul, satu kalimat keterangan, dan ajakan bertindak.
 *
 * Di ponsel kartu-kartu ini TIDAK dipaksa sejajar empat — dibiarkan menumpuk
 * satu kolom agar tidak ada yang terpotong atau memaksa layar melebar.
 */
const TONES = {
  blue: 'border-accent-blue/30 bg-accent-blue/10 text-accent-blue',
  violet: 'border-accent-violet/30 bg-accent-violet/10 text-accent-violet',
  cyan: 'border-accent-cyan/30 bg-accent-cyan/10 text-accent-cyan',
  coral: 'border-accent-coral/30 bg-accent-coral/10 text-accent-coral',
}

export default function QuickTools({ items = [], className = '' }) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-3', className)}>
      <h3 className="font-display text-base font-bold tracking-tight text-chalk sm:text-lg">
        Alat pengajar
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon

          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onSelect}
              className="group flex min-w-0 items-start gap-3 rounded-card border border-hairline
                bg-surface p-4 text-left transition-colors hover:border-hairline-strong hover:bg-white/5"
            >
              <span
                className={cn(
                  'grid h-10 w-10 shrink-0 place-items-center rounded-panel border',
                  TONES[item.tone] || TONES.blue
                )}
              >
                <Icon className="h-5 w-5" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-chalk">{item.title}</span>
                <span className="mt-1 block text-xs leading-relaxed text-chalk-mute">
                  {item.description}
                </span>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-accent-blue">
                  {item.actionLabel || 'Buka'}
                  <ChevronRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
