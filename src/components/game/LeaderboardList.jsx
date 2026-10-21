import { cn } from '../../lib/cn.js'
import { TrophyIcon } from '../common/Icons.jsx'
import PlayerBadge from './PlayerBadge.jsx'

/**
 * Daftar peringkat peserta.
 *
 * `players` diharapkan sudah terurut dari skor tertinggi. Komponen ini tidak
 * mengurutkan sendiri agar tetap menjadi tampilan murni tanpa logika bisnis.
 *
 * `prev` = snapshot peringkat soal SEBELUMNYA (sudah terurut juga). Bila ada,
 * setiap baris diberi indikator pergerakan: ▲ naik, ▼ turun, ▬ tetap, dan
 * "Baru" untuk peserta yang belum ada di snapshot. Bila `prev` kosong
 * (soal pertama), tidak ada indikator sama sekali.
 */
const RANK_TONES = {
  1: 'border-warning/45 bg-warning/10 text-warning',
  2: 'border-chalk-mute/40 bg-white/6 text-chalk-soft',
  3: 'border-accent-coral/40 bg-accent-coral/10 text-accent-coral',
}

/** Indikator pergerakan peringkat dibanding snapshot sebelumnya. */
function Pergerakan({ sekarang, sebelumnya }) {
  if (sebelumnya == null) {
    return (
      <span className="shrink-0 rounded-pill bg-accent-blue/12 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-accent-blue">
        Baru
      </span>
    )
  }

  const naik = sebelumnya - sekarang

  if (naik > 0) {
    return (
      <span
        className="shrink-0 rounded-pill bg-success/12 px-2 py-0.5 font-mono text-[10px] font-bold text-success"
        aria-label={`Naik ${naik} posisi`}
      >
        ▲{naik}
      </span>
    )
  }

  if (naik < 0) {
    return (
      <span
        className="shrink-0 rounded-pill bg-danger/12 px-2 py-0.5 font-mono text-[10px] font-bold text-danger"
        aria-label={`Turun ${-naik} posisi`}
      >
        ▼{-naik}
      </span>
    )
  }

  return (
    <span className="shrink-0 text-[11px] leading-none text-chalk-faint" aria-label="Posisi tetap">
      ▬
    </span>
  )
}

export default function LeaderboardList({
  players = [],
  prev = [],
  highlightId = null,
  showDelta = true,
  maxRows = null,
  className = '',
}) {
  const rows = maxRows ? players.slice(0, maxRows) : players
  /* Peta peringkat sebelumnya untuk pencarian cepat; kosong = soal pertama. */
  const peringkatLama = new Map(prev.map((player, index) => [player.id, index + 1]))
  const adaSnapshot = peringkatLama.size > 0

  return (
    <ol className={cn('flex flex-col gap-2', className)}>
      {rows.map((player, index) => {
        const rank = index + 1
        const isTop = rank <= 3
        const isHighlighted = highlightId && player.id === highlightId
        const sebelumnya = peringkatLama.get(player.id)

        return (
          <li
            key={player.id || player.name}
            className={cn(
              'flex items-center gap-2 rounded-panel border px-2.5 py-2.5 transition-colors sm:gap-3 sm:px-3',
              isHighlighted
                ? 'border-accent-cyan/45 bg-accent-cyan/10'
                : 'border-hairline bg-surface'
            )}
          >
            <span
              className={cn(
                'grid h-8 w-8 shrink-0 place-items-center rounded-panel border font-mono text-sm font-bold',
                isTop ? RANK_TONES[rank] : 'border-hairline bg-surface-soft text-chalk-mute'
              )}
            >
              {rank}
            </span>

            <PlayerBadge
              name={player.name}
              size="sm"
              className="min-w-0 flex-1 border-0 bg-transparent px-0 py-0"
            />

            {showDelta && player.streak > 0 ? (
              <span className="hidden shrink-0 rounded-pill bg-warning/12 px-2 py-0.5 font-mono text-[11px] font-bold text-warning sm:inline-flex">
                {player.streak}x runtun
              </span>
            ) : null}

            {adaSnapshot ? <Pergerakan sekarang={rank} sebelumnya={sebelumnya} /> : null}

            <span className="shrink-0 font-mono text-sm font-bold text-chalk">
              {player.score.toLocaleString('id-ID')}
            </span>

            {rank === 1 ? (
              <TrophyIcon className="hidden h-4 w-4 shrink-0 text-warning sm:block" />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
