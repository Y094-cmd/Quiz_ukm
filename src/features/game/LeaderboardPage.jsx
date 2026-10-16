import StageLayout from '../../layouts/StageLayout.jsx'
import StageTopBar, { StageControls } from '../../components/game/StageTopBar.jsx'
import { StageLoading, StageError, StageNoSession } from '../../components/game/StageStates.jsx'
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { ArrowRightIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import { getStageLeaderboard } from '../../data/api/stage.js'

/**
 * Halaman mandiri: papan peringkat.
 *
 * Menampilkan tiga besar secara visual di bagian atas, lalu daftar lengkap
 * seluruh peserta di bawahnya.
 *
 * Alamat: #/leaderboard?session=<id sesi>
 * Parameter `player` (opsional) menandai satu baris, dipakai saat halaman ini
 * dibuka dari tautan yang menunjuk peserta tertentu.
 *
 * Halaman ini hanya MEMBACA. Skor berasal dari server lewat RPC get_leaderboard()
 * dan sudah diurutkan serta diberi nomor di database.
 */
export default function LeaderboardPage({ params = {} }) {
  const sessionId = params.session || ''
  const highlightId = params.player || null

  const { loading, data, error, reload } = useAsync(
    () => (sessionId ? getStageLeaderboard(sessionId) : Promise.resolve(null)),
    [sessionId]
  )

  if (!sessionId) return <StageNoSession />
  if (loading) return <StageLoading />
  if (error) return <StageError error={error} onRetry={reload} />

  const { sesi, judul, papan } = data
  const jumlahPeserta = papan.length

  const topbar = (
    <StageTopBar pin={sesi.pin} quizTitle={judul} participants={jumlahPeserta} />
  )

  return (
    <StageLayout
      topbar={topbar}
      controls={
        <StageControls status={`${jumlahPeserta} peserta`}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              window.location.hash = `/result?session=${sesi.id}&q=${sesi.questionIndex + 1}`
            }}
          >
            Hasil soal
          </Button>
          <Button
            size="sm"
            variant="brand"
            trailingIcon={ArrowRightIcon}
            onClick={() => {
              window.location.hash = `/podium?session=${sesi.id}`
            }}
          >
            Podium akhir
          </Button>
        </StageControls>
      }
    >
      <div className="absolute inset-0 cyber-grid opacity-50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-glow-violet" />

      <div className="dark-scroll relative flex min-h-full flex-col gap-6 px-gutter py-6 lg:px-gutter-lg">
        <header className="flex flex-col items-center gap-2 text-center">
          <Badge tone="warning" icon={TrophyIcon}>
            Peringkat sementara
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight text-chalk sm:text-3xl">
            Siapa yang memimpin?
          </h1>
        </header>

        {jumlahPeserta === 0 ? (
          <EmptyState
            icon={TrophyIcon}
            title="Belum ada peserta"
            description="Papan peringkat muncul setelah peserta bergabung dan menjawab soal."
            className="mx-auto max-w-lg"
          />
        ) : (
          <>
            <PodiumStage players={papan.slice(0, 3)} />

            <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-chalk">Peringkat lengkap</h2>
                <Badge tone="neutral" size="sm" className="ml-auto">
                  {jumlahPeserta} peserta
                </Badge>
              </div>

              <Card padding="md">
                <LeaderboardList players={papan} highlightId={highlightId} />
              </Card>
            </div>
          </>
        )}
      </div>
    </StageLayout>
  )
}
