import { useEffect, useState } from 'react'

import Modal from '../ui/Modal.jsx'
import Button from '../ui/Button.jsx'
import Skeleton from '../ui/Skeleton.jsx'
import { ClockIcon, GroupsIcon, PlayIcon, TrashIcon, TrophyIcon } from '../common/Icons.jsx'
import { deleteQuiz, getQuizDeleteImpact } from '../../data/api/quizzes.js'
import toast from '../ui/toast.js'

/**
 * Konfirmasi hapus kuis yang sadar dampak.
 *
 * Sebelum tombol aktif, server menghitung apakah kuis sedang dimainkan atau
 * hanya punya riwayat sesi yang sudah selesai. Konfirmasi yang sama dipakai
 * untuk kedua keadaan — yang berubah hanya penjelasannya.
 *
 * Riwayat TIDAK ikut terhapus: sesi memakai salinan judul, dan jawaban peserta
 * dilepas dari soal (ON DELETE SET NULL) sehingga laporan serta skor tetap
 * utuh.
 */
export default function DeleteQuizDialog({ quiz, onClose, onDeleted }) {
  const [impact, setImpact] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!quiz?.id) {
      setImpact(null)
      setError(null)
      setLoading(false)
      return undefined
    }

    let aktif = true
    setImpact(null)
    setError(null)
    setLoading(true)

    getQuizDeleteImpact(quiz.id)
      .then((hasil) => {
        if (aktif) setImpact(hasil)
      })
      .catch((issue) => {
        if (aktif) setError(issue.message || 'Dampak penghapusan tidak dapat dibaca.')
      })
      .finally(() => {
        if (aktif) setLoading(false)
      })

    return () => {
      aktif = false
    }
  }, [quiz?.id])

  const hapus = async () => {
    if (!quiz?.id || busy) return

    setBusy(true)
    try {
      const hasil = await deleteQuiz(quiz.id)
      toast.success(
        'Kuis dihapus',
        hasil.activeSessions > 0
          ? `${hasil.activeSessions} sesi yang sedang berjalan dihentikan. Riwayat tetap tersimpan di Laporan.`
          : 'Riwayat sesi dan skor peserta tetap tersimpan di Laporan.'
      )
      onDeleted?.(hasil)
      onClose?.()
    } catch (issue) {
      toast.error('Kuis tidak dapat dihapus', issue.message || 'Coba lagi sebentar.')
    } finally {
      setBusy(false)
    }
  }

  const activeSessions = impact?.activeSessions ?? 0
  const finishedSessions = impact?.finishedSessions ?? 0
  const sudahPernahDimainkan = activeSessions > 0 || finishedSessions > 0

  return (
    <Modal
      open={Boolean(quiz)}
      onClose={busy ? undefined : onClose}
      title="Hapus kuis"
      description="Menghapus kuis tidak menghapus laporan atau skor peserta."
      size="md"
      closeOnBackdrop={!busy}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button variant="danger" loading={busy} onClick={hapus}>
            Ya, hapus kuis
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-panel bg-danger/15 text-danger">
            <TrashIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-base font-bold text-chalk">
              Apakah Anda yakin untuk menghapus kuis ini?
            </p>
            <p className="mt-1 truncate text-sm font-semibold text-chalk-mute">
              {impact?.title || quiz?.title || 'Kuis'}
              {impact?.ownerName ? ` · milik ${impact.ownerName}` : ''}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-chalk-faint">
              Tindakan ini tidak dapat dibatalkan. Soal dan pilihan jawaban ikut dihapus.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-2">
            <Skeleton.Block className="h-[74px] w-full" />
            <Skeleton.Block className="h-[74px] w-full" />
          </div>
        ) : error ? (
          <p className="rounded-panel border border-danger/30 bg-danger/10 px-3 py-2.5 text-xs font-semibold text-danger">
            {error}
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-panel border border-hairline bg-surface-soft px-3 py-2.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                  <ClockIcon className="h-3.5 w-3.5" />
                  Soal
                </dt>
                <dd className="mt-1 font-display text-xl font-bold text-chalk">
                  {impact?.questionCount ?? quiz?.questionCount ?? 0}
                </dd>
              </div>
              <div className="rounded-panel border border-hairline bg-surface-soft px-3 py-2.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                  <GroupsIcon className="h-3.5 w-3.5" />
                  Peserta tercatat
                </dt>
                <dd className="mt-1 font-display text-xl font-bold text-chalk">
                  {impact?.participants ?? 0}
                </dd>
              </div>
            </dl>

            {activeSessions > 0 ? (
              <div className="flex items-start gap-2.5 rounded-panel border border-danger/35 bg-danger/10 px-3 py-2.5">
                <PlayIcon className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <p className="text-xs font-semibold leading-relaxed text-danger">
                  Kuis ini SEDANG DIMAINKAN di {activeSessions} sesi. Menghapusnya akan
                  mengakhiri sesi tersebut sekarang juga.
                </p>
              </div>
            ) : null}

            {finishedSessions > 0 ? (
              <div className="flex items-start gap-2.5 rounded-panel border border-hairline bg-surface-soft px-3 py-2.5">
                <TrophyIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <p className="text-xs font-semibold leading-relaxed text-chalk-mute">
                  {finishedSessions} sesi yang sudah selesai tetap tersimpan di Laporan beserta
                  skor, ketepatan, dan pemenangnya.
                </p>
              </div>
            ) : null}

            {!sudahPernahDimainkan ? (
              <p className="rounded-panel border border-hairline bg-surface-soft px-3 py-2.5 text-xs font-semibold text-chalk-mute">
                Kuis ini belum pernah dimainkan. Tidak ada sesi atau skor yang terdampak.
              </p>
            ) : null}
          </>
        )}
      </div>
    </Modal>
  )
}
