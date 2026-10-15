import { useMemo, useState } from 'react'

import Modal from '../ui/Modal.jsx'
import Button from '../ui/Button.jsx'
import Badge from '../ui/Badge.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import ErrorState from '../ui/ErrorState.jsx'
import Skeleton from '../ui/Skeleton.jsx'
import {
  LibraryIcon,
  PlayIcon,
  PlusIcon,
  SearchIcon,
  SlidersIcon,
} from '../common/Icons.jsx'
import { cn } from '../../lib/cn.js'

/**
 * Pemilih kuis.
 *
 * MENGAPA KOMPONEN INI ADA
 * ------------------------
 * Sebelumnya Studio dan Host selalu memakai kuis PERTAMA dari daftar. Akibatnya
 * kuis kedua dan seterusnya tidak pernah bisa dibuka — pengguna terjebak pada
 * satu kuis saja tanpa cara berpindah.
 *
 * Komponen ini menampilkan seluruh kuis milik pengguna dan mengembalikan kuis
 * yang dipilih lewat `onSelect`. Ia juga menandai kuis yang belum punya soal,
 * karena kuis seperti itu belum bisa dimainkan.
 *
 * Daftar kuis DIKIRIM oleh pemanggil (bukan diambil sendiri) supaya pemanggil
 * dapat memuatnya sekali saja bersama data lain, dan agar komponen ini tetap
 * murni tampilan.
 */
export default function QuizPicker({
  open,
  onClose,
  quizzes = [],
  loading = false,
  error = null,
  onRetry,
  currentId = null,
  onSelect,
  onCreate,
  title = 'Pilih kuis',
  description = 'Kuis yang dipilih akan dibuka di layar ini.',
}) {
  const [search, setSearch] = useState('')

  const visible = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return quizzes
    return quizzes.filter(
      (quiz) =>
        quiz.title.toLowerCase().includes(keyword) ||
        (quiz.subject || '').toLowerCase().includes(keyword)
    )
  }, [quizzes, search])

  const bisaDimainkan = (quiz) => (quiz.questionCount || 0) > 0

  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <div className="flex flex-col gap-4">
        {quizzes.length > 4 ? (
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-chalk-faint" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul atau mata pelajaran..."
              aria-label="Cari kuis"
              className="h-11 w-full rounded-panel border border-hairline bg-surface-soft pl-10 pr-4
                text-sm font-semibold text-chalk placeholder:text-chalk-faint
                focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/45"
            />
          </div>
        ) : null}

        {error ? (
          <ErrorState
            title="Gagal memuat daftar kuis"
            description={error.message || 'Daftar kuis tidak dapat diambil.'}
            onRetry={onRetry}
          />
        ) : loading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton.Block key={index} className="h-[68px] w-full" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={LibraryIcon}
            title={search.trim() ? 'Kuis tidak ditemukan' : 'Belum ada kuis'}
            description={
              search.trim()
                ? `Tidak ada kuis yang cocok dengan "${search}".`
                : 'Buat kuis pertama Anda, lalu kembali ke sini untuk memainkannya.'
            }
            action={
              onCreate ? (
                <Button variant="brand" leadingIcon={PlusIcon} onClick={onCreate}>
                  Buat kuis baru
                </Button>
              ) : null
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {visible.map((quiz) => {
              const siap = bisaDimainkan(quiz)
              const aktif = quiz.id === currentId

              return (
                <li key={quiz.id}>
                  <button
                    type="button"
                    disabled={!siap}
                    onClick={() => onSelect?.(quiz)}
                    aria-current={aktif ? 'true' : undefined}
                    className={cn(
                      'flex w-full items-center gap-4 rounded-panel border px-4 py-3 text-left transition-all',
                      !siap && 'cursor-not-allowed opacity-50',
                      aktif
                        ? 'border-accent-cyan/50 bg-accent-cyan/10'
                        : 'border-hairline bg-surface hover:border-hairline-strong hover:bg-surface-soft'
                    )}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-panel bg-surface-soft">
                      <SlidersIcon className="h-4 w-4 text-chalk-mute" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-chalk">
                        {quiz.title}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-chalk-faint">
                        <span>{quiz.questionCount} soal</span>
                        {quiz.subject ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{quiz.subject}</span>
                          </>
                        ) : null}
                        {quiz.plays > 0 ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{quiz.plays} kali dimainkan</span>
                          </>
                        ) : null}
                      </span>
                    </span>

                    {!siap ? (
                      <Badge tone="warning" size="sm" className="shrink-0">
                        Belum ada soal
                      </Badge>
                    ) : aktif ? (
                      <Badge tone="cyan" size="sm" className="shrink-0">
                        Sedang dibuka
                      </Badge>
                    ) : (
                      <Badge tone={quiz.status === 'aktif' ? 'success' : 'neutral'} size="sm" className="shrink-0">
                        {quiz.status === 'aktif' ? 'Aktif' : 'Draf'}
                      </Badge>
                    )}

                    <PlayIcon className="hidden h-4 w-4 shrink-0 text-chalk-faint sm:block" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {onCreate ? (
          <div className="flex flex-col gap-2 border-t border-hairline pt-4">
            <p className="text-xs font-semibold text-chalk-faint">
              Kuis harus punya minimal satu soal agar bisa dimainkan.
            </p>
            <Button variant="ghost" full leadingIcon={PlusIcon} onClick={onCreate}>
              Buat kuis baru
            </Button>
          </div>
        ) : null}
      </div>
    </Modal>
  )
}
