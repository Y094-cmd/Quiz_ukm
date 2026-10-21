import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '../../lib/cn.js'
import { CloseIcon } from '../common/Icons.jsx'
import IconButton from './IconButton.jsx'

/**
 * Kerangka modal.
 *
 * - Menutup dengan tombol Escape atau klik latar.
 * - Mengunci scroll halaman selama terbuka.
 * - Fokus dipindahkan ke dalam dialog saat dibuka.
 */
const SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  footer = null,
  closeOnBackdrop = true,
  children,
  className = '',
}) {
  const panelRef = useRef(null)

  /*
   * onClose biasanya ditulis inline di induk (`() => setX(false)`) sehingga
   * identitasnya berubah pada SETIAP render ulang induk — termasuk saat orang
   * sedang mengetik di dalam modal. Bila efek bergantung padanya, efek tidak
   * hanya memasang ulang pendengar tombol Escape, tetapi juga menyusun ulang
   * penjadwalan fokus di bawah: 30 ms kemudian fokus dipindah ke panel dan
   * ruas yang sedang diketik kehilangan fokus (gejala "ketikan hanya masuk
   * satu huruf lalu terlepas"). Karena itu identitas terbaru disimpan lewat
   * ref, dan efek ini hanya bergantung pada `open`.
   */
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onCloseRef.current?.()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    // Pindahkan fokus ke dialog agar pembaca layar dan keyboard mengikuti.
    // Hanya bila tidak ada elemen lain yang memegang fokus — bila orang sempat
    // mengetik dalam sekejap setelah dialog terbuka, ketikannya jangan diganggu.
    const focusTimer = window.setTimeout(() => {
      const pemegang = document.activeElement
      if (!pemegang || pemegang === document.body || pemegang === panelRef.current) {
        panelRef.current?.focus()
      }
    }, 30)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
    }
  }, [open])

  if (!open) return null

  /*
   * Portal ke <body> supaya `position: fixed` tidak terkurung oleh elemen
   * ber-transform di atasnya (PageTransition memakai translate). Tanpa ini,
   * modal dapat muncul di luar layar pada halaman panjang di ponsel.
   */
  return createPortal(
    <div className="fixed inset-0 z-modal flex items-end justify-center sm:items-center">
      {/* Latar gelap */}
      <button
        type="button"
        aria-label="Tutup dialog"
        tabIndex={-1}
        onClick={closeOnBackdrop ? onClose : undefined}
        className="absolute inset-0 cursor-default bg-canvas/80 backdrop-blur-sm animate-fade-in"
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-card border border-hairline',
          'bg-surface shadow-lift animate-slide-up sm:max-h-[88dvh] sm:rounded-card',
          SIZES[size],
          className
        )}
      >
        {title || onClose ? (
          <header className="flex shrink-0 items-start gap-3 border-b border-hairline px-4 py-4 sm:gap-4 sm:px-6">
            <div className="min-w-0 flex-1">
              {title ? (
                <h2 className="font-display text-lg font-bold tracking-tight text-chalk">{title}</h2>
              ) : null}
              {description ? (
                <p className="mt-1 text-sm text-chalk-mute">{description}</p>
              ) : null}
            </div>

            {onClose ? (
              <IconButton icon={CloseIcon} label="Tutup" onClick={onClose} size="sm" />
            ) : null}
          </header>
        ) : null}

        <div className="dark-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </div>

        {footer ? (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-hairline px-4 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body
  )
}
