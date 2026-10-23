import { lazy } from 'react'

import LandingPage from '../features/landing/LandingPage.jsx'
import RegisterWizard from '../features/auth/RegisterWizard.jsx'
import LoginPage from '../features/auth/LoginPage.jsx'
import DashboardPage from '../features/dashboard/DashboardPage.jsx'
import LibraryPage from '../features/library/LibraryPage.jsx'
import DiscoverPage from '../features/discover/DiscoverPage.jsx'
import ReportsPage from '../features/reports/ReportsPage.jsx'
import GroupsPage from '../features/groups/GroupsPage.jsx'
import ProfilePage from '../features/profile/ProfilePage.jsx'
import StudioPage from '../features/creator/StudioPage.jsx'
import CharacterStudio from '../components/CharacterStudio.tsx'
import HostView from '../features/host/HostView.jsx'
import PlayerView from '../features/player/PlayerView.jsx'
import JoinPage from '../features/player/JoinPage.jsx'
import WaitingPage from '../features/player/WaitingPage.jsx'
import QuestionResultPage from '../features/game/QuestionResultPage.jsx'
import LeaderboardPage from '../features/game/LeaderboardPage.jsx'
import PodiumPage from '../features/game/PodiumPage.jsx'

/** Halaman internal dimuat malas agar tidak membebani bundel awal. */
const DesignSystemPage = lazy(() => import('../features/system/DesignSystemPage.jsx'))
const NotFoundPage = lazy(() => import('../features/system/NotFoundPage.jsx'))
/* Pratinjau Rive ikut malas — paket @rive-app/react-canvas cukup besar. */
const RivePreviewPage = lazy(() => import('../features/rive/RivePreviewPage.jsx'))

/**
 * Daftar route terpusat CodeLabz Quiz.
 *
 * layout: 'dev'  latar gelap (identitas Cyber-Arcade) — seluruh halaman
 *
 * props  diteruskan langsung ke komponen halaman.
 * hidden true berarti route tetap dapat diakses lewat alamat, tetapi tidak
 *        ditampilkan pada daftar navigasi.
 */
export const ROUTES = [
  /* ------------------------------- Publik ------------------------------- */
  {
    id: 'landing',
    path: 'landing',
    label: 'Beranda',
    group: 'publik',
    layout: 'dev',
    element: LandingPage,
  },
  {
    id: 'login',
    path: 'login',
    label: 'Masuk',
    group: 'publik',
    layout: 'dev',
    element: LoginPage,
  },
  {
    id: 'register',
    path: 'register',
    label: 'Daftar',
    group: 'publik',
    layout: 'dev',
    element: RegisterWizard,
  },

  /* ------------------------------ Aplikasi ------------------------------ */
  {
    id: 'dashboard',
    path: 'dashboard',
    label: 'Dasbor',
    group: 'aplikasi',
    layout: 'dev',
    element: DashboardPage,
  },
  {
    id: 'home',
    path: 'home',
    label: 'Dasbor',
    group: 'aplikasi',
    layout: 'dev',
    element: DashboardPage,
    hidden: true,
  },
  {
    id: 'library',
    path: 'library',
    label: 'Perpustakaan Kuis',
    group: 'aplikasi',
    layout: 'dev',
    element: LibraryPage,
  },
  {
    id: 'discover',
    path: 'discover',
    label: 'Jelajahi Kuis',
    group: 'aplikasi',
    layout: 'dev',
    element: DiscoverPage,
  },
  {
    id: 'studio',
    path: 'studio',
    label: 'Studio Kuis',
    group: 'aplikasi',
    layout: 'dev',
    element: StudioPage,
  },
  {
    id: 'reports',
    path: 'reports',
    label: 'Laporan',
    group: 'aplikasi',
    layout: 'dev',
    element: ReportsPage,
  },
  {
    id: 'groups',
    path: 'groups',
    label: 'Grup',
    group: 'aplikasi',
    layout: 'dev',
    element: GroupsPage,
    protected: true,
  },
  {
    id: 'profile',
    path: 'profile',
    label: 'Profil',
    group: 'aplikasi',
    layout: 'dev',
    element: ProfilePage,
    protected: true,
  },
  {
    id: 'karakter',
    path: 'karakter',
    label: 'Karakter Studio',
    group: 'aplikasi',
    layout: 'dev',
    element: CharacterStudio,
    /* Halaman demo murni (tanpa data pengguna) — sengaja dibuka tanpa login
     * supaya pratinjau dapat diakses langsung dari tautan produksi. */
    publik: true,
  },

  /* ------------------------------ Permainan ------------------------------ */
  {
    id: 'host',
    path: 'host',
    label: 'Layar Host',
    group: 'permainan',
    layout: 'dev',
    element: HostView,
  },
  {
    id: 'game',
    path: 'game',
    label: 'Permainan Host',
    group: 'permainan',
    layout: 'dev',
    element: HostView,
    props: { startStage: 'question' },
    hidden: true,
  },
  {
    id: 'join',
    path: 'join',
    label: 'Masuk Peserta',
    group: 'permainan',
    layout: 'dev',
    element: JoinPage,
    /*
     * PESERTA TIDAK PERLU AKUN. Halaman ini sengaja dibuka untuk umum supaya
     * memasukkan Game PIN tidak pernah meminta login atau mengalihkan ke
     * halaman Masuk. Identitas peserta dibuat otomatis (masuk anonim).
     */
    publik: true,
  },
  {
    id: 'waiting',
    path: 'waiting',
    label: 'Ruang Tunggu Peserta',
    group: 'permainan',
    layout: 'dev',
    element: WaitingPage,
    publik: true,
  },
  {
    id: 'play',
    path: 'play',
    label: 'Layar Peserta',
    group: 'permainan',
    layout: 'dev',
    element: PlayerView,
    publik: true,
  },
  {
    id: 'result',
    path: 'result',
    label: 'Hasil Soal',
    group: 'permainan',
    layout: 'dev',
    element: QuestionResultPage,
  },
  {
    id: 'leaderboard',
    path: 'leaderboard',
    label: 'Peringkat',
    group: 'permainan',
    layout: 'dev',
    element: LeaderboardPage,
  },
  {
    id: 'podium',
    path: 'podium',
    label: 'Podium',
    group: 'permainan',
    layout: 'dev',
    element: PodiumPage,
  },

  /* ------------------------------- Internal ------------------------------- */
  {
    id: 'system',
    path: 'system',
    label: 'Design System',
    group: 'internal',
    layout: 'dev',
    element: DesignSystemPage,
  },
  {
    /* Halaman uji integrasi @rive-app/react-canvas (berkas .riv).
     * Tersembunyi dari navigasi; dibuka langsung lewat #/rive. */
    id: 'rive',
    path: 'rive',
    label: 'Rive Karakter',
    group: 'internal',
    layout: 'dev',
    element: RivePreviewPage,
    hidden: true,
  },
]

export const NOT_FOUND_ROUTE = {
  id: 'not-found',
  path: 'not-found',
  label: 'Tidak ditemukan',
  group: 'internal',
  layout: 'dev',
  element: NotFoundPage,
}

const ROUTE_MAP = ROUTES.reduce((accumulator, route) => {
  accumulator[route.path] = route
  return accumulator
}, {})

/** Ambil definisi route berdasarkan path; kembalikan route 404 bila tidak ada. */
export function getRoute(path) {
  return ROUTE_MAP[path] || NOT_FOUND_ROUTE
}

export default ROUTES
