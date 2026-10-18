import Badge from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'
import Card from '../ui/Card.jsx'
import { CopyIcon, FolderIcon, TrashIcon, ClockIcon, GroupsIcon, PlayIcon, SlidersIcon } from '../common/Icons.jsx'

/**
 * Kartu kuis untuk Perpustakaan dan Dasbor.
 *
 * `tone` hanya memengaruhi warna garis aksen, bukan data.
 * Seluruh nilai yang ditampilkan berasal dari data yang diberikan pemanggil.
 */
const TONE_BAR = {
  blue: 'bg-accent-blue',
  violet: 'bg-accent-violet',
  cyan: 'bg-accent-cyan',
  coral: 'bg-accent-coral',
}

const STATUS_TONE = {
  aktif: 'success',
  draf: 'neutral',
}

export default function QuizCard({
  quiz,
  onHost,
  onEdit,
  onToggleFavorite,
  onDuplicate,
  onDelete,
  onMoveFolder,
  className = '',
}) {
  return (
    <Card padding="none" interactive accent="blue" className={className}>
      {/* Garis aksen */}
      <div className={'h-1 w-full rounded-t-card ' + (TONE_BAR[quiz.tone] || TONE_BAR.blue)} />

      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-bold text-chalk">{quiz.title}</h3>
            <p className="mt-1 truncate text-xs font-semibold text-chalk-mute">{quiz.subject}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Badge tone={STATUS_TONE[quiz.status] || 'neutral'} size="sm">
              {quiz.status === 'aktif' ? 'Aktif' : 'Draf'}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-chalk-mute">
          <span className="inline-flex items-center gap-1.5">
            <SlidersIcon className="h-3.5 w-3.5 text-chalk-faint" />
            {quiz.questionCount} soal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <GroupsIcon className="h-3.5 w-3.5 text-chalk-faint" />
            {quiz.plays} kali dimainkan
          </span>
          {quiz.folder ? (
            <span className="inline-flex items-center gap-1.5">
              <FolderIcon className="h-3.5 w-3.5 text-chalk-faint" />
              {quiz.folder}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon className="h-3.5 w-3.5 text-chalk-faint" />
            {quiz.updatedAt}
          </span>
        </div>

        <div className="flex items-center gap-2 border-t border-hairline pt-4">
          <Button size="sm" variant="primary" leadingIcon={PlayIcon} onClick={() => onHost?.(quiz)}>
            Mainkan
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onEdit?.(quiz)}>
            Ubah
          </Button>

          {/* Aksi lanjutan: pindah folder, duplikat, hapus. */}
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => onMoveFolder?.(quiz)}
              aria-label="Pindahkan ke folder"
              title="Pindahkan ke folder"
              className="rounded-panel p-2 text-chalk-faint transition-colors hover:bg-white/5 hover:text-chalk"
            >
              <FolderIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicate?.(quiz)}
              aria-label="Buat salinan kuis"
              title="Buat salinan"
              className="rounded-panel p-2 text-chalk-faint transition-colors hover:bg-white/5 hover:text-chalk"
            >
              <CopyIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(quiz)}
              aria-label="Hapus kuis"
              title="Hapus kuis"
              className="rounded-panel p-2 text-chalk-faint transition-colors hover:bg-white/5 hover:text-danger"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite?.(quiz)}
              aria-label={quiz.favorite ? 'Hapus dari favorit' : 'Tandai sebagai favorit'}
              aria-pressed={quiz.favorite}
              className={
                'rounded-panel p-2 transition-colors hover:bg-white/5 ' +
                (quiz.favorite ? 'text-warning' : 'text-chalk-faint')
              }
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill={quiz.favorite ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3.5l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 10l6.1-.9z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </Card>
  )
}
