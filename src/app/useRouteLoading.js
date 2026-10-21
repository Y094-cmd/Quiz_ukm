import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * Menampilkan gerbang loading singkat setiap kali halaman berganti.
 *
 * Tanpa durasi minimum, loader hanya berkedip satu frame ketika halaman
 * tujuan sudah tersedia — terlihat seperti kedipan, bukan animasi. Karena itu
 * overlay ditahan sebentar (MIN_VISIBLE_MS) sebelum memudar.
 *
 * Gulir dikembalikan ke atas saat rute berubah supaya halaman baru tidak
 * dibuka di tengah konten. Pengaturan dilakukan di useLayoutEffect agar
 * overlay sudah menutupi layar sebelum pengguna melihat lompatannya.
 */
const MIN_VISIBLE_MS = 650
const FADE_OUT_MS = 220

export default function useRouteLoading(routeKey, label = 'Menyiapkan halaman') {
  const previousKey = useRef(routeKey)
  const [overlay, setOverlay] = useState({ open: false, fading: false, label })

  useLayoutEffect(() => {
    if (previousKey.current === routeKey) return

    previousKey.current = routeKey

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    setOverlay({ open: true, fading: false, label })

    const holdTimer = setTimeout(() => {
      setOverlay((current) => (current.open ? { ...current, fading: true } : current))
    }, MIN_VISIBLE_MS)

    return () => clearTimeout(holdTimer)
  }, [routeKey, label])

  useEffect(() => {
    if (!overlay.fading) return undefined

    const fadeTimer = setTimeout(() => {
      setOverlay((current) => ({ ...current, open: false, fading: false }))
    }, FADE_OUT_MS)

    return () => clearTimeout(fadeTimer)
  }, [overlay.fading])

  return overlay
}
