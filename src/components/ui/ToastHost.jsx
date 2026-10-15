import { useEffect, useState } from 'react'

import { cn } from '../../lib/cn.js'
import { dismiss, subscribe } from './toast.js'
import { CheckCircleIcon, CloseIcon } from '../common/Icons.jsx'

/**
 * Wadah notifikasi. Dipasang sekali di AppRouter.
 *
 * Memakai aria-live agar pembaca layar mengumumkan notifikasi baru tanpa
 * mengganggu fokus pengguna.
 */
const TONES = {
  success: 'border-success/35 bg-success/12 text-success',
  danger: 'border-danger/35 bg-danger/12 text-danger',
  warning: 'border-warning/35 bg-warning/12 text-warning',
  info: 'border-accent-blue/35 bg-accent-blue/12 text-accent-blue',
}

function InfoGlyph({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6h.01" />
    </svg>
  )
}

export default function ToastHost() {
  const [items, setItems] = useState([])

  useEffect(() => subscribe(setItems), [])

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-toast flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
    >
      {items.map((item) => {
        const Glyph = item.tone === 'success' ? CheckCircleIcon : InfoGlyph

        return (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-card border px-4 py-3',
              'bg-surface shadow-lift backdrop-blur animate-slide-up',
              TONES[item.tone] || TONES.info
            )}
          >
            <Glyph className="mt-0.5 h-5 w-5 shrink-0" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-chalk">{item.title}</p>
              {item.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-chalk-mute">{item.description}</p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Tutup notifikasi"
              className="shrink-0 rounded-panel p-1 text-chalk-faint transition-colors hover:bg-white/5 hover:text-chalk"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
