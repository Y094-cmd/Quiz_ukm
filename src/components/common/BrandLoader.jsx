import { useEffect, useState } from 'react'

import { cn } from '../../lib/cn.js'

/**
 * Animasi pemuatan bermerek "CodeLabz".
 *
 * Cara kerjanya sesuai permintaan: huruf menyala satu per satu dari C sampai Z.
 * Setelah semuanya menyala, semua ditahan menyala sejenak, lalu diulang dari
 * awal. Pengulangan inilah yang memberi tahu pengguna bahwa aplikasi masih
 * menunggu koneksi, bukan sedang macet.
 *
 * Dipakai saat menghubungkan peserta ke sesi host dan saat menunggu data.
 */
const LETTERS = ['C', 'o', 'd', 'e', 'L', 'a', 'b', 'z']

const STEP_MS = 190 // jeda antar huruf
const HOLD_MS = 850 // berapa lama semua huruf ditahan menyala

export default function BrandLoader({
  label = 'Menghubungkan ke sesi',
  size = 'md',
  className = '',
}) {
  const [lit, setLit] = useState(0)

  useEffect(() => {
    const complete = lit >= LETTERS.length
    const timer = setTimeout(() => setLit(complete ? 0 : lit + 1), complete ? HOLD_MS : STEP_MS)
    return () => clearTimeout(timer)
  }, [lit])

  const sizes = {
    sm: 'text-2xl sm:text-3xl',
    md: 'text-4xl sm:text-5xl',
    lg: 'text-5xl sm:text-7xl',
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex flex-col items-center gap-5', className)}
    >
      <div className={cn('flex items-baseline', sizes[size])} aria-hidden="true">
        {LETTERS.map((letter, index) => {
          const isLit = index < lit

          return (
            <span
              key={index}
              className={cn(
                'font-display font-bold tracking-tight transition-all duration-200 ease-smooth',
                isLit ? 'text-chalk' : 'text-chalk-faint/25'
              )}
              style={
                isLit
                  ? {
                      textShadow:
                        '0 0 26px rgba(59,130,246,0.85), 0 0 58px rgba(139,92,246,0.45)',
                    }
                  : undefined
              }
            >
              {letter}
            </span>
          )
        })}
      </div>

      {label ? (
        <p className="flex items-center gap-2 text-sm font-semibold text-chalk-mute">
          <span className="h-1.5 w-1.5 animate-pulse-glow rounded-full bg-accent-cyan" />
          {label}
        </p>
      ) : null}

      <span className="sr-only">CodeLabz sedang memuat</span>
    </div>
  )
}
