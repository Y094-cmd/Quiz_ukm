import { useMemo, useState } from 'react'

import AppLayout from '../../layouts/AppLayout.jsx'
import SideNav from '../../components/dashboard/SideNav.jsx'
import TopBar from '../../components/dashboard/TopBar.jsx'
import QuizCard from '../../components/library/QuizCard.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Input from '../../components/ui/Input.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import {
  CloseIcon,
  FolderIcon,
  LibraryIcon,
  PlusIcon,
  TrashIcon,
} from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import {
  deleteQuiz,
  duplicateQuiz,
  listReadableQuizzes,
  setQuizFavorite,
  updateQuiz,
} from '../../data/api/quizzes.js'
import { useDisplayName } from '../../lib/auth.js'
import toast from '../../components/ui/toast.js'

/**
 * Perpustakaan kuis.
 *
 * Data diambil dari Supabase. Penyaring dan pencarian tetap berjalan di sisi
 * peramban karena daftar kuis satu pengguna jumlahnya terbatas — jauh lebih
 * responsif daripada meminta ulang ke server pada setiap ketikan.
 *
 * Aksi pada kartu (pindah folder, duplikat, hapus) memakai dialog konfirmasi
 * lokal — destruktif TIDAK dijalankan dari satu klik langsung.
 */

/** Penyaring yang benar-benar punya padanan di database. */
const FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'aktif', label: 'Aktif' },
  { id: 'draf', label: 'Draf' },
  { id: 'favorit', label: 'Favorit' },
]

function applyFilter(items, filterId) {
  if (filterId === 'aktif') return items.filter((quiz) => quiz.status === 'aktif')
  if (filterId === 'draf') return items.filter((quiz) => quiz.status !== 'aktif')
  if (filterId === 'favorit') return items.filter((quiz) => quiz.favorite)
  return items
}

