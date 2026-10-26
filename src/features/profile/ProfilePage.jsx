import { useEffect, useState } from 'react'

import AppLayout from '../../layouts/AppLayout.jsx'
import SideNav from '../../components/dashboard/SideNav.jsx'
import TopBar from '../../components/dashboard/TopBar.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import Input from '../../components/ui/Input.jsx'
import Select from '../../components/ui/Select.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import ImagePicker from '../../components/common/ImagePicker.jsx'
import { CloseIcon, CheckIcon } from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import { getMyProfile, updateMyProfile } from '../../data/api/profile.js'
import { initialsOf } from '../../components/game/PlayerBadge.jsx'
import { signOut } from '../../lib/auth.js'
import { RULES, validate } from '../../lib/validators.js'
import toast from '../../components/ui/toast.js'

/**
 * Halaman Profil.
 *
 * Data profil disimpan di tabel `profiles` dan hanya dapat dibaca serta diubah
 * oleh pemiliknya sendiri — dijaga Row Level Security.
 */

const ROLE_OPTIONS = [
  { value: '', label: 'Belum dipilih' },
  { value: 'pengajar', label: 'Pengajar' },
  { value: 'profesional', label: 'Profesional' },
  { value: 'pelajar', label: 'Pelajar' },
  { value: 'keluarga', label: 'Keluarga & teman' },
]

const WORKPLACE_OPTIONS = [
  { value: '', label: 'Belum dipilih' },
  { value: 'school', label: 'Sekolah' },
  { value: 'higher-education', label: 'Perguruan tinggi' },
  { value: 'school-admin', label: 'Administrasi sekolah' },
  { value: 'business', label: 'Perusahaan' },
  { value: 'other', label: 'Lainnya' },
]

