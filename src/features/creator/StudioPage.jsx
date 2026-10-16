import { useCallback, useEffect, useMemo, useState } from 'react'

import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Checkbox from '../../components/ui/Checkbox.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import Input from '../../components/ui/Input.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Select from '../../components/ui/Select.jsx'
import Switch from '../../components/ui/Switch.jsx'
import Tooltip from '../../components/ui/Tooltip.jsx'
import ShapeIcon from '../../components/game/ShapeIcon.jsx'
import { ANSWER_TONES } from '../../components/game/AnswerTile.jsx'
import ImagePicker from '../../components/common/ImagePicker.jsx'
import QuizPicker from '../../components/library/QuizPicker.jsx'
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  EyeIcon,
  PlayIcon,
  PlusIcon,
  RocketIcon,
  SlidersIcon,
} from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import {
  listMyQuizzes,
  createQuiz,
  getQuizWithQuestions,
  saveQuizTree,
} from '../../data/api/quizzes.js'
import toast from '../../components/ui/toast.js'

/**
 * Studio pembuat kuis.
 *
 * Mendukung tiga tipe pertanyaan:
 *   ganda        pilihan ganda, empat pilihan, satu jawaban benar
 *   benar-salah  dua pilihan tetap
 *   isian        satu jawaban singkat yang dicocokkan tanpa membedakan huruf besar/kecil
 *
 * Kuis yang diedit dapat diganti lewat pemilih kuis, sehingga kuis kedua dan
 * seterusnya juga bisa dibuka. Seluruh perubahan disimpan ke Supabase.
 */

const TYPE_LABEL = {
  ganda: 'Pilihan ganda',
  'benar-salah': 'Benar / Salah',
  isian: 'Isian singkat',
}

/**
 * Menerjemahkan galat database menjadi pesan yang bisa dipahami pengajar.
 *
 * Galat Row Level Security terdengar seperti galat teknis
 * ("new row violates row-level security policy for table \"quizzes\"") padahal
 * artinya sederhana: server menolak karena pengguna yang sedang masuk tidak
 * berhak atas data itu — biasanya karena belum masuk sebagai pengajar.
 *
 * Pesannya sengaja tidak memastikan satu sebab saja. Menyebut "Anda belum
 * masuk" secara pasti akan menyesatkan bila pengguna sebenarnya sudah masuk.
 */
function jelaskanGalat(pesan) {
  const teks = String(pesan || '')
  if (/row[- ]level security|rls|permission denied|not allowed/i.test(teks))
    return 'Server menolak permintaan ini. Pastikan Anda sudah masuk sebagai pengajar, lalu coba lagi.'
  if (/failed to fetch|network/i.test(teks))
    return 'Tidak dapat menghubungi server. Periksa koneksi internet Anda, lalu coba lagi.'
  return teks || 'Kuis tidak dapat diambil dari server.'
}

const TYPE_OPTIONS = [
  { value: 'ganda', label: 'Pilihan ganda' },
  { value: 'benar-salah', label: 'Benar / Salah' },
  { value: 'isian', label: 'Isian singkat' },
]

const TIME_OPTIONS = [
  { value: '10', label: '10 detik' },
  { value: '15', label: '15 detik' },
  { value: '20', label: '20 detik' },
  { value: '30', label: '30 detik' },
  { value: '60', label: '60 detik' },
]

const POINT_OPTIONS = [
  { value: 'standard', label: 'Standar' },
  { value: 'double', label: 'Ganda' },
  { value: 'none', label: 'Tanpa poin' },
]

const LANGUAGE_OPTIONS = [
  { value: 'id', label: 'Bahasa Indonesia' },
  { value: 'en', label: 'English' },
]

const VISIBILITY_OPTIONS = [
  { value: 'privat', label: 'Privat — hanya saya' },
  { value: 'grup', label: 'Grup — anggota grup saya' },
  { value: 'publik', label: 'Publik — siapa saja dengan tautan' },
]

