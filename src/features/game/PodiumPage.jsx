import StageLayout from '../../layouts/StageLayout.jsx'
import StageTopBar, { StageControls } from '../../components/game/StageTopBar.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { HomeIcon, RocketIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import { MOCK_PLAYERS, MOCK_SESSION } from '../../data/mock/gameMock.js'

/**
 * Halaman mandiri: podium akhir sesi.
 *
 * CATATAN SIMULASI
 * ----------------
 * Skor akhir berasal dari src/data/mock/gameMock.js. Perhitungan skor
 * sesungguhnya akan dilakukan server pada Phase 7.
 */
export default function PodiumPage() {
  const champion = MOCK_PLAYERS[0]
  const rest = MOCK_PLAYERS.slice(3)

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
        <StageControls status="Sesi selesai">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              window.location.hash = '/leaderboard'
            }}
          >
            Peringkat lengkap
          </Button>
          <Button
            size="sm"
            variant="brand"
            leadingIcon={RocketIcon}
            onClick={() => {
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

        <PodiumStage players={MOCK_PLAYERS.slice(0, 3)} />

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
              window.location.hash = '/dashboard';
            }}
          >
            Kembali ke dasbor
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              window.location.hash = '/library';
            }}
          >
            Buka perpustakaan
          </Button>
        </div>
      </div>
    </StageLayout>
  )
}
