import { useMemo, useState } from 'react'

import AppLayout from '../../layouts/AppLayout.jsx'
import SideNav from '../../components/dashboard/SideNav.jsx'
import TopBar from '../../components/dashboard/TopBar.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import Input from '../../components/ui/Input.jsx'
import Modal from '../../components/ui/Modal.jsx'
import PlayerBadge from '../../components/game/PlayerBadge.jsx'
import {
  CloseIcon,
  GroupsIcon,
  LibraryIcon,
  PlusIcon,
} from '../../components/common/Icons.jsx'
import { MOCK_GROUP_MEMBERS, MOCK_GROUPS } from '../../data/mock/groupsMock.js'
import toast from '../../components/ui/toast.js'

/**
 * Halaman Grup: kumpulan orang yang berbagi kuis.
 *
 * CATATAN SIMULASI
 * ----------------
 * Data berasal dari src/data/mock/groupsMock.js. Anggota grup yang ditampilkan
 * pada panel detail masih data contoh yang sama untuk semua grup.
 */

const TONE_BAR = {
  blue: 'bg-accent-blue',
  violet: 'bg-accent-violet',
  cyan: 'bg-accent-cyan',
  coral: 'bg-accent-coral',
}

export default function GroupsPage() {
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [nameError, setNameError] = useState('')

  const visible = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return MOCK_GROUPS
    return MOCK_GROUPS.filter(
      (group) =>
        group.name.toLowerCase().includes(keyword) ||
        group.description.toLowerCase().includes(keyword)
    )
  }, [search])

  const createGroup = () => {
    const trimmed = newName.trim()
    if (trimmed.length < 3) {
      setNameError('Nama grup minimal 3 karakter.')
      return
    }
    setNameError('')
    setCreateOpen(false)
    setNewName('')
    toast.success('Grup dibuat', `"${trimmed}" siap digunakan. (masih simulasi lokal)`)
  }

  return (
    <AppLayout
      sidebar={<SideNav active="groups" />}
      topbar={
        <TopBar
          title="Grup"
          searchPlaceholder="Cari grup..."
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
              Grup Anda
            </h2>
            <p className="text-sm text-chalk-mute">
              Kelola anggota dan bagikan kuis ke satu ruang bersama.
            </p>
          </div>

          <Button variant="brand" leadingIcon={PlusIcon} onClick={() => setCreateOpen(true)}>
            Buat grup
          </Button>
        </header>

        {/* ---------------------------------- Daftar ---------------------------------- */}
        {visible.length === 0 ? (
          <EmptyState
            icon={GroupsIcon}
            title="Grup tidak ditemukan"
            description={
              search.trim()
                ? `Tidak ada grup yang cocok dengan "${search}".`
                : 'Belum ada grup. Buat grup untuk berbagi kuis dengan tim atau kelas.'
            }
            action={
              <Button variant="brand" leadingIcon={PlusIcon} onClick={() => setCreateOpen(true)}>
                Buat grup
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((group) => (
              <Card
                key={group.id}
                padding="none"
                interactive
                accent="blue"
                className="flex flex-col overflow-hidden"
              >
                <div className={'h-1 w-full ' + (TONE_BAR[group.tone] || TONE_BAR.blue)} />

                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-bold text-chalk">
                        {group.name}
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-chalk-faint">
                        Aktivitas terakhir {group.lastActivity}
                      </p>
                    </div>

                    <Badge tone={group.role === 'pemilik' ? 'violet' : 'neutral'} size="sm">
                      {group.role === 'pemilik' ? 'Pemilik' : 'Anggota'}
                    </Badge>
                  </div>

                  <p className="text-sm leading-relaxed text-chalk-mute">{group.description}</p>

                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline pt-4 text-xs font-semibold text-chalk-mute">
                    <span className="inline-flex items-center gap-1.5">
                      <GroupsIcon className="h-3.5 w-3.5 text-chalk-faint" />
                      {group.members} anggota
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <LibraryIcon className="h-3.5 w-3.5 text-chalk-faint" />
                      {group.sharedQuizzes} kuis dibagikan
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setSelected(group)}>
                      Lihat anggota
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        window.location.hash = '/library'
                      }}
                    >
                      Kuis grup
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Card padding="md" variant="plain">
          <p className="text-xs text-chalk-mute">
            Daftar grup dan anggota masih berasal dari berkas simulasi. Undangan, izin akses, dan
            penyimpanan anggota sungguhan menunggu backend pada Phase 6.
          </p>
        </Card>
      </div>

      {/* Panel detail grup */}
      {selected ? (
        <div className="fixed inset-0 z-modal flex items-end justify-center sm:items-center">
          <button
            type="button"
            aria-label="Tutup detail grup"
            onClick={() => setSelected(null)}
            className="absolute inset-0 bg-canvas/80 backdrop-blur-sm"
          />
          <Card
            padding="lg"
            role="dialog"
            aria-label={`Detail grup ${selected.name}`}
            className="relative z-10 flex max-h-[80vh] w-full max-w-lg animate-slide-up flex-col rounded-b-none sm:rounded-b-card"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold text-chalk">{selected.name}</h3>
                <p className="mt-1 text-xs font-semibold text-chalk-faint">
                  {selected.members} anggota · {selected.sharedQuizzes} kuis dibagikan
                </p>
              </div>
              <IconButton icon={CloseIcon} label="Tutup" size="sm" onClick={() => setSelected(null)} />
            </div>

            <p className="mb-4 text-sm leading-relaxed text-chalk-mute">{selected.description}</p>

            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-chalk-faint">
              Anggota
            </p>

            <div className="dark-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
              {MOCK_GROUP_MEMBERS.map((member) => (
                <PlayerBadge
                  key={member.id}
                  name={member.name}
                  size="sm"
                  trailing={
                    <span className="shrink-0 text-[11px] font-bold text-chalk-faint">
                      {member.role}
                    </span>
                  }
                />
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {/* Modal buat grup */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat grup baru"
        description="Grup memudahkan berbagi kuis dengan orang yang sama."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button variant="brand" onClick={createGroup}>
              Buat grup
            </Button>
          </>
        }
      >
        <Input
          id="group-name"
          label="Nama grup"
          placeholder="Contoh: Kelas XI RPL 1"
          value={newName}
          onChange={(event) => {
            setNewName(event.target.value)
            if (nameError) setNameError('')
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') createGroup()
          }}
          error={nameError}
          hint="Nama ini akan terlihat oleh semua anggota."
          required
        />
      </Modal>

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
            <SideNav active="groups" onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}
    </AppLayout>
  )
}
