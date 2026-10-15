import StageLayout from '../../layouts/StageLayout.jsx'
import StageTopBar, { StageControls } from '../../components/game/StageTopBar.jsx'
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { ArrowRightIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import { MOCK_PLAYERS, MOCK_SESSION } from '../../data/mock/gameMock.js'

/**
 * Halaman mandiri: papan peringkat.
 *
 * Menampilkan tiga besar secara visual di bagian atas, lalu daftar lengkap
 * seluruh peserta di bawahnya.
 *
 * CATATAN SIMULASI
 * ----------------
 * Skor berasal dari src/data/mock/gameMock.js dan belum dihitung server.
 */
export default function LeaderboardPage({ params = {} }) {
  const highlightId = params.player || null

  return (
    <StageLayout
      topbar={
        <StageTopBar
          pin={MOCK_SESSION.pin}
          quizTitle={MOCK_SESSION.quizTitle}
          participants={MOCK_PLAYERS.length}
        />
      }
      controls={
        <StageControls status={`${MOCK_PLAYERS.length} peserta`}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              window.location.hash = '/result'
            }}
          >
            Hasil soal
          </Button>
          <Button
            size="sm"
            variant="brand"
            trailingIcon={ArrowRightIcon}
            onClick={() => {
              window.location.hash = '/podium'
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

        <PodiumStage players={MOCK_PLAYERS.slice(0, 3)} />

        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-chalk">Peringkat lengkap</h2>
            <Badge tone="neutral" size="sm" className="ml-auto">
              {MOCK_PLAYERS.length} peserta
            </Badge>
          </div>

          <Card padding="md">
            <LeaderboardList players={MOCK_PLAYERS} highlightId={highlightId} />
          </Card>
        </div>
      </div>
    </StageLayout>
  )
}
