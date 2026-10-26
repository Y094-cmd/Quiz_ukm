import { useMemo, useState } from 'react'

import AppLayout from '../../layouts/AppLayout.jsx'
import SideNav from '../../components/dashboard/SideNav.jsx'
import TopBar from '../../components/dashboard/TopBar.jsx'
import DeleteQuizDialog from '../../components/library/DeleteQuizDialog.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import {
  CheckCircleIcon,
  CloseIcon,
  ClockIcon,
  EyeIcon,
  GraduationCapIcon,
  GroupsIcon,
  LibraryIcon,
  PlayIcon,
  RocketIcon,
  ShieldIcon,
  SlidersIcon,
  TrashIcon,
} from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import { useAdminStatus, useAuthSession, useDisplayName } from '../../lib/auth.js'
import {
  deleteUserAsAdmin,
  endSessionAsAdmin,
  getAdminOverview,
  listAllQuizzes,
  listAllSessions,
  listAllUsers,
  setUserAdmin,
} from '../../data/api/admin.js'
import { getQuizPreview } from '../../data/api/quizzes.js'
import toast from '../../components/ui/toast.js'

/**
 * Halaman Admin.
 *
 * Hanya akun dengan `profiles.is_admin = true` yang dapat membuka data di sini.
 * Penyembunyian menu dan halaman ini hanyalah lapisan tampilan; setiap RPC
 * memeriksa ulang izin di server, sehingga permintaan langsung dari peramban
 * tetap ditolak untuk pengajar biasa.
 *
 * Cakupan:
 *   - Ringkasan seluruh aplikasi (kuis, pengajar, sesi, peserta, jawaban).
 *   - Semua kuis dari semua pengajar: jalankan, ubah, pratinjau, dan hapus.
 *   - Semua pengajar: angkat/cabut akses admin dan hapus akun non-admin.
 *   - Semua sesi: buka peringkat/podium dan akhiri sesi yang masih berjalan.
 */

const TONE_BG = {
  blue: 'bg-accent-blue/15 text-accent-blue',
  violet: 'bg-accent-violet/15 text-accent-violet',
  cyan: 'bg-accent-cyan/15 text-accent-cyan',
  coral: 'bg-accent-coral/15 text-accent-coral',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
}

const STATUS_SESI = {
  lobby: { label: 'Menunggu', tone: 'neutral' },
  question: { label: 'Soal berjalan', tone: 'cyan' },
  result: { label: 'Hasil soal', tone: 'blue' },
  leaderboard: { label: 'Peringkat', tone: 'violet' },
  podium: { label: 'Podium', tone: 'warning' },
  ended: { label: 'Selesai', tone: 'success' },
}

