import { useCallback, useEffect, useMemo, useState } from 'react'

import StageLayout from '../../layouts/StageLayout.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import AnswerTile from '../../components/game/AnswerTile.jsx'
import AnswerChart from '../../components/game/AnswerChart.jsx'
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import TimerRing from '../../components/game/TimerRing.jsx'
import BrandLogo from '../../components/brand/BrandLogo.jsx'
import QuizPicker from '../../components/library/QuizPicker.jsx'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  GroupsIcon,
  PlayIcon,
  TrophyIcon,
} from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import useGameChannel from '../../lib/useGameChannel.js'
import { listMyQuizzes, getQuizWithQuestions } from '../../data/api/quizzes.js'
import {
  createGameSession,
  advanceSession,
  getLeaderboard,
  getAnswerDistribution,
  listPlayers,
} from '../../data/api/game.js'
import toast from '../../components/ui/toast.js'

/**
 * Host View — layar utama yang ditampilkan di depan kelas.
 *
 * SELURUHNYA DATA SUNGGUHAN. Tidak ada lagi simulasi:
 *   - PIN dibuat server dan dijamin unik
 *   - Peserta yang muncul adalah orang yang benar-benar bergabung
 *   - Jumlah jawaban masuk berasal dari langganan Realtime
 *   - Waktu jawaban dicatat server, bukan oleh peramban
 *
 * Kuis mana yang dijalankan ditentukan ALAMAT:
 *   #/host            host memilih kuis lebih dulu; sesi BELUM dibuat
 *   #/host?quiz=<id>  langsung menjalankan kuis itu (dipakai tombol "Mainkan")
 *
 * Tahapan: pilih kuis -> lobi -> soal -> hasil -> peringkat -> podium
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

export default function HostView({ params = {} }) {
  const dimintaId = params.quiz || ''

  const [sessionId, setSessionId] = useState(null)
  const [pin, setPin] = useState(null)
  const [quizTitle, setQuizTitle] = useState('')
  const [questions, setQuestions] = useState([])
  const [stageIndex, setStageIndex] = useState(0)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [players, setPlayers] = useState([])
  const [answersIn, setAnswersIn] = useState(0)
  const [distribution, setDistribution] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [optionsVisible, setOptionsVisible] = useState(false)
  const [readyLeft, setReadyLeft] = useState(READY_SECONDS)
  const [remaining, setRemaining] = useState(0)
  const [revealed, setRevealed] = useState(false)

  /* Daftar kuis milik host, untuk layar pemilihan. */
  const [daftar, setDaftar] = useState([])
  /* Benar bila host belum memilih kuis — sesi belum dibuat. */
  const [perluPilih, setPerluPilih] = useState(false)
  /* Kuis terpilih yang belum punya pertanyaan, jadi belum bisa dijalankan. */
  const [tanpaSoal, setTanpaSoal] = useState(null)

  const stage = STAGES[stageIndex].id
  const question = questions[questionIndex]

  /* ---------------------- Menyiapkan kuis dan sesi host ---------------------- */
  const { loading, error, reload } = useAsync(async () => {
    const semua = await listMyQuizzes()
    setDaftar(semua)

    /*
     * Kuis mana yang dijalankan ditentukan ALAMAT:
     *   #/host?quiz=<id>  langsung menjalankan kuis itu
     *   #/host            host memilih lebih dulu
     *
     * Sesi SENGAJA tidak dibuat sebelum pilihan ada. Sebelumnya halaman ini
     * selalu membuat sesi untuk kuis pertama begitu dibuka, sehingga setiap
     * kunjungan meninggalkan satu sesi kosong di database.
     */
    const diminta = dimintaId ? semua.find((item) => item.id === dimintaId) : null

    if (dimintaId && !diminta) {
      toast.info(
        'Kuis tidak ditemukan',
        'Kuis pada tautan itu mungkin sudah dihapus. Silakan pilih kuis lain.'
      )
    }

    if (!diminta) {
      setPerluPilih(true)
      setTanpaSoal(null)
      return { tahap: 'pilih' }
    }

    const lengkap = await getQuizWithQuestions(diminta.id)

    if (lengkap.questions.length === 0) {
      setPerluPilih(true)
      setTanpaSoal(diminta)
      return { tahap: 'pilih' }
    }

    const sesi = await createGameSession(diminta.id)

    setQuestions(lengkap.questions)
    setQuizTitle(lengkap.title)
    setSessionId(sesi.sessionId)
    setPin(sesi.pin)
    setPerluPilih(false)
    setTanpaSoal(null)

    return { tahap: 'sesi' }
  }, [dimintaId])

  /* --------------------------- Langganan Realtime --------------------------- */
  const { connected, presenceCount } = useGameChannel(sessionId, {
    onPlayerJoined: () => {
      listPlayers(sessionId).then(setPlayers).catch(() => {})
    },
    onAnswer: () => {
      setAnswersIn((value) => value + 1)
    },
  })

  // Daftar peserta awal; disegarkan lagi setiap ada yang bergabung.
  useEffect(() => {
    if (!sessionId) return undefined
    listPlayers(sessionId).then(setPlayers).catch(() => {})
    return undefined
  }, [sessionId])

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

  /* --------------------------- Hitung mundur soal --------------------------- */
  useEffect(() => {
    if (stage !== 'question' || !optionsVisible || !question) return undefined

    setRemaining(question.time)
    setRevealed(false)
    setAnswersIn(0)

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

  /* ------------------------------ Pindah tahap ------------------------------ */

  const pindahTahap = useCallback(
    async (status, index = null) => {
      const target = STAGES.findIndex((item) => item.id === status)
      if (target < 0) return

      try {
        await advanceSession(sessionId, status, index)
      } catch (issue) {
        toast.error('Gagal memindahkan tahap', issue.message)
        return
      }

      setStageIndex(target)
    },
    [sessionId]
  )

  const mulaiPermainan = () => pindahTahap('question', 0)

  const tampilkanHasil = async () => {
    if (question) {
      try {
        setDistribution(await getAnswerDistribution(sessionId, question.id))
      } catch {
        setDistribution([])
      }
    }
    await pindahTahap('result', questionIndex)
  }

  const tampilkanPeringkat = async () => {
    try {
      setLeaderboard(await getLeaderboard(sessionId))
    } catch {
      setLeaderboard([])
    }
    await pindahTahap('leaderboard', questionIndex)
  }

  const soalBerikutnya = async () => {
    const next = questionIndex + 1

    if (next >= questions.length) {
      try {
        setLeaderboard(await getLeaderboard(sessionId))
      } catch {
        setLeaderboard([])
      }
      await pindahTahap('podium', questionIndex)
      return
    }

    setQuestionIndex(next)
    setRevealed(false)
    setDistribution([])
    await pindahTahap('question', next)
  }

  const totalResponses = useMemo(
    () => distribution.reduce((sum, item) => sum + item.count, 0),
    [distribution]
  )

  /* --------------------------------- Tampilan --------------------------------- */

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <Spinner size="lg" label="Menyiapkan sesi" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
        <ErrorState
          title="Gagal menyiapkan sesi"
          description={error.message}
          onRetry={reload}
          className="max-w-lg"
        />
      </div>
    )
  }

  /*
   * Layar pemilihan kuis. Ditampilkan bila alamat tidak menyebut kuis tertentu,
   * atau bila kuis yang diminta belum punya pertanyaan. Sesi dan PIN BELUM
   * dibuat di tahap ini.
   */
  if (perluPilih || !sessionId) {
    return (
      <div className="flex min-h-dvh flex-col items-center bg-canvas px-gutter py-8 lg:px-gutter-lg">
        <div className="w-full max-w-2xl">
          <div className="mb-6 flex items-start gap-3">
            <IconButton
              icon={ArrowLeftIcon}
              label="Kembali ke dasbor"
              onClick={() => {
                window.location.hash = '/dashboard'
              }}
            />

            <div className="min-w-0 flex-1">
              <h1 className="font-display text-xl font-bold tracking-tight text-chalk sm:text-2xl">
                Pilih kuis untuk dijalankan
              </h1>
              <p className="mt-1 text-sm text-chalk-mute">
                PIN dan sesi baru dibuat setelah kuis dipilih.
              </p>
            </div>
          </div>

          {tanpaSoal ? (
            <Card padding="md" className="mb-4 flex flex-wrap items-center gap-3">
              <Badge tone="warning" dot>
                Kuis “{tanpaSoal.title}” belum punya pertanyaan
              </Badge>
              <Button
                size="sm"
                variant="secondary"
                className="ml-auto"
                onClick={() => {
                  window.location.hash = `/studio?quiz=${tanpaSoal.id}`
                }}
              >
                Buka di Studio
              </Button>
            </Card>
          ) : null}

          <QuizPicker
            items={daftar}
            onPick={(kuis) => {
              window.location.hash = `/host?quiz=${kuis.id}`
            }}
            actionLabel="Jalankan"
            emptyTitle="Belum ada kuis yang bisa dimainkan"
            emptyDescription="Buat kuis dan tambahkan minimal satu pertanyaan di Studio Kuis, lalu kembali ke sini."
            onCreate={() => {
              window.location.hash = '/studio'
            }}
            createLabel="Buka Studio Kuis"
          />
        </div>
      </div>
    )
  }

  const topbar = (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-elevated px-4">
      <BrandLogo height={24} />

      <span className="hidden text-xs font-bold text-chalk-faint sm:block">{quizTitle}</span>

      <span className="ml-auto flex items-center gap-3">
        <Badge tone={connected ? 'success' : 'warning'} size="sm" dot>
          {connected ? 'Tersambung' : 'Menyambung'}
        </Badge>

        <span className="text-pin text-sm text-accent-cyan">{pin}</span>

        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-chalk-mute">
          <GroupsIcon className="h-4 w-4" />
          {players.length}
        </span>

        <IconButton
          icon={CloseIcon}
          label="Keluar dari sesi"
          size="sm"
          onClick={async () => {
            try {
              await advanceSession(sessionId, 'ended', questionIndex)
            } catch {
              /* sesi tetap ditinggalkan walau gagal menutup */
            }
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
          <>
            <Badge tone={remaining <= 5 ? 'danger' : 'cyan'} size="sm">
              {revealed ? 'Waktu habis' : `${answersIn} jawaban masuk`}
            </Badge>
            <Button size="sm" variant="secondary" onClick={tampilkanHasil}>
              Lewati soal
            </Button>
          </>
        ) : null}

        {stage === 'result' ? (
          <>
            <Button size="sm" variant="secondary" onClick={tampilkanPeringkat}>
              Lihat peringkat
            </Button>
            <Button
              size="sm"
              variant="primary"
              trailingIcon={ArrowRightIcon}
              onClick={soalBerikutnya}
            >
              {questionIndex + 1 >= questions.length ? 'Podium' : 'Soal berikutnya'}
            </Button>
          </>
        ) : null}

        {stage === 'leaderboard' ? (
          <Button
            size="sm"
            variant="primary"
            trailingIcon={ArrowRightIcon}
            onClick={soalBerikutnya}
          >
            {questionIndex + 1 >= questions.length ? 'Podium' : 'Soal berikutnya'}
          </Button>
        ) : null}

        {stage === 'podium' ? (
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              window.location.hash = '/dashboard'
            }}
          >
            Selesai
          </Button>
        ) : null}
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
            <Card
              padding="lg"
              className="flex w-full max-w-3xl flex-col gap-5 sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 flex-col gap-1">
                <p className="text-sm font-bold text-chalk-mute">
                  Buka <span className="text-chalk">codelabz.id/join</span> lalu masukkan PIN
                </p>
                <p className="text-pin mt-1 text-4xl text-accent-cyan sm:text-6xl">{pin}</p>
                <p className="text-xs text-chalk-faint">Tidak perlu memasang aplikasi</p>
              </div>

              <div className="flex shrink-0 items-center gap-3 sm:flex-col">
                <Badge tone="cyan" dot>
                  {players.length} peserta
                </Badge>
                <span className="text-xs font-semibold text-chalk-faint">
                  {presenceCount} terhubung
                </span>
              </div>
            </Card>

            <div className="flex w-full max-w-3xl flex-col gap-3">
              <p className="text-xs font-bold uppercase tracking-wider text-chalk-faint">
                Peserta yang bergabung
              </p>

              {players.length === 0 ? (
                <p className="py-6 text-center text-sm text-chalk-faint">
                  Menunggu peserta pertama bergabung...
                </p>
              ) : (
                <div className="dark-scroll grid max-h-56 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
                  {players.map((player) => (
                    <span
                      key={player.id}
                      className="truncate rounded-panel border border-hairline bg-surface px-3 py-2 text-sm font-bold text-chalk"
                    >
                      {player.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <Button
              variant="brand"
              size="lg"
              leadingIcon={PlayIcon}
              disabled={players.length === 0}
              onClick={mulaiPermainan}
            >
              Mulai permainan
            </Button>
          </div>
        ) : null}

        {/* ------------------------------- Pertanyaan ------------------------------- */}
        {stage === 'question' && question ? (
          <div className="flex flex-1 flex-col gap-5">
            <div className="flex items-start gap-5">
              <div className="min-w-0 flex-1 rounded-card border border-hairline bg-surface px-6 py-5">
                <Badge tone="blue" size="sm" className="mb-3">
                  Soal {questionIndex + 1} dari {questions.length}
                </Badge>
                <p className="font-display text-2xl font-bold leading-snug text-chalk sm:text-4xl">
                  {question.text}
                </p>
                {question.media ? (
                  <img
                    src={question.media}
                    alt=""
                    className="mt-4 max-h-56 rounded-panel object-contain"
                  />
                ) : null}
              </div>

              <div className="flex shrink-0 flex-col items-center gap-3">
                <TimerRing
                  remaining={revealed ? 0 : remaining}
                  total={question.time}
                  size={116}
                  className="hidden shrink-0 sm:inline-flex"
                />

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
        {stage === 'result' && question ? (
          <div className="flex flex-1 flex-col gap-5">
            <div className="rounded-card border border-hairline bg-surface px-6 py-4">
              <p className="font-display text-lg font-bold text-chalk sm:text-2xl">
                {question.text}
              </p>
              <p className="mt-1 text-xs font-semibold text-chalk-mute">
                {totalResponses} jawaban masuk
              </p>
            </div>

            {distribution.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-card border border-hairline bg-elevated p-5">
                <p className="text-sm text-chalk-faint">Belum ada jawaban yang tercatat.</p>
              </div>
            ) : (
              <div className="min-h-0 flex-1 rounded-card border border-hairline bg-elevated p-5">
                <AnswerChart items={distribution} />
              </div>
            )}
          </div>
        ) : null}

        {/* -------------------------------- Peringkat -------------------------------- */}
        {stage === 'leaderboard' ? (
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4">
            <div className="flex items-center gap-3">
              <TrophyIcon className="h-5 w-5 text-warning" />
              <h2 className="font-display text-xl font-bold text-chalk">Peringkat sementara</h2>
            </div>

            <div className="dark-scroll min-h-0 flex-1 overflow-y-auto pr-1">
              {leaderboard.length === 0 ? (
                <p className="py-8 text-center text-sm text-chalk-faint">Belum ada skor.</p>
              ) : (
                <LeaderboardList players={leaderboard} />
              )}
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

            <PodiumStage players={leaderboard.slice(0, 3)} />
          </div>
        ) : null}
      </div>
    </StageLayout>
  )
}
