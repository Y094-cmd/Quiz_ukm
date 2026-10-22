import { useState } from 'react'

import BrandLogo from '../../components/brand/BrandLogo.jsx'
import { Scene3D } from '../../components/three'
import CharacterLottie from '../../components/game/CharacterLottie.jsx'
import AppLayout from '../../layouts/AppLayout.jsx'
import StageLayout from '../../layouts/StageLayout.jsx'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  IconButton,
  Input,
  Modal,
  ProgressBar,
  Select,
  Skeleton,
  Spinner,
  Switch,
  Tabs,
  Textarea,
  Tooltip,
} from '../../components/ui'
import {
  BellIcon,
  BoltIcon,
  ClockIcon,
  CloseIcon,
  CompassIcon,
  DiceIcon,
  EyeIcon,
  GlobeIcon,
  GridIcon,
  GroupsIcon,
  HandIcon,
  HelpIcon,
  HomeIcon,
  LibraryIcon,
  MedalIcon,
  PaletteIcon,
  PlayIcon,
  PlusIcon,
  RocketIcon,
  SearchIcon,
  ShapesIcon,
  SlidersIcon,
  SparklesIcon,
  StarIcon,
  TargetIcon,
  TrophyIcon,
  WandIcon,
} from '../../components/common/Icons.jsx'
import { cn } from '../../lib/cn.js'

/* ============================================================================
 * Bagian internal halaman
 * ========================================================================== */

const SECTIONS = [
  { id: 'palet', label: 'Palet Warna' },
  { id: 'tipografi', label: 'Tipografi' },
  { id: 'ruang', label: 'Spacing & Radius' },
  { id: 'ikon', label: 'Ikon' },
  { id: 'tombol', label: 'Tombol' },
  { id: 'formulir', label: 'Formulir' },
  { id: 'kartu', label: 'Kartu & Label' },
  { id: 'umpan-balik', label: 'Umpan Balik' },
  { id: 'overlay', label: 'Modal & Tab' },
  { id: 'aset-3d', label: 'Aset 3D' },
  { id: 'animasi', label: 'Aset 2D (Lottie)' },
  { id: 'layout', label: 'Layout' },
]

function Section({ id, title, description, children }) {
  return (
    <section id={id} className="scroll-mt-24">
      <header className="mb-5 flex flex-col gap-1.5 border-b border-hairline pb-4">
        <h2 className="font-display text-xl font-bold tracking-tight text-chalk">{title}</h2>
        {description ? <p className="text-sm leading-relaxed text-chalk-mute">{description}</p> : null}
      </header>
      {children}
    </section>
  )
}

function Swatch({ token, hex, style }) {
  return (
    <div className="overflow-hidden rounded-panel border border-hairline bg-surface">
      <div className="h-16 w-full" style={style || { backgroundColor: hex }} />
      <div className="flex flex-col gap-0.5 px-3 py-2.5">
        <p className="font-mono text-[11px] font-bold text-chalk">{token}</p>
        <p className="font-mono text-[11px] text-chalk-faint">{hex}</p>
      </div>
    </div>
  )
}

function Row({ label, children, className = '' }) {
  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
        {label}
      </p>
      {children}
    </div>
  )
}

/* ============================================================================
 * Halaman Design System
 * ========================================================================== */

/**
 * Halaman internal untuk memverifikasi seluruh fondasi Phase 1:
 * design token, komponen UI, mekanisme aset 3D, dan layout shell.
 *
 * Diakses lewat #/system. Halaman ini tidak ditautkan dari navigasi produk
 * dan boleh dihapus setelah Phase 2 selesai bila tidak lagi dibutuhkan.
 */