/** Ikon tempat sampah lokal. */
function TrashIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16" />
      <path d="M9.5 7V5.2A1.2 1.2 0 0110.7 4h2.6a1.2 1.2 0 011.2 1.2V7" />
      <path d="M6.5 7l.9 12.1A1.9 1.9 0 009.3 21h5.4a1.9 1.9 0 001.9-1.9L17.5 7" />
      <path d="M10.5 11v6M13.5 11v6" />
    </svg>
  )
}

/** Bentuk jawaban baku untuk setiap tipe pertanyaan. */
function answersForType(type) {
  if (type === 'benar-salah') {
    return [
      { text: 'Benar', correct: true },
      { text: 'Salah', correct: false },
    ]
  }
  if (type === 'isian') {
    return [{ text: '', correct: true }]
  }
  return ANSWER_TONES.map((_, index) => ({ text: '', correct: index === 0 }))
}

/** Bentuk kuis kosong, dipakai sebelum data selesai dimuat dari server. */
function emptyQuiz() {
  return {
    title: '',
    description: '',
    cover: null,
    language: 'id',
    visibility: 'privat',
    folder: '',
    subject: '',
    status: 'draf',
    questions: [],
  }
}

/** Satu pertanyaan kosong baru. Id sementara; server memberi id asli saat disimpan. */
function newQuestion() {
  return {
    id: 'baru-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    type: 'ganda',
    text: '',
    media: null,
    time: '20',
    points: 'standard',
    answers: answersForType('ganda'),
  }
}

/** Benar bila pertanyaan sudah layak dimainkan. */
function isComplete(question) {
  if (!question.text.trim()) return false
  if (question.type === 'isian') return Boolean(question.answers[0]?.text.trim())
  return question.answers.every((answer) => answer.text.trim())
}

