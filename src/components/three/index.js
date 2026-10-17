/**
 * Mekanisme aset 3D CodeLabz Quiz.
 *
 * Cara pakai:
 *   import { Scene3D } from '../components/three'
 *   <Scene3D className="h-[420px] w-full" orbit />
 *
 * ATURAN PENTING
 * --------------
 * Pengimpor three / @react-three/fiber HANYA boleh terjadi di:
 *   - SceneCanvas.jsx dan LogoModel.jsx (dicapai lewat import() dinamis
 *     dari Scene3D.jsx), 
 *   - game/PodiumCeremony3D.jsx (ceremonia podium; halaman memuatnya lewat
 *     React.lazy(() => import(...)), buck-end chunk 3D tetap terpisah).
 *
 * Karena itu LogoModel SENGAJA TIDAK diekspor di sini. Mengekspornya akan
 * membuat bundler menarik three.js secara eager hanya dengan mengimpor
 * Scene3D, sehingga chunk 3D tidak lagi termuat malas.
 *
 * Jangan mengimpor SceneCanvas langsung dari halaman biasa — selalu lewat
 * Scene3D agar deteksi WebGL dan fallback tetap aktif.
 */

export { default as Scene3D } from './Scene3D.jsx'
export { default as useWebGLSupport } from './useWebGLSupport.js'
