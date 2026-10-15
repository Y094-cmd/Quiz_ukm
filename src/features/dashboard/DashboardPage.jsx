import { useMemo, useState } from 'react'

import AppLayout from '../../layouts/AppLayout.jsx'
import SideNav from '../../components/dashboard/SideNav.jsx'
import TopBar from '../../components/dashboard/TopBar.jsx'
import QuizCard from '../../components/library/QuizCard.jsx'
import StatTile from '../../components/game/StatTile.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import { CloseIcon, LibraryIcon, PlayIcon, PlusIcon, RocketIcon, SparklesIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import { useAuthSession } from '../../lib/auth.js'
import { listMyQuizzes, setQuizFavorite } from '../../data/api/quizzes.js'
import toast from '../../components/ui/toast.js'

/**
 * Dasbor pembuat kuis.
 *
 * Data diambil dari Supabase. Tiga keadaan antarmuka ditangani sungguhan:
 * memuat (kerangka), kosong (ajakan membuat kuis), dan gagal (tombol coba lagi).
 */
export default function DashboardPage() {
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)

  const { user } = useAuthSession()
  const userName =
    user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Pengguna'

  const { loading, data, error, reload } = useAsync(() => listMyQuizzes(), [])
  const quizzes = data || []

  const visible = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return quizzes.slice(0, 4)
    return quizzes.filter((quiz) => quiz.title.toLowerCase().includes(keyword)).slice(0, 6)
  }, [quizzes, search])

  const toggleFavorite = async (target) => {
    try {
      await setQuizFavorite(target.id, !target.favorite)
      toast.info(
        target.favorite ? 'Dihapus dari favorit' : 'Ditambahkan ke favorit',
        target.title
      )
      reload()
    } catch (issue) {
      toast.error('Gagal mengubah favorit', issue.message)
    }
  }

  const totalPlays = quizzes.reduce((sum, quiz) => sum + (quiz.plays || 0), 0)
  const totalQuestions = quizzes.reduce((sum, quiz) => sum + (quiz.questionCount || 0), 0)
  const activeCount = quizzes.filter((quiz) => quiz.status === 'aktif').length

  const stats = [
    {
      id: 'quiz',
      icon: LibraryIcon,
      tone: 'blue',
      label: 'Total kuis',
      value: quizzes.length,
      hint: `${activeCount} aktif, ${quizzes.length - activeCount} draf`,
    },
    {
      id: 'plays',
      icon: PlayIcon,
      tone: 'violet',
      label: 'Total permainan',
      value: totalPlays.toLocaleString('id-ID'),
      hint: 'dari seluruh sesi',
    },
    {
      id: 'questions',
      icon: TrophyIcon,
      tone: 'cyan',
      label: 'Total soal',
      value: totalQuestions,
      hint: 'di semua kuis',
    },
    {
      id: 'favorite',
      icon: SparklesIcon,
      tone: 'coral',
      label: 'Kuis favorit',
      value: quizzes.filter((quiz) => quiz.favorite).length,
      hint: 'ditandai bintang',
    },
  ]

  return (
    <AppLayout
      sidebar={<SideNav active="dashboard" onCreate={() => { window.location.hash = '/studio' }} />}
      topbar={
        <TopBar
          title="Dasbor"
          searchValue={search}
          onSearch={setSearch}
          onOpenMenu={() => setDrawerOpen(true)}
          userName={userName}
          actions={
            <Button
              size="sm"
              variant="brand"
              leadingIcon={PlusIcon}
              className="hidden sm:inline-flex"
              onClick={() => {
                window.location.hash = '/studio'
              }}
            >
              Buat kuis
            </Button>
          }
        />
      }
    >
      <div className="flex flex-col gap-8">
        {/* ------------------------------- Sambutan ------------------------------- */}
        <header className="flex flex-col gap-2">
          <h2 className="font-display text-2xl font-bold tracking-tight text-chalk">
            Selamat datang kembali, Rani
          </h2>
          <p className="text-sm text-chalk-mute">
            Lanjutkan kuis yang sedang dikerjakan, atau mulai sesi baru hari ini.
          </p>
        </header>

        {/* -------------------------------- Galat -------------------------------- */}
        {error ? (
          <ErrorState
            title="Gagal memuat dasbor"
            description={
              error.message || 'Data kuis tidak dapat diambil. Periksa koneksi lalu coba lagi.'
            }
            onRetry={reload}
          />
        ) : (
          <>
            {/* ------------------------------ Statistik ------------------------------ */}
            <section aria-label="Ringkasan aktivitas">
              {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton.Block key={index} className="h-[132px] w-full" />
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {stats.map((stat) => (
                    <StatTile
                      key={stat.id}
                      icon={stat.icon}
                      tone={stat.tone}
                      label={stat.label}
                      value={stat.value}
                      hint={stat.hint}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* ------------------------- Kuis terbaru + aksi ------------------------- */}
            <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <h3 className="font-display text-lg font-bold text-chalk">
                    {search.trim() ? 'Hasil pencarian' : 'Kuis terbaru'}
                  </h3>
                  <Badge tone="neutral" size="sm">
                    {visible.length}
                  </Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto"
                    onClick={() => {
                      window.location.hash = '/library'
                    }}
                  >
                    Lihat semua
                  </Button>
                </div>

                {loading ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <Skeleton.Block key={index} className="h-[210px] w-full" />
                    ))}
                  </div>
                ) : visible.length === 0 ? (
                  <EmptyState
                    icon={LibraryIcon}
                    title="Kuis tidak ditemukan"
                    description={
                      search.trim()
                        ? `Tidak ada kuis yang cocok dengan "${search}". Coba kata kunci lain.`
                        : 'Belum ada kuis. Mulai dengan membuat kuis pertama Anda.'
                    }
                    action={
                      <Button
                        variant="brand"
                        leadingIcon={PlusIcon}
                        onClick={() => {
                          window.location.hash = '/studio'
                        }}
                      >
                        Buat kuis
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {visible.map((quiz) => (
                      <QuizCard
                        key={quiz.id}
                        quiz={quiz}
                        onToggleFavorite={toggleFavorite}
                        onHost={() => {
                          window.location.hash = '/host'
                        }}
                        onEdit={() => {
                          window.location.hash = '/studio'
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Aksi cepat */}
              <aside className="flex flex-col gap-4">
                <Card padding="lg" className="flex flex-col gap-4">
                  <h3 className="font-display text-base font-bold text-chalk">Aksi cepat</h3>

                  <Button
                    variant="brand"
                    full
                    leadingIcon={PlusIcon}
                    onClick={() => {
                      window.location.hash = '/studio'
                    }}
                  >
                    Buat kuis baru
                  </Button>

                  <Button
                    variant="secondary"
                    full
                    leadingIcon={RocketIcon}
                    onClick={() => {
                      window.location.hash = '/host'
                    }}
                  >
                    Mulai sesi host
                  </Button>

                  <Button
                    variant="ghost"
                    full
                    leadingIcon={LibraryIcon}
                    onClick={() => {
                      window.location.hash = '/library'
                    }}
                  >
                    Telusuri perpustakaan
                  </Button>
                </Card>

                <Card padding="lg" variant="glass" className="flex flex-col gap-3">
                  <Badge tone="cyan" dot>
                    Tips
                  </Badge>
                  <p className="text-sm leading-relaxed text-chalk-mute">
                    Tambahkan gambar pada pertanyaan untuk meningkatkan keterlibatan peserta hingga
                    dua kali lipat.
                  </p>
                </Card>
              </aside>
            </section>
          </>
        )}
      </div>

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
            <SideNav
              active="dashboard"
              onNavigate={() => setDrawerOpen(false)}
              onCreate={() => {
                setDrawerOpen(false)
                window.location.hash = '/studio'
              }}
            />
          </div>
        </div>
      ) : null}
    </AppLayout>
  )
}
