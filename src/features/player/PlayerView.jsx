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
import { MOCK_QUESTIONS, MOCK_SESSION } from '../../data/mock/gameMock.js'
import { CHARACTERS, findCharacter, pickRandomCharacter } from '../../data/mock/charactersMock.js'
import { RULES, validate } from '../../lib/validators.js'
import toast from '../../components/ui/toast.js'

/**
 * Player View — antarmuka peserta.
 *
 * Halaman ini SENGAJA tampil berbeda dari area kerja pengajar: tanpa sidebar,
 * tanpa bilah atas aplikasi. Bentuknya menyerupai halaman bergabung tersendiri
 * (seperti kahoot.it), karena peserta hanya perlu tiga hal: PIN, nama, karakter.
 *
 * Alur: PIN -> nama -> menghubungkan -> menunggu -> soal -> umpan balik -> selesai
 *
 * CATATAN SIMULASI
 * ----------------
 * Validasi PIN, penilaian, dan perpindahan soal masih berjalan lokal. Pada
 * Phase 7 seluruh keputusan ini diambil server: validasi PIN, batas waktu,
 * penolakan jawaban ganda, dan perhitungan skor.
 *
 * Status koneksi memakai event online/offline peramban yang sesungguhnya.
 */

const STAGE = {
  join: 'join',
  nickname: 'nickname',
  connecting: 'connecting',
  lobby: 'lobby',
  ready: 'ready',
  question: 'question',
  feedback: 'feedback',
  finished: 'finished',
}

/** Jeda sebelum pilihan jawaban muncul, sesuai permintaan. */
const READY_SECONDS = 5

/**
 * Poin jawaban benar.
 *
 * Sesuai kesepakatan: yang menjawab paling cepat mendapat poin penuh; makin
 * lambat makin sedikit, dengan batas bawah SETENGAH poin maksimum. Jawaban
 * salah selalu 0.
 *
 *   tepat waktu (0 detik terpakai) -> 1000
 *   mepet batas waktu              -> 500
 */
const MAX_POINTS = 1000
const MIN_POINTS = 500

function scoreFor(remaining, total) {
  const safeTotal = total > 0 ? total : 1
  const used = Math.min(1, Math.max(0, (safeTotal - remaining) / safeTotal))
  return Math.round(MAX_POINTS - (MAX_POINTS - MIN_POINTS) * used)
}

