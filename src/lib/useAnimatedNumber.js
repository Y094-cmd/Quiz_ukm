import { useEffect, useRef, useState } from 'react'

/**
 * Angka yang berjalan menuju nilai barunya (mis. skor pada papan peringkat).
 *
 * Nilai awal langsung tampil apa adanya — animasi hanya terjadi saat nilai
 * BERUBAH, sehingga angka tidak berhitung dari nol setiap kali halaman dibuka.
 */
const DURASI = 720

function kurangiGerak() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

export default function useAnimatedNumber(value, duration = DURASI) {
  const [tampil, setTampil] = useState(value)
  const tampilRef = useRef(value)
  const frameRef = useRef(0)

  useEffect(() => {
    const awal = tampilRef.current
    if (awal === value) return undefined

    if (kurangiGerak()) {
      tampilRef.current = value
      setTampil(value)
      return undefined
    }

    const mulai = performance.now()

    const langkah = (sekarang) => {
      const t = Math.min(1, (sekarang - mulai) / duration)
      const halus = 1 - Math.pow(1 - t, 3)
      const angka = Math.round(awal + (value - awal) * halus)

      if (angka !== tampilRef.current) {
        tampilRef.current = angka
        setTampil(angka)
      }

      if (t < 1) frameRef.current = requestAnimationFrame(langkah)
      else {
        tampilRef.current = value
        setTampil(value)
      }
    }

    frameRef.current = requestAnimationFrame(langkah)
    return () => cancelAnimationFrame(frameRef.current)
  }, [value, duration])

  return tampil
}
