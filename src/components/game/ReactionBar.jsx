import { useRef, useState } from 'react'

import { cn } from '../../lib/cn.js'
import { CloseIcon, SmileIcon } from '../common/Icons.jsx'
import { EMOJI_REAKSI } from '../../lib/useReaksi.js'

/**
 * Tombol reaksi mengambang untuk peserta.
 *
 * Dikirim lewat Broadcast kanal sesi (lihat useGameChannel) — tanpa tabel
 * baru dan tanpa menulis apa pun ke database. Dibatasi satu kiriman per
 * 450 ms agar ramai kelas tidak membanjiri kanal.
 */
const JEDA_KIRIM = 450

export default function ReactionBar({ onKirim, className = '' }) {
  const [buka, setBuka] = useState(false)
  const terakhirRef = useRef(0)

  const kirim = (emoji) => {
    const sekarang = performance.now()
    if (sekarang - terakhirRef.current < JEDA_KIRIM) return
    terakhirRef.current = sekarang
    onKirim?.(emoji)
  }

  return (
    <div className={cn('fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2', className)}>
      {buka ? (
        <div
          role="group"
          aria-label="Pilih reaksi"
          className="animate-rise flex gap-1 rounded-pill border border-hairline bg-elevated/95 p-1.5 shadow-lift backdrop-blur-md"
        >
          {EMOJI_REAKSI.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => kirim(emoji)}
              aria-label={`Kirim reaksi ${emoji}`}
              className="grid h-10 w-10 place-items-center rounded-full text-xl transition-transform duration-150 hover:scale-110 active:scale-95"
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setBuka((nilai) => !nilai)}
        aria-expanded={buka}
        aria-label={buka ? 'Tutup reaksi' : 'Kirim reaksi'}
        className="grid h-11 w-11 place-items-center rounded-full border border-accent-cyan/40 bg-elevated text-accent-cyan shadow-glow-cyan transition-transform duration-150 active:scale-95"
      >
        {buka ? <CloseIcon className="h-5 w-5" /> : <SmileIcon className="h-5 w-5" />}
      </button>
    </div>
  )
}