function formatTanggal(iso) {
  if (!iso) return '—'
  const tanggal = new Date(iso)
  if (Number.isNaN(tanggal.getTime())) return '—'
  return tanggal.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function StatTile({ icon: Icon, tone, label, value, hint }) {
  return (
    <div className="min-w-0 rounded-card border border-hairline bg-surface p-4">
      <span className={'grid h-9 w-9 place-items-center rounded-panel ' + (TONE_BG[tone] || TONE_BG.blue)}>
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-chalk-faint">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold leading-none text-chalk">
        {Number(value).toLocaleString('id-ID')}
      </p>
      <p className="mt-1 text-[11px] font-semibold text-chalk-mute">{hint}</p>
    </div>
  )
}

export default function AdminPage() {
  const { name: userName } = useDisplayName()
  const { user } = useAuthSession()
  const { loading: cekAdmin, isAdmin } = useAdminStatus()

  const [tab, setTab] = useState('kuis')
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [userTarget, setUserTarget] = useState(null)
  const [accountTarget, setAccountTarget] = useState(null)
  const [sessionTarget, setSessionTarget] = useState(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)

  const { loading, data, error, reload } = useAsync(async () => {
    if (!isAdmin) return null
    const [overview, quizzes, users, sessions] = await Promise.all([
      getAdminOverview(),
      listAllQuizzes(),
      listAllUsers(),
      listAllSessions(),
    ])
    return { overview, quizzes, users, sessions }
  }, [isAdmin])

  const kuis = data?.quizzes || []
  const pengguna = data?.users || []
  const sesi = data?.sessions || []
  const ringkasan = data?.overview || {
    totalQuizzes: 0,
    totalTeachers: 0,
    totalSessions: 0,
    activeSessions: 0,
    totalPlayers: 0,
    totalAnswers: 0,
  }

  const kata = search.trim().toLowerCase()
  const kuisTampil = useMemo(
    () =>
      kuis.filter((quiz) =>
        [quiz.title, quiz.subject, quiz.ownerName, quiz.ownerEmail]
          .join(' ')
          .toLowerCase()
          .includes(kata)
      ),
    [kuis, kata]
  )
  const penggunaTampil = useMemo(
    () =>
      pengguna.filter((akun) =>
        [akun.displayName, akun.email, akun.role, akun.workplace]
          .join(' ')
          .toLowerCase()
          .includes(kata)
      ),
    [pengguna, kata]
  )
  const sesiTampil = useMemo(
    () =>
      sesi.filter((item) =>
        [item.quizTitle, item.ownerName, item.pin, STATUS_SESI[item.status]?.label || item.status]
          .join(' ')
          .toLowerCase()
          .includes(kata)
      ),
    [sesi, kata]
  )

  const bukaPratinjau = async (quiz) => {
    setPreview({ quiz, detail: null, loading: true, error: null })
    try {
      const detail = await getQuizPreview(quiz.id)
      setPreview({ quiz, detail, loading: false, error: null })
    } catch (issue) {
      setPreview({ quiz, detail: null, loading: false, error: issue.message })
    }
  }

  const ubahAksesAdmin = async () => {
    if (!userTarget || busy) return
    setBusy(true)
    try {
      await setUserAdmin(userTarget.akun.id, userTarget.jadikanAdmin)
      toast.success(
        userTarget.jadikanAdmin ? 'Akses admin diberikan' : 'Akses admin dicabut',
        userTarget.akun.displayName
      )
      setUserTarget(null)
      reload()
    } catch (issue) {
      toast.error('Gagal mengubah akses admin', issue.message)
    } finally {
      setBusy(false)
    }
  }

  const akhiriSesi = async () => {
    if (!sessionTarget || busy) return
    setBusy(true)
    try {
      await endSessionAsAdmin(sessionTarget.id)
      toast.success('Sesi diakhiri', sessionTarget.quizTitle)
      setSessionTarget(null)
      reload()
    } catch (issue) {
      toast.error('Gagal mengakhiri sesi', issue.message)
    } finally {
      setBusy(false)
    }
  }

  const hapusAkun = async () => {
    if (!accountTarget || busy) return
    setBusy(true)
    try {
      const hasil = await deleteUserAsAdmin(accountTarget.id)
      toast.success(
        'Akun dihapus',
        `${hasil.displayName || accountTarget.displayName} · ${hasil.quizzesDeleted} kuis dan ${hasil.sessionsDeleted} sesi ikut dihapus.`
      )
      setAccountTarget(null)
      reload()
    } catch (issue) {
      toast.error('Gagal menghapus akun', issue.message)
    } finally {
      setBusy(false)
    }
  }

  const gantiTab = (id) => {
    setTab(id)
    setSearch('')
  }

  const tabItems = [
    { id: 'kuis', label: 'Kuis', badge: kuis.length },
    { id: 'pengguna', label: 'Pengguna', badge: pengguna.length },
    { id: 'sesi', label: 'Sesi', badge: sesi.length },
  ]

  const topbar = (
    <TopBar
      title="Admin"
      searchPlaceholder="Cari kuis, pengajar, email, atau PIN..."
      searchValue={search}
      onSearch={setSearch}
      onOpenMenu={() => setDrawerOpen(true)}
      userName={userName}
    />
  )

  const drawer = drawerOpen ? (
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
        <SideNav active="admin" onNavigate={() => setDrawerOpen(false)} />
      </div>
    </div>
  ) : null

  /* --------------------------- Pemeriksaan akses --------------------------- */
  if (cekAdmin) {
    return (
      <AppLayout sidebar={<SideNav active="admin" />} topbar={topbar}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton.Block key={index} className="h-[132px] w-full" />
          ))}
        </div>
      </AppLayout>
    )
  }

  if (!isAdmin) {
    return (
      <AppLayout sidebar={<SideNav active="admin" />} topbar={topbar}>
        <EmptyState
          icon={ShieldIcon}
          title="Halaman khusus administrator"
          description="Akun Anda tidak memiliki akses ke pengelolaan aplikasi. Hubungi administrator bila akses ini diperlukan."
          action={
            <Button variant="secondary" onClick={() => { window.location.hash = '/dashboard' }}>
              Kembali ke Dasbor
            </Button>
          }
        />
        {drawer}
      </AppLayout>
    )
  }

  const statistik = [
    { id: 'kuis', icon: LibraryIcon, tone: 'blue', label: 'Kuis', value: ringkasan.totalQuizzes, hint: 'semua pengajar' },
    { id: 'pengajar', icon: GraduationCapIcon, tone: 'violet', label: 'Pengajar', value: ringkasan.totalTeachers, hint: 'akun terdaftar' },
    { id: 'sesi', icon: RocketIcon, tone: 'cyan', label: 'Sesi', value: ringkasan.totalSessions, hint: 'sepanjang waktu' },
    { id: 'aktif', icon: PlayIcon, tone: 'coral', label: 'Sesi aktif', value: ringkasan.activeSessions, hint: 'belum berakhir' },
    { id: 'peserta', icon: GroupsIcon, tone: 'violet', label: 'Peserta', value: ringkasan.totalPlayers, hint: 'seluruh sesi' },
    { id: 'jawaban', icon: CheckCircleIcon, tone: 'success', label: 'Jawaban', value: ringkasan.totalAnswers, hint: 'terekam' },
  ]

  return (
    <AppLayout sidebar={<SideNav active="admin" />} topbar={topbar}>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <Badge tone="violet" size="sm" icon={ShieldIcon}>
              Administrator
            </Badge>
            <h2 className="font-display text-2xl font-bold tracking-tight text-chalk">
              Pusat kendali aplikasi
            </h2>
            <p className="text-sm text-chalk-mute">
              Seluruh kuis, akun pengajar, dan sesi permainan terlihat di sini.
            </p>
          </div>
          <Button variant="secondary" loading={loading} onClick={reload}>
            Muat ulang data
          </Button>
        </header>

        {error ? (
          <ErrorState
            title="Gagal memuat data admin"
            description={error.message || 'Data tidak dapat diambil dari server.'}
            onRetry={reload}
          />
        ) : loading ? (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton.Block key={index} className="h-[132px] w-full" />
              ))}
            </div>
            <div className="flex flex-col gap-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton.Block key={index} className="h-[76px] w-full" />
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
              {statistik.map((item) => (
                <StatTile key={item.id} {...item} />
              ))}
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <Tabs items={tabItems} value={tab} onChange={gantiTab} />
              <p className="text-xs font-semibold text-chalk-mute">
                {tab === 'kuis'
                  ? `${kuisTampil.length} dari ${kuis.length} kuis`
                  : tab === 'pengguna'
                    ? `${penggunaTampil.length} dari ${pengguna.length} pengguna`
                    : `${sesiTampil.length} dari ${sesi.length} sesi`}
              </p>
            </div>

            {/* -------------------------------- Kuis -------------------------------- */}
            {tab === 'kuis' ? (
              kuisTampil.length === 0 ? (
                <EmptyState
                  icon={LibraryIcon}
                  title={kata ? 'Tidak ada kuis yang cocok' : 'Belum ada kuis'}
                  description={
                    kata
                      ? `Tidak ada kuis yang cocok dengan "${search}".`
                      : 'Kuis yang dibuat pengajar akan muncul di sini.'
                  }
                />
              ) : (
                <Card padding="none">
                  <ul className="divide-y divide-hairline">
                    {kuisTampil.map((quiz) => (
                      <li
                        key={quiz.id}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate font-display text-sm font-bold text-chalk">
                              {quiz.title}
                            </h3>
                            <Badge
                              tone={quiz.visibility === 'publik' ? 'cyan' : 'neutral'}
                              size="sm"
                            >
                              {quiz.visibility === 'publik' ? 'Publik' : 'Privat'}
                            </Badge>
                            {quiz.activeSessions > 0 ? (
                              <Badge tone="danger" size="sm" dot>
                                {quiz.activeSessions} sesi aktif
                              </Badge>
                            ) : null}
                          </div>
                          <p className="mt-1 truncate text-xs font-semibold text-chalk-mute">
                            {quiz.subject || 'Tanpa mata pelajaran'} · {quiz.ownerName}
                            {quiz.ownerEmail ? ` · ${quiz.ownerEmail}` : ''}
                          </p>
                          <p className="mt-1 text-[11px] font-semibold text-chalk-faint">
                            {quiz.questionCount} soal · {quiz.plays} sesi ·{' '}
                            {quiz.finishedSessions} selesai · diperbarui{' '}
                            {formatTanggal(quiz.updatedAt)}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            leadingIcon={PlayIcon}
                            onClick={() => {
                              window.location.hash = `/host?quiz=${quiz.id}`
                            }}
                          >
                            Mainkan
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            leadingIcon={SlidersIcon}
                            onClick={() => {
                              window.location.hash = `/studio?quiz=${quiz.id}`
                            }}
                          >
                            Ubah
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            leadingIcon={EyeIcon}
                            onClick={() => bukaPratinjau(quiz)}
                          >
                            Pratinjau
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            leadingIcon={TrashIcon}
                            onClick={() => setDeleteTarget(quiz)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              )
            ) : null}

            {/* ------------------------------ Pengguna ------------------------------ */}
            {tab === 'pengguna' ? (
              penggunaTampil.length === 0 ? (
                <EmptyState
                  icon={GraduationCapIcon}
                  title={kata ? 'Tidak ada pengguna yang cocok' : 'Belum ada pengguna'}
                  description={
                    kata
                      ? `Tidak ada pengguna yang cocok dengan "${search}".`
                      : 'Akun pengajar yang mendaftar akan muncul di sini.'
                  }
                />
              ) : (
                <Card padding="none">
                  <ul className="divide-y divide-hairline">
                    {penggunaTampil.map((akun) => {
                      const diriSendiri = user?.id === akun.id
                      return (
                        <li
                          key={akun.id}
                          className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-hairline bg-surface-soft font-display text-sm font-bold text-chalk-mute">
                              {akun.displayName.charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="truncate font-display text-sm font-bold text-chalk">
                                  {akun.displayName}
                                </h3>
                                {akun.isAdmin ? (
                                  <Badge tone="violet" size="sm" icon={ShieldIcon}>
                                    Admin
                                  </Badge>
                                ) : null}
                                {diriSendiri ? (
                                  <Badge tone="neutral" size="sm">
                                    Akun Anda
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="mt-1 truncate text-xs font-semibold text-chalk-mute">
                                {akun.email || 'Email tidak tersedia'}
                              </p>
                              <p className="mt-1 text-[11px] font-semibold text-chalk-faint">
                                {akun.quizCount} kuis · {akun.sessionCount} sesi ·{' '}
                                {akun.role || 'Peran belum diisi'}
                                {akun.workplace ? ` · ${akun.workplace}` : ''} · bergabung{' '}
                                {formatTanggal(akun.createdAt)}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            {diriSendiri ? (
                              <span className="inline-flex items-center gap-1.5 rounded-panel border border-hairline px-3 py-2 text-[11px] font-semibold text-chalk-faint">
                                <ClockIcon className="h-3.5 w-3.5" />
                                Status admin Anda tidak dapat dicabut sendiri
                              </span>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant={akun.isAdmin ? 'danger' : 'secondary'}
                                  leadingIcon={ShieldIcon}
                                  onClick={() =>
                                    setUserTarget({ akun, jadikanAdmin: !akun.isAdmin })
                                  }
                                >
                                  {akun.isAdmin ? 'Cabut admin' : 'Jadikan admin'}
                                </Button>
                                {!akun.isAdmin ? (
                                  <Button
                                    size="sm"
                                    variant="danger"
                                    leadingIcon={TrashIcon}
                                    onClick={() => setAccountTarget(akun)}
                                  >
                                    Hapus akun
                                  </Button>
                                ) : null}
                              </>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </Card>
              )
            ) : null}

            {/* -------------------------------- Sesi -------------------------------- */}
            {tab === 'sesi' ? (
              sesiTampil.length === 0 ? (
                <EmptyState
                  icon={RocketIcon}
                  title={kata ? 'Tidak ada sesi yang cocok' : 'Belum ada sesi'}
                  description={
                    kata
                      ? `Tidak ada sesi yang cocok dengan "${search}".`
                      : 'Sesi permainan yang dijalankan pengajar akan muncul di sini.'
                  }
                />
              ) : (
                <Card padding="none">
                  <ul className="divide-y divide-hairline">
                    {sesiTampil.map((item) => {
                      const status = STATUS_SESI[item.status] || {
                        label: item.status,
                        tone: 'neutral',
                      }
                      return (
                        <li
                          key={item.id}
                          className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate font-display text-sm font-bold text-chalk">
                                {item.quizTitle}
                              </h3>
                              <Badge tone={status.tone} size="sm" dot>
                                {status.label}
                              </Badge>
                              <Badge tone="neutral" size="sm">
                                PIN {item.pin || '—'}
                              </Badge>
                              {item.quizId ? null : (
                                <Badge tone="warning" size="sm">
                                  Kuis sumber dihapus
                                </Badge>
                              )}
                            </div>
                            <p className="mt-1 truncate text-xs font-semibold text-chalk-mute">
                              Host {item.ownerName} · dibuat {formatTanggal(item.createdAt)}
                              {item.endedAt ? ` · berakhir ${formatTanggal(item.endedAt)}` : ''}
                            </p>
                            <p className="mt-1 text-[11px] font-semibold text-chalk-faint">
                              {item.participants} peserta · {item.answers} jawaban
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                window.location.hash = `/leaderboard?session=${item.id}`
                              }}
                            >
                              Peringkat
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                window.location.hash = `/podium?session=${item.id}`
                              }}
                            >
                              Podium
                            </Button>
                            {item.status !== 'ended' ? (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => setSessionTarget(item)}
                              >
                                Akhiri
                              </Button>
                            ) : null}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </Card>
              )
            ) : null}
          </>
        )}
      </div>

      {/* ------------------------- Pratinjau kuis (admin) ------------------------- */}
      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.detail?.title || preview?.quiz?.title || 'Pratinjau kuis'}
        description={
          preview?.detail
            ? `${preview.detail.subject || 'Umum'} · ${preview.detail.questionCount} soal · oleh ${preview.detail.ownerName}`
            : preview?.quiz?.ownerName
              ? `Milik ${preview.quiz.ownerName}`
              : ''
        }
        size="lg"
        footer={
          <Button variant="ghost" onClick={() => setPreview(null)}>
            Tutup
          </Button>
        }
      >
        {preview?.loading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton.Block key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : preview?.error ? (
          <p className="text-sm text-danger">{preview.error}</p>
        ) : preview?.detail?.questions?.length ? (
          <ol className="flex flex-col gap-2">
            {preview.detail.questions.map((question, index) => (
              <li
                key={question.id}
                className="flex items-start gap-3 rounded-panel border border-hairline bg-surface-soft p-3"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/8 font-mono text-[11px] font-bold text-chalk-mute">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-chalk">{question.text}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-chalk-mute">
                    <Badge tone="neutral" size="sm" icon={ClockIcon}>
                      {question.time} detik
                    </Badge>
                    {question.answers.length} pilihan
                  </span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-chalk-mute">Kuis ini belum memiliki pertanyaan.</p>
        )}
      </Modal>

      {/* ------------------------- Konfirmasi akses admin ------------------------- */}
      <Modal
        open={Boolean(userTarget)}
        onClose={busy ? undefined : () => setUserTarget(null)}
        title={userTarget?.jadikanAdmin ? 'Jadikan administrator?' : 'Cabut akses admin?'}
        description="Perubahan berlaku seketika pada akun tersebut."
        size="sm"
        closeOnBackdrop={!busy}
        footer={
          <>
            <Button variant="ghost" onClick={() => setUserTarget(null)} disabled={busy}>
              Batal
            </Button>
            <Button
              variant={userTarget?.jadikanAdmin ? 'primary' : 'danger'}
              loading={busy}
              onClick={ubahAksesAdmin}
            >
              {userTarget?.jadikanAdmin ? 'Ya, jadikan admin' : 'Ya, cabut akses'}
            </Button>
          </>
        }
      >
        {userTarget ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm leading-relaxed text-chalk-mute">
              {userTarget.jadikanAdmin
                ? 'Administrator dapat melihat dan menghapus kuis semua pengajar, mengelola akun, serta mengakhiri sesi yang sedang berjalan.'
                : 'Akun ini akan kehilangan akses ke halaman Admin dan seluruh data pengajar lain.'}
            </p>
            <div className="rounded-panel border border-hairline bg-surface-soft px-3 py-2.5">
              <p className="text-sm font-bold text-chalk">{userTarget.akun.displayName}</p>
              <p className="mt-0.5 truncate text-xs font-semibold text-chalk-mute">
                {userTarget.akun.email || 'Email tidak tersedia'}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* --------------------------- Konfirmasi akhiri sesi --------------------------- */}
      <Modal
        open={Boolean(sessionTarget)}
        onClose={busy ? undefined : () => setSessionTarget(null)}
        title="Akhiri sesi ini?"
        description="Peserta tidak dapat lagi melanjutkan permainan pada sesi ini."
        size="sm"
        closeOnBackdrop={!busy}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSessionTarget(null)} disabled={busy}>
              Batal
            </Button>
            <Button variant="danger" loading={busy} onClick={akhiriSesi}>
              Ya, akhiri sesi
            </Button>
          </>
        }
      >
        {sessionTarget ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm leading-relaxed text-chalk-mute">
              Skor, jawaban, dan riwayat peserta tetap tersimpan di Laporan.
            </p>
            <div className="rounded-panel border border-hairline bg-surface-soft px-3 py-2.5">
              <p className="text-sm font-bold text-chalk">{sessionTarget.quizTitle}</p>
              <p className="mt-0.5 text-xs font-semibold text-chalk-mute">
                PIN {sessionTarget.pin || '—'} · Host {sessionTarget.ownerName} ·{' '}
                {sessionTarget.participants} peserta
              </p>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* --------------------------- Konfirmasi hapus akun --------------------------- */}
      <Modal
        open={Boolean(accountTarget)}
        onClose={busy ? undefined : () => setAccountTarget(null)}
        title="Hapus akun ini?"
        description="Tindakan ini tidak dapat dibatalkan."
        size="sm"
        closeOnBackdrop={!busy}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAccountTarget(null)} disabled={busy}>
              Batal
            </Button>
            <Button variant="danger" loading={busy} onClick={hapusAkun}>
              Ya, hapus akun
            </Button>
          </>
        }
      >
        {accountTarget ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-panel bg-danger/15 text-danger">
                <TrashIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-base font-bold text-chalk">
                  {accountTarget.displayName}
                </p>
                <p className="mt-1 truncate text-xs font-semibold text-chalk-mute">
                  {accountTarget.email || 'Email tidak tersedia'}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-panel border border-hairline bg-surface-soft px-3 py-2.5">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                  Kuis
                </dt>
                <dd className="mt-1 font-display text-xl font-bold text-chalk">
                  {accountTarget.quizCount}
                </dd>
              </div>
              <div className="rounded-panel border border-hairline bg-surface-soft px-3 py-2.5">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                  Sesi di-hosting
                </dt>
                <dd className="mt-1 font-display text-xl font-bold text-chalk">
                  {accountTarget.sessionCount}
                </dd>
              </div>
            </dl>

            <p className="rounded-panel border border-danger/35 bg-danger/10 px-3 py-2.5 text-xs font-semibold leading-relaxed text-danger">
              Semua kuis akun ini ikut terhapus. Sesi yang di-hosting akun ini beserta
              laporan skornya juga terhapus. Sesi pengajar lain yang memakai kuis ini tetap
              tersimpan tanpa kuis sumber.
            </p>
          </div>
        ) : null}
      </Modal>

      <DeleteQuizDialog
        quiz={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={() => {
          setDeleteTarget(null)
          reload()
        }}
      />

      {drawer}
    </AppLayout>
  )
}
