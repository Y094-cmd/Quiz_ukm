import { cn } from '../../lib/cn.js'
import { CheckIcon } from '../common/Icons.jsx'
import GameAvatar from '../character/GameAvatar.jsx'
import { lapisanAda, folderDari } from '../character/lapisanKarakter.js'

/**
 * Tampilan karakter peserta.
 *
 * STATUS ASET
 * -----------
 * 1. Karakter dengan ASET BERLAPIS 2D (lihat lapisanKarakter.js) ditampilkan
 *    sebagai sosok penuh beranimasi lewat GameAvatar.
 * 2. Model 3D belum tersedia; bila `character.modelUrl` diisi, cabang 3D di
 *    bawah akan aktif tanpa mengubah kode lain.
 * 3. Selain itu, lambang cadangan awal yang tetap BERGERAK (mengambang dan
 *    bercahaya) supaya tidak terasa kaku.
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

  /* Sosok berlapis: kotaknya diberi tinggi ekstra karena gambar tubuh penuh. */
  if (lapisanAda(character?.id)) {
    const tinggiLapisan = { xs: 'h-14', sm: 'h-[4.75rem]', md: 'h-32', lg: 'h-52' }[size]
    return (
      <div className={cn('flex flex-col items-center gap-2', className)}>
        <div
          className={cn(
            'relative grid place-items-center',
            tinggiLapisan,
            selected ? 'rounded-card ring-2 ring-accent-cyan/50' : ''
          )}
          aria-hidden="true"
        >
          <GameAvatar suasana="diam" muat="tinggi" folder={folderDari(character?.id) || undefined} />
          {selected ? (
            <span className="absolute -right-1.5 -top-1.5 z-10 grid h-6 w-6 place-items-center rounded-full bg-accent-cyan text-canvas">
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
