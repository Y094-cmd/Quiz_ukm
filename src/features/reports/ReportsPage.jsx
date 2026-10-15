import { useMemo, useState } from 'react'

import AppLayout from '../../layouts/AppLayout.jsx'
import SideNav from '../../components/dashboard/SideNav.jsx'
import TopBar from '../../components/dashboard/TopBar.jsx'
import StatTile from '../../components/game/StatTile.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import { CloseIcon, PlayIcon, ReportsIcon, TargetIcon, ClockIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import {
  MOCK_REPORT_RANGES,
  MOCK_SESSIONS,
  summarizeSessions,
} from '../../data/mock/reportsMock.js'

/**
 * Halaman Laporan: riwayat sesi kuis yang pernah dijalankan.
 *
 * CATATAN SIMULASI
 * ----------------
 * Data berasal dari src/data/mock/reportsMock.js. Penyaring rentang waktu
 * hanya menyaring daftar contoh; pada Phase 6 angka ini datang dari server.
 */
export default function ReportsPage() {
  const [range, setRange] = useState('7hari')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [detail, setDetail] = useState(null)

  /** Penyaring contoh: memotong daftar sesuai rentang yang dipilih. */
  const sessions = useMemo(() => {
    if (range === '7hari') return MOCK_SESSIONS.slice(0, 4)
    if (range === '30hari') return MOCK_SESSIONS
    return MOCK_SESSIONS
  }, [range])

  const summary = useMemo(() => summarizeSessions(sessions), [sessions])

  const rangeTabs = MOCK_REPORT_RANGES.map((item) => ({ id: item.id, label: item.label }))

  return (
    <AppLayout
      sidebar={<SideNav active="reports" />}
      topbar={
        <TopBar
          title="Laporan"
          searchPlaceholder="Cari sesi kuis..."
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
              Riwayat sesi
            </h2>
            <p className="text-sm text-chalk-mute">
              Tinjau hasil kuis yang sudah dijalankan dan bandingkan pencapaian antar sesi.
            </p>
          </div>

          <Tabs items={rangeTabs} value={range} onChange={setRange} />
        </header>

        {/* -------------------------------- Ringkasan -------------------------------- */}
        <section aria-label="Ringkasan laporan" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            icon={ReportsIcon}
            tone="blue"
            label="Sesi pada rentang ini"
            value={summary.sessions}
            hint={`dari ${MOCK_SESSIONS.length} sesi contoh`}
          />
          <StatTile
            icon={TrophyIcon}
            tone="violet"
            label="Total peserta"
            value={summary.participants.toLocaleString('id-ID')}
            hint="gabungan semua sesi"
          />
          <StatTile
            icon={TargetIcon}
            tone="success"
            label="Rata-rata ketepatan"
            value={`${summary.averageAccuracy}%`}
            hint="jawaban benar"
          />
          <StatTile
            icon={ClockIcon}
            tone="cyan"
            label="Rata-rata skor tertinggi"
            value={summary.averageTop.toLocaleString('id-ID')}
            hint="per sesi"
          />
        </section>

        {/* ---------------------------------- Daftar ---------------------------------- */}
        {sessions.length === 0 ? (
          <EmptyState
            icon={ReportsIcon}
            title="Belum ada sesi pada rentang ini"
            description="Jalankan kuis terlebih dahulu, lalu hasilnya akan muncul di sini."
            action={
              <Button
                variant="brand"
                leadingIcon={PlayIcon}
                onClick={() => {
                  window.location.hash = '/host'
                }}
              >
                Mulai sesi host
              </Button>
            }
          />
        ) : (
          <>
            {/* Tabel untuk layar lebar */}
            <Card padding="none" className="hidden overflow-hidden lg:block">
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">Riwayat sesi kuis</caption>
                <thead>
                  <tr className="border-b border-hairline bg-elevated/60">
                    {['Kuis', 'Waktu', 'Peserta', 'Ketepatan', 'Skor tertinggi', 'Durasi', ''].map(
                      (head) => (
                        <th
                          key={head}
                          scope="col"
                          className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-chalk-faint"
                        >
                          {head}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session) => (
                    <tr
                      key={session.id}
                      className="border-b border-hairline transition-colors last:border-0 hover:bg-white/4"
                    >
                      <td className="px-4 py-3">
                        <span className="block text-sm font-bold text-chalk">
                          {session.quizTitle}
                        </span>
                        <span className="mt-0.5 block text-xs text-chalk-faint">
                          {session.mode === 'tugas' ? 'Mode tugas' : 'Mode langsung'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-chalk-mute">{session.playedAt}</td>
                      <td className="px-4 py-3 font-mono text-sm text-chalk">
                        {session.participants}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-1.5 w-16 overflow-hidden rounded-pill bg-surface-soft">
                            <span
                              className="block h-full rounded-pill bg-success"
                              style={{ width: session.accuracy + '%' }}
                            />
                          </span>
                          <span className="font-mono text-xs text-chalk-mute">
                            {session.accuracy}%
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-mono text-sm text-chalk">
                          {session.topScore.toLocaleString('id-ID')}
                        </span>
                        <span className="mt-0.5 block text-xs text-chalk-faint">
                          {session.topPlayer}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-chalk-mute">{session.duration}</td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="ghost" onClick={() => setDetail(session)}>
                          Detail
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            {/* Kartu untuk layar kecil */}
            <div className="grid gap-4 sm:grid-cols-2 lg:hidden">
              {sessions.map((session) => (
                <Card key={session.id} padding="md" className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="min-w-0 font-display text-base font-bold text-chalk">
                      {session.quizTitle}
                    </h3>
                    <Badge tone={session.mode === 'tugas' ? 'violet' : 'cyan'} size="sm">
                      {session.mode === 'tugas' ? 'Tugas' : 'Langsung'}
                    </Badge>
                  </div>

                  <p className="text-xs font-semibold text-chalk-faint">{session.playedAt}</p>

                  <div className="grid grid-cols-3 gap-2 border-t border-hairline pt-3 text-center">
                    <div>
                      <p className="font-mono text-sm font-bold text-chalk">
                        {session.participants}
                      </p>
                      <p className="text-[11px] font-bold text-chalk-faint">Peserta</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-bold text-success">
                        {session.accuracy}%
                      </p>
                      <p className="text-[11px] font-bold text-chalk-faint">Ketepatan</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-bold text-chalk">{session.duration}</p>
                      <p className="text-[11px] font-bold text-chalk-faint">Durasi</p>
                    </div>
                  </div>

                  <Button size="sm" variant="secondary" full onClick={() => setDetail(session)}>
                    Lihat detail
                  </Button>
                </Card>
              ))}
            </div>

            <Card padding="md" variant="plain">
              <p className="text-xs text-chalk-mute">
                Data laporan masih berasal dari berkas simulasi. Angka pada halaman ini belum
                mencerminkan sesi sungguhan.
              </p>
            </Card>
          </>
        )}
      </div>

      {/* Panel detail sesi */}
      {detail ? (
        <div className="fixed inset-0 z-modal flex items-end justify-center sm:items-center">
          <button
            type="button"
            aria-label="Tutup detail"
            onClick={() => setDetail(null)}
            className="absolute inset-0 bg-canvas/80 backdrop-blur-sm"
          />
          <Card
            padding="lg"
            role="dialog"
            aria-label={`Detail sesi ${detail.quizTitle}`}
            className="relative z-10 w-full max-w-lg animate-slide-up rounded-b-none sm:rounded-b-card"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-chalk">{detail.quizTitle}</h3>
                <p className="mt-1 text-xs font-semibold text-chalk-faint">{detail.playedAt}</p>
              </div>
              <IconButton icon={CloseIcon} label="Tutup" size="sm" onClick={() => setDetail(null)} />
            </div>

            <dl className="grid grid-cols-2 gap-3">
              {[
                ['Peserta', detail.participants],
                ['Ketepatan', detail.accuracy + '%'],
                ['Skor tertinggi', detail.topScore.toLocaleString('id-ID')],
                ['Pemenang', detail.topPlayer],
                ['Rata-rata skor', detail.averageScore.toLocaleString('id-ID')],
                ['Durasi', detail.duration],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-col gap-1 rounded-panel border border-hairline bg-surface-soft px-4 py-3"
                >
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                    {label}
                  </dt>
                  <dd className="text-sm font-bold text-chalk">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="sm"
                leadingIcon={PlayIcon}
                onClick={() => {
                  window.location.hash = '/host'
                }}
              >
                Jalankan lagi
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  window.location.hash = '/podium'
                }}
              >
                Lihat podium
              </Button>
            </div>
          </Card>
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
            <SideNav active="reports" onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}
    </AppLayout>
  )
}
