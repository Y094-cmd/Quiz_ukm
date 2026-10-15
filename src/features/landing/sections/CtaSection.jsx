import Button from '../../../components/ui/Button.jsx'
import { PlayIcon, RocketIcon } from '../../../components/common/Icons.jsx'

/**
 * Ajakan bertindak penutup sebelum footer.
 */
export default function CtaSection() {
  return (
    <section className="border-t border-hairline">
      <div className="mx-auto max-w-6xl px-gutter py-16 lg:px-gutter-lg lg:py-20">
        <div className="relative overflow-hidden rounded-4xl border border-hairline bg-surface px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute inset-0 cyber-grid opacity-70" />
          <div className="pointer-events-none absolute inset-x-0 -top-24 h-64 bg-glow-blue" />

          <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-chalk sm:text-4xl">
              Siap membuat sesi berikutnya lebih hidup?
            </h2>
            <p className="text-base leading-relaxed text-chalk-mute">
              Mulai dari kuis kosong, atau telusuri perpustakaan template yang sudah siap dipakai.
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="brand"
                size="lg"
                leadingIcon={RocketIcon}
                onClick={() => {
                  window.location.hash = '/studio'
                }}
              >
                Mulai buat kuis
              </Button>
              <Button
                variant="outline"
                size="lg"
                leadingIcon={PlayIcon}
                onClick={() => {
                  window.location.hash = '/library'
                }}
              >
                Telusuri perpustakaan
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
