import ShapeIcon from '../../../components/game/ShapeIcon.jsx'
import { readableTextOn } from '../../../lib/color.js'
import { workplaces } from '../stepsData.js'

/**
 * Langkah 3: pilihan tempat pemakaian.
 * Lima kartu: empat warna kuadran ditambah ungu untuk "Lainnya".
 */
export default function StepWorkplace({ data, onSelect }) {
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1.5">
        <h1 className="font-display text-xl font-bold leading-snug tracking-tight text-chalk">
          Di mana Anda akan memakai CodeLabz Quiz?
        </h1>
        <p className="text-sm text-chalk-mute">Kalau belum yakin, bisa diubah nanti.</p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        {workplaces.map((item) => {
          const isActive = data.workplace === item.id
          const ink = readableTextOn(item.color)

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-pressed={isActive}
              style={{ backgroundColor: item.color, color: ink }}
              className={
                'flex min-h-[104px] flex-col rounded-card p-4 text-left transition-all duration-200 ease-smooth ' +
                'hover:-translate-y-0.5 hover:brightness-110 ' +
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-blue ' +
                (isActive ? 'ring-2 ring-accent-cyan ring-offset-2 ring-offset-canvas' : '')
              }
            >
              <ShapeIcon
                shape={item.shape}
                size={14}
                color="currentColor"
                className={item.flip ? 'rotate-180' : ''}
              />
              <span className="mt-auto text-base font-extrabold leading-tight">{item.label}</span>
            </button>
          )
        })}
      </div>

      <p className="text-sm font-semibold text-chalk-mute">
        Sudah punya akun?{' '}
        <button
          type="button"
          onClick={() => {
            window.location.hash = '/dashboard'
          }}
          className="font-extrabold text-accent-blue underline underline-offset-2 hover:text-accent-cyan"
        >
          Masuk
        </button>
      </p>
    </div>
  )
}
