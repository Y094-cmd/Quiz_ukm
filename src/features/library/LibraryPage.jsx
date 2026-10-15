import { useMemo, useState } from 'react'

import AppLayout from '../../layouts/AppLayout.jsx'
import SideNav from '../../components/dashboard/SideNav.jsx'
import TopBar from '../../components/dashboard/TopBar.jsx'
import QuizCard from '../../components/library/QuizCard.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import { CloseIcon, LibraryIcon, PlusIcon } from '../../components/common/Icons.jsx'
import {
  MOCK_LIBRARY,
  MOCK_LIBRARY_FILTERS,
  filterLibrary,
} from '../../data/mock/libraryMock.js'
import toast from '../../components/ui/toast.js'

/**
 * Perpustakaan kuis.
 *
 * CATATAN SIMULASI
 * ----------------
 * Daftar kuis berasal dari src/data/mock/libraryMock.js, bukan dari server.
 * Penyaring dan pencarian bekerja di sisi klien sampai backend tersedia.
 */
export default function LibraryPage() {
  const [filter, setFilter] = useState('semua')
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [items, setItems] = useState(MOCK_LIBRARY)

  const visible = useMemo(() => {
    const byFilter = filterLibrary(items, filter)
    const keyword = search.trim().toLowerCase()
    if (!keyword) return byFilter
    return byFilter.filter(
      (quiz) =>
        quiz.title.toLowerCase().includes(keyword) ||
        quiz.subject.toLowerCase().includes(keyword)
    )
  }, [items, filter, search])

  const toggleFavorite = (target) => {
    setItems((current) =>
      current.map((quiz) =>
        quiz.id === target.id ? { ...quiz, favorite: !quiz.favorite } : quiz
      )
    )
    toast.info(
      target.favorite ? 'Dihapus dari favorit' : 'Ditambahkan ke favorit',
      target.title
    )
  }

  const tabItems = MOCK_LIBRARY_FILTERS.map((item) => ({
    id: item.id,
    label: item.label,
    badge: filterLibrary(items, item.id).length,
  }))

  return (
    <AppLayout
      sidebar={<SideNav active="library" onCreate={() => { window.location.hash = '/studio' }} />}
      topbar={
        <TopBar
          title="Perpustakaan Kuis"
          searchPlaceholder="Cari judul atau mata pelajaran..."
          searchValue={search}
          onSearch={setSearch}
          onOpenMenu={() => setDrawerOpen(true)}
          userName="Rani"
        />
      }
    >
      <div className="flex flex-col gap-6">
        {/* --------------------------------- Header --------------------------------- */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-chalk">
              Semua kuis Anda
            </h2>
            <p className="text-sm text-chalk-mute">
              {items.length} kuis tersimpan, {items.filter((quiz) => quiz.favorite).length} ditandai
              favorit.
            </p>
          </div>

          <Button
            variant="brand"
            leadingIcon={PlusIcon}
            onClick={() => {
              window.location.hash = '/studio'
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

        {/* ---------------------------------- Daftar ---------------------------------- */}
        {visible.length === 0 ? (
          <EmptyState
            icon={LibraryIcon}
            title="Tidak ada kuis pada penyaring ini"
            description={
              search.trim()
                ? `Tidak ada kuis yang cocok dengan "${search}". Coba kata kunci atau penyaring lain.`
                : 'Penyaring ini belum memiliki kuis. Tambahkan kuis baru atau ubah penyaring.'
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="brand"
                  leadingIcon={PlusIcon}
                  onClick={() => {
                    window.location.hash = '/studio'
                  }}
                >
                  Buat kuis
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setFilter('semua')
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
                  onHost={() => {
                    window.location.hash = '/host'
                  }}
                  onEdit={() => {
                    window.location.hash = '/studio'
                  }}
                />
              ))}
            </div>

            <Card padding="md" variant="plain" className="flex flex-wrap items-center gap-3">
              <Badge tone="cyan" dot>
                Info
              </Badge>
              <p className="text-sm text-chalk-mute">
                Menampilkan {visible.length} dari {items.length} kuis. Pencarian dan penyaring masih
                berjalan di sisi klien sampai backend tersedia.
              </p>
            </Card>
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
            <SideNav active="library" onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}
    </AppLayout>
  )
}
