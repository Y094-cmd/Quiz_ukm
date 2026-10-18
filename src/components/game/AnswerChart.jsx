import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn.js'
import ShapeIcon from './ShapeIcon.jsx'
import { ANSWER_TONES } from './AnswerTile.jsx'

/**
 * Grafik sebaran jawaban untuk tema gelap.
 *
 * Setiap batang memakai warna kuadran jawaban, dengan penanda benar/salah
 * di ujung label sehingga hasil dapat dibaca tanpa tabel tambahan.
 *
 * TINGGI DALAM PIKSEL, BUKAN PERSEN: penempatan lama memakai `height: n%`
 * di dalam kolom — kolap di sebagian besar halaman karena tinggi kolom
 * "diukur dari isinya sendiri" (bulat), dan batang 0% kian memotong
 * ke 0. Kini lebar band diukur lewat ResizeObserver, batang dihitung
 * dalam piksel terhadap band, sehingga tampilan setia di semua pemanggil.
 *
 * BATANG TUMBUH DARI NOL: komponen dirender dengan tinggi 0, lalu pada
 * frame berikutnya tingginya diisi sesuai data — transisi CSS memicu
 * animasi naik. Jeda bergilir antar batang (100 ms) membuat tumbuhnya
 * berurutan, bukan serempak. Batang jawaban BENAR diberi cincin sorot.
 */
/* Porsi band yang dipakai batang tertinggi — sisanya untuk hitungan & label. */
const PROPORSI_MAKS = 0.55
const PORSI_MIN_ADA = 0.12
const PORSI_MIN_KOSONG = 0.08

export default function AnswerChart({ items = [], className = '' }) {
  const highest = Math.max(1, ...items.map((item) => item.count))
  /* false = batang masih 0; true = tumbuh ke tinggi target. */
  const [tumbuh, setTumbuh] = useState(false)
  const bandRef = useRef(null)
  /* Tinggi jatah batang, terukur nyata — penuh pasti, tanpa persen. */
  const [bandTinggi, setBandTinggi] = useState(0)

  useEffect(() => {
    /*
     * Dua frame sebelum tumbuh: satu frame untuk memastikan tinggi 0 sudah
     * ter-render, frame kedua agar peramban sempat menata gaya sebelum
     * transisi — tanpa itu sebagian peramban melompat langsung ke target.
     */
    let frame2 = 0
    const frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => setTumbuh(true))
    })
    return () => {
      cancelAnimationFrame(frame1)
      cancelAnimationFrame(frame2)
    }
  }, [])

  useEffect(() => {
    const band = bandRef.current
    if (!band) return undefined

    if (typeof ResizeObserver === 'undefined') {
      setBandTinggi(band.clientHeight)
      return undefined
    }

    const pengamat = new ResizeObserver((masuk) => {
      for (const entri of masuk) setBandTinggi(Math.round(entri.contentRect.height))
    })
    pengamat.observe(band)
    return () => pengamat.disconnect()
  }, [])

  const dasar = Math.max(140, bandTinggi)
  const tinggiBatang = (item) => {
    if (!tumbuh) return 0
    const dasarPorsi = item.count === 0 ? PORSI_MIN_KOSONG : PORSI_MIN_ADA
    const porsi = Math.max(dasarPorsi, Math.min(1, item.count / highest))
    return Math.round(dasar * porsi * PROPORSI_MAKS)
  }

  return (
    <div className={cn('flex h-full flex-col', className)}>
      <div
        ref={bandRef}
        className="flex min-h-[9rem] flex-1 items-end justify-center gap-3 sm:gap-6"
      >
        {items.map((item, index) => {
          const tone = ANSWER_TONES[index] || ANSWER_TONES[0]

          return (
            <div
              key={item.id ?? index}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
            >
              {/* Hitungan + tanda benar/salah ditempatkan serapi di atas batang.
                  Dulu tanda ini di ujung label — pada petak sempit kata panjang
                  (mis. "keyboard") meluber melewati kotaknya dan lencana tampak
                  menimpa teks. */}
              <div className="mb-1.5 flex items-center justify-center gap-1.5">
                <span className="font-display text-2xl font-bold leading-none text-chalk sm:text-3xl">
                  {item.count}
                </span>
                <span
                  className={cn(
                    'grid h-5 w-5 shrink-0 place-items-center rounded-full',
                    item.correct ? 'bg-success text-canvas' : 'bg-danger text-canvas'
                  )}
                  aria-label={item.correct ? 'Jawaban benar' : 'Jawaban salah'}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {item.correct ? <path d="M4.5 12.5l5 5 10-11" /> : <path d="M6 6l12 12M18 6L6 18" />}
                  </svg>
                </span>
              </div>

              <div
                className={cn(
                  'w-full max-w-[150px] rounded-t-panel transition-[height] duration-700 ease-smooth',
                  item.correct && 'ring-2 ring-success shadow-lift',
                  item.count === 0 && tumbuh && 'opacity-35'
                )}
                style={{
                  height: tinggiBatang(item) + 'px',
                  backgroundColor: tone.hex,
                  transitionDelay: tumbuh ? index * 100 + 'ms' : '0ms',
                }}
              />

              {/* Label murni ikon kuadran + teks: kini k sama panjang pun kata
                  dapat membungkuk ke dua baris tanpa pernah ditabrak lencana. */}
              <div className="mt-2.5 flex w-full max-w-[220px] items-center justify-center gap-1.5">
                <ShapeIcon shape={tone.shape} size={16} color={tone.hex} className="shrink-0" />
                <span className="min-w-0 text-center text-xs font-bold leading-snug text-chalk-soft sm:text-sm">
                  {item.label}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}