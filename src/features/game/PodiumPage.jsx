import { lazy, Suspense } from 'react'

import StageLayout from '../../layouts/StageLayout.jsx'
import StageTopBar, { StageControls } from '../../components/game/StageTopBar.jsx'
import { StageLoading, StageError, StageNoSession } from '../../components/game/StageStates.jsx'
import ConfettiBurst from '../../components/game/ConfettiBurst.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import PodiumCadangan2D from '../../components/game/PodiumCadangan2D.jsx'
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { HomeIcon, RocketIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import { cn } from '../../lib/cn.js'
import { getStageLeaderboard } from '../../data/api/stage.js'
import { findCharacter } from '../../data/karakterPeserta.js'

/*
 * Panggung 3D jatuh-malas bersama chunk three.js + fiber — hanya diunduh
 * di halaman podium. Displayan cadangan: podium 2D yang sudah ada.
 */
const PodiumCeremony3D = lazy(() => import('../../components/game/PodiumCeremony3D.jsx'))

/**
 * Halaman mandiri: podium akhir sesi.
 *
 * Alamat: #/podium?session=<id sesi>
 *
 * Karena sesinya ditunjuk lewat alamat — bukan disimpan di perangkat — halaman
 * ini juga bisa menampilkan podium sesi yang SUDAH SELESAI, misalnya lewat
 * tombol "Lihat podium" di halaman Laporan. Skor akhir berasal dari server.
 */
export default function PodiumPage({ params = {} }) {
  const sessionId = params.session || ''

  const { loading, data, error, reload } = useAsync(
    () => (sessionId ? getStageLeaderboard(sessionId) : Promise.resolve(null)),
    [sessionId]
  )

  if (!sessionId) return <StageNoSession />
  if (loading) return <StageLoading />
  if (error) return <StageError error={error} onRetry={reload} />

  const { sesi, judul, papan } = data
  const champion = papan[0]
  const rest = papan.slice(3)

  /* Sema untuk ceremoni: tiga besar di podium, sisanya barisan belakang. */
  const topThree = papan
    .slice(0, 3)
    .map((p) => ({ ...p, color: findCharacter(p.characterId).color }))
  const kerumunan = papan
    .slice(3)
    .map((p) => ({ id: p.id, name: p.name, color: findCharacter(p.characterId).color }))

  return (
    <StageLayout
      topbar={
        <StageTopBar pin={sesi.pin} quizTitle={judul} participants={papan.length} />
      }
      controls={
        <StageControls status="Sesi selesai">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              window.location.hash = `/leaderboard?session=${sesi.id}`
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

      <div className="dark-scroll relative mx-auto flex min-h-full w-full max-w-[88rem] flex-col gap-8 px-gutter py-8 lg:px-gutter-lg">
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

        {papan.length === 0 ? (
          <EmptyState
            icon={TrophyIcon}
            title="Sesi ini belum punya skor"
            description="Podium muncul setelah peserta bergabung dan menjawab soal pada sesi ini."
            className="mx-auto max-w-lg"
          />
        ) : (
          <div
            className={cn(
              'w-full',
              rest.length > 0
                ? 'mx-auto grid max-w-3xl gap-6 xl:mx-0 xl:max-w-none xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:items-start'
                : 'mx-auto max-w-3xl'
            )}
          >
            <div className="w-full">
              <Suspense
                fallback={
                  <PodiumCadangan2D players={topThree} className="w-full" />
                }
              >
                <PodiumCeremony3D
                  className="h-[360px] w-full sm:h-[460px] xl:h-[540px]"
                  topThree={topThree}
                  crowd={kerumunan}
                  fallback={<PodiumStage players={topThree} />}
                />
              </Suspense>
            </div>

            {rest.length > 0 ? (
              <div className="flex w-full flex-col gap-3 xl:max-h-[540px]">
                <div className="flex shrink-0 items-center gap-2">
                  <h2 className="text-sm font-bold text-chalk">Peringkat 4 dan seterusnya</h2>
                  <Badge tone="neutral" size="sm" className="ml-auto">
                    {rest.length} peserta
                  </Badge>
                </div>

                <Card
                  padding="md"
                  className="dark-scroll xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain"
                >
                  <LeaderboardList players={rest} startRank={4} showDelta={false} />
                </Card>
              </div>
            ) : null}
          </div>
        )}

        <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-center gap-3 pb-4">
          <Button
            variant="primary"
            leadingIcon={HomeIcon}
            onClick={() => {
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

        {papan.length > 0 ? <ConfettiBurst className="z-20" /> : null}
      </div>
    </StageLayout>
  )
}
