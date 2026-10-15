import { useEffect, useRef } from 'react'
import { cn } from '../../lib/cn.js'

/**
 * Input Game PIN enam angka.
 *
 * Detail perilaku:
 *   - hanya menerima angka,
 *   - otomatis pindah fokus ke kotak berikutnya,
 *   - Backspace pada kotak kosong memundurkan fokus,
 *   - menempel (paste) enam angka langsung mengisi seluruh kotak,
 *   - memanggil onComplete saat keenam kotak terisi.
 */
export default function PinInput({
  value = '',
  onChange,
  onComplete,
  length = 6,
  disabled = false,
  autoFocus = false,
  className = '',
}) {
  const inputsRef = useRef([])

  const digits = value.padEnd(length, ' ').slice(0, length).split('')

  useEffect(() => {
    if (autoFocus) inputsRef.current[0]?.focus()
  }, [autoFocus])

  const commit = (next) => {
    const clean = next.replace(/\D/g, '').slice(0, length)
    onChange?.(clean)
    if (clean.length === length) onComplete?.(clean)
    return clean
  }

  const handleChange = (index, raw) => {
    const typed = raw.replace(/\D/g, '')
    if (!typed) {
      const chars = value.split('')
      chars[index] = ''
      commit(chars.join(''))
      return
    }

    const chars = value.padEnd(length, ' ').split('')
    // Jika pengguna menempel beberapa angka sekaligus.
    typed.split('').forEach((char, offset) => {
      if (index + offset < length) chars[index + offset] = char
    })
    commit(chars.join('').replace(/\s/g, ''))

    const nextIndex = Math.min(index + typed.length, length - 1)
    inputsRef.current[nextIndex]?.focus()
  }

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !digits[index].trim() && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
    if (event.key === 'ArrowLeft' && index > 0) inputsRef.current[index - 1]?.focus()
    if (event.key === 'ArrowRight' && index < length - 1) inputsRef.current[index + 1]?.focus()
  }

  return (
    <div className={cn('flex w-full items-center justify-center gap-1.5 sm:gap-3', className)}>
      {Array.from({ length }).map((_, index) => (
        <input
          key={index}
          ref={(node) => {
            inputsRef.current[index] = node
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={length}
          disabled={disabled}
          aria-label={`Angka PIN ke-${index + 1}`}
          value={digits[index].trim()}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onFocus={(event) => event.target.select()}
          className={cn(
            // Lebar lentur: kotak menyusut sendiri di ponsel sempit, sehingga
            // enam kotak tidak pernah memaksa halaman melebar.
            'h-12 min-w-0 max-w-11 flex-1 rounded-panel border bg-surface-soft text-center font-mono text-xl font-bold',
            'text-chalk caret-accent-cyan transition-colors duration-200 sm:h-16 sm:max-w-14 sm:text-3xl',
            'focus:outline-none focus:ring-2 focus:ring-accent-cyan/50 focus:border-accent-cyan',
            'disabled:cursor-not-allowed disabled:opacity-50',
            digits[index].trim() ? 'border-accent-cyan/50' : 'border-hairline'
          )}
        />
      ))}
    </div>
  )
}
