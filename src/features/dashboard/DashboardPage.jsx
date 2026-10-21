import { useMemo, useState } from 'react'

import AppLayout from '../../layouts/AppLayout.jsx'
import SideNav from '../../components/dashboard/SideNav.jsx'
import TopBar from '../../components/dashboard/TopBar.jsx'
import Carousel from '../../components/dashboard/Carousel.jsx'
import QuickTools from '../../components/dashboard/QuickTools.jsx'
import SetupChecklist from '../../components/dashboard/SetupChecklist.jsx'
import ResourceCards from '../../components/dashboard/ResourceCards.jsx'
import QuizCard from '../../components/library/QuizCard.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import { CloseIcon, LibraryIcon, PlusIcon } from '../../components/common/Icons.jsx'
import {
  CompassIcon,
  GraduationCapIcon,
  GroupsIcon,
  PlayIcon,
  RocketIcon,
  ScreenIcon,
  SlidersIcon,
  TargetIcon,
  TrophyIcon,
} from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import { useDisplayName } from '../../lib/auth.js'
import { listMyQuizzes, listReadableQuizzes, setQuizFavorite } from '../../data/api/quizzes.js'
import toast from '../../components/ui/toast.js'

/**
 * Dasbor pengajar.
 *
 * TATA LETAK MENGIKUTI REFERENSI
 * ------------------------------
 * Strukturnya meniru pihak Kahoot yang menjadi rujukan user: bilah sambutan yang
 * memuat angka ringkas, carousel kuis, deretan kartu pintasan ("alat pengajar"),
 * daftar langkah awal yang keadaannya dihitung dari data sungguhan, carousel kuis
 * dari pengajar lain, lalu tiga kartu panduan.
 *
 * Yang SENGAJA tidak ditiru adalah bagian pemasaran Kahoot (banner langganan,
 * tombol Upgrade, logo mitra). Bagian itu diganti padanan yang masuk akal untuk
 * aplikasi kuis sekolah.
 *
 * TEMA TETAP GELAP
 * ----------------
 * Referensi Kahoot bertema terang, tetapi konvensi proyek ini terkunci pada
 * "Cyber-Arcade Premium" (gelap). Karena itu bentuk dan tata letak mengikuti
 * referensi, sedangkan warnanya tetap gelap seperti seluruh aplikasi.
 *
 * WAJIB NYAMAN DI PONSEL
 * ----------------------
 * Tidak boleh ada gulir horizontal selain pada wadah carousel yang memang
 * dirancang untuk itu. Semua lapisan diberi `min-w-0` agar menyusut, dan kartu
 * di ponsel menumpuk satu kolom alih-alih dipaksa sejajar.
 */

/** Data yang dibutuhkan hero: jumlah kuis, soal, permainan, dan peserta sesi. */
function ringkas(daftar) {
  return {
    kuis: daftar.length,
    aktif: daftar.filter((quiz) => quiz.status === 'aktif').length,
    soal: daftar.reduce((total, quiz) => total + (quiz.questionCount || 0), 0),
    main: daftar.reduce((total, quiz) => total + (quiz.plays || 0), 0),
  }
}

/** Tile "Buat kuis baru" di awal carousel. */
function CreateTile({ onCreate }) {
  return (
    <button
      type="button"
      onClick={onCreate}
      className="flex h-full min-h-[190px] w-full flex-col items-center justify-center gap-3
        rounded-card border border-dashed border-hairline-strong bg-surface-soft
        transition-colors hover:border-accent-blue/60 hover:bg-white/5"
    >
      <span className="grid h-12 w-12 place-items-center rounded-panel bg-brand-sweep text-white shadow-glow-violet">
        <PlusIcon className="h-6 w-6" />
      </span>
      <span className="text-sm font-bold text-chalk">Buat kuis baru</span>
      <span className="max-w-[180px] text-center text-xs leading-relaxed text-chalk-faint">
        Mulai dari pertanyaan pertama
      </span>
    </button>
  )
}

