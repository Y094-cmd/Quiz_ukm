import { useCallback, useEffect, useMemo, useState } from 'react'

import StageLayout from '../../layouts/StageLayout.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import AnswerTile from '../../components/game/AnswerTile.jsx'
import AnswerChart from '../../components/game/AnswerChart.jsx'
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import PlayerBadge from '../../components/game/PlayerBadge.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import TimerRing from '../../components/game/TimerRing.jsx'
import BrandLogo from '../../components/brand/BrandLogo.jsx'
import {
  ArrowRightIcon,
  CloseIcon,
  GroupsIcon,
  PlayIcon,
  TrophyIcon,
} from '../../components/common/Icons.jsx'
import {
  MOCK_PLAYERS,
  MOCK_QUESTIONS,
  MOCK_SESSION,
  buildAnswerDistribution,
} from '../../data/mock/gameMock.js'

/**
 * Host View: layar utama yang ditampilkan di depan kelas.
 *
 * Tahapan berjalan: lobi -> pertanyaan -> hasil -> peringkat -> podium.
 *
 * CATATAN SIMULASI
 * ----------------
 * Peserta yang bergabung dan jawaban yang masuk masih disimulasikan dengan
 * pewaktu lokal. Belum ada koneksi real-time; itu dikerjakan pada Phase 7.
 */

const STAGES = [
  { id: 'lobby', label: 'Lobi' },
  { id: 'question', label: 'Pertanyaan' },
  { id: 'result', label: 'Hasil' },
  { id: 'leaderboard', label: 'Peringkat' },
  { id: 'podium', label: 'Podium' },
]

/** Jeda sebelum pilihan jawaban muncul di layar host. */
const READY_SECONDS = 5

