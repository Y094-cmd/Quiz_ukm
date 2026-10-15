import { cn } from '../../lib/cn.js'
import Spinner from './Spinner.jsx'

/**
 * Tombol utama CodeLabz Quiz (identitas Cyber-Arcade Dark).
 *
 * Varian:
 *   brand     gradien biru -> violet -> cyan, untuk aksi utama pemasaran
 *   primary   biru solid, untuk aksi utama di dalam aplikasi
 *   secondary panel abu, untuk aksi pendukung
 *   outline   transparan bergaris
 *   ghost     transparan tanpa garis
 *   danger    aksi merusak (hapus, keluar)
 *   success   aksi mengonfirmasi
 *
 * Catatan: komponen ini BERBEDA dari src/components/common/Button.jsx yang
 * masih memakai token legacy Kahoot. Button legacy dipertahankan agar halaman
 * lama tidak rusak, dan akan dipensiunkan setelah Phase 2.
 */

const VARIANTS = {
  brand:
    'bg-brand-sweep text-white shadow-glow-violet hover:brightness-110 active:brightness-95',
  primary:
    'bg-accent-blue text-white shadow-glow-blue hover:bg-[#2f74e0] active:bg-[#2a68cb]',
  secondary:
    'bg-surface-soft text-chalk border border-hairline hover:border-hairline-strong hover:bg-[#222c40]',
  outline:
    'bg-transparent text-chalk border border-hairline-strong hover:bg-white/5 hover:border-chalk-faint',
  ghost: 'bg-transparent text-chalk-mute hover:bg-white/5 hover:text-chalk',
  danger: 'bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25',
  success: 'bg-success/15 text-success border border-success/30 hover:bg-success/25',
}

const SIZES = {
  sm: 'h-9 gap-1.5 px-3.5 text-sm',
  md: 'h-11 gap-2 px-5 text-sm',
  lg: 'h-14 gap-2.5 px-7 text-base',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  full = false,
  loading = false,
  disabled = false,
  leadingIcon: LeadingIcon = null,
  trailingIcon: TrailingIcon = null,
  className = '',
  as = 'button',
  type = 'button',
  ...rest
}) {
  const Tag = as
  const isBlocked = disabled || loading

  return (
    <Tag
      type={Tag === 'button' ? type : undefined}
      disabled={Tag === 'button' ? isBlocked : undefined}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-panel font-extrabold tracking-tight',
        'transition-all duration-200 ease-smooth',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-blue',
        'disabled:cursor-not-allowed disabled:opacity-45',
        !isBlocked && 'hover:-translate-y-px active:translate-y-0',
        VARIANTS[variant],
        SIZES[size],
        full && 'w-full',
        className
      )}
      {...rest}
    >
      {loading ? (
        <Spinner size="sm" tone={variant === 'brand' || variant === 'primary' ? 'light' : 'brand'} />
      ) : LeadingIcon ? (
        <LeadingIcon className="h-4 w-4 shrink-0" />
      ) : null}

      <span className="truncate">{children}</span>

      {!loading && TrailingIcon ? <TrailingIcon className="h-4 w-4 shrink-0" /> : null}
    </Tag>
  )
}