export default function LibraryPage() {
  const { name: userName } = useDisplayName()
  const [filter, setFilter] = useState('semua')
  const [folderFilter, setFolderFilter] = useState('semua')
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  /* Dialog aksi: { jenis: 'hapus' | 'folder', quiz } — null saat tertutup. */
  const [dialog, setDialog] = useState(null)
  const [folderText, setFolderText] = useState('')
  const [busy, setBusy] = useState(false)

  const { loading, data, error, reload } = useAsync(() => listReadableQuizzes(), [])
  const items = data || []
  const folderKu = []
  items.forEach((quiz) => {
    if (quiz.folder && !folderKu.includes(quiz.folder)) folderKu.push(quiz.folder)
  })

  const visible = useMemo(() => {
    let hasil = applyFilter(items, filter)
    if (folderFilter !== 'semua') hasil = hasil.filter((quiz) => quiz.folder === folderFilter)
    const keyword = search.trim().toLowerCase()
    if (!keyword) return hasil
    return hasil.filter(
      (quiz) =>
        quiz.title.toLowerCase().includes(keyword) ||
        (quiz.subject || '').toLowerCase().includes(keyword)
    )
  }, [items, filter, folderFilter, search])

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

  const duplikatKuis = async (target) => {
    setBusy(true)
    try {
      const salinan = await duplicateQuiz(target.id)
      toast.info('Kuis diduplikat', salinan.title)
      setDialog(null)
      reload()
    } catch (issue) {
      toast.error('Gagal menduplikat kuis', issue.message || 'Coba lagi sebentar.')
    } finally {
      setBusy(false)
    }
  }

  const hapusKuis = async (target) => {
    setBusy(true)
    try {
      await deleteQuiz(target.id)
      toast.info('Kuis dihapus', target.title)
      setDialog(null)
      reload()
    } catch (issue) {
      const pesan = String(issue.message || '')
      const kode = /relaten|foreign key/i.test(pesan)
        ? 'Kuis ini masih punya sesi permainan (riwayat laporan), sehingga tidak boleh dihapus agar riwayat skor peserta tetap utuh.'
        : issue.message
      toast.error('Kuis tidak dapat dihapus', kode)
      setDialog(null)
    } finally {
      setBusy(false)
    }
  }

  const pindahFolder = async (target) => {
    const nilai = folderText.trim().slice(0, 60)
    setBusy(true)
    try {
      await updateQuiz(target.id, { folder: nilai })
      toast.info(nilai ? 'Kuis dipindahkan' : 'Folder dikosongkan', target.title)
      setDialog(null)
      if (folderFilter !== 'semua' && nilai !== folderFilter) setFolderFilter('semua')
      reload()
    } catch (issue) {
      toast.error('Gagal memindahkan kuis', issue.message || 'Coba lagi sebentar.')
    } finally {
      setBusy(false)
    }
  }

  const bukaFolder = (target) => {
    setFolderText(target.folder || '')
    setDialog({ jenis: 'folder', quiz: target })
  }

  const tabItems = FILTERS.map((item) => ({
    id: item.id,
    label: item.label,
    badge: applyFilter(items, item.id).length,
  }))

  return (
    <AppLayout
      sidebar={<SideNav active="library" onCreate={() => { window.location.hash = '/studio?baru=1' }} />}
      topbar={
        <TopBar
          title="Perpustakaan Kuis"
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
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-chalk">
              Kuis Anda dan kuis yang dibagikan
            </h2>
            <p className="text-sm text-chalk-mute">
              {items.length} kuis dapat diakses, {items.filter((quiz) => quiz.favorite).length}{' '}
              ditandai favorit.{folderKu.length > 0 ? ` ${folderKu.length} folder dipakai.` : ''}
            </p>
          </div>

          <Button
            variant="brand"
            leadingIcon={PlusIcon}
            onClick={() => {
              window.location.hash = '/studio?baru=1'
            }}
          >
            Buat kuis baru
          </Button>
        </header>

        {/* --------------------------------- Filter --------------------------------- */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs items={tabItems} value={filter} onChange={setFilter} />

          {search.trim() ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-chalk-mute">
              Hasil untuk &ldquo;{search}&rdquo;
              <button
                type="button"
                onClick={() => setSearch('')}
                className="rounded-panel p-1 hover:bg-white/5"
                aria-label="Hapus pencarian"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </div>

        {/* ------------------------------ Penyaring folder ------------------------------ */}
        {folderKu.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-chalk-faint">
              <FolderIcon className="h-4 w-4" />
              Folder
            </span>
            {['semua', ...folderKu].map((nama) => (
              <button
                key={nama}
                type="button"
                onClick={() => setFolderFilter(nama)}
                aria-pressed={folderFilter === nama}
                className={
                  'rounded-pill border px-3 py-1.5 text-xs font-bold transition-colors ' +
                  (folderFilter === nama
                    ? 'border-transparent bg-accent-cyan/15 text-accent-cyan'
                    : 'border-hairline text-chalk-mute hover:bg-white/5 hover:text-chalk')
                }
              >
                {nama === 'semua' ? 'Semua folder' : nama}
              </button>
            ))}
          </div>
        ) : null}

        {/* ---------------------------------- Daftar ---------------------------------- */}
        {error ? (
          <ErrorState
            title="Gagal memuat perpustakaan"
            description={error.message || 'Daftar kuis tidak dapat diambil.'}
            onRetry={reload}
          />
        ) : loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton.Block key={index} className="h-[210px] w-full" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={LibraryIcon}
            title="Tidak ada kuis pada penyaring ini"
            description={
              folderFilter !== 'semua'
                ? `Folder "${folderFilter}" belum memiliki kuis yang cocok dengan penyaring ini.`
                : search.trim()
                  ? `Tidak ada kuis yang cocok dengan "${search}". Coba kata kunci atau penyaring lain.`
                  : 'Penyaring ini belum memiliki kuis. Tambahkan kuis baru atau ubah penyaring.'
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="brand"
                  leadingIcon={PlusIcon}
                  onClick={() => {
                    window.location.hash = '/studio?baru=1'
                  }}
                >
                  Buat kuis
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setFilter('semua')
                    setFolderFilter('semua')
                    setSearch('')
                  }}
                >
                  Atur ulang penyaring
                </Button>
              </div>
            }
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((quiz) => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  onToggleFavorite={toggleFavorite}
                  onHost={(target) => {
                    window.location.hash = `/host?quiz=${target.id}`
                  }}
                  onEdit={(target) => {
                    window.location.hash = `/studio?quiz=${target.id}`
                  }}
                  onDuplicate={(target) => duplikatKuis(target)}
                  onDelete={(target) => setDialog({ jenis: 'hapus', quiz: target })}
                  onMoveFolder={bukaFolder}
                />
              ))}
            </div>

            <Card padding="md" variant="plain" className="flex flex-wrap items-center gap-3">
              <Badge tone="cyan" dot>
                Info
              </Badge>
              <p className="text-sm text-chalk-mute">
                Menampilkan {visible.length} dari {items.length} kuis yang dapat Anda akses.
              </p>
            </Card>
          </>
        )}
      </div>

      {/* ------------------------- Dialog konfirmasi aksi ------------------------- */}
      {dialog ? (
        <div className="fixed inset-0 z-modal">
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={() => setDialog(null)}
            className="absolute inset-0 bg-canvas/80 backdrop-blur-sm"
          />
          <div className="absolute inset-x-0 top-16 mx-auto w-full max-w-md px-4 sm:top-28">
            <Card padding="lg" className="relative flex flex-col gap-4">
              {dialog.jenis === 'hapus' ? (
                <>
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-panel bg-danger/15 text-danger">
                      <TrashIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-chalk">
                        Hapus kuis ini?
                      </h3>
                      <p className="mt-1 truncate text-sm text-chalk-mute">
                        {dialog.quiz.title} — {dialog.quiz.questionCount} soal ikut terhapus.
                      </p>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-chalk-faint">
                    Kuis yang punya riwayat sesi permainan tidak dapat dihapus supaya skor
                    peserta di Laporan tetap tersimpan.
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row-reverse">
                    <Button
                      variant="danger"
                      full
                      loading={busy}
                      onClick={() => hapusKuis(dialog.quiz)}
                    >
                      Hapus kuis
                    </Button>
                    <Button variant="ghost" full onClick={() => setDialog(null)}>
                      Batal
                    </Button>
                  </div>
                </>
              ) : null}

              {dialog.jenis === 'folder' ? (
                <>
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-panel bg-accent-cyan/15 text-accent-cyan">
                      <FolderIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-chalk">Folder kuis</h3>
                      <p className="mt-1 truncate text-sm text-chalk-mute">
                        {dialog.quiz.title}
                      </p>
                    </div>
                  </div>
                  {folderKu.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {folderKu.map((nama) => (
                        <button
                          key={nama}
                          type="button"
                          onClick={() => setFolderText(nama)}
                          className="rounded-pill border border-hairline px-3 py-1.5 text-xs font-bold text-chalk-mute transition-colors hover:bg-white/5 hover:text-chalk"
                        >
                          {nama}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <Input
                    id="folder-nama"
                    label="Nama folder"
                    hint="Kosongkan untuk mengeluarkan kuis dari folder. Gunakan chip di atas untuk mengisi cepat dengan nama folder yang sudah dipakai."
                    value={folderText}
                    maxLength={60}
                    onChange={(event) => setFolderText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') pindahFolder(dialog.quiz)
                    }}
                  />
                  <div className="flex flex-col gap-2 sm:flex-row-reverse">
                    <Button
                      variant="primary"
                      full
                      loading={busy}
                      onClick={() => pindahFolder(dialog.quiz)}
                    >
                      Simpan folder
                    </Button>
                    <Button variant="ghost" full onClick={() => setDialog(null)}>
                      Batal
                    </Button>
                  </div>
                </>
              ) : null}
            </Card>
          </div>
        </div>
      ) : null}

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
            <SideNav active="library" onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}
    </AppLayout>
  )
}
