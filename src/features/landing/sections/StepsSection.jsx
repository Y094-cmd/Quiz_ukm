import Badge from '../../../components/ui/Badge.jsx'
import Card from '../../../components/ui/Card.jsx'
import Reveal from '../../../components/common/Reveal.jsx'
import { SparklesIcon, ScreenIcon, TrophyIcon } from '../../../components/common/Icons.jsx'

/**
 * Alur pemakaian dalam tiga langkah.
 */
const STEPS = [
  {
    number: '01',
    icon: SparklesIcon,
    title: 'Susun pertanyaan',
    text: 'Tambahkan soal, tentukan jawaban benar, lalu atur durasi dan poin di Studio Kuis.',
  },
  {
    number: '02',
    icon: ScreenIcon,
    title: 'Bagikan Game PIN',
    text: 'Layar host menampilkan PIN enam angka. Peserta memasukkannya dari ponsel masing-masing.',
  },
  {
    number: '03',
    icon: TrophyIcon,
    title: 'Mainkan dan lihat hasil',
    text: 'Jawaban masuk secara langsung, skor dihitung otomatis, dan sesi ditutup dengan podium.',
  },
]

export default function StepsSection() {
  return (
    <section id="cara-kerja" className="scroll-mt-24 border-t border-hairline bg-elevated/40">
      <div className="mx-auto max-w-6xl px-gutter py-16 lg:px-gutter-lg lg:py-20">
        <header className="mb-10 flex max-w-2xl flex-col gap-3">
          <Badge tone="cyan">Cara kerja</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight text-chalk sm:text-4xl">
            Dari ide menjadi permainan dalam tiga langkah
          </h2>
        </header>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon
            return (
              <Reveal key={step.number} delay={index * 110}>
                <Card padding="lg" className="relative h-full overflow-hidden">
                <span
                  className="pointer-events-none absolute -right-3 -top-4 font-display text-7xl font-bold text-white/5"
                  aria-hidden="true"
                >
                  {step.number}
                </span>

                <span className="relative grid h-11 w-11 place-items-center rounded-panel border border-accent-blue/25 bg-accent-blue/12">
                  <Icon className="h-5 w-5 text-accent-blue" />
                </span>

                <h3 className="relative mt-4 font-display text-base font-bold text-chalk">
                  {step.title}
                </h3>
                <p className="relative mt-2 text-sm leading-relaxed text-chalk-mute">{step.text}</p>
                </Card>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
