import StageLayout from '../../layouts/StageLayout.jsx'
import StageTopBar, { StageControls } from '../../components/game/StageTopBar.jsx'
import { StageLoading, StageError, StageNoSession } from '../../components/game/StageStates.jsx'
import AnswerChart from '../../components/game/AnswerChart.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import StatTile from '../../components/game/StatTile.jsx'
import {
  ArrowRightIcon,
  ClockIcon,
  GroupsIcon,
  LibraryIcon,
  TargetIcon,
  TrophyIcon,
} from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import { getStageResult } from '../../data/api/stage.js'

/**
 * Halaman mandiri: hasil satu pertanyaan.
 *
 * Menampilkan satu sesi yang ditunjuk lewat alamat:
 *   #/result?session=<id sesi>&q=<nomor soal>
 *
 * Halaman ini hanya MEMBACA — tidak memindahkan tahap permainan. Untuk
 * menjalankan sesi secara langsung, Host View yang dipakai; di sana tahapan
 * berpindah sendiri dan peserta mengikuti lewat Realtime.
 *
 * Seluruh angka berasal dari server: sebaran jawaban dari RPC
 * get_answer_distribution(), daftar peserta dari tabel game_players.
 */
export default function QuestionResultPage({ params = {} }) {
  const sessionId = params.session || ''
  const nomor = Number(params.q || 1)

  const { loading, data, error, reload } = useAsync(
    () => (sessionId ? getStageResult(sessionId, nomor) : Promise.resolve(null)),
    [sessionId, nomor]
  )

  if (!sessionId) return <StageNoSession />
  if (loading) return <StageLoading />
  if (error) return <StageError error={error} onRetry={reload} />

  const { sesi, kuis, soal, nomor: urut, total, sebaran, jumlahPeserta, arsip } = data

  const topbar = (
    <StageTopBar pin={sesi.pin} quizTitle={kuis.title} participants={jumlahPeserta} />
  )

  /*
   * Kuis tanpa pertanyaan atau kuis sumber yang sudah dihapus: jelaskan
   * keadaannya alih-alih menampilkan layar kosong. Riwayat sesi yang sudah
   * diarsipkan tetap dapat dibuka lewat Peringkat dan Podium.
   */
  if (!soal) {
    return (
      <StageLayout
        topbar={topbar}
        controls={
          <StageControls status={arsip ? 'Arsip sesi' : 'Tanpa pertanyaan'}>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                window.location.hash = `/leaderboard?session=${sesi.id}`
              }}
            >
              Peringkat
            </Button>
            {arsip ? (
              <Button
                size="sm"
                variant="primary"
                leadingIcon={TrophyIcon}
                onClick={() => {
                  window.location.hash = `/podium?session=${sesi.id}`
                }}
              >
                Podium
              </Button>
            ) : null}
          </StageControls>
        }
      >
        <div className="flex h-full items-center justify-center px-gutter">
          <EmptyState
            icon={arsip ? TrophyIcon : LibraryIcon}
            title={arsip ? 'Kuis sumber sudah dihapus' : 'Kuis ini belum punya pertanyaan'}
            description={
              arsip
                ? 'Soal tidak dapat ditampilkan lagi, tetapi riwayat sesi, skor, dan peserta tetap tersimpan dan dapat dibuka lewat Peringkat atau Podium.'
                : 'Tambahkan pertanyaan di Studio Kuis, lalu jalankan sesi baru dari Layar Host.'
            }
            className="max-w-lg"
          />
        </div>
      </StageLayout>
    )
  }

  const totalJawaban = sebaran.reduce((jumlah, item) => jumlah + item.count, 0)
  const jawabanBenar = sebaran
    .filter((item) => item.correct)
    .reduce((jumlah, item) => jumlah + item.count, 0)
  const ketepatan = totalJawaban > 0 ? Math.round((jawabanBenar / totalJawaban) * 100) : 0
  const teksBenar = soal.answers.find((answer) => answer.correct)?.text || soal.acceptedAnswer || '—'
  const soalTerakhir = urut >= total

  return (
    <StageLayout
      topbar={topbar}
      controls={
        <StageControls status={`Soal ${urut} dari ${total}`}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              window.location.hash = `/leaderboard?session=${sesi.id}`
            }}
          >
            Peringkat
          </Button>
          <Button
            size="sm"
            variant="primary"
            trailingIcon={ArrowRightIcon}
            onClick={() => {
              window.location.hash = soalTerakhir
                ? `/podium?session=${sesi.id}`
                : `/result?session=${sesi.id}&q=${urut + 1}`
            }}
          >
            {soalTerakhir ? 'Podium' : 'Soal berikutnya'}
          </Button>
        </StageControls>
      }
    >
      <div className="absolute inset-0 cyber-grid opacity-50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-glow-cyan" />

      <div className="relative flex min-h-full flex-col gap-4 px-gutter py-5 lg:px-gutter-lg">
        {/* Soal + jawaban benar */}
        <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface px-6 py-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-bold leading-snug text-chalk sm:text-2xl">
              {soal.text}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Badge tone="success" size="sm" dot>
              Jawaban benar
            </Badge>
            <span className="text-sm font-extrabold text-success">{teksBenar}</span>
          </div>
        </div>

        {/* Statistik ringkas */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatTile
            icon={GroupsIcon}
            tone="blue"
            label="Total jawaban"
            value={totalJawaban}
            hint={`dari ${jumlahPeserta} peserta`}
          />
          <StatTile
            icon={TargetIcon}
            tone="success"
            label="Jawaban benar"
            value={jawabanBenar}
            hint={`${ketepatan}% dari total`}
          />
          <StatTile
            icon={ClockIcon}
            tone="cyan"
            label="Belum menjawab"
            value={Math.max(0, jumlahPeserta - totalJawaban)}
            hint={`batas waktu ${soal.time} detik`}
          />
        </div>

        {/* Grafik sebaran */}
        <Card padding="lg" className="flex min-h-[300px] flex-1 flex-col">
          <div className="mb-4 flex items-center gap-2">
            <h2 className="text-sm font-bold text-chalk">Sebaran jawaban</h2>
            <Badge tone="neutral" size="sm">
              {sebaran.length} pilihan
            </Badge>
          </div>

          {sebaran.length === 0 ? (
            <p className="py-10 text-center text-sm text-chalk-faint">
              Soal ini tidak punya pilihan jawaban.
            </p>
          ) : (
            /*
             * Tinggi grafik ditentukan oleh flex (min-h-0 + flex-1), BUKAN
             * persentase. Persentase tidak dapat dihitung pada induk yang
             * tingginya berasal dari flex, sehingga batang grafik bisa runtuh
             * menjadi nol.
             */
            <div className="min-h-0 flex-1">
              <AnswerChart items={sebaran} />
            </div>
          )}
        </Card>
      </div>
    </StageLayout>
  )
}