export default function StudioPage({ params = {} }) {
  const [quiz, setQuiz] = useState(emptyQuiz)
  const [activeId, setActiveId] = useState(null)
  const [quizId, setQuizId] = useState(null)
  const [savedOpen, setSavedOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [showRank, setShowRank] = useState(true)
  const [saving, setSaving] = useState(false)
  const [gantiSibuk, setGantiSibuk] = useState(false)

  /*
   * Memuat daftar kuis milik pengguna. Bila belum punya kuis sama sekali,
   * satu kuis draf dibuat otomatis supaya Studio langsung dapat dipakai.
   */
  const {
    loading,
    data: daftar,
    error,
    reload,
  } = useAsync(async () => {
    const items = await listMyQuizzes()
    const target = items[0] || (await createQuiz({ title: 'Kuis tanpa judul' }))
    return await listMyQuizzes().then((ulang) => ulang.length > 0 ? ulang : [target])
  }, [])
  const quizzes = daftar || []

  /** Membuka satu kuis ke editor. */
  const bukaKuis = useCallback(async (kuis) => {
    if (!kuis) return
    setGantiSibuk(true)
    try {
      const lengkap = await getQuizWithQuestions(kuis.id)
      const pertanyaan = lengkap.questions.length > 0 ? lengkap.questions : [newQuestion()]

      setQuizId(kuis.id)
      setQuiz({ ...lengkap, questions: pertanyaan })
      setActiveId(pertanyaan[0].id)
    } catch (issue) {
      toast.error('Gagal membuka kuis', issue.message)
    } finally {
      setGantiSibuk(false)
    }
  }, [])

  /*
   * Kuis pertama dibuka otomatis setelah daftar selesai dimuat. Bila alamat
   * memuat ?quiz=<id>, kuis itulah yang dibuka lebih dulu.
   */
  useEffect(() => {
    if (loading || quizId || quizzes.length === 0) return

    const diminta = params.quiz ? quizzes.find((kuis) => kuis.id === params.quiz) : null
    bukaKuis(diminta || quizzes[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, quizzes, quizId, params.quiz])

  /** Membuat kuis baru lalu langsung membukanya di editor. */
  const kuisBaru = async () => {
    setPickerOpen(false)
    setGantiSibuk(true)
    try {
      const dibuat = await createQuiz({ title: 'Kuis tanpa judul' })
      await reload()
      await bukaKuis(dibuat)
      toast.success('Kuis baru dibuat', 'Beri judul lalu tambahkan soal.')
    } catch (issue) {
      toast.error('Gagal membuat kuis', issue.message)
    } finally {
      setGantiSibuk(false)
    }
  }

  /** Menyimpan seluruh kuis ke server. */
  const simpan = async () => {
    if (!quizId) return

    setSaving(true)
    try {
      await saveQuizTree(
        quizId,
        {
          title: quiz.title.trim() || 'Kuis tanpa judul',
          description: quiz.description,
          cover: quiz.cover,
          language: quiz.language,
          visibility: quiz.visibility,
          folder: quiz.folder,
          subject: quiz.subject,
          status: quiz.status,
        },
        quiz.questions
      )

      setSavedOpen(true)
      toast.success('Kuis tersimpan', 'Perubahan sudah tersimpan di server.')
      reload()
    } catch (issue) {
      toast.error('Gagal menyimpan', issue.message)
    } finally {
      setSaving(false)
    }
  }

  const active = useMemo(
    () => quiz.questions.find((question) => question.id === activeId) || quiz.questions[0],
    [quiz, activeId]
  )
  const activeIndex = quiz.questions.findIndex((question) => question.id === active?.id)

  /* ------------------------------ Ubah data kuis ------------------------------ */

  const patchQuestion = (id, patch) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.id === id ? { ...question, ...patch } : question
      ),
    }))
  }

  const changeType = (id, type) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.id === id ? { ...question, type, answers: answersForType(type) } : question
      ),
    }))
  }

  const setAnswerText = (questionId, index, text) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) => {
        if (question.id !== questionId) return question
        return {
          ...question,
          answers: question.answers.map((answer, position) =>
            position === index ? { ...answer, text } : answer
          ),
        }
      }),
    }))
  }

  const markCorrect = (questionId, index) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) => {
        if (question.id !== questionId) return question
        return {
          ...question,
          answers: question.answers.map((answer, position) => ({
            ...answer,
            correct: position === index,
          })),
        }
      }),
    }))
  }

  const addQuestion = () => {
    const id = 'q' + Date.now()
    setQuiz((current) => ({
      ...current,
      questions: [
        ...current.questions,
        {
          id,
          type: 'ganda',
          text: '',
          media: null,
          time: '20',
          points: 'standard',
          answers: answersForType('ganda'),
        },
      ],
    }))
    setActiveId(id)
  }

  const removeQuestion = (id) => {
    if (quiz.questions.length <= 1) return
    const remaining = quiz.questions.filter((question) => question.id !== id)
    setQuiz((current) => ({ ...current, questions: remaining }))
    setActiveId(remaining[0].id)
  }

  const completeCount = quiz.questions.filter(isComplete).length
  const allComplete = completeCount === quiz.questions.length

  /* --------------------------------- Tampilan --------------------------------- */

  const answerEditor = () => {
    if (!active) return null

    /* --- Isian singkat: satu jawaban yang diterima --- */
    if (active.type === 'isian') {
      return (
        <div className="flex flex-col gap-3">
          <Input
            id="studio-isian"
            label="Jawaban yang diterima"
            placeholder="Contoh: hypertext markup language"
            value={active.answers[0]?.text || ''}
            onChange={(event) => setAnswerText(active.id, 0, event.target.value)}
            hint="Pencocokan mengabaikan huruf besar/kecil dan spasi di awal atau akhir."
          />
        </div>
      )
    }

    /* --- Benar/Salah & Pilihan ganda: daftar jawaban dengan penanda benar --- */
    return (
      <div className="flex flex-col gap-3">
        {active.answers.map((answer, index) => {
          const tone = ANSWER_TONES[index] || ANSWER_TONES[0]
          const locked = active.type === 'benar-salah'

          return (
            <div key={index} className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => markCorrect(active.id, index)}
                aria-label={
                  answer.correct
                    ? `Jawaban ${index + 1} sudah ditandai benar`
                    : `Tandai jawaban ${index + 1} sebagai benar`
                }
                aria-pressed={answer.correct}
                className={
                  'grid h-11 w-11 shrink-0 place-items-center rounded-panel border transition-all ' +
                  (answer.correct
                    ? 'border-success ring-2 ring-success/40'
                    : 'border-hairline hover:border-hairline-strong')
                }
                style={{ backgroundColor: tone.hex }}
              >
                <ShapeIcon shape={tone.shape} size={20} color="#0B0F19" />
              </button>

              {locked ? (
                <span className="flex h-11 min-w-0 flex-1 items-center rounded-panel border border-hairline bg-surface-soft px-4 text-sm font-bold text-chalk">
                  {answer.text}
                </span>
              ) : (
                <input
                  value={answer.text}
                  onChange={(event) => setAnswerText(active.id, index, event.target.value)}
                  aria-label={`Teks jawaban ${index + 1}`}
                  placeholder={`Jawaban ${index + 1}`}
                  className="h-11 min-w-0 flex-1 rounded-panel border border-hairline bg-surface-soft
                    px-4 text-sm font-semibold text-chalk placeholder:text-chalk-faint
                    focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/45"
                />
              )}

              {answer.correct ? (
                <Badge tone="success" size="sm" className="hidden shrink-0 sm:inline-flex">
                  Benar
                </Badge>
              ) : null}
            </div>
          )
        })}

        {active.type === 'ganda' ? (
          <p className="text-xs font-semibold text-chalk-faint">
            Klik lambang di kiri untuk menandai jawaban benar.
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-chalk">
      {/* --------------------------------- Header --------------------------------- */}
      <header className="sticky top-0 z-backdrop border-b border-hairline bg-canvas/90 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3 px-gutter py-3 lg:px-gutter-lg">
          <IconButton
            icon={ArrowLeftIcon}
            label="Kembali ke dasbor"
            onClick={() => {
              window.location.hash = '/dashboard'
            }}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <input
                value={quiz.title}
                onChange={(event) => setQuiz((current) => ({ ...current, title: event.target.value }))}
                aria-label="Judul kuis"
                placeholder="Judul kuis"
                className="w-full max-w-md rounded-panel border border-transparent bg-transparent px-2 py-1
                  font-display text-lg font-bold text-chalk transition-colors
                  hover:border-hairline focus:border-accent-blue focus:bg-surface-soft focus:outline-none"
              />

              <Tooltip label="Ganti kuis">
                <IconButton
                  icon={ChevronDownIcon}
                  label="Ganti kuis yang diedit"
                  size="sm"
                  onClick={() => setPickerOpen(true)}
                />
              </Tooltip>
            </div>
            <div className="flex flex-wrap items-center gap-2 px-2 pt-0.5">
              <Badge tone={allComplete ? 'success' : 'warning'} size="sm" dot>
                {completeCount}/{quiz.questions.length} soal lengkap
              </Badge>
              <Badge tone="neutral" size="sm">
                {quiz.visibility === 'privat' ? 'Privat' : quiz.visibility === 'grup' ? 'Grup' : 'Publik'}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Tooltip label="Pengaturan kuis">
              <Button
                variant="ghost"
                size="sm"
                leadingIcon={SlidersIcon}
                onClick={() => setSettingsOpen(true)}
              >
                Pengaturan
              </Button>
            </Tooltip>

            <Button
              variant="secondary"
              size="sm"
              leadingIcon={EyeIcon}
              onClick={() => setPreviewOpen(true)}
            >
              Pratinjau
            </Button>

            <Button
              variant="brand"
              size="sm"
              leadingIcon={CheckIcon}
              loading={saving}
              onClick={simpan}
            >
              Simpan
            </Button>

            <Button
              variant="primary"
              size="sm"
              leadingIcon={PlayIcon}
              className="hidden sm:inline-flex"
              onClick={() => {
                window.location.hash = '/host'
              }}
            >
              Mainkan
            </Button>
          </div>
        </div>
      </header>

      {/* --------------------------------- Konten --------------------------------- */}
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-24">
          <Spinner size="lg" label="Memuat kuis" />
        </div>
      ) : error ? (
        <div className="px-gutter py-10 lg:px-gutter-lg">
          <ErrorState
            title="Gagal memuat kuis"
            description={jelaskanGalat(error.message)}
            onRetry={reload}
          />
        </div>
      ) : (
      <div className="grid flex-1 gap-5 px-gutter py-5 lg:grid-cols-[260px_minmax(0,1fr)_290px] lg:px-gutter-lg">
        {/* ----------------------------- Daftar soal ----------------------------- */}
        <aside className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-chalk">Daftar pertanyaan</h2>
            <Badge tone="neutral" size="sm">
              {quiz.questions.length}
            </Badge>
          </div>

          <ol className="dark-scroll flex max-h-[58vh] flex-col gap-2 overflow-y-auto pr-1">
            {quiz.questions.map((question, index) => {
              const isActive = question.id === activeId
              const complete = isComplete(question)

              return (
                <li key={question.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(question.id)}
                    aria-current={isActive ? 'true' : undefined}
                    className={
                      'flex w-full items-start gap-3 rounded-panel border px-3 py-2.5 text-left transition-colors ' +
                      (isActive
                        ? 'border-accent-blue/45 bg-accent-blue/12'
                        : 'border-hairline bg-surface hover:border-hairline-strong')
                    }
                  >
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-surface-soft font-mono text-xs font-bold text-chalk-mute">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-chalk">
                        {question.text || 'Pertanyaan kosong'}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-chalk-faint">
                        <span>{TYPE_LABEL[question.type]}</span>
                        <span aria-hidden="true">·</span>
                        <span className={complete ? 'text-success' : 'text-warning'}>
                          {complete ? 'lengkap' : 'belum lengkap'}
                        </span>
                      </span>
                    </span>
                    {question.media ? (
                      <span className="mt-0.5 shrink-0 rounded bg-surface-soft px-1.5 py-0.5 text-[10px] font-bold text-chalk-faint">
                        IMG
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ol>

          <Button variant="secondary" full leadingIcon={PlusIcon} onClick={addQuestion}>
            Tambah pertanyaan
          </Button>
        </aside>

        {/* ------------------------------- Editor ------------------------------- */}
        <main className="flex flex-col gap-5">
          {active ? (
            <>
              <Card padding="lg" className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue" size="sm">
                    Soal {activeIndex + 1}
                  </Badge>
                  <Badge tone="neutral" size="sm">
                    {TYPE_LABEL[active.type]}
                  </Badge>
                </div>

                <Select
                  id="studio-type"
                  label="Tipe pertanyaan"
                  options={TYPE_OPTIONS}
                  value={active.type}
                  onChange={(event) => changeType(active.id, event.target.value)}
                  hint="Mengganti tipe akan mengatur ulang daftar jawaban."
                />

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="studio-question" className="text-sm font-bold text-chalk-soft">
                    Pertanyaan
                  </label>
                  <textarea
                    id="studio-question"
                    rows={3}
                    value={active.text}
                    onChange={(event) => patchQuestion(active.id, { text: event.target.value })}
                    placeholder="Tulis pertanyaan di sini..."
                    className="w-full resize-y rounded-panel border border-hairline bg-surface-soft px-4 py-3
                      font-display text-lg font-bold text-chalk
                      placeholder:font-sans placeholder:text-base placeholder:font-medium placeholder:text-chalk-faint
                      focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/45"
                  />
                </div>

                <ImagePicker
                  id="studio-question-image"
                  label="Gambar pertanyaan (opsional)"
                  value={active.media}
                  onChange={(dataUrl) => patchQuestion(active.id, { media: dataUrl })}
                  hint="Gambar tampil di atas pertanyaan pada layar host."
                  height="h-40"
                />
              </Card>

              <Card padding="lg" className="flex flex-col gap-4">
                <h3 className="text-sm font-bold text-chalk">
                  {active.type === 'isian' ? 'Jawaban' : 'Pilihan jawaban'}
                </h3>
                {answerEditor()}
              </Card>
            </>
          ) : null}
        </main>

        {/* --------------------------- Panel properti --------------------------- */}
        <aside className="flex flex-col gap-4">
          <Card padding="lg" className="flex flex-col gap-4">
            <h3 className="text-sm font-bold text-chalk">Pengaturan soal</h3>

            <Select
              id="studio-time"
              label="Durasi"
              options={TIME_OPTIONS}
              value={active?.time || '20'}
              onChange={(event) => patchQuestion(active.id, { time: event.target.value })}
            />

            <Select
              id="studio-points"
              label="Poin"
              options={POINT_OPTIONS}
              value={active?.points || 'standard'}
              onChange={(event) => patchQuestion(active.id, { points: event.target.value })}
              hint="Poin ganda memberi bobot dua kali untuk soal ini."
            />

            {active ? (
              <Button
                variant="danger"
                full
                leadingIcon={TrashIcon}
                disabled={quiz.questions.length <= 1}
                onClick={() => removeQuestion(active.id)}
              >
                Hapus soal ini
              </Button>
            ) : null}
          </Card>

          <Card padding="lg" className="flex flex-col gap-4">
            <h3 className="text-sm font-bold text-chalk">Ringkasan kuis</h3>

            <dl className="flex flex-col gap-2 text-sm">
              {[
                ['Jumlah soal', quiz.questions.length],
                ['Soal lengkap', `${completeCount} dari ${quiz.questions.length}`],
                ['Bahasa', quiz.language === 'id' ? 'Indonesia' : 'English'],
                ['Folder', quiz.folder || '—'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <dt className="text-chalk-faint">{label}</dt>
                  <dd className="font-bold text-chalk">{value}</dd>
                </div>
              ))}
            </dl>

            <Button variant="secondary" full onClick={() => setSettingsOpen(true)}>
              Ubah pengaturan kuis
            </Button>
          </Card>

          <Card padding="lg" variant="glass" className="flex flex-col gap-2">
            <Badge tone="success" dot>
              Tersimpan di server
            </Badge>
            <p className="text-xs leading-relaxed text-chalk-mute">
              Kuis ini tersimpan di Supabase. Tekan <span className="font-bold text-chalk">Simpan</span>{' '}
              setelah mengubah soal, lalu tutup dan buka kembali halaman ini untuk memastikan
              perubahannya tetap ada.
            </p>
          </Card>
        </aside>
      </div>

      )}

      {/* ---------------------------- Modal pengaturan ---------------------------- */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Pengaturan kuis"
        description="Berlaku untuk seluruh pertanyaan dalam kuis ini."
        footer={
          <Button variant="brand" onClick={() => setSettingsOpen(false)}>
            Selesai
          </Button>
        }
      >
        <div className="flex flex-col gap-5">
          <ImagePicker
            id="studio-cover"
            label="Gambar sampul"
            value={quiz.cover}
            onChange={(dataUrl) => setQuiz((current) => ({ ...current, cover: dataUrl }))}
            hint="Tampil pada kartu kuis di Perpustakaan."
            height="h-36"
          />

          <Input
            id="studio-desc"
            label="Deskripsi"
            value={quiz.description}
            onChange={(event) =>
              setQuiz((current) => ({ ...current, description: event.target.value }))
            }
            placeholder="Deskripsi singkat"
          />

          <Select
            id="studio-language"
            label="Bahasa"
            options={LANGUAGE_OPTIONS}
            value={quiz.language}
            onChange={(event) => setQuiz((current) => ({ ...current, language: event.target.value }))}
          />

          <Select
            id="studio-visibility"
            label="Visibilitas"
            options={VISIBILITY_OPTIONS}
            value={quiz.visibility}
            onChange={(event) =>
              setQuiz((current) => ({ ...current, visibility: event.target.value }))
            }
          />

          <Input
            id="studio-folder"
            label="Folder"
            value={quiz.folder}
            onChange={(event) => setQuiz((current) => ({ ...current, folder: event.target.value }))}
            placeholder="Contoh: Kelas XI RPL 1"
            hint="Memudahkan pencarian saat kuis sudah banyak."
          />

          <div className="flex flex-col gap-4 rounded-panel border border-hairline bg-surface-soft p-4">
            <Switch
              id="studio-shuffle"
              checked={shuffle}
              onChange={setShuffle}
              label="Acak urutan soal"
              description="Urutan berbeda untuk setiap peserta."
            />
            <Switch
              id="studio-rank"
              checked={showRank}
              onChange={setShowRank}
              label="Tampilkan peringkat antar soal"
              description="Perlihatkan papan skor setelah setiap pertanyaan."
            />
            <Checkbox
              id="studio-lock"
              checked={quiz.visibility === 'privat'}
              onChange={(checked) =>
                setQuiz((current) => ({
                  ...current,
                  visibility: checked ? 'privat' : 'grup',
                }))
              }
              label="Kunci hanya untuk saya"
              description="Kuis tidak dibagikan ke grup mana pun."
            />
          </div>
        </div>
      </Modal>

      {/* --------------------------------- Modal simpan --------------------------------- */}
      <Modal
        open={savedOpen}
        onClose={() => setSavedOpen(false)}
        title="Kuis siap dimainkan"
        description="Perubahan tersimpan di server."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSavedOpen(false)}>
              Lanjut mengedit
            </Button>
            <Button
              variant="brand"
              leadingIcon={RocketIcon}
              onClick={() => {
                window.location.hash = '/host'
              }}
            >
              Mulai sesi
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-chalk-mute">
            <span className="font-bold text-chalk">{quiz.title}</span> berisi {quiz.questions.length}{' '}
            pertanyaan, {completeCount} di antaranya sudah lengkap.
          </p>
          {!allComplete ? (
            <div className="rounded-panel border border-warning/30 bg-warning/10 px-4 py-3">
              <p className="text-xs font-bold text-warning">
                Masih ada soal yang belum lengkap. Soal tersebut tidak akan tampil saat dimainkan.
              </p>
            </div>
          ) : null}
        </div>
      </Modal>

      {/* --------------------------------- Modal ganti kuis --------------------------------- */}
      <QuizPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        quizzes={quizzes}
        loading={loading || gantiSibuk}
        error={error}
        onRetry={reload}
        currentId={quizId}
        title="Pilih kuis yang diedit"
        description="Perubahan pada kuis ini hanya tersimpan bila Anda menekan Simpan."
        onSelect={(kuis) => {
          setPickerOpen(false)
          if (kuis.id === quizId) return
          bukaKuis(kuis)
        }}
        onCreate={kuisBaru}
      />

      {/* --------------------------------- Modal pratinjau --------------------------------- */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Pratinjau sebagai peserta"
        description={`Tipe: ${TYPE_LABEL[active?.type] || '-'}`}
      >
        <div className="flex flex-col gap-4">
          {active?.media ? (
            <img
              src={active.media}
              alt="Gambar pertanyaan"
              className="max-h-52 w-full rounded-panel border border-hairline object-cover"
            />
          ) : null}

          <p className="font-display text-base font-bold text-chalk">
            {active?.text || 'Pertanyaan akan tampil di sini'}
          </p>

          {active?.type === 'isian' ? (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-chalk-faint">Peserta mengetik jawaban:</span>
              <span className="rounded-panel border border-dashed border-hairline-strong px-4 py-3 text-sm text-chalk-faint">
                Jawaban yang diterima: {active.answers[0]?.text || '(belum diisi)'}
              </span>
            </div>
          ) : (
            <div className="grid gap-2">
              {active?.answers.map((answer, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-panel px-4 py-3 font-extrabold"
                  style={{
                    backgroundColor: (ANSWER_TONES[index] || ANSWER_TONES[0]).hex,
                    color: (ANSWER_TONES[index] || ANSWER_TONES[0]).text === 'text-white' ? '#ffffff' : '#0B0F19',
                  }}
                >
                  <ShapeIcon
                    shape={(ANSWER_TONES[index] || ANSWER_TONES[0]).shape}
                    size={22}
                    color="currentColor"
                  />
                  <span className="min-w-0 flex-1 truncate text-base">
                    {answer.text || `Jawaban ${index + 1}`}
                  </span>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-chalk-faint">
            Durasi {active?.time || 20} detik · poin {active?.points || 'standard'}
          </p>
        </div>
      </Modal>
    </div>
  )
}
