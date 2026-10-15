import Badge from '../../../components/ui/Badge.jsx'
import Card from '../../../components/ui/Card.jsx'
import Button from '../../../components/ui/Button.jsx'
import AnswerTile, { ANSWER_TONES } from '../../../components/game/AnswerTile.jsx'
import LeaderboardList from '../../../components/game/LeaderboardList.jsx'
import { CheckCircleIcon, RocketIcon, ScreenIcon } from '../../../components/common/Icons.jsx'

/**
 * Contoh tampilan untuk halaman beranda.
 *
 * Data di sini SENGAJA hanya contoh tampilan (bukan hasil simulasi permainan):
 * halaman beranda harus tetap dapat dibuka oleh pengunjung yang belum punya
 * sesi sama sekali. Karena itu angkanya ditulis langsung di komponen ini,
 * bukan diambil dari berkas data palsu.
 */
const CONTOH_PERINGKAT = [
  { id: 'contoh-1', name: 'Rani', score: 4820, streak: 0 },
  { id: 'contoh-2', name: 'Bagas', score: 4310, streak: 0 },
  { id: 'contoh-3', name: 'Sinta', score: 3980, streak: 0 },
]

/**
 * Pratinjau pengalaman Host dan Player berdampingan.
 *
 * Kedua panel memakai komponen yang sama dengan halaman aslinya, sehingga
 * pratinjau ini tidak pernah menyimpang dari tampilan produk sebenarnya.
 */
export default function ExperienceSection() {
  return (
    <section id="pengalaman" className="scroll-mt-24 border-t border-hairline">
      <div className="mx-auto max-w-6xl px-gutter py-16 lg:px-gutter-lg lg:py-20">
        <header className="mb-10 flex max-w-2xl flex-col gap-3">
          <Badge tone="violet">Pengalaman</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight text-chalk sm:text-4xl">
            Dua layar, satu permainan
          </h2>
          <p className="text-base leading-relaxed text-chalk-mute">
            Layar host menampilkan pertanyaan dan statistik, sementara setiap peserta menjawab dari
            perangkatnya sendiri.
          </p>
        </header>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* ------------------------------ Host View ------------------------------ */}
          <Card padding="none" className="flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 border-b border-hairline px-5 py-4">
              <ScreenIcon className="h-4 w-4 text-accent-cyan" />
              <span className="text-sm font-bold text-chalk">Host View</span>
              <Badge tone="cyan" size="sm" className="ml-auto">
                Layar utama
              </Badge>
            </div>

            <div className="flex flex-1 flex-col gap-4 p-5">
              <p className="font-display text-base font-bold text-chalk">
                Struktur data mana yang memakai prinsip LIFO?
              </p>

              <div className="grid gap-2">
                <AnswerTile slot={1} label="Stack" variant="display" count={6} showCorrect correct />
                <AnswerTile slot={0} label="Queue" variant="display" count={2} showCorrect correct={false} />
              </div>

              <div className="rounded-panel border border-hairline bg-elevated p-3">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-chalk-faint">
                  Peringkat sementara
                </p>
                <LeaderboardList players={CONTOH_PERINGKAT} showDelta={false} />
              </div>
            </div>
          </Card>

          {/* ----------------------------- Player View ----------------------------- */}
          <Card padding="none" className="flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 border-b border-hairline px-5 py-4">
              <RocketIcon className="h-4 w-4 text-accent-violet" />
              <span className="text-sm font-bold text-chalk">Player View</span>
              <Badge tone="violet" size="sm" className="ml-auto">
                Ponsel peserta
              </Badge>
            </div>

            <div className="flex flex-1 flex-col gap-4 p-5">
              <div className="flex items-center justify-between rounded-panel border border-hairline bg-elevated px-4 py-3">
                <span className="text-sm font-bold text-chalk">Rani</span>
                <span className="font-mono text-sm font-bold text-accent-cyan">4.820</span>
              </div>

              <div className="grid gap-2">
                {ANSWER_TONES.map((tone, index) => (
                  <AnswerTile
                    key={tone.key}
                    slot={index}
                    label={['Queue', 'Stack', 'Array', 'Linked List'][index]}
                    variant="button"
                    state={index === 1 ? 'correct' : 'dimmed'}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2 rounded-panel border border-success/30 bg-success/10 px-4 py-3">
                <CheckCircleIcon className="h-4 w-4 text-success" />
                <span className="text-sm font-bold text-success">Jawaban benar! +940 poin</span>
              </div>
            </div>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            variant="secondary"
            leadingIcon={ScreenIcon}
            onClick={() => {
              window.location.hash = '/host'
            }}
          >
            Coba Host View
          </Button>
          <Button
            variant="ghost"
            leadingIcon={RocketIcon}
            onClick={() => {
              window.location.hash = '/join'
            }}
          >
            Coba Player View
          </Button>
        </div>
      </div>
    </section>
  )
}
