import { useMemo, useState } from 'react'

import AppLayout from '../../layouts/AppLayout.jsx'
import SideNav from '../../components/dashboard/SideNav.jsx'
import TopBar from '../../components/dashboard/TopBar.jsx'
import Carousel from '../../components/dashboard/Carousel.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Modal from '../../components/ui/Modal.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import {
  ClockIcon,
  CloseIcon,
  CompassIcon,
  CopyIcon,
  EyeIcon,
  LibraryIcon,
  PlayIcon,
  ShapesIcon,
  SlidersIcon,
} from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import { getCurrentUser, useDisplayName } from '../../lib/auth.js'
import { duplicateQuiz, getQuizPreview, listMyQuizzes, listReadableQuizzes } from '../../data/api/quizzes.js'
import toast from '../../components/ui/toast.js'

/**
 * Jelajahi kuis (padanan "Discover" pada Kahoot).
 *
 * Yang ditampilkan hanyalah kuis PUBLIK milik pengajar lain. Kuis milik sendiri
 * TIDAK ikut di sini; kuis milik sendiri ada di Perpustakaan.
 *
 * Kuis orang lain tidak dijalankan langsung dari sini — sesi permainan hanya
 * boleh dibuat untuk kuis milik sendiri (ditegakkan di database). Kartu dan
 * pratinjau menawarkan "Gunakan sebagai template": server membuat salinan
 * privat berisi seluruh soal dan pilihan jawaban, lalu pengguna diarahkan ke
 * Studio untuk menyesuaikannya.
 */

/** Urutan tampilan. */
const SORTS = [
  { id: 'populer', label: 'Paling populer' },
  { id: 'terbaru', label: 'Terbaru' },
]

/** Warna gradasi untuk kartu sorotan, dipilih bergilir. */
const COVER_TONES = [
  'from-accent-violet/40 to-accent-violet/5',
  'from-accent-blue/40 to-accent-blue/5',
  'from-accent-cyan/40 to-accent-cyan/5',
  'from-accent-coral/40 to-accent-coral/5',
]

/** Warna ubin kategori, dipilih bergilir. */
const TILE_TONES = [
  { cover: 'from-accent-violet/35 to-accent-violet/5', text: 'text-accent-violet', border: 'border-accent-violet/30' },
  { cover: 'from-accent-blue/35 to-accent-blue/5', text: 'text-accent-blue', border: 'border-accent-blue/30' },
  { cover: 'from-accent-cyan/35 to-accent-cyan/5', text: 'text-accent-cyan', border: 'border-accent-cyan/30' },
  { cover: 'from-accent-coral/35 to-accent-coral/5', text: 'text-accent-coral', border: 'border-accent-coral/30' },
  { cover: 'from-success/30 to-success/5', text: 'text-success', border: 'border-success/30' },
  { cover: 'from-warning/30 to-warning/5', text: 'text-warning', border: 'border-warning/30' },
]

/** Kartu kuis untuk daftar jelajah. */
function DiscoverCard({ quiz, onOpen, onTemplate, busyTemplate = false, toneIndex = 0 }) {
  return (
    <Card padding="none" interactive className="flex h-full flex-col overflow-hidden">
      <div
        className={
          'relative flex h-24 items-center justify-center bg-gradient-to-br ' +
          (COVER_TONES[toneIndex % COVER_TONES.length])
        }
      >
        <ShapesIcon className="h-10 w-10 text-chalk/70" />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <h4 className="truncate font-display text-sm font-bold text-chalk" title={quiz.title}>
            {quiz.title}
          </h4>
          <p className="mt-0.5 truncate text-xs font-semibold text-chalk-mute">
            {quiz.subject || 'Tanpa mata pelajaran'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-chalk-mute">
          <span className="inline-flex items-center gap-1">
            <SlidersIcon className="h-3.5 w-3.5 text-chalk-faint" />
            {quiz.questionCount} soal
          </span>
          <span className="inline-flex items-center gap-1">
            <PlayIcon className="h-3.5 w-3.5 text-chalk-faint" />
            {quiz.plays} dimainkan
          </span>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" variant="secondary" leadingIcon={EyeIcon} onClick={() => onOpen(quiz)}>
            Lihat kuis
          </Button>
          <Button
            size="sm"
            variant="ghost"
            leadingIcon={CopyIcon}
            loading={busyTemplate}
            onClick={() => onTemplate(quiz)}
          >
            Template
          </Button>
        </div>
      </div>
    </Card>
  )
}

/** Kartu sorotan berukuran besar untuk deretan atas. */
function FeaturedCard({ quiz, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(quiz)}
      className="group flex h-full w-full flex-col overflow-hidden rounded-card border border-hairline
        bg-surface text-left transition-transform hover:-translate-y-px"
    >
      <span className="relative block h-28 bg-gradient-to-br from-accent-violet/40 via-accent-blue/25 to-accent-cyan/10">
        <span className="absolute inset-0 flex items-center justify-center">
          <ShapesIcon className="h-12 w-12 text-chalk/70 transition-transform group-hover:scale-105" />
        </span>
      </span>

      <span className="flex flex-1 flex-col gap-2 p-4">
        <span className="line-clamp-2 font-display text-sm font-bold text-chalk">{quiz.title}</span>
        <span className="text-xs font-semibold text-chalk-mute">{quiz.subject || 'Umum'}</span>
        <span className="mt-auto flex flex-wrap items-center gap-2 text-[11px] font-semibold text-chalk-mute">
          <Badge tone="cyan" size="sm" icon={SlidersIcon}>
            {quiz.questionCount} soal
          </Badge>
          <Badge tone="neutral" size="sm" icon={PlayIcon}>
            {quiz.plays} dimainkan
          </Badge>
        </span>
      </span>
    </button>
  )
}

