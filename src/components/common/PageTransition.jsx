import { useEffect, useState } from 'react'

import { cn } from '../../lib/cn.js'

/**
 * Transisi masuk antar-halaman.
 *
 * Saat `routeKey` berubah, konten baru muncul dengan animasi halus alih-alih
 * berkedip. Animasi keluar sengaja tidak dipakai karena halaman lama sudah
 * dilepas React begitu route berubah — memaksakan animasi keluar hanya akan
 * menampilkan konten baru dua kali.
 *
 * Bila pengguna mengaktifkan "kurangi gerakan", transisi dinonaktifkan
 * (lihat aturan prefers-reduced-motion di index.css).
 */
export default function PageTransition({ routeKey, children, className = '' }) {
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    setEntered(false)
    const frame = requestAnimationFrame(() => setEntered(true))
    return () => cancelAnimationFrame(frame)
  }, [routeKey])

  return (
    <div
      className={cn(
        'transition-all duration-300 ease-smooth motion-reduce:transition-none',
        entered ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
        className
      )}
    >
      {children}
    </div>
  )
}
