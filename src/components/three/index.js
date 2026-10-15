/**
 * Mekanisme aset 3D CodeLabz Quiz.
 *
 * Cara pakai:
 *   import { Scene3D } from '../components/three'
 *   <Scene3D className="h-[420px] w-full" orbit />
 *
 * ATURAN PENTING
 * --------------
 * Hanya SceneCanvas.jsx dan LogoModel.jsx yang boleh mengimpor
 * three / @react-three/fiber / @react-three/drei, dan keduanya hanya
 * dicapai lewat import() dinamis dari Scene3D.jsx.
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