export default function HostView({ params = {}, startStage = 'lobby' }) {
  const startIndex = Math.max(
    0,
    STAGES.findIndex((stage) => stage.id === (params.stage || startStage))
  )

  const [stageIndex, setStageIndex] = useState(startIndex)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [joined, setJoined] = useState(0)
  const [remaining, setRemaining] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [answersIn, setAnswersIn] = useState(0)
  const [optionsVisible, setOptionsVisible] = useState(false)
  const [readyLeft, setReadyLeft] = useState(READY_SECONDS)

  const stage = STAGES[stageIndex].id
  const question = MOCK_QUESTIONS[questionIndex]
  const distribution = useMemo(() => buildAnswerDistribution(question), [question])
  const totalResponses = distribution.reduce((sum, item) => sum + item.count, 0)

  /* ------------------------- Peserta bergabung di lobi ------------------------ */
  useEffect(() => {
    if (stage !== 'lobby') return undefined
    if (joined >= MOCK_PLAYERS.length) return undefined
    const timer = setTimeout(() => setJoined((value) => value + 1), 420)
    return () => clearTimeout(timer)
  }, [stage, joined])

  /* ------------- Jeda 5 detik sebelum pilihan jawaban ditampilkan ------------- */
  useEffect(() => {
    setOptionsVisible(false)

    if (stage !== 'question') return undefined

    setReadyLeft(READY_SECONDS)
    const timer = setInterval(() => {
      setReadyLeft((value) => {
        if (value <= 1) {
          clearInterval(timer)
          setOptionsVisible(true)
          return 0
        }
        return value - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [stage, questionIndex])

  /* --------------------------- Hitung mundur soal ---------------------------- */
  useEffect(() => {
    // Waktu soal baru berjalan setelah pilihan jawaban tampil.
    if (stage !== 'question' || !optionsVisible) return undefined
    setRemaining(question.time)
    setRevealed(false)

    const timer = setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          clearInterval(timer)
          setRevealed(true)
          return 0
        }
        return value - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [stage, question, optionsVisible])

  /*
   * Jawaban masuk satu per satu selama soal berjalan.
   * SIMULASI: pada Phase 7 angka ini datang dari langganan Realtime Supabase
   * (tabel game_answers), bukan dari pewaktu lokal.
   */
  useEffect(() => {
    if (stage !== 'question' || !optionsVisible) {
      setAnswersIn(0)
      return undefined
    }

    const target = distribution.reduce((sum, item) => sum + item.count, 0)
    const timer = setInterval(() => {
      setAnswersIn((value) => (value >= target ? value : value + 1))
    }, 420)

    return () => clearInterval(timer)
  }, [stage, distribution, optionsVisible])

  /* --------------------------------- Perintah --------------------------------- */

  const next = useCallback(() => {
    setStageIndex((index) => {
      const nextIndex = index + 1
      if (nextIndex >= STAGES.length) {
        // Selesai: kembali ke lobi untuk sesi berikutnya.
        setQuestionIndex(0)
        setJoined(0)
        return 0
      }
      return nextIndex
    })
  }, [])

  const advanceQuestion = () => {
    setQuestionIndex((index) => (index + 1) % MOCK_QUESTIONS.length)
  }

  const goLive = () => {
    setStageIndex(1)
  }

  /* --------------------------------- Tampilan --------------------------------- */

  const pinPanel = (
    <Card padding="lg" className="flex w-full max-w-3xl flex-col gap-5 sm:flex-row sm:items-center">
      <div className="flex flex-1 flex-col gap-1">
        <p className="text-sm font-bold text-chalk-mute">
          Buka <span className="text-chalk">{MOCK_SESSION.joinUrl}</span> lalu masukkan PIN
        </p>
        <p className="text-pin mt-1 text-4xl text-accent-cyan sm:text-6xl">{MOCK_SESSION.pin}</p>
        <p className="text-xs text-chalk-faint">Tidak perlu memasang aplikasi</p>
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:flex-col">
        <Badge tone="cyan" dot>
          {joined} peserta
        </Badge>
        <span className="text-xs font-semibold text-chalk-faint">{MOCK_SESSION.quizTitle}</span>
      </div>
    </Card>
  )

  const topbar = (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-elevated px-4">
      <BrandLogo height={24} />

      <span className="hidden text-xs font-bold text-chalk-faint sm:block">
        {MOCK_SESSION.quizTitle}
      </span>

      <span className="ml-auto flex items-center gap-3">
        <span className="text-pin text-sm text-accent-cyan">{MOCK_SESSION.pin}</span>

        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-chalk-mute">
          <GroupsIcon className="h-4 w-4" />
          {stage === 'lobby' ? joined : MOCK_PLAYERS.length}
        </span>

        <IconButton
          icon={CloseIcon}
          label="Keluar dari sesi"
          size="sm"
          onClick={() => {
            window.location.hash = '/dashboard'
          }}
        />
      </span>
    </header>
  )

  const controls = (
    <nav className="flex h-14 shrink-0 items-center gap-2 border-t border-hairline bg-elevated px-4">
      <Badge tone="neutral" size="sm">
        {STAGES[stageIndex].label}
      </Badge>

      <span className="ml-auto flex items-center gap-2">
        {stage === 'question' ? (
          <Badge tone={remaining <= 5 ? 'danger' : 'cyan'} size="sm">
            {revealed ? 'Waktu habis' : 'Jawaban dibuka'}
          </Badge>
        ) : null}

        {stage === 'question' ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setRevealed(true)
              setStageIndex(2)
            }}
          >
            Lewati soal
          </Button>
        ) : null}

        {stage === 'result' ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              advanceQuestion()
              setStageIndex(1)
            }}
          >
            Soal berikutnya
          </Button>
        ) : null}

        <Button size="sm" variant="primary" trailingIcon={ArrowRightIcon} onClick={next}>
          {stageIndex === STAGES.length - 1 ? 'Sesi baru' : 'Lanjut'}
        </Button>
      </span>
    </nav>
  )

  return (
    <StageLayout topbar={topbar} controls={controls}>
      <div className="absolute inset-0 cyber-grid opacity-50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

      <div className="relative flex min-h-full flex-col px-gutter py-6 lg:px-gutter-lg">
        {/* ---------------------------------- Lobi ---------------------------------- */}
        {stage === 'lobby' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-8">
            {pinPanel}

            <div className="flex w-full max-w-3xl flex-col gap-3">
              <p className="text-xs font-bold uppercase tracking-wider text-chalk-faint">
                Peserta yang bergabung
              </p>

              <div className="dark-scroll grid max-h-56 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
                {MOCK_PLAYERS.slice(0, joined).map((player) => (
                  <PlayerBadge key={player.id} name={player.name} size="sm" />
                ))}

                {joined === 0 ? (
                  <p className="col-span-full py-6 text-center text-sm text-chalk-faint">
                    Menunggu peserta pertama bergabung...
                  </p>
                ) : null}
              </div>
            </div>

            <Button
              variant="brand"
              size="lg"
              leadingIcon={PlayIcon}
              disabled={joined === 0}
              onClick={goLive}
            >
              Mulai permainan
            </Button>
          </div>
        ) : null}

        {/* ------------------------------- Pertanyaan ------------------------------- */}
        {stage === 'question' ? (
          <div className="flex flex-1 flex-col gap-5">
            <div className="flex items-start gap-5">
              <div className="min-w-0 flex-1 rounded-card border border-hairline bg-surface px-6 py-5">
                <Badge tone="blue" size="sm" className="mb-3">
                  Soal {question.index} dari {MOCK_QUESTIONS.length}
                </Badge>
                <p className="font-display text-2xl font-bold leading-snug text-chalk sm:text-4xl">
                  {question.text}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-center gap-3">
                <TimerRing
                  remaining={revealed ? 0 : remaining}
                  total={question.time}
                  size={116}
                  className="hidden shrink-0 sm:inline-flex"
                />

                {/* Jumlah peserta yang sudah menjawab */}
                <div className="rounded-panel border border-accent-cyan/35 bg-accent-cyan/10 px-5 py-2 text-center">
                  <p className="font-mono text-2xl font-bold leading-none text-accent-cyan">
                    {answersIn}
                  </p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-chalk-mute">
                    Jawaban masuk
                  </p>
                </div>
              </div>
            </div>

            {optionsVisible ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {question.answers.map((answer, index) => (
                  <AnswerTile
                    key={index}
                    slot={index}
                    label={answer.text}
                    variant="display"
                    count={revealed ? distribution[index].count : null}
                    showCorrect={revealed}
                    correct={answer.correct}
                    state={revealed && !answer.correct ? 'dimmed' : 'idle'}
                    className="items-center"
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-6 rounded-card border border-hairline bg-surface px-6 py-12">
                <p className="font-mono text-6xl font-bold leading-none text-accent-cyan sm:text-7xl">
                  {readyLeft}
                </p>

                <div className="h-1.5 w-full max-w-md overflow-hidden rounded-pill bg-surface-soft">
                  <div
                    className="h-full rounded-pill bg-brand-sweep transition-[width] duration-1000 ease-linear"
                    style={{ width: (readyLeft / READY_SECONDS) * 100 + '%' }}
                  />
                </div>

                <p className="text-sm font-semibold text-chalk-mute">
                  Pilihan jawaban muncul sebentar lagi
                </p>
              </div>
            )}
          </div>
        ) : null}

        {/* ---------------------------------- Hasil ---------------------------------- */}
        {stage === 'result' ? (
          <div className="flex flex-1 flex-col gap-5">
            <div className="rounded-card border border-hairline bg-surface px-6 py-4">
              <p className="font-display text-lg font-bold text-chalk sm:text-2xl">
                {question.text}
              </p>
              <p className="mt-1 text-xs font-semibold text-chalk-mute">
                {totalResponses} jawaban masuk · {distribution.find((item) => item.correct)?.count}{' '}
                benar
              </p>
            </div>

            <div className="min-h-0 flex-1 rounded-card border border-hairline bg-elevated p-5">
              <AnswerChart items={distribution} />
            </div>
          </div>
        ) : null}

        {/* -------------------------------- Peringkat -------------------------------- */}
        {stage === 'leaderboard' ? (
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4">
            <div className="flex items-center gap-3">
              <TrophyIcon className="h-5 w-5 text-warning" />
              <h2 className="font-display text-xl font-bold text-chalk">Peringkat sementara</h2>
              <Badge tone="neutral" size="sm" className="ml-auto">
                setelah soal {question.index}
              </Badge>
            </div>

            <div className="dark-scroll min-h-0 flex-1 overflow-y-auto pr-1">
              <LeaderboardList players={MOCK_PLAYERS} />
            </div>
          </div>
        ) : null}

        {/* ---------------------------------- Podium ---------------------------------- */}
        {stage === 'podium' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-8">
            <div className="flex flex-col items-center gap-2">
              <Badge tone="warning" icon={TrophyIcon}>
                Sesi selesai
              </Badge>
              <h2 className="font-display text-3xl font-bold tracking-tight text-chalk sm:text-4xl">
                Juara CodeLabz Quiz
              </h2>
            </div>

            <PodiumStage players={MOCK_PLAYERS.slice(0, 3)} />
          </div>
        ) : null}
      </div>
    </StageLayout>
  )
}