export default function DiscoverPage() {
  const { name: userName } = useDisplayName()
  const [subject, setSubject] = useState('semua')
  const [sort, setSort] = useState('populer')
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [preview, setPreview] = useState(null)
  const [salinId, setSalinId] = useState(null)

  const { loading, data, error, reload } = useAsync(async () => {
    const [user, semua, milikku] = await Promise.all([
      getCurrentUser(),
      listReadableQuizzes(),
      listMyQuizzes(),
    ])
    const punyaku = new Set(milikku.map((quiz) => quiz.id))

    return {
      userId: user?.id || null,
      publik: semua.filter((quiz) => quiz.visibility === 'publik' && !punyaku.has(quiz.id)),
    }
  }, [])

  const publik = data?.publik || []

  const kategori = useMemo(() => {
    const peta = new Map()
    for (const quiz of publik) {
      const nama = quiz.subject || 'Lainnya'
      peta.set(nama, (peta.get(nama) || 0) + 1)
    }
    return [...peta.entries()].sort((a, b) => b[1] - a[1])
  }, [publik])

  const terfilter = useMemo(() => {
    const daftar = subject === 'semua' ? publik : publik.filter((quiz) => quiz.subject === subject)
    const kata = search.trim().toLowerCase()
    const dicari = kata
      ? daftar.filter(
          (quiz) =>
            quiz.title.toLowerCase().includes(kata) ||
            (quiz.subject || '').toLowerCase().includes(kata)
        )
      : daftar

    return [...dicari].sort((a, b) =>
      sort === 'populer' ? b.plays - a.plays : new Date(b.createdAt) - new Date(a.createdAt)
    )
  }, [publik, subject, sort, search])

  const sorotan = useMemo(() => [...publik].sort((a, b) => b.plays - a.plays).slice(0, 6), [publik])
  const terpopuler = useMemo(
    () => [...publik].sort((a, b) => b.plays - a.plays).slice(0, 8),
    [publik]
  )

  const bukaPratinjau = async (quiz) => {
    setPreview({ quiz, detail: null, loading: true, error: null })
    try {
      const detail = await getQuizPreview(quiz.id)
      setPreview({ quiz, detail, loading: false, error: null })
    } catch (issue) {
      setPreview({ quiz, detail: null, loading: false, error: issue.message })
      toast.error('Pratinjau gagal dimuat', issue.message)
    }
  }

  /*
   * Salinan dibuat di server: pilihan jawaban kuis milik guru lain tidak
   * terbaca dari peramban (RLS), jadi duplikasi tidak mungkin dilakukan di sini.
   */
  const gunakanTemplate = async (quiz) => {
    if (salinId) return
    setSalinId(quiz.id)
    try {
      const salinan = await duplicateQuiz(quiz.id)
      setPreview(null)
      toast.success(
        'Template siap dipakai',
        `"${salinan.title}" disalin ke Perpustakaan Anda sebagai draf privat.`
      )
      window.location.hash = `/studio?quiz=${salinan.id}`
    } catch (issue) {
      toast.error('Gagal membuat template', issue.message || 'Coba lagi sebentar.')
    } finally {
      setSalinId(null)
    }
  }

  const isiKosong = !loading && !error && publik.length === 0

  return (
    <AppLayout
      sidebar={
        <SideNav
          active="discover"
          onCreate={() => {
            window.location.hash = '/studio?baru=1'
          }}
        />
      }
      topbar={
        <TopBar
          title="Jelajahi Kuis"
          searchPlaceholder="Cari judul atau mata pelajaran..."
          searchValue={search}
          onSearch={setSearch}
          onOpenMenu={() => setDrawerOpen(true)}
          userName={userName}
        />
      }
    >
      <div className="flex flex-col gap-6">
        {/* --------------------------------- Header --------------------------------- */}
        <header className="flex flex-col gap-1.5">
          <h2 className="font-display text-2xl font-bold tracking-tight text-chalk">
            Temukan kuis dari pengajar lain
          </h2>
          <p className="text-sm text-chalk-mute">
            {loading
              ? 'Memuat kuis publik…'
              : `${publik.length} kuis publik dapat Anda telusuri dan jadikan template.`}
          </p>
        </header>

        {error ? (
          <ErrorState
            title="Gagal memuat halaman jelajah"
            description={error.message || 'Daftar kuis tidak dapat diambil.'}
            onRetry={reload}
          />
        ) : loading ? (
          <div className="flex flex-col gap-6">
            <Skeleton.Block className="h-6 w-40" />
            <div className="flex gap-4 overflow-hidden">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton.Block key={index} className="h-52 w-[248px] shrink-0" />
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton.Block key={index} className="h-44 w-full" />
              ))}
            </div>
          </div>
        ) : isiKosong ? (
          <EmptyState
            icon={CompassIcon}
            title="Belum ada kuis untuk dijelajahi"
            description="Kuis yang dibuat pengajar lain dengan mode publik akan muncul di sini. Kuis tersebut dapat dipratinjau lalu dipakai sebagai template untuk kuis Anda sendiri."
            action={
              <Button variant="brand" leadingIcon={LibraryIcon} onClick={() => { window.location.hash = '/library' }}>
                Buka perpustakaan saya
              </Button>
            }
          />
        ) : (
          <>
            {/* --------------------------- Baris penyaring --------------------------- */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              {kategori.length > 0 ? (
                <div className="dark-scroll min-w-0 flex-1 overflow-x-auto pb-1">
                  <div className="flex w-max items-center gap-2">
                    <FilterChip active={subject === 'semua'} onClick={() => setSubject('semua')}>
                      Semua
                    </FilterChip>
                    {kategori.map(([nama, jumlah]) => (
                      <FilterChip
                        key={nama}
                        active={subject === nama}
                        onClick={() => setSubject(subject === nama ? 'semua' : nama)}
                      >
                        {nama}
                        <span className="ml-1 font-mono text-[11px] text-chalk-faint">{jumlah}</span>
                      </FilterChip>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex shrink-0 items-center gap-1 rounded-pill border border-hairline bg-surface p-1">
                {SORTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSort(item.id)}
                    aria-pressed={sort === item.id}
                    className={
                      'rounded-pill px-3 py-1.5 text-xs font-bold transition-colors ' +
                      (sort === item.id
                        ? 'bg-accent-blue/15 text-accent-blue'
                        : 'text-chalk-mute hover:bg-white/5')
                    }
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* --------------------------- Sorotan --------------------------- */}
            {subject === 'semua' && sorotan.length > 0 ? (
              <Carousel title="Pilihan untuk Anda" count={sorotan.length}>
                {sorotan.map((quiz) => (
                  <FeaturedCard key={quiz.id} quiz={quiz} onOpen={bukaPratinjau} />
                ))}
              </Carousel>
            ) : null}

            {/* --------------------------- Paling populer --------------------------- */}
            {subject === 'semua' && terpopuler.length > 0 ? (
              <Carousel title="Paling populer" count={terpopuler.length}>
                {terpopuler.map((quiz, index) => (
                  <PopularItem
                    key={quiz.id}
                    quiz={quiz}
                    rank={index + 1}
                    onOpen={bukaPratinjau}
                  />
                ))}
              </Carousel>
            ) : null}

            {/* ----------------------------- Kategori ----------------------------- */}
            {kategori.length > 0 ? (
              <section className="flex min-w-0 flex-col gap-3">
                <h3 className="font-display text-base font-bold tracking-tight text-chalk sm:text-lg">
                  Kategori
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                  {kategori.map(([nama, jumlah], index) => {
                    const tone = TILE_TONES[index % TILE_TONES.length]
                    return (
                      <button
                        key={nama}
                        type="button"
                        onClick={() => setSubject(subject === nama ? 'semua' : nama)}
                        className={
                          'flex min-w-0 flex-col justify-end rounded-card border bg-gradient-to-br p-4 text-left ' +
                          'h-24 transition-transform hover:-translate-y-px ' +
                          tone.cover + ' ' + tone.border +
                          (subject === nama ? ' ring-2 ring-accent-blue' : '')
                        }
                      >
                        <span className={'font-display text-sm font-bold ' + tone.text}>{nama}</span>
                        <span className="text-[11px] font-semibold text-chalk-mute">{jumlah} kuis</span>
                      </button>
                    )
                  })}
                </div>
              </section>
            ) : null}

            {/* ----------------------------- Daftar kuis ----------------------------- */}
            <section className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold tracking-tight text-chalk sm:text-lg">
                  {subject === 'semua' ? 'Semua kuis publik' : `Kuis ${subject}`}
                </h3>
                <Badge tone="neutral" size="sm">
                  {terfilter.length}
                </Badge>
                {subject !== 'semua' ? (
                  <Button size="sm" variant="ghost" onClick={() => setSubject('semua')}>
                    Tampilkan semua
                  </Button>
                ) : null}
              </div>

              {terfilter.length === 0 ? (
                <Card padding="lg" variant="plain">
                  <p className="text-sm text-chalk-mute">
                    Tidak ada kuis yang cocok dengan penyaring ini. Coba mata pelajaran lain atau
                    hapus kata pencarian.
                  </p>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {terfilter.map((quiz, index) => (
                    <DiscoverCard
                      key={quiz.id}
                      quiz={quiz}
                      toneIndex={index}
                      onOpen={bukaPratinjau}
                      onTemplate={gunakanTemplate}
                      busyTemplate={salinId === quiz.id}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* ------------------------------ Pratinjau kuis ------------------------------ */}
      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.detail?.title || preview?.quiz?.title || 'Pratinjau kuis'}
        description={
          preview?.quiz
            ? `${preview.detail?.subject || preview.quiz.subject || 'Umum'} · ${
                preview.detail?.questionCount ?? preview.quiz.questionCount
              } soal · oleh ${preview.detail?.ownerName || 'pengajar lain'}`
            : ''
        }
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPreview(null)}>
              Tutup
            </Button>
            <Button
              variant="brand"
              leadingIcon={CopyIcon}
              loading={salinId === preview?.quiz?.id}
              onClick={() => gunakanTemplate(preview?.quiz)}
            >
              Gunakan sebagai template
            </Button>
          </>
        }
      >
        {preview?.loading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton.Block key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : preview?.error ? (
          <p className="text-sm text-danger">{preview.error}</p>
        ) : preview?.detail?.questions?.length ? (
          <ol className="flex flex-col gap-2">
            {preview.detail.questions.map((question, index) => (
              <li
                key={question.id}
                className="flex items-start gap-3 rounded-panel border border-hairline bg-surface-soft p-3"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/8 font-mono text-[11px] font-bold text-chalk-mute">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-chalk">{question.text}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge tone="neutral" size="sm" icon={ClockIcon}>
                      {question.time} detik
                    </Badge>
                    <span className="text-[11px] font-semibold text-chalk-mute">
                      {question.answers.length} pilihan
                    </span>
                  </span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-chalk-mute">Kuis ini belum memiliki pertanyaan.</p>
        )}
      </Modal>

      {/* Drawer navigasi untuk layar kecil */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-modal lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-canvas/80 backdrop-blur-sm"
          />
          <div className="absolute left-0 top-0 h-full w-72 animate-slide-up border-r border-hairline bg-elevated">
            <button
              type="button"
              aria-label="Tutup menu"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-3 rounded-panel p-2 text-chalk-mute hover:bg-white/5"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
            <SideNav active="discover" onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}
    </AppLayout>
  )
}

/** Pil penyaring kecil untuk baris kategori. */
function FilterChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        'shrink-0 rounded-pill border px-3 py-1.5 text-xs font-bold transition-colors ' +
        (active
          ? 'border-accent-blue/40 bg-accent-blue/15 text-accent-blue'
          : 'border-hairline bg-surface text-chalk-mute hover:bg-white/5')
      }
    >
      {children}
    </button>
  )
}

/** Satu baris pada daftar "Paling populer", dengan nomor peringkat besar. */
function PopularItem({ quiz, rank, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(quiz)}
      className="group relative flex h-full w-full items-stretch gap-3 overflow-hidden rounded-card
        border border-hairline bg-surface p-4 text-left transition-transform hover:-translate-y-px"
    >
      <span
        aria-hidden="true"
        className="absolute -right-1 -top-3 font-display text-6xl font-black text-white/8"
      >
        {rank}
      </span>

      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-panel bg-gradient-to-br from-accent-violet/40 to-accent-blue/10">
        <ShapesIcon className="h-6 w-6 text-chalk/70" />
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 font-display text-sm font-bold text-chalk">{quiz.title}</span>
        <span className="truncate text-xs font-semibold text-chalk-mute">
          {quiz.subject || 'Umum'}
        </span>
        <span className="mt-auto flex items-center gap-2 text-[11px] font-semibold text-chalk-mute">
          <PlayIcon className="h-3.5 w-3.5 text-chalk-faint" />
          {quiz.plays} dimainkan
          <SlidersIcon className="h-3.5 w-3.5 text-chalk-faint" />
          {quiz.questionCount} soal
        </span>
      </span>
    </button>
  )
}