export default function PlayerView({ params = {} }) {
  const [stage, setStage] = useState(STAGE.join)
  const [pin, setPin] = useState(params.pin || '')
  const [nickname, setNickname] = useState('')
  const [characterId, setCharacterId] = useState(null)
  const [takenCharacters, setTakenCharacters] = useState([])
  const [errors, setErrors] = useState({})
  const [questionIndex, setQuestionIndex] = useState(0)
  const [remaining, setRemaining] = useState(0)
  const [readyLeft, setReadyLeft] = useState(READY_SECONDS)
  const [selected, setSelected] = useState(null)
  const [lastResult, setLastResult] = useState(null)
  const [score, setScore] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [online, setOnline] = useState(true)

  const question = MOCK_QUESTIONS[questionIndex]
  const totalQuestions = MOCK_QUESTIONS.length
  const character = useMemo(() => findCharacter(characterId), [characterId])

  /* --------------------------- Status koneksi nyata --------------------------- */
  useEffect(() => {
    setOnline(navigator.onLine)

    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)

    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  /* ------------------------ Menghubungkan ke sesi host ------------------------ */
  useEffect(() => {
    if (stage !== STAGE.connecting) return undefined
    const timer = setTimeout(() => setStage(STAGE.lobby), 2200)
    return () => clearTimeout(timer)
  }, [stage])

  /* ------------------------ Hitung mundur sebelum soal ------------------------ */
  useEffect(() => {
    if (stage !== STAGE.ready) return undefined

    setReadyLeft(READY_SECONDS)
    const timer = setInterval(() => {
      setReadyLeft((value) => {
        if (value <= 1) {
          clearInterval(timer)
          setStage(STAGE.question)
          return 0
        }
        return value - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [stage])

  /* ------------------------------ Hitung mundur ------------------------------ */
  useEffect(() => {
    if (stage !== STAGE.question) return undefined
    setRemaining(question.time)

    const timer = setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          clearInterval(timer)
          setLastResult({ correct: false, earned: 0, timeout: true })
          setStage(STAGE.feedback)
          return 0
        }
        return value - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [stage, question])

  /* --------------------------------- Aksi --------------------------------- */

  const submitPin = () => {
    /*
     * Pemeriksaan keberadaan PIN masih memakai daftar sesi simulasi: hanya PIN
     * contoh yang dianggap aktif. Setelah backend ada, pemeriksaan ini menjadi
     * permintaan ke server.
     */
    const message =
      validate(pin, [[RULES.digits, 6, 'Game PIN harus 6 angka.']]) ||
      (pin === MOCK_SESSION.pin
        ? null
        : `PIN ${pin} tidak ditemukan atau sesi sudah berakhir. Untuk demo, gunakan PIN ${MOCK_SESSION.pin}.`)

    if (message) {
      setErrors({ pin: message })
      toast.error('Tidak bisa bergabung', 'Periksa kembali Game PIN Anda.')
      return
    }

    setErrors({})
    setStage(STAGE.nickname)
  }

  const submitNickname = () => {
    const message =
      validate(nickname, [
        [RULES.required, 'Nama tidak boleh kosong.'],
        [RULES.minLength, 2, 'Nama minimal 2 karakter.'],
        [RULES.maxLength, 20, 'Nama maksimal 20 karakter.'],
      ]) || null

    if (message) {
      setErrors({ nickname: message })
      toast.error('Nama belum sesuai', message)
      return
    }

    // Karakter diberikan secara acak saat peserta bergabung.
    const random = pickRandomCharacter(takenCharacters)
    setCharacterId(random.id)
    setTakenCharacters((current) => [...current, random.id])
    setErrors({})
    setStage(STAGE.connecting)
  }

  const submitAnswer = useCallback(
    (index) => {
      if (stage !== STAGE.question || selected !== null) return

      setSelected(index)
      const isCorrect = question.answers[index].correct
      const earned = isCorrect ? scoreFor(remaining, question.time) : 0

      if (isCorrect) {
        setScore((value) => value + earned)
        setCorrectCount((value) => value + 1)
      }

      setLastResult({ correct: isCorrect, earned, timeout: false })
      setTimeout(() => setStage(STAGE.feedback), 420)
    },
    [stage, selected, question, remaining]
  )

  const nextQuestion = () => {
    if (questionIndex + 1 >= totalQuestions) {
      setStage(STAGE.finished)
      return
    }
    setQuestionIndex((value) => value + 1)
    setSelected(null)
    setLastResult(null)
    setStage(STAGE.ready)
  }

  const restart = () => {
    setStage(STAGE.join)
    setQuestionIndex(0)
    setSelected(null)
    setLastResult(null)
    setScore(0)
    setCorrectCount(0)
    setNickname('')
    setCharacterId(null)
    setPin('')
  }

  const showBrand = stage === STAGE.join || stage === STAGE.nickname || stage === STAGE.connecting

  return (
    <div className="relative flex min-h-dvh flex-col bg-canvas text-chalk">
      <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

      {/* ------------------------ Bilah status peserta ------------------------ */}
      {!showBrand ? (
        <header className="relative z-10 flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-canvas/85 px-gutter backdrop-blur-md">
          <span className="text-pin text-xs text-accent-cyan">{pin}</span>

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
                  Untuk demo, gunakan PIN {MOCK_SESSION.pin}
                </p>
              )}

              <Button variant="brand" size="lg" full onClick={submitPin}>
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
                  if (event.key === 'Enter') submitNickname()
                }}
                error={errors.nickname}
                hint="Nama ini akan tampil di layar host."
                required
              />

              <Button variant="brand" size="lg" full onClick={submitNickname}>
                Lanjut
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

        {/* ========================= 5. Hitung mundur soal ========================= */}
        {stage === STAGE.ready ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 text-center">
            <div className="flex flex-col items-center gap-3">
              <Badge tone="violet" size="sm">
                Soal {question.index} dari {totalQuestions}
              </Badge>
              <p className="font-display text-xl font-bold text-chalk">Bersiap...</p>
            </div>

            <p className="font-mono text-7xl font-bold leading-none text-accent-cyan">
              {readyLeft}
            </p>

            {/* Garis hitung mundur */}
            <div className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-soft">
              <div
                className="h-full rounded-pill bg-brand-sweep transition-[width] duration-1000 ease-linear"
                style={{ width: (readyLeft / READY_SECONDS) * 100 + '%' }}
              />
            </div>

            <p className="text-sm text-chalk-mute">Pilihan jawaban akan muncul sebentar lagi.</p>
          </div>
        ) : null}

        {/* =============================== 6. Soal =============================== */}
        {stage === STAGE.question ? (
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-5">
            <div className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <Badge tone="blue" size="sm">
                  Soal {question.index} dari {totalQuestions}
                </Badge>
                <p className="mt-2 font-display text-lg font-bold leading-snug text-chalk">
                  {question.text}
                </p>
              </div>

              <TimerRing remaining={remaining} total={question.time} size={84} />
            </div>

            <div className="grid flex-1 content-start gap-3">
              {question.answers.map((answer, index) => (
                <AnswerTile
                  key={index}
                  slot={index}
                  label={answer.text}
                  variant="button"
                  state={selected === index ? 'selected' : selected !== null ? 'dimmed' : 'idle'}
                  disabled={selected !== null}
                  onClick={() => submitAnswer(index)}
                />
              ))}
            </div>

            <p className="text-center text-xs font-semibold text-chalk-faint">
              Pilih satu jawaban. Jawaban tidak dapat diubah.
            </p>
          </div>
        ) : null}

        {/* ============================ 7. Umpan balik ============================ */}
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
                  ? `Kamu mendapat ${lastResult.earned} poin.`
                  : `Jawaban benar: ${question.answers.find((item) => item.correct)?.text}`}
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
                <span className="font-mono text-lg font-bold text-success">
                  {correctCount}/{totalQuestions}
                </span>
              </Card>
              <Card padding="md" className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-chalk-faint">Soal</span>
                <span className="font-mono text-lg font-bold text-chalk">
                  {questionIndex + 1}/{totalQuestions}
                </span>
              </Card>
            </div>

            <Button variant="primary" size="lg" full onClick={nextQuestion}>
              {questionIndex + 1 >= totalQuestions ? 'Lihat hasil akhir' : 'Soal berikutnya'}
            </Button>
          </div>
        ) : null}

        {/* ============================== 8. Selesai ============================== */}
        {stage === STAGE.finished ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full border border-warning/40 bg-warning/12">
              <TrophyIcon className="h-9 w-9 text-warning" />
            </span>

            <div className="flex flex-col gap-2">
              <h1 className="font-display text-2xl font-bold text-chalk">Sesi selesai!</h1>
              <p className="text-sm text-chalk-mute">
                Kerja bagus, {nickname.trim()}. Lihat layar utama untuk podium akhir.
              </p>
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
                  <span className="font-mono text-2xl font-bold text-success">
                    {correctCount}/{totalQuestions}
                  </span>
                </div>
              </div>
            </Card>

            <div className="flex w-full flex-col gap-2">
              <Button
                variant="secondary"
                full
                onClick={() => {
                  window.location.hash = '/podium'
                }}
              >
                Lihat podium
              </Button>
              <Button variant="ghost" full onClick={restart}>
                Main lagi
              </Button>
            </div>
          </div>
        ) : null}
      </main>

      {/* Catatan simulasi */}
      <footer className="relative z-10 border-t border-hairline px-gutter py-3 text-center">
        <p className="text-[11px] font-semibold text-chalk-faint">
          PIN contoh: {MOCK_SESSION.pin} · {CHARACTERS.length} karakter · penilaian masih simulasi
          lokal
        </p>
      </footer>
    </div>
  )
}
