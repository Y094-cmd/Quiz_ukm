import { useEffect, useRef, useState } from 'react'

import { cn } from '../../lib/cn.js'
import useFlipReorder from '../../lib/useFlipReorder.js'
import { TrophyIcon } from '../common/Icons.jsx'
import AnimatedScore from './AnimatedScore.jsx'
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
 *
 * ANIMASI PERGESERAN
 * ------------------
 * `reveal="stage"` (bawaan) menampilkan snapshot lama selama ±0,7 detik lebih
 * dulu, BARU bergeser ke urutan baru. Jeda itu memberi mata kesempatan melihat
 * "sebelum", sehingga pergeseran terasa nyata — inilah yang dipakai Host View,
 * yang menerima data baru sebelum daftar sempat tampil.
 *
 * `reveal="immediate"` langsung memakai `players`. Dipakai Player View, yang
 * sudah menampilkan papan lama dari ronde sebelumnya sebelum data baru tiba.
 */
const RANK_TONES = {
  1: 'border-warning/45 bg-warning/10 text-warning',
  2: 'border-chalk-mute/40 bg-white/6 text-chalk-soft',
  3: 'border-accent-coral/40 bg-accent-coral/10 text-accent-coral',
}

/** Jeda melihat urutan lama sebelum skor baru masuk. */
const JEDA_REVEAL = 680

function samaPapan(a, b) {
  if (a.length !== b.length) return false
  return a.every((row, index) => row.id === b[index]?.id && row.score === b[index]?.score)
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
  startRank = 1,
  highlightId = null,
  showDelta = true,
  maxRows = null,
  reveal = 'stage',
  className = '',
}) {
  const nomorAwal = Math.max(1, Number(startRank) || 1)
  const adaSnapshot = prev.length > 0
  const perluReveal =
    reveal === 'stage' && adaSnapshot && players.length > 0 && !samaPapan(players, prev)

  const playersRef = useRef(players)
  playersRef.current = players

  const [tampil, setTampil] = useState(perluReveal ? prev : players)
  const [deltaSiap, setDeltaSiap] = useState(!perluReveal)

  useEffect(() => {
    if (!perluReveal) return undefined

    const timer = window.setTimeout(() => {
      setTampil(playersRef.current)
      setDeltaSiap(true)
    }, JEDA_REVEAL)

    return () => window.clearTimeout(timer)
  }, [perluReveal])

  /* Perubahan data setelah reveal (mis. jawaban telat) langsung dianimasikan. */
  useEffect(() => {
    if (!perluReveal || deltaSiap) setTampil(players)
  }, [players, perluReveal, deltaSiap])

  const rows = maxRows ? tampil.slice(0, maxRows) : tampil
  const orderKey = rows.map((player) => `${player.id}:${player.score}`).join('|')
  const wadahRef = useFlipReorder(orderKey)

  const peringkatLama = new Map(prev.map((player, index) => [player.id, nomorAwal + index]))
  const tampilDelta = showDelta && adaSnapshot && deltaSiap

  return (
    <ol ref={wadahRef} className={cn('animate-fade-in relative flex flex-col gap-2', className)}>
      {rows.map((player, index) => {
        const rank = nomorAwal + index
        const isTop = rank <= 3
        const isHighlighted = highlightId && player.id === highlightId
        const sebelumnya = peringkatLama.get(player.id)

        return (
          <li
            key={player.id || player.name}
            data-flip-key={player.id || player.name}
            className={cn(
              'relative flex items-center gap-2 rounded-panel border px-2.5 py-2.5 transition-colors sm:gap-3 sm:px-3',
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

            {tampilDelta && player.streak > 0 ? (
              <span className="hidden shrink-0 rounded-pill bg-warning/12 px-2 py-0.5 font-mono text-[11px] font-bold text-warning sm:inline-flex">
                {player.streak}x runtun
              </span>
            ) : null}

            {tampilDelta ? <Pergerakan sekarang={rank} sebelumnya={sebelumnya} /> : null}

            <span className="shrink-0 font-mono text-sm font-bold text-chalk">
              <AnimatedScore value={player.score} />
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
