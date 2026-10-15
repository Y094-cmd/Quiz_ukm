import { cn } from '../../lib/cn.js'
import { TrophyIcon } from '../common/Icons.jsx'
import { initialsOf } from './PlayerBadge.jsx'

/**
 * Podium tiga besar.
 *
 * Urutan tampilan sengaja 2 - 1 - 3 agar juara berada di tengah dan paling
 * tinggi. Tinggi panggung ditentukan kelas Tailwind, bukan nilai acak.
 */
const PLATFORM = [
  { place: 2, height: 'h-28 sm:h-36', tone: 'bg-chalk-mute/25', ring: 'ring-chalk-mute/40' },
  { place: 1, height: 'h-40 sm:h-52', tone: 'bg-warning/30', ring: 'ring-warning/60' },
  { place: 3, height: 'h-20 sm:h-28', tone: 'bg-accent-coral/25', ring: 'ring-accent-coral/50' },
]

export default function PodiumStage({ players = [], className = '' }) {
  const [first, second, third] = players

  const byPlace = { 1: first, 2: second, 3: third }

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div className="flex w-full max-w-3xl items-end justify-center gap-3 sm:gap-6">
        {PLATFORM.map((step) => {
          const player = byPlace[step.place]
          const isChampion = step.place === 1

          return (
            <div key={step.place} className="flex min-w-0 flex-1 flex-col items-center">
              {/* Peserta */}
              {player ? (
                <div className="mb-3 flex w-full flex-col items-center gap-2 text-center">
                  <span
                    className={cn(
                      'grid place-items-center rounded-full bg-surface-soft font-extrabold text-chalk ring-2',
                      step.ring,
                      isChampion ? 'h-16 w-16 text-lg sm:h-20 sm:w-20 sm:text-xl' : 'h-12 w-12 text-sm sm:h-14 sm:w-14'
                    )}
                  >
                    {initialsOf(player.name)}
                  </span>
                  <span className="w-full truncate text-sm font-bold text-chalk sm:text-base">
                    {player.name}
                  </span>
                  <span
                    className={cn(
                      'font-mono font-bold',
                      isChampion ? 'text-lg text-warning sm:text-xl' : 'text-sm text-chalk-mute'
                    )}
                  >
                    {player.score.toLocaleString('id-ID')}
                  </span>
                </div>
              ) : (
                <div className="mb-3 flex flex-col items-center gap-2">
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-dashed border-hairline-strong text-chalk-faint">
                    -
                  </span>
                  <span className="text-xs font-bold text-chalk-faint">Kosong</span>
                </div>
              )}

              {/* Panggung */}
              <div
                className={cn(
                  'flex w-full items-start justify-center rounded-t-card border border-hairline pt-3',
                  step.height,
                  step.tone
                )}
              >
                {isChampion ? (
                  <TrophyIcon className="h-7 w-7 text-warning drop-shadow" />
                ) : (
                  <span className="font-mono text-xl font-bold text-chalk-soft">{step.place}</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