export default function ProfilePage() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [form, setForm] = useState({ displayName: '', role: '', workplace: '', avatarUrl: null })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const { loading, data, error, reload } = useAsync(() => getMyProfile(), [])

  // Isi formulir setelah data tiba.
  useEffect(() => {
    if (!data) return
    setForm({
      displayName: data.displayName || '',
      role: data.role || '',
      workplace: data.workplace || '',
      avatarUrl: data.avatarUrl || null,
    })
  }, [data])

  const simpan = async () => {
    const pesan = validate(form.displayName, [
      [RULES.required, 'Nama tidak boleh kosong.'],
      [RULES.minLength, 2, 'Nama minimal 2 karakter.'],
      [RULES.maxLength, 60, 'Nama maksimal 60 karakter.'],
    ])

    if (pesan) {
      setErrors({ displayName: pesan })
      toast.error('Nama belum sesuai', pesan)
      return
    }

    setErrors({})
    setSaving(true)
    try {
      await updateMyProfile(form)
      toast.success('Profil tersimpan', 'Perubahan sudah tersimpan di server.')
      reload()
    } catch (issue) {
      toast.error('Gagal menyimpan profil', issue.message)
    } finally {
      setSaving(false)
    }
  }

  const keluar = async () => {
    try {
      await signOut()
      toast.info('Sudah keluar', 'Sampai jumpa lagi.')
      window.location.hash = '/landing'
    } catch (issue) {
      toast.error('Gagal keluar', issue.message)
    }
  }

  return (
    <AppLayout
      sidebar={<SideNav active="profile" />}
      topbar={
        <TopBar
          title="Profil"
          searchPlaceholder="Cari kuis..."
          onOpenMenu={() => setDrawerOpen(true)}
          userName={form.displayName || 'Pengguna'}
        />
      }
    >
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1.5">
          <h2 className="font-display text-2xl font-bold tracking-tight text-chalk">
            Profil Anda
          </h2>
          <p className="text-sm text-chalk-mute">
            Nama ini tampil pada kuis dan laporan yang Anda buat.
          </p>
        </header>

        {error ? (
          <ErrorState
            title="Gagal memuat profil"
            description={error.message || 'Profil tidak dapat diambil dari server.'}
            onRetry={reload}
          />
        ) : loading ? (
          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            <Skeleton.Block className="h-[420px] w-full" />
            <Skeleton.Block className="h-[220px] w-full" />
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            {/* ---------------------------------- Formulir ---------------------------------- */}
            <Card padding="lg" className="flex flex-col gap-5">
              <ImagePicker
                id="profile-avatar"
                label="Foto profil (opsional)"
                value={form.avatarUrl}
                onChange={(dataUrl) => setForm((current) => ({ ...current, avatarUrl: dataUrl }))}
                height="h-36"
              />
              <p className="-mt-3 text-xs leading-relaxed text-chalk-mute">
                Foto untuk sementara tersimpan di perangkat ini; ikut turun ke semua perangkat
                Anda setelah penyimpanan gambar diaktifkan.
              </p>

              <Input
                id="profile-name"
                label="Nama tampilan"
                placeholder="Nama yang tampil di kuis"
                value={form.displayName}
                maxLength={60}
                onChange={(event) => {
                  setForm((current) => ({ ...current, displayName: event.target.value }))
                  if (errors.displayName) setErrors({})
                }}
                error={errors.displayName}
                hint="Nama ini terlihat oleh peserta dan pengajar lain di Jelajahi."
                required
              />

              <Select
                id="profile-role"
                label="Peran"
                options={ROLE_OPTIONS}
                value={form.role}
                onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}
                hint="Membantu kami menyesuaikan tampilan."
              />

              <Select
                id="profile-workplace"
                label="Tempat pemakaian"
                options={WORKPLACE_OPTIONS}
                value={form.workplace}
                onChange={(event) =>
                  setForm((current) => ({ ...current, workplace: event.target.value }))
                }
              />

              <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-5">
                <Button
                  variant="brand"
                  leadingIcon={CheckIcon}
                  loading={saving}
                  onClick={simpan}
                >
                  Simpan perubahan
                </Button>
                <Button variant="ghost" onClick={reload} disabled={saving}>
                  Batalkan
                </Button>
              </div>
            </Card>

            {/* --------------------------------- Ringkasan --------------------------------- */}
            <aside className="flex flex-col gap-4">
              <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
                {/*
                 * Susunan baru: satu blok identitas — avatar besar di tengah, lalu
                 * nama SEKALI, email, dan lencana jenis akun. Versi lama memakai
                 * PlayerBadge (avatar + nama) LALU menulis nama lagi di bawahnya,
                 * sehingga nama tampil dua kali — terlihat berisik terutama saat
                 * belum ada foto profil.
                 */}
                {form.avatarUrl ? (
                  <img
                    src={form.avatarUrl}
                    alt="Foto profil"
                    className="h-20 w-20 rounded-full border border-hairline object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="grid h-20 w-20 place-items-center rounded-full border border-accent-blue/35 bg-accent-blue/20 text-xl font-extrabold text-accent-blue"
                  >
                    <span className="leading-none">{initialsOf(form.displayName || 'Pengguna')}</span>
                  </span>
                )}

                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="truncate font-display text-base font-bold text-chalk">
                    {form.displayName || 'Tanpa nama'}
                  </p>
                  <p className="truncate text-xs font-semibold text-chalk-faint">
                    {data?.email || '—'}
                  </p>
                </div>

                {data?.isAnonymous ? (
                  <Badge tone="warning" dot>
                    Akun peserta
                  </Badge>
                ) : (
                  <Badge tone="success" dot>
                    Akun pengajar
                  </Badge>
                )}
              </Card>

              <Card padding="lg" className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-chalk">Keluar</h3>
                <p className="text-xs leading-relaxed text-chalk-mute">
                  Anda akan keluar dari perangkat ini saja.
                </p>
                <Button variant="danger" full onClick={keluar}>
                  Keluar dari akun
                </Button>
              </Card>
            </aside>
          </div>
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
            <SideNav active="profile" onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}
    </AppLayout>
  )
}
