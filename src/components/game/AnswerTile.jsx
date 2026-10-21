import { cn } from '../../lib/cn.js'
import ShapeIcon from './ShapeIcon.jsx'

/**
 * Ubin jawaban dengan sistem kuadran.
 *
 * Dipakai di dua tempat:
 *   variant="display"  layar host — menampilkan teks jawaban, jumlah pemilih,
 *                      dan penanda benar/salah.
 *   variant="button"   layar peserta — tombol besar yang dapat ditekan.
 *
 * Empat slot pertama mengikuti kuadran klas Kahoot: merah (segitiga), biru
 * (wajik), kuning (lingkaran), hijau (persegi). Slot kelima dan keenam dipakai
 * ketika pengajar menambah jawaban lewat Studio — bentuknya pentagon ungu dan
 * hexagon magenta, mengikuti isi ShapeIcon, agar tetap mudah dibedakan.
 *
 * Warna teks disesuaikan per tone karena latar kuning, hijau, dan magenta
 * membutuhkan teks gelap agar tetap kontras.
 */
export const ANSWER_TONES = [
  { key: 'coral', shape: 'triangle', bg: 'bg-accent-coral', text: 'text-canvas', hex: '#FB7185' },
  { key: 'blue', shape: 'diamond', bg: 'bg-accent-blue', text: 'text-white', hex: '#3B82F6' },
  { key: 'warning', shape: 'circle', bg: 'bg-warning', text: 'text-canvas', hex: '#FBBF24' },
  { key: 'success', shape: 'square', bg: 'bg-success', text: 'text-canvas', hex: '#34D399' },
  { key: 'violet', shape: 'pentagon', bg: 'bg-accent-violet', text: 'text-white', hex: '#8B5CF6' },
  { key: 'plum', shape: 'hexagon', bg: 'bg-accent-plum', text: 'text-white', hex: '#C93CB0' },
]

function CorrectMark({ correct, className = '' }) {
  return (
    <span
      className={cn(
        'grid h-8 w-8 shrink-0 place-items-center rounded-full',
        correct ? 'bg-canvas/25 text-canvas' : 'bg-canvas/25 text-canvas',
        className
      )}
      aria-label={correct ? 'Jawaban benar' : 'Jawaban salah'}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {correct ? <path d="M4.5 12.5l5 5 10-11" /> : <path d="M6 6l12 12M18 6L6 18" />}
      </svg>
    </span>
  )
}

export default function AnswerTile({
  slot = 0,
  label = '',
  variant = 'display',
  state = 'idle',
  count = null,
  showCorrect = false,
  correct = false,
  onClick,
  disabled = false,
  className = '',
}) {
  const tone = ANSWER_TONES[slot] || ANSWER_TONES[0]
  const isButton = variant === 'button'

  /*
   * `animate-pop` / `animate-shake` dijalankan sekali saat keadaan berubah,
   * memberi umpan balik yang terasa sebelum peserta membaca teks.
   */
  const stateClass = {
    idle: '',
    selected: 'ring-4 ring-white/70 scale-[1.02]',
    correct: 'animate-pop ring-4 ring-success',
    wrong: 'animate-shake ring-4 ring-danger',
    dimmed: 'opacity-35 saturate-50',
  }[state]

  const revealedClass = showCorrect && correct ? 'animate-pop' : ''

  const Tag = isButton ? 'button' : 'div'

  return (
    <Tag
      type={isButton ? 'button' : undefined}
      onClick={isButton && !disabled ? onClick : undefined}
      disabled={isButton ? disabled : undefined}
      className={cn(
        'flex items-center gap-3 rounded-panel px-4 py-3 text-left transition-all duration-200 ease-smooth',
        tone.bg,
        tone.text,
        isButton && 'min-h-[76px] w-full font-extrabold active:scale-[0.98]',
        isButton && !disabled && 'hover:-translate-y-0.5',
        disabled && isButton && 'cursor-not-allowed opacity-60',
        stateClass,
        revealedClass,
        className
      )}
    >
      <ShapeIcon shape={tone.shape} size={isButton ? 26 : 20} color="currentColor" />

      <span
        className={cn(
          'min-w-0 flex-1 font-extrabold leading-snug',
          isButton ? 'text-lg' : 'text-base sm:text-lg'
        )}
      >
        {label}
      </span>

      {count !== null ? (
        <span className="shrink-0 font-mono text-sm font-bold opacity-80">{count}</span>
      ) : null}

      {showCorrect ? <CorrectMark correct={correct} /> : null}
    </Tag>
  )
}
