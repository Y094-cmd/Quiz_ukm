import { Canvas } from '@react-three/fiber'

import { cn } from '../../lib/cn.js'
import LogoModel from './LogoModel.jsx'
import OrbitControlsHelper from './OrbitControlsHelper.jsx'

/**
 * Kanvas 3D CodeLabz.
 *
 * Berkas ini adalah SATU-SATUNYA tempat yang mengimpor react-three-fiber dan
 * three.js. Karena Scene3D memuatnya secara lazy, seluruh pustaka 3D berada di
 * chunk terpisah dan hanya diunduh saat halaman benar-benar menampilkan
 * elemen 3D.
 *
 * Pencahayaan memakai directional light berwarna aksen agar sesuai tema
 * Cyber-Arcade, tanpa bergantung pada berkas HDR dari jaringan.
 *
 * Pengaturan performa:
 *   - dpr dibatasi 1..1.75 agar perangkat beresolusi tinggi tidak merender
 *     empat kali lipat piksel tanpa manfaat visual yang sepadan,
 *   - antialias hanya saat perangkat mendukung,
 *   - frameloop "always" diperlukan karena ada animasi berkelanjutan.
 */
export default function SceneCanvas({
  targetSize = 2.4,
  spin = true,
  spinSpeed = 0.3,
  float = true,
  mouseFollow = true,
  mouseStrength = 0.28,
  scrollDriven = false,
  orbit = false,
  autoRotate = false,
  cameraDistance = 6.4,
  className = '',
}) {
  return (
    <div
      role="img"
      aria-label="Logo CodeLabz 3D. Geser logo untuk memutar; logo kembali sendiri saat dilepas."
      title="Geser untuk memutar logo"
      className={cn(
        'relative h-full w-full cursor-grab touch-none select-none active:cursor-grabbing',
        className
      )}
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, cameraDistance], fov: 38 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        }}
        onCreated={({ gl }) => {
          /*
           * touch-action harus menempel pada elemen <canvas> itu sendiri.
           * Safari iOS tidak selalu mewarisi nilai dari pembungkus saat
           * memutuskan apakah sentuhan boleh menggulir halaman; akibatnya
           * gestur pada logo dibatalkan sebelum sempat memutar model.
           */
          gl.domElement.style.touchAction = 'none'
          gl.domElement.style.webkitUserSelect = 'none'
          gl.domElement.style.webkitTouchCallout = 'none'
        }}
      >
        {/* Cahaya dasar */}
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 6, 6]} intensity={2.2} />
        <directionalLight position={[-5, -2, 4]} intensity={1.5} color="#22D3EE" />
        <directionalLight position={[3, -4, -5]} intensity={1.3} color="#8B5CF6" />

        <LogoModel
          targetSize={targetSize}
          spin={spin}
          spinSpeed={spinSpeed}
          float={float}
          mouseFollow={mouseFollow}
          mouseStrength={mouseStrength}
          scrollDriven={scrollDriven}
        />

        {orbit ? <OrbitControlsHelper autoRotate={autoRotate} /> : null}
      </Canvas>
    </div>
  )
}
