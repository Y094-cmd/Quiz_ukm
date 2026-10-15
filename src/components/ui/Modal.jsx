import { useEffect, useRef } from 'react'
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

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    // Pindahkan fokus ke dialog agar pembaca layar dan keyboard mengikuti.
    const focusTimer = window.setTimeout(() => panelRef.current?.focus(), 30)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
    }
  }, [open, onClose])

  if (!open) return null

  return (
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
          'relative z-10 w-full rounded-t-card border border-hairline bg-surface shadow-lift',
          'animate-slide-up sm:rounded-card',
          SIZES[size],
          className
        )}
      >
        {title || onClose ? (
          <header className="flex items-start gap-4 border-b border-hairline px-5 py-4 sm:px-6">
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

        <div className="dark-scroll max-h-[70vh] overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

        {footer ? (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-hairline px-5 py-4 sm:px-6">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  )
}
