import Badge from '../ui/Badge.jsx'
import { CheckIcon, ChevronRightIcon } from '../common/Icons.jsx'
import { cn } from '../../lib/cn.js'

/**
 * Daftar langkah awal bagi pengajar, diadaptasi dari "To-do list" pada referensi.
 *
 * KEADAAN SELESAI DIHITUNG DARI DATA SUNGGUHAN, bukan ditulis tetap. Setiap
 * langkah menerima `done` yang ditentukan pemanggil dari kuis milik pengguna —
 * sehingga daftar ini benar-benar berubah saat pekerjaannya dikerjakan.
 *
 * Baris yang belum selesai diberi lencana "Baru"; yang sudah selesai diberi
 * tanda centang dan judulnya diredupkan agar mata langsung tertuju pada sisa
 * pekerjaan.
 */
export default function SetupChecklist({ items = [], className = '' }) {
  const selesai = items.filter((item) => item.done).length
  const semuaSelesai = items.length > 0 && selesai === items.length

  return (
    <section className={cn('flex min-w-0 flex-col gap-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-base font-bold tracking-tight text-chalk sm:text-lg">
          Langkah awal
        </h3>

        <Badge tone={semuaSelesai ? 'success' : 'neutral'} size="sm" dot>
          {selesai} dari {items.length} selesai
        </Badge>
      </div>

      <ul className="flex flex-col gap-2">
        {items.map((item) => {
          const Icon = item.icon

          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={item.onSelect}
                className={cn(
                  'flex w-full min-w-0 items-center gap-3 rounded-card border px-4 py-3 text-left transition-colors',
                  item.done
                    ? 'border-hairline bg-surface-soft'
                    : 'border-hairline bg-surface hover:border-hairline-strong hover:bg-white/5'
                )}
              >
                <span
                  className={cn(
                    'grid h-10 w-10 shrink-0 place-items-center rounded-panel border',
                    item.done
                      ? 'border-success/35 bg-success/12 text-success'
                      : 'border-accent-violet/30 bg-accent-violet/10 text-accent-violet'
                  )}
                >
                  {item.done ? <CheckIcon className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      'block truncate text-sm font-bold',
                      item.done ? 'text-chalk-mute' : 'text-chalk'
                    )}
                  >
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-chalk-faint">
                    {item.description}
                  </span>
                </span>

                {item.done ? (
                  <span className="shrink-0 text-xs font-bold text-success">Selesai</span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-accent-blue">
                    {item.actionLabel || 'Mulai'}
                    <ChevronRightIcon className="h-3.5 w-3.5" />
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
