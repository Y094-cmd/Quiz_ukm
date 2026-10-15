import StageLayout from '../../layouts/StageLayout.jsx'
import StageTopBar, { StageControls } from '../../components/game/StageTopBar.jsx'
import AnswerChart from '../../components/game/AnswerChart.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import StatTile from '../../components/game/StatTile.jsx'
import { ArrowRightIcon, ClockIcon, GroupsIcon, TargetIcon } from '../../components/common/Icons.jsx'
import {
  MOCK_PLAYERS,
  MOCK_QUESTIONS,
  MOCK_QUESTION_STATS,
  MOCK_SESSION,
  buildAnswerDistribution,
} from '../../data/mock/gameMock.js'

/**
 * Halaman mandiri: hasil satu pertanyaan.
 *
 * CATATAN SIMULASI
 * ----------------
 * Sebaran jawaban berasal dari src/data/mock/gameMock.js. Pada Phase 7 angka
 * ini akan berasal dari server, bukan dari data statis.
 */
export default function QuestionResultPage({ params = {} }) {
  const index = Math.min(
    Math.max(0, Number(params.q || 1) - 1),
    MOCK_QUESTIONS.length - 1
  )
  const question = MOCK_QUESTIONS[index]
  const distribution = buildAnswerDistribution(question)
  const correctAnswer = question.answers.find((answer) => answer.correct)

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
        <StageControls status={`Soal ${question.index} dari ${MOCK_QUESTIONS.length}`}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              window.location.hash = '/leaderboard'
            }}
          >
            Peringkat
          </Button>
          <Button
            size="sm"
            variant="primary"
            trailingIcon={ArrowRightIcon}
            onClick={() => {
              window.location.hash = '/host'
            }}
          >
            Soal berikutnya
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
              {question.text}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Badge tone="success" size="sm" dot>
              Jawaban benar
            </Badge>
            <span className="text-sm font-extrabold text-success">{correctAnswer?.text}</span>
          </div>
        </div>

        {/* Statistik ringkas */}
        <div className="grid gap-3 sm:grid-cols-3">
          <StatTile
            icon={GroupsIcon}
            tone="blue"
            label="Total jawaban"
            value={MOCK_QUESTION_STATS.totalAnswers}
            hint="peserta menjawab"
          />
          <StatTile
            icon={TargetIcon}
            tone="success"
            label="Jawaban benar"
            value={MOCK_QUESTION_STATS.correctAnswers}
            hint={`${Math.round(
              (MOCK_QUESTION_STATS.correctAnswers / MOCK_QUESTION_STATS.totalAnswers) * 100
            )}% dari total`}
          />
          <StatTile
            icon={ClockIcon}
            tone="cyan"
            label="Rata-rata waktu"
            value={`${MOCK_QUESTION_STATS.averageTime}s`}
            hint={`dari ${question.time} detik`}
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

          <div className="h-[calc(100%-2.5rem)] min-h-[220px]">
            <AnswerChart items={distribution} />
          </div>
        </Card>
      </div>
    </StageLayout>
  )
}