export default function DashboardPage() {
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)

  const { name: userName } = useDisplayName()

  /* Kuis milik sendiri. */
  const { loading, data, error, reload } = useAsync(() => listMyQuizzes(), [])
  const milikSaya = data || []

  /*
   * Kuis yang boleh dibaca pengguna tetapi BUKAN miliknya sendiri — inilah
   * padanan "Assigned to me" pada referensi. Dianggap pelengkap: bila gagal
   * diambil, bagiannya cukup disembunyikan, dasbor tetap berguna.
   */
  const { data: terbacaSemua } = useAsync(() => listReadableQuizzes(), [])
  const dariPengajarLain = useMemo(() => {
    const idSaya = new Set(milikSaya.map((quiz) => quiz.id))
    return (terbacaSemua || []).filter((quiz) => !idSaya.has(quiz.id))
  }, [terbacaSemua, milikSaya])

  const visible = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return milikSaya.slice(0, 8)
    return milikSaya.filter((quiz) => quiz.title.toLowerCase().includes(keyword)).slice(0, 12)
  }, [milikSaya, search])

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

  const angka = ringkas(milikSaya)

  const buatKuis = () => {
    window.location.hash = '/studio?baru=1'
  }

  const ringkasan = [
    { id: 'quiz', icon: LibraryIcon, tone: 'blue', label: 'Kuis', value: angka.kuis, hint: `${angka.aktif} aktif` },
    { id: 'soal', icon: TargetIcon, tone: 'cyan', label: 'Soal', value: angka.soal, hint: 'di semua kuis' },
    { id: 'main', icon: PlayIcon, tone: 'violet', label: 'Permainan', value: angka.main.toLocaleString('id-ID'), hint: 'sesi dijalankan' },
    { id: 'juara', icon: TrophyIcon, tone: 'coral', label: 'Status', value: `${angka.kuis === 0 ? 0 : Math.round((angka.aktif / angka.kuis) * 100)}%`, hint: 'kuis aktif' },
  ]

  const alat = [
    {
      id: 'buat',
      icon: PlusIcon,
      tone: 'blue',
      title: 'Buat kuis',
      description: 'Susun pertanyaan baru: pilihan ganda, benar/salah, atau isian singkat.',
      actionLabel: 'Mulai membuat',
      onSelect: buatKuis,
    },
    {
      id: 'host',
      icon: RocketIcon,
      tone: 'violet',
      title: 'Jalankan sesi',
      description: 'Tampilkan PIN dan layar besar untuk kelas Anda.',
      actionLabel: 'Buka Layar Host',
      onSelect: () => {
        window.location.hash = '/host'
      },
    },
    {
      id: 'library',
      icon: CompassIcon,
      tone: 'cyan',
      title: 'Telusuri kuis',
      description: 'Temukan kuis publik dari pengajar lain dan kuis yang dibagikan ke grup.',
      actionLabel: 'Buka Jelajahi',
      onSelect: () => {
        window.location.hash = '/discover'
      },
    },
    {
      id: 'reports',
      icon: ScreenIcon,
      tone: 'coral',
      title: 'Periksa laporan',
      description: 'Lihat kehadiran, ketepatan, dan skor setiap sesi.',
      actionLabel: 'Buka Laporan',
      onSelect: () => {
        window.location.hash = '/reports'
      },
    },
  ]

  /* Keadaan setiap langkah dihitung dari data, bukan dipilih manual. */
  const langkah = [
    {
      id: 'buat',
      icon: PlusIcon,
      title: 'Buat kuis pertama',
      description: 'Sebuah kuis adalah wadah soal. Buat satu agar Studio langsung terisi.',
      done: angka.kuis > 0,
      actionLabel: 'Buat kuis',
      onSelect: buatKuis,
    },
    {
      id: 'soal',
      icon: SlidersIcon,
      title: 'Tambahkan pertanyaan',
      description: 'Minimal satu pertanyaan lengkap agar kuis bisa dimainkan.',
      done: angka.soal > 0,
      actionLabel: 'Buka Studio',
      onSelect: () => {
        window.location.hash = milikSaya[0] ? `/studio?quiz=${milikSaya[0].id}` : '/studio'
      },
    },
    {
      id: 'host',
      icon: RocketIcon,
      title: 'Jalankan sesi pertama',
      description: 'Buka Layar Host, bagikan PIN, lalu ajak peserta bergabung.',
      done: angka.main > 0,
      actionLabel: 'Buka Layar Host',
      onSelect: () => {
        window.location.hash = '/host'
      },
    },
    {
      id: 'grup',
      icon: GroupsIcon,
      title: 'Bagikan ke grup',
      description: 'Pilih visibilitas "Grup" supaya anggota grup Anda ikut melihatnya.',
      done: milikSaya.some((quiz) => quiz.visibility === 'grup'),
      actionLabel: 'Buka Grup',
      onSelect: () => {
        window.location.hash = '/groups'
      },
    },
  ]

  const panduan = [
    {
      id: 'cepat',
      icon: GraduationCapIcon,
      tone: 'violet',
      title: 'Buat kuis dengan cepat',
      description:
        'Susun soal langsung di browser. Pilihan jawaban, batas waktu, dan poin dapat diatur untuk setiap pertanyaan.',
      actionLabel: 'Mulai membuat',
      onSelect: buatKuis,
    },
    {
      id: 'langsung',
      icon: RocketIcon,
      tone: 'cyan',
      title: 'Jalankan sesi langsung',
      description:
        'PIN dibuat server dan peserta bergabung tanpa perlu akun. Skor dihitung server, jadi tidak bisa dimanipulasi dari peramban.',
      actionLabel: 'Buka Layar Host',
      onSelect: () => {
        window.location.hash = '/host'
      },
    },
    {
      id: 'hasil',
      icon: ScreenIcon,
      tone: 'coral',
      title: 'Pelajari hasilnya',
      description:
        'Setiap sesi tersimpan di Laporan: jumlah peserta, ketepatan, skor tertinggi, dan pemenangnya.',
      actionLabel: 'Buka Laporan',
      onSelect: () => {
        window.location.hash = '/reports'
      },
    },
  ]

  const tombolBuat = (
    <Button size="sm" variant="brand" leadingIcon={PlusIcon} onClick={buatKuis}>
      Buat kuis
    </Button>
  )

  return (
    <AppLayout
      sidebar={
        <SideNav active="dashboard" onCreate={buatKuis} />
      }
      topbar={
        <TopBar
          title=""
          searchValue={search}
          onSearch={setSearch}
          onOpenMenu={() => setDrawerOpen(true)}
          userName={userName}
          actions={tombolBuat}
        />
      }
    >
      <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
        {/* ---------------------------- Gagal memuat ---------------------------- */}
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
            {/* ------------------------------ Sambutan ------------------------------ */}
            <section className="relative min-w-0 overflow-hidden rounded-card border border-hairline bg-surface p-5 shadow-panel sm:p-7">
              <div
                className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-accent-violet/20 blur-3xl"
                aria-hidden="true"
              />

              <div className="relative flex min-w-0 flex-col gap-6">
                <div className="min-w-0">
                  <Badge tone="violet" dot>
                    Dasbor pengajar
                  </Badge>
                  <h2 className="mt-3 font-display text-xl font-bold tracking-tight text-chalk sm:text-2xl">
                    Selamat datang kembali, {userName}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-chalk-mute">
                    {search.trim()
                      ? `Menampilkan hasil pencarian untuk "${search.trim()}".`
                      : milikSaya.length === 0
                        ? 'Belum ada kuis. Buat kuis pertama Anda, tambahkan pertanyaan, lalu jalankan sesi di depan kelas.'
                        : 'Lanjutkan kuis yang sedang dikerjakan, atau mulai sesi baru hari ini.'}
                  </p>
                </div>

                {loading ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <Skeleton.Block key={index} className="h-[92px] w-full" />
                    ))}
                  </div>
                ) : (
                  <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {ringkasan.map((item) => (
                      <div
                        key={item.id}
                        className="min-w-0 rounded-panel border border-hairline bg-surface-soft p-3.5"
                      >
                        <dt className="text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                          {item.label}
                        </dt>
                        <dd className="mt-1.5 font-display text-xl font-bold leading-none text-chalk">
                          {item.value}
                        </dd>
                        <dd className="mt-1 text-[11px] font-semibold text-chalk-mute">
                          {item.hint}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button variant="brand" leadingIcon={PlusIcon} onClick={buatKuis}>
                    Buat kuis baru
                  </Button>
                  <Button
                    variant="secondary"
                    leadingIcon={RocketIcon}
                    onClick={() => {
                      window.location.hash = '/host'
                    }}
                  >
                    Mulai sesi host
                  </Button>
                </div>
              </div>
            </section>

            {/* ------------------------------ Kuis saya ------------------------------ */}
            <Carousel
              title={search.trim() ? 'Hasil pencarian' : 'Kuis anda'}
              count={search.trim() ? visible.length : milikSaya.length}
              action={
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    window.location.hash = '/library'
                  }}
                >
                  Lihat semua
                </Button>
              }
            >
              {loading
                ? Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton.Block key={index} className="h-[190px] w-full" />
                  ))
                : visible.length === 0
                  ? search.trim() && (
                      <p className="text-sm text-chalk-faint">
                        Tidak ada kuis yang cocok dengan "{search.trim()}".
                      </p>
                    )
                  : [
                      <CreateTile key="tambah" onCreate={buatKuis} />,
                      ...visible.map((quiz) => (
                        <QuizCard
                          key={quiz.id}
                          quiz={quiz}
                          onToggleFavorite={toggleFavorite}
                          onHost={(terpilih) => {
                            window.location.hash = `/host?quiz=${terpilih.id}`
                          }}
                          onEdit={(terpilih) => {
                            window.location.hash = `/studio?quiz=${terpilih.id}`
                          }}
                        />
                      )),
                    ]}
            </Carousel>

            {/* ------------------------------ Alat pengajar ------------------------------ */}
            <QuickTools items={alat} />

            {/* ------------------------------ Langkah awal ------------------------------ */}
            {loading ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton.Block key={index} className="h-[78px] w-full" />
                ))}
              </div>
            ) : (
              <SetupChecklist items={langkah} />
            )}

            {/* --------------------- Kuis yang dapat dipakai pengguna --------------------- */}
            {dariPengajarLain.length > 0 ? (
              <Carousel
                title="Kuis dari pengajar lain"
                count={dariPengajarLain.length}
                action={
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      window.location.hash = '/library'
                    }}
                  >
                    Buka Perpustakaan
                  </Button>
                }
              >
                {dariPengajarLain.slice(0, 8).map((quiz) => (
                  <QuizCard
                    key={quiz.id}
                    quiz={quiz}
                    onToggleFavorite={toggleFavorite}
                    onHost={(terpilih) => {
                      window.location.hash = `/host?quiz=${terpilih.id}`
                    }}
                    onEdit={(terpilih) => {
                      window.location.hash = `/studio?quiz=${terpilih.id}`
                    }}
                  />
                ))}
              </Carousel>
            ) : null}

            {/* ------------------------------ Jelajahi lebih lanjut ------------------------------ */}
            <ResourceCards items={panduan} />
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
            <SideNav active="dashboard" onNavigate={() => setDrawerOpen(false)} onCreate={buatKuis} />
          </div>
        </div>
      ) : null}
    </AppLayout>
  )
}
