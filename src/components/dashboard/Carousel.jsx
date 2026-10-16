import Badge from '../ui/Badge.jsx'
import { cn } from '../../lib/cn.js'

/**
 * Penggeser mendatar (carousel) untuk deretan kartu.
 *
 * KENAPA LEBARNYA DIPAGARI BERLAPIS
 * ---------------------------------
 * Penggeser ini memakai `overflow-x-auto` pada wadahnya SENDIRI, supaya isi
 * yang panjang dapat digeser tanpa membuat SELURUH HALAMAN ikut melebar.
 *
 * Bila wadah gulir tidak dibatasi lebarnya, isinya akan melebarkan halaman dan
 * akibatnya layar ponsel bisa digeser ke samping — hal yang tidak diinginkan.
 * Karena itu:
 *   - setiap lapisan diberi `min-w-0` agar boleh menyusut lebih kecil dari isinya
 *   - deretan kartu memakai `w-max` supaya justru DIALAH yang melebar, bukan halaman
 *   - setiap kartu di dalamnya memakai lebar tetap dengan `shrink-0`
 *
 * Pola ini dipakai berulang, jadi dikumpulkan di satu komponen.
 */
export default function Carousel({
  title,
  count,
  action = null,
  children,
  className = '',
  itemClassName = 'w-[248px] shrink-0 sm:w-[280px]',
}) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-3', className)}>
      {title ? (
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-base font-bold tracking-tight text-chalk sm:text-lg">
            {title}
          </h3>

          {count !== undefined ? (
            <Badge tone="neutral" size="sm">
              {count}
            </Badge>
          ) : null}

          {action ? <div className="ml-auto">{action}</div> : null}
        </div>
      ) : null}

      <div className="dark-scroll min-w-0 overflow-x-auto pb-2">
        <div className="flex w-max snap-x snap-mandatory gap-4">
          {Array.isArray(children)
            ? children.map((child, index) => (
                <div key={index} className={cn('snap-start', itemClassName)}>
                  {child}
                </div>
              ))
            : (
                <div className={cn('snap-start', itemClassName)}>{children}</div>
              )}
        </div>
      </div>
    </section>
  )
}
