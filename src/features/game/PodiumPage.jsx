import StageLayout from '../../layouts/StageLayout.jsx'
import StageTopBar, { StageControls } from '../../components/game/StageTopBar.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import { HomeIcon, LibraryIcon, RocketIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import useSessionResult, { sesiTersimpan, ingatSesi } from '../../lib/useSessionResult.js'

/**
 * Halaman mandiri: podium akhir sesi.
 *
 * Skor akhir berasal dari database (get_leaderboard), bukan dari peramban.
 *
 * Dapat dibuka langsung lewat alamat:
 *   #/podium?session=<uuid>
 */
export default function PodiumPage({ params = {} }) {
  const sessionId = params.session || sesiTersimpan()
  const { loading, error, detail, players } = useSessionResult(sessionId)

  const champion = players[0]
  const rest = players.slice(3)

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <Spinner size="lg" label="Menyiapkan podium" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
        <ErrorState
          title="Podium tidak dapat dibuka"
          description={error.message}
          action={
            <Button
              variant="brand"
              onClick={() => {
                window.location.hash = '/host'
              }}
            >
              Mulai sesi baru
            </Button>
          }
          className="max-w-lg"
        />
      </div>
    )
  }

  if (!sessionId || players.length === 0) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
        <EmptyState
          icon={LibraryIcon}
          title="Belum ada juara"
          description="Podium menampilkan tiga skor tertinggi dari sesi yang sudah dimainkan. Mulai sesi dulu di layar host."
          action={
            <Button
              variant="brand"
              onClick={() => {
                window.location.hash = '/host'
              }}
            >
              Buka layar host
            </Button>
          }
          className="max-w-lg"
        />
      </div>
    )
  }

  return (
    <StageLayout
      topbar={
        <StageTopBar
          pin={detail.pin}
          quizTitle={detail.quizTitle}
          participants={detail.participantCount}
        />
      }
      controls={
        <StageControls status="Sesi selesai">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              window.location.hash = `/leaderboard?session=${sessionId}`
            }}
          >
            Peringkat lengkap
          </Button>
          <Button
            size="sm"
            variant="brand"
            leadingIcon={RocketIcon}
            onClick={() => {
              ingatSesi(null)
              window.location.hash = '/host'
            }}
          >
            Sesi baru
          </Button>
        </StageControls>
      }
    >
      <div className="absolute inset-0 cyber-grid opacity-50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

      <div className="dark-scroll relative flex h-full flex-col gap-8 overflow-y-auto px-gutter py-8 lg:px-gutter-lg">
        <header className="flex flex-col items-center gap-3 text-center">
          <Badge tone="warning" icon={TrophyIcon}>
            Sesi selesai
          </Badge>
          <h1 className="font-display text-3xl font-bold tracking-tight text-chalk sm:text-4xl">
            Juara CodeLabz Quiz
          </h1>
          {champion ? (
            <p className="text-sm text-chalk-mute">
              Selamat kepada <span className="font-bold text-warning">{champion.name}</span> dengan{' '}
              {champion.score.toLocaleString('id-ID')} poin.
            </p>
          ) : null}
        </header>

        <PodiumStage players={players.slice(0, 3)} />

        {rest.length > 0 ? (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-chalk">Peringkat 4 dan seterusnya</h2>
              <Badge tone="neutral" size="sm" className="ml-auto">
                {rest.length} peserta
              </Badge>
            </div>

            <Card padding="md">
              <LeaderboardList players={rest} showDelta={false} />
            </Card>
          </div>
        ) : null}

        <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-center gap-3 pb-4">
          <Button
            variant="primary"
            leadingIcon={HomeIcon}
            onClick={() => {
              ingatSesi(null)
              window.location.hash = '/dashboard'
            }}
          >
            Kembali ke dasbor
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              window.location.hash = '/library'
            }}
          >
            Buka perpustakaan
          </Button>
        </div>
      </div>
    </StageLayout>
  )
}
