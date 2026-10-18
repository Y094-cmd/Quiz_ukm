import Badge from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'
import Card from '../ui/Card.jsx'
import { CopyIcon, FolderIcon, TrashIcon, ClockIcon, GroupsIcon, PlayIcon, SlidersIcon } from '../common/Icons.jsx'

/**
 * Kartu kuis untuk Perpustakaan dan Dasbor.
 *
 * `tone` hanya memengaruhi warna garis aksen, bukan data.
 * Seluruh nilai yang ditampilkan berasal dari data yang diberikan pemanggil.
 *
 * Aksi lanjutan (folder/salin/hapus/favorit) hanya TAMPIL bila handler-nya
 * diberikan pemanggil. Dasbor memakai kartu ini tanpa handler lanjutan karena
 * kartu di karusel hanya selebar 248–280px — footernya tetap ringkas
 * (Mainkan + Ubah). Perpustakaan memberikan seluruh handler sehingga akse
 * penuh tampil.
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

/** Ikon aksi kecil bergaya seragam. */
function IkonAksi({ label, aktif, bahaya, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={typeof aktif === 'boolean' ? aktif : undefined}
      className={
        'rounded-panel p-2 transition-colors hover:bg-white/5 ' +
        (bahaya
          ? 'text-chalk-faint hover:text-danger'
          : aktif === true
            ? 'text-warning hover:text-warning'
            : 'text-chalk-faint hover:text-chalk')
      }
    >
      {children}
    </button>
  )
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
  const adaAksiLanjutan = Boolean(onMoveFolder || onDuplicate || onDelete || onToggleFavorite)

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
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon className="h-3.5 w-3.5 text-chalk-faint" />
            {quiz.updatedAtTampil}
          </span>
        </div>

        {adaAksiLanjutan && quiz.folder ? (
          <p className="-mt-2 inline-flex items-center gap-1.5 truncate text-xs font-semibold text-chalk-mute">
            <FolderIcon className="h-3.5 w-3.5 shrink-0 text-chalk-faint" />
            {quiz.folder}
          </p>
        ) : null}

        <div className="mt-auto flex items-center gap-2 border-t border-hairline pt-4">
          <Button size="sm" variant="primary" leadingIcon={PlayIcon} onClick={() => onHost?.(quiz)}>
            Mainkan
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onEdit?.(quiz)}>
            Ubah
          </Button>

          {/* Aksi lanjutan — HANYA pada Perpustakaan (handler diberikan). */}
          {adaAksiLanjutan ? (
            <div className="ml-auto flex items-center gap-0.5">
              {onMoveFolder ? (
                <IkonAksi label="Pindahkan ke folder" onClick={() => onMoveFolder(quiz)}>
                  <FolderIcon className="h-4 w-4" />
                </IkonAksi>
              ) : null}
              {onDuplicate ? (
                <IkonAksi label="Buat salinan kuis" onClick={() => onDuplicate(quiz)}>
                  <CopyIcon className="h-4 w-4" />
                </IkonAksi>
              ) : null}
              {onDelete ? (
                <IkonAksi label="Hapus kuis" bahaya onClick={() => onDelete(quiz)}>
                  <TrashIcon className="h-4 w-4" />
                </IkonAksi>
              ) : null}
              {onToggleFavorite ? (
                <IkonAksi
                  label={quiz.favorite ? 'Hapus dari favorit' : 'Tandai sebagai favorit'}
                  aktif={Boolean(quiz.favorite)}
                  onClick={() => onToggleFavorite(quiz)}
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
                </IkonAksi>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  )
}
