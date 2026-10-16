import Badge from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import { CheckIcon, ChevronRightIcon, LibraryIcon, PlusIcon } from '../common/Icons.jsx'

/**
 * Daftar pilihan kuis, dipakai bersama oleh Studio dan Host View.
 *
 * MENGAPA PERLU
 * -------------
 * Sebelumnya kedua halaman itu selalu memakai kuis PERTAMA milik pengguna,
 * sehingga tidak ada cara mengerjakan atau menyunting kuis lain — dan tombol
 * "Ubah"/"Mainkan" pada kartu kuis di Perpustakaan maupun Dasbor tidak
 * membawa kuis mana yang dimaksud.
 *
 * Komponen ini menyajikan daftar kuis dengan jelas: judul, mata pelajaran,
 * jumlah soal, dan status. Kuis yang sedang aktif ditandai.
 *
 * Setiap baris adalah <button> supaya dapat dijangkau keyboard, bukan div
 * yang diberi onClick.
 */
export default function QuizPicker({
  items = [],
  activeId = null,
  onPick,
  actionLabel = 'Pilih',
  emptyTitle = 'Belum ada kuis',
  emptyDescription = 'Buat kuis pertama Anda, lalu tambahkan pertanyaan di Studio.',
  onCreate,
  createLabel = 'Buat kuis baru',
  className = '',
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={LibraryIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={
          onCreate ? (
            <Button variant="brand" leadingIcon={PlusIcon} onClick={onCreate}>
              {createLabel}
            </Button>
          ) : null
        }
        className={className}
      />
    )
  }

  return (
    <div className={className}>
      <ul className="flex flex-col gap-2">
        {items.map((quiz) => {
          const aktif = quiz.id === activeId

          return (
            <li key={quiz.id}>
              <button
                type="button"
                onClick={() => onPick?.(quiz)}
                aria-current={aktif ? 'true' : undefined}
                className={
                  'flex w-full items-center gap-3 rounded-panel border px-4 py-3 text-left transition-colors ' +
                  (aktif
                    ? 'border-accent-blue/60 bg-accent-blue/10'
                    : 'border-hairline bg-surface-soft hover:border-hairline-strong hover:bg-white/5')
                }
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-chalk">{quiz.title}</span>

                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-chalk-mute">
                    <span>{quiz.questionCount} soal</span>
                    {quiz.subject ? <span>{quiz.subject}</span> : null}
                    <span>{quiz.plays ?? 0} kali dimainkan</span>
                  </span>
                </span>

                <Badge tone={quiz.status === 'aktif' ? 'success' : 'neutral'} size="sm">
                  {quiz.status === 'aktif' ? 'Aktif' : 'Draf'}
                </Badge>

                {aktif ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-accent-blue">
                    <CheckIcon className="h-4 w-4" />
                    Sedang dibuka
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-chalk-mute">
                    {actionLabel}
                    <ChevronRightIcon className="h-4 w-4" />
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>

      {onCreate ? (
        <div className="mt-4 flex justify-center border-t border-hairline pt-4">
          <Button variant="secondary" leadingIcon={PlusIcon} onClick={onCreate}>
            {createLabel}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
