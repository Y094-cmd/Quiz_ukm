import StageLayout from '../../layouts/StageLayout.jsx'
import StageTopBar, { StageControls } from '../../components/game/StageTopBar.jsx'
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import { ArrowRightIcon, LibraryIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import useSessionResult, { sesiTersimpan } from '../../lib/useSessionResult.js'

/**
 * Halaman mandiri: papan peringkat.
 *
 * SELURUHNYA DATA SUNGGUHAN dari Supabase lewat get_leaderboard(), yang sudah
 * mengurutkan dan memberi nomor peringkat di database. Peramban tidak pernah
 * menghitung skor.
 *
 * Dapat dibuka langsung lewat alamat:
 *   #/leaderboard?session=<uuid>&player=<playerId>
 */
export default function LeaderboardPage({ params = {} }) {
  const sessionId = params.session || sesiTersimpan()
  const highlightId = params.player || null
  const { loading, error, detail, players } = useSessionResult(sessionId)

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <Spinner size="lg" label="Memuat peringkat" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
        <ErrorState
          title="Peringkat tidak dapat dibuka"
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
          title="Belum ada peringkat"
          description="Peringkat muncul setelah ada peserta yang bergabung dan menjawab. Mulai sesi dulu di layar host."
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
        <StageControls status={`${players.length} peserta`}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              window.location.hash = `/result?session=${sessionId}&q=${detail.currentIndex + 1}`
            }}
          >
            Hasil soal
          </Button>
          <Button
            size="sm"
            variant="brand"
            trailingIcon={ArrowRightIcon}
            onClick={() => {
              window.location.hash = `/podium?session=${sessionId}`
            }}
          >
            Podium akhir
          </Button>
        </StageControls>
      }
    >
      <div className="absolute inset-0 cyber-grid opacity-50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-glow-violet" />

      <div className="dark-scroll relative flex h-full flex-col gap-6 overflow-y-auto px-gutter py-6 lg:px-gutter-lg">
        <header className="flex flex-col items-center gap-2 text-center">
          <Badge tone="warning" icon={TrophyIcon}>
            Peringkat sementara
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight text-chalk sm:text-3xl">
            Siapa yang memimpin?
          </h1>
        </header>

        <PodiumStage players={players.slice(0, 3)} />

        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-chalk">Peringkat lengkap</h2>
            <Badge tone="neutral" size="sm" className="ml-auto">
              {players.length} peserta
            </Badge>
          </div>

          <Card padding="md">
            <LeaderboardList players={players} highlightId={highlightId} />
          </Card>
        </div>
      </div>
    </StageLayout>
  )
}
