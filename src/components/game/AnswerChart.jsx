import { cn } from '../../lib/cn.js'
import ShapeIcon from './ShapeIcon.jsx'
import { ANSWER_TONES } from './AnswerTile.jsx'

/**
 * Grafik sebaran jawaban untuk tema gelap.
 *
 * Setiap batang memakai warna kuadran jawaban, dengan penanda benar/salah
 * di ujung label sehingga hasil dapat dibaca tanpa tabel tambahan.
 */
export default function AnswerChart({ items = [], className = '' }) {
  const highest = Math.max(1, ...items.map((item) => item.count))

  return (
    <div className={cn('flex h-full items-end justify-center gap-3 sm:gap-6', className)}>
      {items.map((item, index) => {
        const tone = ANSWER_TONES[index] || ANSWER_TONES[0]
        const height = Math.max(4, Math.round((item.count / highest) * 100))

        return (
          <div key={item.id ?? index} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            <span className="mb-2 font-mono text-xl font-bold leading-none text-chalk sm:text-3xl">
              {item.count}
            </span>

            <div
              className="w-full max-w-[150px] rounded-t-panel transition-[height] duration-700 ease-smooth"
              style={{ height: height + '%', backgroundColor: tone.hex }}
            />

            <div className="mt-3 flex w-full max-w-[220px] items-start gap-2">
              <ShapeIcon shape={tone.shape} size={16} color={tone.hex} className="mt-0.5" />

              <span className="min-w-0 flex-1 text-xs font-bold leading-snug text-chalk-soft sm:text-sm">
                {item.label}
              </span>

              <span
                className={cn(
                  'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full',
                  item.correct ? 'bg-success text-canvas' : 'bg-danger text-canvas'
                )}
                aria-label={item.correct ? 'Jawaban benar' : 'Jawaban salah'}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {item.correct ? <path d="M4.5 12.5l5 5 10-11" /> : <path d="M6 6l12 12M18 6L6 18" />}
                </svg>
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
