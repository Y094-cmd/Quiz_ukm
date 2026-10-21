import { useLayoutEffect, useRef } from 'react'

/**
 * Animasi FLIP untuk daftar yang urutannya berubah.
 *
 * Cara kerja: sebelum React mengecat perubahan, posisi vertikal setiap baris
 * diukur. Bila baris berpindah, baris digambar dulu di posisi LAMA lalu
 * meluncur ke posisi baru. Inilah yang membuat peringkat terasa "digeser"
 * peserta lain, bukan berkedip ke urutan baru.
 *
 * Syarat pemakaian:
 *   - pasang ref dari hook ini pada elemen induk daftar,
 *   - beri setiap baris atribut `data-flip-key` yang stabil (id peserta),
 *   - beri `orderKey` yang berubah ketika urutan atau skor berubah.
 *
 * `offsetTop` dipakai, bukan getBoundingClientRect, karena nilainya tidak
 * terpengaruh animasi yang sedang berjalan maupun posisi gulir layar.
 */
const DURASI_DASAR = 620
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

function kurangiGerak() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

export default function useFlipReorder(orderKey, aktif = true) {
  const wadahRef = useRef(null)
  const posisiRef = useRef(new Map())
  const animasiRef = useRef(new Map())
  const pertamaRef = useRef(true)

  useLayoutEffect(() => {
    /* Daftar tidak tampil: ukuran lama tidak berlaku lagi saat muncul kembali. */
    if (!aktif) {
      animasiRef.current.forEach((anim) => anim.cancel())
      animasiRef.current.clear()
      posisiRef.current = new Map()
      pertamaRef.current = true
      return
    }

    const wadah = wadahRef.current
    if (!wadah) return

    const baris = Array.from(wadah.querySelectorAll('[data-flip-key]'))

    /* Hentikan animasi sebelumnya agar posisi akhir tidak tertimpa. */
    animasiRef.current.forEach((anim) => anim.cancel())
    animasiRef.current.clear()

    const posisiBaru = new Map()
    baris.forEach((el) => {
      posisiBaru.set(el.dataset.flipKey, el.offsetTop)
    })

    if (!pertamaRef.current && !kurangiGerak()) {
      baris.forEach((el) => {
        const kunci = el.dataset.flipKey
        const lama = posisiRef.current.get(kunci)

        /* Peserta baru: muncul dari bawah, bukan meluncur dari posisi hantu. */
        if (lama == null) {
          const anim = el.animate(
            [
              { opacity: 0, transform: 'translate3d(0, 14px, 0) scale(0.98)' },
              { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
            ],
            { duration: 420, easing: EASING }
          )
          animasiRef.current.set(kunci, anim)
          return
        }

        const geser = lama - posisiBaru.get(kunci)
        if (Math.abs(geser) < 2) return

        /*
         * Gerakan jauh diberi sedikit waktu tambahan supaya mata sempat
         * mengikuti, tetapi tetap di bawah 760 ms — normal, bukan slow motion.
         */
        const durasi = Math.min(DURASI_DASAR + Math.abs(geser) * 0.35, 760)

        el.style.zIndex = '2'

        const anim = el.animate(
          [
            {
              transform: `translate3d(0, ${geser}px, 0)`,
              backgroundColor: 'rgba(34, 211, 238, 0)',
              boxShadow: '0 0 0 0 rgba(34, 211, 238, 0)',
              offset: 0,
            },
            {
              backgroundColor: 'rgba(34, 211, 238, 0.12)',
              boxShadow:
                '0 0 0 1px rgba(34, 211, 238, 0.45), 0 12px 38px rgba(34, 211, 238, 0.18)',
              offset: 0.45,
            },
            {
              transform: 'translate3d(0, 0, 0)',
              backgroundColor: 'rgba(34, 211, 238, 0)',
              boxShadow: '0 0 0 0 rgba(34, 211, 238, 0)',
              offset: 1,
            },
          ],
          { duration: durasi, easing: EASING }
        )

        const bersihkan = () => {
          el.style.zIndex = ''
        }
        anim.onfinish = bersihkan
        anim.oncancel = bersihkan

        animasiRef.current.set(kunci, anim)
      })
    }

    posisiRef.current = posisiBaru
    pertamaRef.current = false
  }, [orderKey, aktif])

  useLayoutEffect(() => {
    return () => {
      animasiRef.current.forEach((anim) => anim.cancel())
      animasiRef.current.clear()
    }
  }, [])

  return wadahRef
}
