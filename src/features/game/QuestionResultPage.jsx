import { useMemo } from 'react'

import StageLayout from '../../layouts/StageLayout.jsx'
import StageTopBar, { StageControls } from '../../components/game/StageTopBar.jsx'
import AnswerChart from '../../components/game/AnswerChart.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import StatTile from '../../components/game/StatTile.jsx'
import {
  ArrowRightIcon,
  ClockIcon,
  GroupsIcon,
  LibraryIcon,
  TargetIcon,
} from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import useSessionResult, { sesiTersimpan } from '../../lib/useSessionResult.js'
import { getAnswerDistribution, getQuestionStats } from '../../data/api/game.js'

/**
 * Halaman mandiri: hasil satu pertanyaan.
 *
 * SELURUHNYA DATA SUNGGUHAN dari Supabase. Tidak ada angka simulasi:
 *   - sebaran jawaban  -> get_answer_distribution()
 *   - jumlah benar     -> get_question_stats()  (dihitung di database)
 *   - daftar soal      -> list_session_questions()
 *
 * Halaman ini dapat dibuka langsung lewat alamat:
 *   #/result?session=<uuid>&q=2
 *
 * Bila `session` tidak ada di alamat, sesi terakhir yang dimainkan dipakai,
 * sehingga tombol "Hasil soal" pada layar host selalu mendarat di tempat benar.
 */
export default function QuestionResultPage({ params = {}, navigate }) {
  const sessionId = params.session || sesiTersimpan()
  const { loading: memuatSesi, error: galatSesi, detail, questions, players } =
    useSessionResult(sessionId)

  const totalSoal = questions.length

  // Nomor soal dari alamat (?q=2 berarti soal ke-2). Dijaga tetap dalam rentang.
  const nomorSoal = useMemo(() => {
    const diminta = Math.max(1, Number(params.q || detail?.currentIndex + 1 || 1))
    if (totalSoal === 0) return 1
    return Math.min(diminta, totalSoal)
  }, [params.q, detail, totalSoal])

  const soal = questions[nomorSoal - 1] || null

  /* Sebaran jawaban + ringkasan angka, keduanya dari server. */
  const {
    loading: memuatHasil,
    data: hasil,
    error: galatHasil,
    reload: muatUlangHasil,
  } = useAsync(async () => {
    if (!sessionId || !soal) return null

    const [distribution, stats] = await Promise.all([
      getAnswerDistribution(sessionId, soal.id),
      getQuestionStats(sessionId, soal.id).catch(() => null),
    ])

    return { distribution, stats }
  }, [sessionId, soal?.id])

  const distribution = hasil?.distribution || []
  const stats = hasil?.stats
  const totalJawaban = stats?.totalAnswers ?? 0
  const jumlahBenar = stats?.correctAnswers ?? 0
  const rataWaktu = stats?.averageMs ? (stats.averageMs / 1000).toFixed(1) : '0'

  const jawabanBenar =
    soal?.correctAnswer || distribution.find((item) => item.correct)?.label || ''

  /* ------------------------------- Keadaan khas ------------------------------- */

  if (memuatSesi) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <Spinner size="lg" label="Memuat hasil soal" />
      </div>
    )
  }

  if (galatSesi) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
        <ErrorState
          title="Sesi tidak dapat dibuka"
          description={galatSesi.message}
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

  if (!sessionId || !soal) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
        <EmptyState
          icon={LibraryIcon}
          title="Belum ada sesi yang berjalan"
          description="Halaman ini menampilkan hasil satu soal dari sesi yang sedang berlangsung. Mulai sesi dulu di layar host."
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
        <StageControls status={`Soal ${nomorSoal} dari ${totalSoal || '—'}`}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              window.location.hash = `/leaderboard?session=${sessionId}`
            }}
          >
            Peringkat
          </Button>
          <Button
            size="sm"
            variant="brand"
            leadingIcon={LibraryIcon}
            onClick={() => (navigate ? navigate('host') : (window.location.hash = '/host'))}
          >
            Layar host
          </Button>
        </StageControls>
      }
    >
      <div className="absolute inset-0 cyber-grid opacity-50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-glow-cyan" />

      <div className="relative flex h-full flex-col gap-4 px-gutter py-5 lg:px-gutter-lg">
        {/* Soal + jawaban benar */}
        <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface px-6 py-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-bold leading-snug text-chalk sm:text-2xl">
              {soal.text || 'Pertanyaan tanpa teks'}
            </p>
          </div>

          {jawabanBenar ? (
            <div className="flex shrink-0 items-center gap-2">
              <Badge tone="success" size="sm" dot>
                Jawaban benar
              </Badge>
              <span className="text-sm font-extrabold text-success">{jawabanBenar}</span>
            </div>
          ) : null}
        </div>

        {/* Statistik ringkas */}
        <div className="grid gap-3 sm:grid-cols-3">
          <StatTile
            icon={GroupsIcon}
            tone="blue"
            label="Total jawaban"
            value={totalJawaban}
            hint={`dari ${detail.participantCount} peserta`}
          />
          <StatTile
            icon={TargetIcon}
            tone="success"
            label="Jawaban benar"
            value={jumlahBenar}
            hint={
              totalJawaban > 0
                ? `${Math.round((jumlahBenar / totalJawaban) * 100)}% dari total`
                : 'belum ada jawaban'
            }
          />
          <StatTile
            icon={ClockIcon}
            tone="cyan"
            label="Rata-rata waktu"
            value={`${rataWaktu}s`}
            hint={`dari ${soal.time} detik`}
          />
        </div>

        {/* Grafik sebaran */}
        <Card padding="lg" className="min-h-0 flex-1">
          <div className="mb-4 flex items-center gap-2">
            <h2 className="text-sm font-bold text-chalk">Sebaran jawaban</h2>
            <Badge tone="neutral" size="sm">
              {distribution.length} pilihan
            </Badge>
          </div>

          {galatHasil ? (
            <ErrorState
              title="Gagal memuat sebaran"
              description={galatHasil.message}
              onRetry={muatUlangHasil}
            />
          ) : memuatHasil ? (
            <div className="flex h-[calc(100%-2.5rem)] min-h-[220px] items-center justify-center">
              <Spinner label="Menghitung sebaran" />
            </div>
          ) : distribution.length > 0 ? (
            <div className="h-[calc(100%-2.5rem)] min-h-[220px]">
              <AnswerChart items={distribution} />
            </div>
          ) : (
            <div className="flex h-[calc(100%-2.5rem)] min-h-[220px] items-center justify-center">
              <p className="text-sm text-chalk-faint">Belum ada jawaban yang tercatat.</p>
            </div>
          )}
        </Card>
      </div>
    </StageLayout>
  )
}
