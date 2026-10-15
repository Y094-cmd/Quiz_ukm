import Card from '../../../components/ui/Card.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import Reveal from '../../../components/common/Reveal.jsx'
import {
  BoltIcon,
  ClockIcon,
  GroupsIcon,
  TrophyIcon,
} from '../../../components/common/Icons.jsx'

/**
 * Sorotan fitur utama.
 * Empat kartu, masing-masing memakai satu aksen agar tidak terlihat ramai.
 */
const FEATURES = [
  {
    icon: BoltIcon,
    tone: 'cyan',
    accent: 'cyan',
    title: 'Gabung tanpa aplikasi',
    text: 'Peserta cukup membuka tautan dan memasukkan Game PIN enam angka. Tidak ada unduhan, tidak ada pendaftaran.',
  },
  {
    icon: ClockIcon,
    tone: 'blue',
    accent: 'blue',
    title: 'Penilaian otomatis',
    text: 'Waktu jawaban dan ketepatan dihitung langsung, sehingga skor dan peringkat terbentuk tanpa pekerjaan manual.',
  },
  {
    icon: GroupsIcon,
    tone: 'violet',
    accent: 'violet',
    title: 'Ramai di semua ukuran',
    text: 'Dari kelas kecil sampai sesi besar. Layar host menampilkan sebaran jawaban secara langsung.',
  },
  {
    icon: TrophyIcon,
    tone: 'coral',
    accent: 'coral',
    title: 'Podium dan laporan',
    text: 'Akhiri sesi dengan podium tiga besar dan riwayat hasil yang bisa ditinjau kembali.',
  },
]

export default function FeatureSection() {
  return (
    <section id="fitur" className="scroll-mt-24 border-t border-hairline bg-elevated/40">
      <div className="mx-auto max-w-6xl px-gutter py-16 lg:px-gutter-lg lg:py-20">
        <header className="mb-10 flex max-w-2xl flex-col gap-3">
          <Badge tone="blue">Fitur</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight text-chalk sm:text-4xl">
            Semua yang dibutuhkan untuk satu sesi yang hidup
          </h2>
          <p className="text-base leading-relaxed text-chalk-mute">
            Dibangun untuk pengajar, pemateri, dan penyelenggara acara yang ingin peserta benar-benar
            terlibat, bukan sekadar mendengarkan.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon
            return (
              <Reveal key={feature.title} delay={index * 90}>
                <Card padding="lg" accent={feature.accent} interactive className="h-full">
                  <span className="grid h-11 w-11 place-items-center rounded-panel border border-hairline bg-surface-soft">
                    <Icon className="h-5 w-5 text-chalk-soft" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-chalk">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-chalk-mute">{feature.text}</p>
                </Card>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
