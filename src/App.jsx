import AppRouter from './app/AppRouter.jsx'

/**
 * Titik masuk aplikasi CodeLabz Quiz.
 *
 * Seluruh logika navigasi berada di src/app/AppRouter.jsx, dengan daftar
 * route terpusat di src/app/routes.js.
 *
 * Route yang tersedia:
 *   #/landing   halaman publik
 *   #/register  wizard registrasi
 *   #/home      dasbor setelah masuk
 *   #/studio    studio pembuat kuis
 *   #/host      lobi host dengan Game PIN
 *   #/game      layar permainan host
 *   #/system    design system (internal, Phase 1)
 */
export default function App() {
  return <AppRouter />
}
