import { useCallback, useEffect, useMemo, useState } from 'react'

import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import BrandLogo from '../../components/brand/BrandLogo.jsx'
import BrandLoader from '../../components/common/BrandLoader.jsx'
import AnswerTile from '../../components/game/AnswerTile.jsx'
import CharacterAvatar from '../../components/game/CharacterAvatar.jsx'
import CharacterPicker from '../../components/game/CharacterPicker.jsx'
import PinInput from '../../components/game/PinInput.jsx'
import TimerRing from '../../components/game/TimerRing.jsx'
import { CheckCircleIcon, CloseIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import { CHARACTERS, findCharacter, pickRandomCharacter } from '../../data/mock/charactersMock.js'
import { signInAnonymously } from '../../lib/auth.js'
import useGameChannel from '../../lib/useGameChannel.js'
import {
  joinGameSession,
  submitAnswer,
  getCurrentQuestion,
  getMyPlayer,
  getMyAnswers,
  getSessionLeaderboard,
} from '../../data/api/game.js'
import { RULES, validate } from '../../lib/validators.js'
import toast from '../../components/ui/toast.js'

/**
 * Player View — antarmuka peserta.
 *
 * SELURUHNYA DATA SUNGGUHAN:
 *   - Peserta masuk ANONIM lewat Supabase Auth (tanpa akun, tetap punya identitas)
 *   - PIN dan nama divalidasi SERVER lewat join_game_session()
 *   - Soal diambil lewat get_current_question() — TANPA jawaban benar
 *   - Jawaban dikirim lewat submit_answer(); SKOR DITENTUKAN SERVER
 *   - Tahap permainan diikuti lewat langganan Realtime
 *
 * Perpindahan tahap TIDAK lagi memakai pewaktu lokal. Peserta menunggu host.
 */

const STAGE = {
  join: 'join',
  nickname: 'nickname',
  connecting: 'connecting',
  lobby: 'lobby',
  waiting: 'waiting',
  question: 'question',
  feedback: 'feedback',
  finished: 'finished',
}

export default function PlayerView({ params = {} }) {
  const [stage, setStage] = useState(STAGE.join)
  const [pin, setPin] = useState(params.pin || '')
  const [nickname, setNickname] = useState('')
  const [characterId, setCharacterId] = useState(null)
  const [takenCharacters, setTakenCharacters] = useState([])
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const [sessionId, setSessionId] = useState(null)
  const [playerId, setPlayerId] = useState(null)
  const [quizTitle, setQuizTitle] = useState('')
  const [sessionStatus, setSessionStatus] = useState('lobby')

  const [question, setQuestion] = useState(null)
  const [selected, setSelected] = useState(null)
  const [textAnswer, setTextAnswer] = useState('')
  const [lastResult, setLastResult] = useState(null)
  const [score, setScore] = useState(0)
  const [answers, setAnswers] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [remaining, setRemaining] = useState(0)
  const [online, setOnline] = useState(true)

  const character = useMemo(() => findCharacter(characterId), [characterId])

  /* ------------------------ Identitas anonim + koneksi ------------------------ */
  useEffect(() => {
    signInAnonymously().catch((issue) => {
      toast.error('Gagal menyiapkan sesi', issue.message)
    })
  }, [])

  useEffect(() => {
    setOnline(navigator.onLine)
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])

  /* --------------------------- Langganan Realtime --------------------------- */
  useGameChannel(sessionId, {
    presenceKey: playerId || undefined,
    onSessionChange: (row) => {
      setSessionStatus(row.status)
    },
  })

  /* ------------------ Bereaksi saat host memindahkan tahap ------------------ */
  useEffect(() => {
    if (!sessionId) return undefined

    if (sessionStatus === 'question') {
      setSelected(null)
      setTextAnswer('')
      setLastResult(null)

      getCurrentQuestion(sessionId)
        .then((soal) => {
          if (!soal) return
          setQuestion(soal)
          setRemaining(soal.time)
          setStage(STAGE.question)
        })
        .catch((issue) => toast.error('Gagal memuat soal', issue.message))

      return undefined
    }

    if (sessionStatus === 'result' || sessionStatus === 'leaderboard') {
      if (question) {
        getMyAnswers(sessionId).then(setAnswers).catch(() => {})
      }
      setStage(STAGE.feedback)
      return undefined
    }

    if (sessionStatus === 'podium' || sessionStatus === 'ended') {
      getSessionLeaderboard(sessionId).then(setLeaderboard).catch(() => {})
      getMyPlayer(sessionId)
        .then((me) => {
          if (me) setScore(me.score)
        })
        .catch(() => {})
      setStage(STAGE.finished)
      return undefined
    }

    if (sessionStatus === 'lobby' && stage !== STAGE.connecting) {
      setStage(STAGE.lobby)
    }

    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionStatus, sessionId])

  /* ------------------------- Hitung mundur dari server ------------------------- */
  useEffect(() => {
    if (stage !== STAGE.question || !question) return undefined

    /*
     * Waktu dihitung dari question_started_at yang DICATAT SERVER, bukan dari
     * saat soal diterima peramban. Peserta yang menyambung terlambat tidak
     * mendapat waktu lebih banyak.
     */
    const mulai = question.startedAt ? new Date(question.startedAt).getTime() : Date.now()

    const tick = () => {
      const lewat = Math.floor((Date.now() - mulai) / 1000)
      const sisa = Math.max(0, question.time - lewat)
      setRemaining(sisa)

      if (sisa <= 0 && selected === null) {
        setLastResult({ correct: false, points: 0, timeout: true })
        setStage(STAGE.feedback)
      }
    }

    tick()
    const timer = setInterval(tick, 500)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, question])

  /* --------------------------------- Aksi --------------------------------- */

  const kirimPin = () => {
    const pesan = validate(pin, [[RULES.digits, 6, 'Game PIN harus 6 angka.']])
    if (pesan) {
      setErrors({ pin: pesan })
      return
    }
    setErrors({})
    setStage(STAGE.nickname)
  }

  const gabung = async () => {
    const pesan = validate(nickname, [
      [RULES.required, 'Nama tidak boleh kosong.'],
      [RULES.minLength, 2, 'Nama minimal 2 karakter.'],
      [RULES.maxLength, 20, 'Nama maksimal 20 karakter.'],
    ])

    if (pesan) {
      setErrors({ nickname: pesan })
      return
    }

    setBusy(true)
    try {
      // Identitas anonim dipastikan ada sebelum bergabung.
      await signInAnonymously()

      const hasil = await joinGameSession(pin, nickname.trim())

      const acak = pickRandomCharacter(takenCharacters)
      setCharacterId(acak.id)
      setTakenCharacters((current) => [...current, acak.id])

      setSessionId(hasil.sessionId)
      setPlayerId(hasil.playerId)
      setQuizTitle(hasil.quizTitle)
      setSessionStatus('lobby')
      setErrors({})
      setStage(STAGE.connecting)
    } catch (issue) {
      setErrors({ nickname: issue.message })
      toast.error('Gagal bergabung', issue.message)
    } finally {
      setBusy(false)
    }
  }

  const jawab = useCallback(
    async (index) => {
      if (stage !== STAGE.question || selected !== null || !question) return

      const opsi = question.options[index]
      setSelected(index)

      try {
        // Skor ditentukan server; hasil di bawah ini berasal dari database.
        const hasil = await submitAnswer({
          sessionId,
          questionId: question.id,
          optionId: opsi?.id || null,
        })

        setLastResult({
          correct: hasil.correct,
          points: hasil.points,
          timeout: false,
        })

        if (hasil.correct) setScore((value) => value + hasil.points)
      } catch (issue) {
        toast.error('Jawaban gagal terkirim', issue.message)
        setLastResult({ correct: false, points: 0, timeout: true })
      }
    },
    [stage, selected, question, sessionId]
  )

  /** Mengirim jawaban isian singkat. */
  const jawabIsian = useCallback(async () => {
    if (stage !== STAGE.question || selected !== null || !question) return

    setSelected('terkirim')

    try {
      const hasil = await submitAnswer({
        sessionId,
        questionId: question.id,
        textAnswer: textAnswer.trim(),
      })

      setLastResult({ correct: hasil.correct, points: hasil.points, timeout: false })
      if (hasil.correct) setScore((value) => value + hasil.points)
    } catch (issue) {
      toast.error('Jawaban gagal terkirim', issue.message)
      setLastResult({ correct: false, points: 0, timeout: true })
    }
  }, [stage, selected, question, sessionId, textAnswer])

  const mainLagi = () => {
    setStage(STAGE.join)
    setSessionId(null)
    setPlayerId(null)
    setQuestion(null)
    setSelected(null)
    setTextAnswer('')
    setLastResult(null)
    setScore(0)
    setAnswers([])
    setLeaderboard([])
    setNickname('')
    setCharacterId(null)
    setPin('')
    setSessionStatus('lobby')
  }

  const showBrand = stage === STAGE.join || stage === STAGE.nickname || stage === STAGE.connecting
  const benar = answers.filter((item) => item.correct).length

  return (
    <div className="relative flex min-h-dvh flex-col bg-canvas text-chalk">
      <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

      {!showBrand ? (
        <header className="relative z-10 flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-canvas/85 px-gutter backdrop-blur-md">
          <span className="text-pin text-xs text-accent-cyan">{pin}</span>
          <span className="hidden truncate text-xs font-bold text-chalk-faint sm:block">
            {quizTitle}
          </span>

          <span className="ml-auto flex items-center gap-2">
            <Badge tone={online ? 'success' : 'danger'} size="sm" dot>
              {online ? 'Terhubung' : 'Terputus'}
            </Badge>
            <span className="font-mono text-sm font-bold text-chalk">
              {score.toLocaleString('id-ID')}
            </span>
          </span>
        </header>
      ) : null}

      {!online && !showBrand ? (
        <div
          role="alert"
          className="relative z-10 border-b border-danger/30 bg-danger/12 px-gutter py-2.5 text-center text-xs font-bold text-danger"
        >
          Koneksi terputus. Jawaban Anda mungkin tidak terkirim sampai koneksi kembali.
        </div>
      ) : null}

      <main className="relative z-10 flex flex-1 flex-col px-gutter py-6">
        {/* ============================== 1. Game PIN ============================== */}
        {stage === STAGE.join ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8">
            <div className="flex justify-center">
              <BrandLogo variant="full" height={96} />
            </div>

            <Card padding="lg" className="flex flex-col gap-5">
              <p className="text-center text-sm font-bold text-chalk-soft">Masukkan Game PIN</p>

              <PinInput
                value={pin}
                autoFocus
                onChange={(next) => {
                  setPin(next)
                  if (errors.pin) setErrors({})
                }}
                onComplete={() => setErrors({})}
              />

              {errors.pin ? (
                <p role="alert" className="text-center text-xs font-bold text-danger">
                  {errors.pin}
                </p>
              ) : (
                <p className="text-center text-xs font-semibold text-chalk-faint">
                  PIN ada di layar host
                </p>
              )}

              <Button variant="brand" size="lg" full onClick={kirimPin}>
                Gabung
              </Button>
            </Card>

            <p className="text-center text-xs font-semibold text-chalk-faint">
              Tidak perlu memasang aplikasi
            </p>
          </div>
        ) : null}

        {/* =============================== 2. Nama =============================== */}
        {stage === STAGE.nickname ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8">
            <div className="flex justify-center">
              <BrandLogo variant="full" height={80} />
            </div>

            <Card padding="lg" className="flex flex-col gap-5">
              <Input
                id="player-nickname"
                label="Nama tampilan"
                placeholder="Masukkan nama Anda"
                value={nickname}
                maxLength={20}
                autoFocus
                onChange={(event) => {
                  setNickname(event.target.value)
                  if (errors.nickname) setErrors({})
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') gabung()
                }}
                error={errors.nickname}
                hint="Nama ini akan tampil di layar host."
                required
              />

              <Button variant="brand" size="lg" full loading={busy} onClick={gabung}>
                {busy ? 'Menghubungkan' : 'Lanjut'}
              </Button>
            </Card>

            <p className="text-center text-xs font-semibold text-chalk-faint">
              Sebaiknya jangan memakai nama asli
            </p>
          </div>
        ) : null}

        {/* ============================ 3. Menghubungkan ============================ */}
        {stage === STAGE.connecting ? (
          <div className="flex flex-1 items-center justify-center">
            <BrandLoader label="Menghubungkan ke sesi host" size="md" />
          </div>
        ) : null}

        {/* =============================== 4. Menunggu =============================== */}
        {stage === STAGE.lobby ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6">
            <div className="flex flex-col items-center gap-4 text-center">
              <CharacterAvatar character={character} size="lg" />

              <div className="flex flex-col gap-1">
                <h1 className="font-display text-2xl font-bold text-chalk">{nickname.trim()}</h1>
                <p className="text-sm text-chalk-mute">
                  Kamu sudah masuk! Lihat layar utama untuk melihat namamu.
                </p>
              </div>

              <Badge tone="cyan" dot>
                Menunggu host memulai
              </Badge>
            </div>

            <CharacterPicker
              value={characterId}
              onChange={setCharacterId}
              takenIds={takenCharacters.filter((id) => id !== characterId)}
            />
          </div>
        ) : null}

        {/* =============================== 5. Soal =============================== */}
        {stage === STAGE.question && question ? (
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-5">
            <div className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <Badge tone="blue" size="sm">
                  Soal {question.index + 1} dari {question.total}
                </Badge>
                <p className="mt-2 font-display text-lg font-bold leading-snug text-chalk">
                  {question.text}
                </p>
              </div>

              <TimerRing remaining={remaining} total={question.time} size={84} />
            </div>

            {question.media ? (
              <img
                src={question.media}
                alt=""
                className="max-h-48 rounded-panel border border-hairline object-contain"
              />
            ) : null}

            {question.type === 'isian' ? (
              <div className="flex flex-col gap-3">
                <Input
                  id="player-isian"
                  label="Jawaban Anda"
                  placeholder="Ketik jawaban lalu kirim"
                  value={textAnswer}
                  onChange={(event) => setTextAnswer(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && textAnswer.trim() && selected === null) {
                      jawabIsian()
                    }
                  }}
                  disabled={selected !== null}
                  hint="Pencocokan mengabaikan huruf besar/kecil."
                />
                <Button
                  variant="brand"
                  full
                  disabled={!textAnswer.trim() || selected !== null}
                  onClick={jawabIsian}
                >
                  Kirim jawaban
                </Button>
              </div>
            ) : (
              <div className="grid flex-1 content-start gap-3">
                {question.options.map((option, index) => (
                  <AnswerTile
                    key={option.id}
                    slot={index}
                    label={option.text}
                    variant="button"
                    state={
                      selected === index ? 'selected' : selected !== null ? 'dimmed' : 'idle'
                    }
                    disabled={selected !== null}
                    onClick={() => jawab(index)}
                  />
                ))}
              </div>
            )}

            <p className="text-center text-xs font-semibold text-chalk-faint">
              Pilih satu jawaban. Jawaban tidak dapat diubah.
            </p>
          </div>
        ) : null}

        {/* ============================ 6. Umpan balik ============================ */}
        {stage === STAGE.feedback && lastResult ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6">
            <div
              className={
                'flex flex-col items-center gap-3 rounded-card border px-6 py-10 text-center ' +
                (lastResult.correct
                  ? 'border-success/35 bg-success/12'
                  : 'border-danger/35 bg-danger/12')
              }
            >
              <span
                className={
                  'grid h-16 w-16 place-items-center rounded-full ' +
                  (lastResult.correct ? 'bg-success text-canvas' : 'bg-danger text-canvas')
                }
              >
                {lastResult.correct ? (
                  <CheckCircleIcon className="h-8 w-8" />
                ) : (
                  <CloseIcon className="h-8 w-8" />
                )}
              </span>

              <h1
                className={
                  'font-display text-2xl font-bold ' +
                  (lastResult.correct ? 'text-success' : 'text-danger')
                }
              >
                {lastResult.correct
                  ? 'Jawaban benar!'
                  : lastResult.timeout
                    ? 'Waktu habis'
                    : 'Jawaban salah'}
              </h1>

              <p className="text-sm text-chalk-mute">
                {lastResult.correct
                  ? `Kamu mendapat ${lastResult.points} poin.`
                  : 'Menunggu host melanjutkan.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Card padding="md" className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-chalk-faint">Skor</span>
                <span className="font-mono text-lg font-bold text-chalk">
                  {score.toLocaleString('id-ID')}
                </span>
              </Card>
              <Card padding="md" className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-chalk-faint">Benar</span>
                <span className="font-mono text-lg font-bold text-success">{benar}</span>
              </Card>
              <Card padding="md" className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-chalk-faint">Soal</span>
                <span className="font-mono text-lg font-bold text-chalk">
                  {question ? question.index + 1 : 0}
                </span>
              </Card>
            </div>

            <p className="text-center text-sm text-chalk-mute">
              Lihat layar utama. Soal berikutnya muncul otomatis.
            </p>
          </div>
        ) : null}

        {/* ============================== 7. Selesai ============================== */}
        {stage === STAGE.finished ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full border border-warning/40 bg-warning/12">
              <TrophyIcon className="h-9 w-9 text-warning" />
            </span>

            <div className="flex flex-col gap-2">
              <h1 className="font-display text-2xl font-bold text-chalk">Sesi selesai!</h1>
              <p className="text-sm text-chalk-mute">Kerja bagus, {nickname.trim()}.</p>
            </div>

            <Card padding="lg" className="w-full">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-chalk-faint">Total skor</span>
                  <span className="font-mono text-2xl font-bold text-accent-cyan">
                    {score.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-chalk-faint">Jawaban benar</span>
                  <span className="font-mono text-2xl font-bold text-success">{benar}</span>
                </div>
              </div>
            </Card>

            {leaderboard.length > 0 ? (
              <Card padding="lg" className="w-full text-left">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-chalk-faint">
                  Peringkat akhir
                </p>
                <ol className="flex flex-col gap-2">
                  {leaderboard.slice(0, 5).map((item) => (
                    <li key={item.id} className="flex items-center gap-3 text-sm">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-surface-soft font-mono text-xs font-bold text-chalk-mute">
                        {item.rank}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-bold text-chalk">
                        {item.name}
                      </span>
                      <span className="font-mono text-chalk-mute">
                        {item.score.toLocaleString('id-ID')}
                      </span>
                    </li>
                  ))}
                </ol>
              </Card>
            ) : null}

            <Button variant="secondary" full onClick={mainLagi}>
              Main lagi
            </Button>
          </div>
        ) : null}
      </main>

      <footer className="relative z-10 border-t border-hairline px-gutter py-3 text-center">
        <p className="text-[11px] font-semibold text-chalk-faint">
          {CHARACTERS.length} karakter · skor dihitung server
        </p>
      </footer>
    </div>
  )
}
