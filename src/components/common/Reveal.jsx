import { cn } from '../../lib/cn.js'

/**
 * Membungkus konten agar muncul saat masuk ke area pandang.
 *
 * Memakai IntersectionObserver, bukan posisi gulir yang dihitung terus-menerus,
 * sehingga tidak membebani utas utama. Animasi dinonaktifkan otomatis bila
 * pengguna mengaktifkan "kurangi gerakan" di sistemnya (lihat index.css).
 */
import { useEffect, useRef, useState } from 'react'

export default function Reveal({
  children,
  delay = 0,
  direction = 'up',
  className = '',
  as = 'div',
  once = true,
}) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined

    // Bila IntersectionObserver tidak tersedia, tampilkan langsung.
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true)
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setShown(true)
            if (once) observer.unobserve(entry.target)
          } else if (!once) {
            setShown(false)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [once])

  const Tag = as

  const hidden = {
    up: 'translate-y-6',
    down: '-translate-y-6',
    left: 'translate-x-8',
    right: '-translate-x-8',
    none: '',
  }[direction]

  return (
    <Tag
      ref={ref}
      style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }}
      className={cn(
        'transition-all duration-700 ease-smooth motion-reduce:transition-none',
        shown ? 'translate-x-0 translate-y-0 opacity-100' : cn('opacity-0', hidden),
        className
      )}
    >
      {children}
    </Tag>
  )
}