export default function DesignSystemPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const [tab, setTab] = useState('pratinjau')
  const [autoNext, setAutoNext] = useState(true)
  const [errorDemo, setErrorDemo] = useState(false)

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-screen">
      {/* ------------------------------- Header ------------------------------- */}
      <header className="sticky top-0 z-backdrop border-b border-hairline bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-gutter lg:px-gutter-lg">
          <BrandLogo height={30} />
          <span className="hidden h-6 w-px bg-hairline-strong sm:block" />
          <div className="hidden flex-col sm:flex">
            <span className="font-display text-sm font-bold leading-tight text-chalk">
              Design System
            </span>
            <span className="text-[11px] font-semibold text-chalk-faint">
              Fondasi Phase 1 — Cyber-Arcade Dark
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Badge tone="cyan" dot>
              Internal
            </Badge>
            <Button
              size="sm"
              variant="secondary"
              leadingIcon={HomeIcon}
              onClick={() => {
                window.location.hash = '/landing'
              }}
            >
              Beranda
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1200px] gap-10 px-gutter py-10 lg:px-gutter-lg">
        {/* ---------------------------- Navigasi samping ---------------------------- */}
        <nav className="sticky top-24 hidden h-fit w-52 shrink-0 flex-col gap-1 lg:flex">
          {SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              className="rounded-panel px-3 py-2 text-left text-sm font-bold text-chalk-mute
                transition-colors hover:bg-white/5 hover:text-chalk"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* -------------------------------- Konten -------------------------------- */}
        <main className="flex min-w-0 flex-1 flex-col gap-14">
          {/* ============================ Palet Warna ============================ */}
          <Section
            id="palet"
            title="Palet Warna"
            description="Token warna Cyber-Arcade Dark. Nama token adalah kelas Tailwind yang dipakai langsung di komponen."
          >
            <div className="flex flex-col gap-6">
              <Row label="Permukaan">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  <Swatch token="bg-canvas" hex="#0B0F19" />
                  <Swatch token="bg-elevated" hex="#111827" />
                  <Swatch token="bg-surface" hex="#161E2E" />
                  <Swatch token="bg-surface-soft" hex="#1C2537" />
                  <Swatch token="bg-hairline" hex="rgba(148,163,184,.14)" />
                </div>
              </Row>

              <Row label="Aksen">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Swatch token="accent-blue" hex="#3B82F6" />
                  <Swatch token="accent-violet" hex="#8B5CF6" />
                  <Swatch token="accent-cyan" hex="#22D3EE" />
                  <Swatch token="accent-coral" hex="#FB7185" />
                </div>
              </Row>

              <Row label="Status">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Swatch token="success" hex="#34D399" />
                  <Swatch token="warning" hex="#FBBF24" />
                  <Swatch token="danger" hex="#F87171" />
                  <Swatch token="info" hex="#60A5FA" />
                </div>
              </Row>

              <Row label="Teks">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Swatch token="text-chalk" hex="#F8FAFC" />
                  <Swatch token="text-chalk-soft" hex="#CBD5E1" />
                  <Swatch token="text-chalk-mute" hex="#94A3B8" />
                  <Swatch token="text-chalk-faint" hex="#64748B" />
                </div>
              </Row>
            </div>
          </Section>

          {/* ============================= Tipografi ============================= */}
          <Section
            id="tipografi"
            title="Tipografi"
            description="Tiga keluarga huruf: Nunito untuk isi, Space Grotesk untuk judul, JetBrains Mono untuk PIN dan angka."
          >
            <div className="flex flex-col gap-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card padding="md">
                  <p className="text-xs font-bold text-chalk-faint">font-sans · Nunito</p>
                  <p className="mt-2 text-lg font-semibold text-chalk">Teks isi dan tombol</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-bold text-chalk-faint">font-display · Space Grotesk</p>
                  <p className="mt-2 font-display text-lg font-bold text-chalk">Judul dan angka besar</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-bold text-chalk-faint">font-mono · JetBrains Mono</p>
                  <p className="text-pin mt-2 text-lg text-accent-cyan">463223</p>
                </Card>
              </div>

              <Row label="Skala judul">
                <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-5">
                  <p className="font-display text-4xl font-bold tracking-tight text-chalk">
                    Judul Halaman
                  </p>
                  <p className="font-display text-2xl font-bold tracking-tight text-chalk">
                    Judul Bagian
                  </p>
                  <p className="font-display text-lg font-bold text-chalk">Judul Kartu</p>
                  <p className="text-base font-semibold text-chalk-soft">Teks isi utama</p>
                  <p className="text-sm text-chalk-mute">Teks pendukung dan keterangan</p>
                  <p className="text-xs font-semibold text-chalk-faint">Label kecil dan metadata</p>
                  <p className="text-brand-gradient font-display text-3xl font-bold">
                    Teks bergradien merek
                  </p>
                </div>
              </Row>
            </div>
          </Section>

          {/* ========================= Spacing & Radius ========================= */}
          <Section
            id="ruang"
            title="Spacing, Radius & Bayangan"
            description="Skala jarak 4px dari Tailwind, ditambah token semantik gutter dan section."
          >
            <div className="flex flex-col gap-6">
              <Row label="Token jarak">
                <div className="flex flex-col gap-2.5 rounded-card border border-hairline bg-surface p-5">
                  {[
                    ['gutter', '1.5rem', '1.5rem'],
                    ['gutter-lg', '2.5rem', '2.5rem'],
                    ['section', '5rem', '5rem'],
                  ].map(([name, value, width]) => (
                    <div key={name} className="flex items-center gap-3">
                      <span className="w-24 shrink-0 font-mono text-[11px] font-bold text-chalk-mute">
                        {name}
                      </span>
                      <span className="h-3 rounded-pill bg-accent-blue/60" style={{ width }} />
                      <span className="font-mono text-[11px] text-chalk-faint">{value}</span>
                    </div>
                  ))}
                </div>
              </Row>

              <Row label="Radius">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['rounded-panel', 'rounded-panel'],
                    ['rounded-card', 'rounded-card'],
                    ['rounded-4xl', 'rounded-4xl'],
                    ['rounded-pill', 'rounded-pill'],
                  ].map(([name, cls]) => (
                    <div key={name} className="flex flex-col gap-2">
                      <div className={cn('h-16 border border-hairline-strong bg-surface-soft', cls)} />
                      <span className="font-mono text-[11px] font-bold text-chalk-faint">{name}</span>
                    </div>
                  ))}
                </div>
              </Row>

              <Row label="Bayangan & glow">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {[
                    ['shadow-panel', 'shadow-panel'],
                    ['shadow-lift', 'shadow-lift'],
                    ['glow-blue', 'shadow-glow-blue'],
                    ['glow-violet', 'shadow-glow-violet'],
                    ['glow-cyan', 'shadow-glow-cyan'],
                  ].map(([name, cls]) => (
                    <div key={name} className="flex flex-col items-center gap-3 py-3">
                      <div className={cn('h-14 w-full rounded-panel bg-surface', cls)} />
                      <span className="font-mono text-[11px] font-bold text-chalk-faint">{name}</span>
                    </div>
                  ))}
                </div>
              </Row>
            </div>
          </Section>

          {/* ================================ Ikon ================================ */}
          <Section
            id="ikon"
            title="Ikon"
            description="Ikon SVG custom dari src/components/common/Icons.jsx. Tidak ada emoji yang dipakai sebagai ikon antarmuka."
          >
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-9">
              {[
                ['Home', HomeIcon],
                ['Compass', CompassIcon],
                ['Dice', DiceIcon],
                ['Wand', WandIcon],
                ['Play', PlayIcon],
                ['Search', SearchIcon],
                ['Globe', GlobeIcon],
                ['Bell', BellIcon],
                ['Star', StarIcon],
                ['Clock', ClockIcon],
                ['Medal', MedalIcon],
                ['Shapes', ShapesIcon],
                ['Palette', PaletteIcon],
                ['Eye', EyeIcon],
                ['Library', LibraryIcon],
                ['Groups', GroupsIcon],
                ['Sparkles', SparklesIcon],
                ['Rocket', RocketIcon],
                ['Plus', PlusIcon],
                ['Bolt', BoltIcon],
                ['Target', TargetIcon],
                ['Trophy', TrophyIcon],
                ['Grid', GridIcon],
                ['Hand', HandIcon],
                ['Sliders', SlidersIcon],
                ['Help', HelpIcon],
                ['Close', CloseIcon],
              ].map(([name, Icon]) => (
                <div
                  key={name}
                  className="flex flex-col items-center gap-2 rounded-panel border border-hairline bg-surface px-2 py-3"
                >
                  <Icon className="h-5 w-5 text-chalk-soft" />
                  <span className="truncate text-[10px] font-bold text-chalk-faint">{name}</span>
                </div>
              ))}
            </div>
          </Section>

          {/* =============================== Tombol =============================== */}
          <Section id="tombol" title="Tombol" description="Tujuh varian, tiga ukuran, plus status memuat.">
            <div className="flex flex-col gap-6">
              <Row label="Varian">
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="brand">Brand</Button>
                  <Button variant="primary">Primary</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="danger">Danger</Button>
                  <Button variant="success">Success</Button>
                </div>
              </Row>

              <Row label="Ukuran">
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="sm" variant="primary">
                    Kecil
                  </Button>
                  <Button size="md" variant="primary">
                    Sedang
                  </Button>
                  <Button size="lg" variant="primary">
                    Besar
                  </Button>
                </div>
              </Row>

              <Row label="Status & ikon">
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="primary" leadingIcon={PlayIcon}>
                    Mulai kuis
                  </Button>
                  <Button variant="secondary" trailingIcon={RocketIcon}>
                    Lanjutkan
                  </Button>
                  <Button variant="primary" loading>
                    Memuat
                  </Button>
                  <Button variant="primary" disabled>
                    Nonaktif
                  </Button>
                  <IconButton icon={BellIcon} label="Notifikasi" variant="solid" />
                  <IconButton icon={PlusIcon} label="Tambah" variant="solid" />
                  <Tooltip label="Tombol dengan keterangan">
                    <IconButton icon={HelpIcon} label="Bantuan" variant="solid" />
                  </Tooltip>
                </div>
              </Row>
            </div>
          </Section>

          {/* ============================== Formulir ============================== */}
          <Section
            id="formulir"
            title="Formulir"
            description="Kontrol input dengan label, petunjuk, dan pesan galat yang konsisten."
          >
            <div className="grid gap-5 lg:grid-cols-2">
              <Card padding="lg" className="flex flex-col gap-5">
                <Input
                  id="ds-nama"
                  label="Nama kuis"
                  placeholder="Contoh: Dasar Pemrograman"
                  hint="Nama ini akan tampil di lobi peserta."
                  required
                />
                <Input
                  id="ds-pin"
                  label="Game PIN"
                  placeholder="000000"
                  leadingIcon={SearchIcon}
                  className="text-pin"
                  error="PIN harus terdiri dari 6 angka."
                />
                <Select
                  id="ds-durasi"
                  label="Durasi per soal"
                  defaultValue="20"
                  options={[
                    { value: '10', label: '10 detik' },
                    { value: '20', label: '20 detik' },
                    { value: '30', label: '30 detik' },
                    { value: '60', label: '60 detik' },
                  ]}
                />
              </Card>

              <Card padding="lg" className="flex flex-col gap-5">
                <Textarea
                  id="ds-deskripsi"
                  label="Deskripsi"
                  placeholder="Jelaskan singkat isi kuis ini."
                  hint="Maksimal 240 karakter."
                />
                <Field id="ds-opsi" label="Pengaturan permainan">
                  <div className="flex flex-col gap-4 rounded-panel border border-hairline bg-surface-soft p-4">
                    <Switch
                      id="ds-acak"
                      checked={autoNext}
                      onChange={setAutoNext}
                      label="Acak urutan soal"
                      description="Urutan soal berbeda untuk setiap peserta."
                    />
                    <Switch
                      id="ds-papan"
                      checked
                      onChange={() => {}}
                      label="Tampilkan papan skor"
                      description="Perlihatkan peringkat setelah setiap soal."
                    />
                    <Switch
                      id="ds-nonaktif"
                      checked={false}
                      onChange={() => {}}
                      disabled
                      label="Mode terkunci"
                      description="Belum tersedia pada versi ini."
                    />
                  </div>
                </Field>
              </Card>
            </div>
          </Section>

          {/* ============================ Kartu & Label ============================ */}
          <Section
            id="kartu"
            title="Kartu & Label"
            description="Permukaan solid, glassmorphism, dan label status berwarna."
          >
            <div className="flex flex-col gap-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card padding="lg" accent="blue" interactive>
                  <Badge tone="blue" dot>
                    Solid
                  </Badge>
                  <h3 className="mt-3 font-display text-base font-bold text-chalk">Kartu padat</h3>
                  <p className="mt-1.5 text-sm text-chalk-mute">
                    Permukaan standar untuk daftar dan panel informasi.
                  </p>
                </Card>

                <Card padding="lg" variant="glass" accent="violet">
                  <Badge tone="violet" dot>
                    Glass
                  </Badge>
                  <h3 className="mt-3 font-display text-base font-bold text-chalk">Kartu kaca</h3>
                  <p className="mt-1.5 text-sm text-chalk-mute">
                    Dipakai selektif di atas latar ramai atau panggung.
                  </p>
                </Card>

                <Card padding="lg" variant="plain">
                  <Badge tone="neutral" dot>
                    Plain
                  </Badge>
                  <h3 className="mt-3 font-display text-base font-bold text-chalk">Kartu garis</h3>
                  <p className="mt-1.5 text-sm text-chalk-mute">
                    Tanpa latar, hanya garis tepi halus.
                  </p>
                </Card>
              </div>

              <Row label="Label status">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge tone="neutral">Draf</Badge>
                  <Badge tone="blue">Aktif</Badge>
                  <Badge tone="violet">Terjadwal</Badge>
                  <Badge tone="cyan" dot>
                    Langsung
                  </Badge>
                  <Badge tone="success" dot>
                    Selesai
                  </Badge>
                  <Badge tone="warning">Menunggu</Badge>
                  <Badge tone="danger">Gagal</Badge>
                  <Badge tone="coral" icon={TrophyIcon}>
                    12 peserta
                  </Badge>
                </div>
              </Row>
            </div>
          </Section>

          {/* ============================ Umpan Balik ============================ */}
          <Section
            id="umpan-balik"
            title="Umpan Balik"
            description="Status memuat, kosong, dan galat yang harus konsisten di seluruh aplikasi."
          >
            <div className="flex flex-col gap-6">
              <div className="grid gap-4 lg:grid-cols-2">
                <Card padding="lg" className="flex flex-col gap-5">
                  <Row label="Spinner">
                    <div className="flex items-center gap-6">
                      <Spinner size="sm" />
                      <Spinner size="md" />
                      <Spinner size="lg" />
                    </div>
                  </Row>

                  <Row label="Bilah kemajuan">
                    <div className="flex flex-col gap-3">
                      <ProgressBar value={72} label="Kelengkapan kuis" showValue tone="blue" />
                      <ProgressBar value={40} tone="cyan" />
                      <ProgressBar value={18} tone="coral" />
                    </div>
                  </Row>
                </Card>

                <Card padding="lg" className="flex flex-col gap-4">
                  <Row label="Kerangka pemuatan">
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-3">
                        <Skeleton.Circle size="h-11 w-11" />
                        <div className="flex-1">
                          <Skeleton.Text lines={2} />
                        </div>
                      </div>
                      <Skeleton.Block className="h-24 w-full" />
                    </div>
                  </Row>
                </Card>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <EmptyState
                  icon={LibraryIcon}
                  title="Belum ada kuis"
                  description="Kuis yang Anda buat akan muncul di sini. Mulai dengan membuat kuis pertama."
                  action={
                    <Button variant="brand" leadingIcon={PlusIcon}>
                      Buat kuis
                    </Button>
                  }
                />

                <ErrorState
                  title="Gagal memuat kuis"
                  description={
                    errorDemo
                      ? 'Percobaan ulang gagal. Periksa koneksi Anda lalu coba lagi.'
                      : 'Data kuis tidak dapat diambil dari server.'
                  }
                  onRetry={() => setErrorDemo((value) => !value)}
                />
              </div>
            </div>
          </Section>

          {/* ============================= Modal & Tab ============================= */}
          <Section
            id="overlay"
            title="Modal & Tab"
            description="Dialog terkunci fokus dan navigasi tab terkendali."
          >
            <div className="flex flex-col gap-6">
              <Row label="Modal">
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="brand" onClick={() => setModalOpen(true)}>
                    Buka modal
                  </Button>
                  <span className="text-sm text-chalk-mute">
                    Tekan Escape atau klik latar untuk menutup.
                  </span>
                </div>
              </Row>

              <Row label="Tab">
                <div className="flex flex-col gap-4">
                  <Tabs
                    value={tab}
                    onChange={setTab}
                    items={[
                      { id: 'pratinjau', label: 'Pratinjau', icon: EyeIcon },
                      { id: 'peserta', label: 'Peserta', icon: GroupsIcon, badge: 12 },
                      { id: 'laporan', label: 'Laporan', icon: GridIcon },
                    ]}
                  />
                  <Card padding="lg">
                    <p className="text-sm text-chalk-mute">
                      Konten tab aktif:{' '}
                      <span className="font-bold text-chalk">{tab}</span>
                    </p>
                  </Card>
                </div>
              </Row>
            </div>
          </Section>

          {/* =============================== Aset 3D =============================== */}
          <Section
            id="aset-3d"
            title="Aset 3D"
            description="Mekanisme scene 3D: pemuatan malas, deteksi WebGL, dan fallback logo PNG. Model di bawah adalah logo.glb asli."
          >
            <div className="flex flex-col gap-5">
              <div className="cyber-grid relative overflow-hidden rounded-card border border-hairline bg-elevated">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-glow-blue" />
                <Scene3D
                  className="relative h-[380px] w-full sm:h-[440px]"
                  orbit
                  spin
                  float
                  targetSize={2.6}
                  loadingLabel="Memuat logo 3D"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ['Berkas', 'src/assets/models/logo.glb'],
                  ['Format', 'glTF 2.0 binary'],
                  ['Geometri', '28.874 vertex · 44.736 segitiga'],
                  ['Animasi', 'Tidak ada (diputar via kode)'],
                ].map(([label, value]) => (
                  <Card key={label} padding="sm">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                      {label}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-chalk-soft">{value}</p>
                  </Card>
                ))}
              </div>

              <Card padding="md" variant="plain">
                <p className="text-sm leading-relaxed text-chalk-mute">
                  Jika perangkat tidak mendukung WebGL, atau scene gagal dimuat, komponen
                  otomatis menampilkan logo PNG sebagai pengganti tanpa mematahkan halaman.
                  Integrasi penuh ke hero landing page dikerjakan pada Phase 3.
                </p>
              </Card>
            </div>
          </Section>

          {/* =========================== Aset 2D (Lottie) =========================== */}
          <Section
            id="animasi"
            title="Aset 2D (Lottie)"
            description="Animasi karakter memakai lottie-react. Berkas .json di src/assets/lottie/ dibuat oleh scripts/generate-lottie-animasi.mjs; komponennya src/components/game/CharacterLottie.jsx dan bisa dikendalikan lewat prop aksi."
          >
            <div className="flex flex-col gap-5">
              <div className="cyber-grid relative overflow-hidden rounded-card border border-hairline bg-elevated">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-glow-violet" />
                <CharacterLottie className="relative py-8" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ['Komponen', 'src/components/game/CharacterLottie.jsx'],
                  ['Aset', 'src/assets/lottie/character-*.json'],
                  ['Pustaka', 'lottie-react + lottie-web'],
                  ['Kendali', 'prop aksi: diam | lompat | senang'],
                ].map(([label, value]) => (
                  <Card key={label} padding="sm">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                      {label}
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-chalk-soft">{value}</p>
                  </Card>
                ))}
              </div>
            </div>
          </Section>

          {/* =============================== Layout =============================== */}
          <Section
            id="layout"
            title="Layout"
            description="Kerangka halaman yang siap dipakai Phase 2: publik, aplikasi, dan panggung permainan."
          >
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="flex flex-col gap-3">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                  AppLayout
                </p>
                <div className="h-72 overflow-hidden rounded-card border border-hairline">
                  <AppLayout
                    contentClassName="py-4"
                    sidebar={
                      <div className="flex flex-col gap-2 p-4">
                        <BrandLogo height={24} />
                        <div className="mt-3 flex flex-col gap-1.5">
                          {['Dasbor', 'Kuis Saya', 'Laporan'].map((item, index) => (
                            <span
                              key={item}
                              className={cn(
                                'rounded-panel px-3 py-2 text-xs font-bold',
                                index === 0
                                  ? 'bg-accent-blue/15 text-accent-blue'
                                  : 'text-chalk-mute'
                              )}
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    }
                    topbar={
                      <div className="flex h-14 items-center gap-3 px-4">
                        <span className="font-display text-sm font-bold text-chalk">Dasbor</span>
                        <span className="ml-auto">
                          <IconButton icon={BellIcon} label="Notifikasi" size="sm" />
                        </span>
                      </div>
                    }
                  >
                    <div className="flex flex-col gap-3">
                      <Skeleton.Block className="h-20 w-full" />
                      <Skeleton.Block className="h-20 w-full" />
                    </div>
                  </AppLayout>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                  StageLayout
                </p>
                <div className="h-72 overflow-hidden rounded-card border border-hairline">
                  <StageLayout
                    topbar={
                      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-elevated px-4">
                        <span className="text-pin text-sm text-accent-cyan">463223</span>
                        <span className="ml-auto">
                          <Badge tone="cyan" dot>
                            12 peserta
                          </Badge>
                        </span>
                      </div>
                    }
                    controls={
                      <div className="flex h-12 shrink-0 items-center gap-2 border-t border-hairline bg-elevated px-4">
                        <Badge tone="neutral">Soal 1 / 8</Badge>
                      </div>
                    }
                  >
                    <div className="cyber-grid flex h-full flex-col items-center justify-center gap-3 bg-canvas px-6">
                      <Scene3D className="h-32 w-full" targetSize={1.6} spin />
                      <p className="text-center font-display text-sm font-bold text-chalk">
                        Area panggung host
                      </p>
                    </div>
                  </StageLayout>
                </div>
              </div>
            </div>
          </Section>

          <footer className="border-t border-hairline pt-6 text-xs font-semibold text-chalk-faint">
            Halaman internal Phase 1. Verifikasi design token, UI kit, mekanisme aset 3D, dan layout
            shell. Tidak ditautkan dari navigasi produk.
          </footer>
        </main>
      </div>

      {/* ------------------------------ Modal demo ------------------------------ */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Konfirmasi keluar"
        description="Perubahan yang belum disimpan akan hilang."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button variant="danger" onClick={() => setModalOpen(false)}>
              Keluar
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-chalk-mute">
          Modal ini memakai komponen yang sama dengan yang akan dipakai pada halaman Creator Studio
          dan Host View di Phase 2. Tekan Escape atau klik area gelap untuk menutup.
        </p>
      </Modal>
    </div>
  )
}
