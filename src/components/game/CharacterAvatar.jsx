import { cn } from '../../lib/cn.js'
import { CheckIcon } from '../common/Icons.jsx'

/**
 * Tampilan karakter peserta.
 *
 * STATUS ASET
 * -----------
 * Model 3D belum tersedia. Saat `character.modelUrl` masih kosong, komponen ini
 * menampilkan lambang cadangan yang tetap BERGERAK (mengambang dan bercahaya)
 * supaya tidak terasa kaku.
 *
 * Begitu berkas .glb disiapkan, cukup isi kolom modelUrl pada
 * src/data/mock/charactersMock.js — cabang 3D di bawah akan langsung aktif
 * tanpa mengubah kode lain.
 */
export default function CharacterAvatar({
  character,
  size = 'md',
  showName = false,
  selected = false,
  className = '',
}) {
  const sizes = {
    xs: 'h-11 w-11 text-sm',
    sm: 'h-14 w-14 text-base',
    md: 'h-24 w-24 text-2xl',
    lg: 'h-40 w-40 text-4xl',
  }

  const initial = character?.name?.slice(0, 2).toUpperCase() || '??'
  const color = character?.color || '#3B82F6'

  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      <div
        className={cn(
          'relative grid shrink-0 place-items-center rounded-card border font-display font-bold',
          'animate-float motion-reduce:animate-none',
          sizes[size],
          selected ? 'border-accent-cyan ring-2 ring-accent-cyan/50' : 'border-hairline'
        )}
        style={{
          background: `radial-gradient(circle at 50% 30%, ${color}55 0%, ${color}18 55%, transparent 78%)`,
          boxShadow: `0 0 34px -8px ${color}80`,
          color,
        }}
        aria-hidden="true"
      >
        {initial}

        {selected ? (
          <span className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-accent-cyan text-canvas">
            <CheckIcon className="h-3.5 w-3.5" />
          </span>
        ) : null}
      </div>

      {showName ? (
        <span className="text-xs font-bold text-chalk-mute">{character?.name}</span>
      ) : null}
    </div>
  )
}
