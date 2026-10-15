import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'

import logoModelUrl from '../../assets/models/logo.glb'

/**
 * Model logo CodeLabz (logo.glb) untuk tema Cyber-Arcade.
 *
 * Mengapa tidak memakai drei:
 *   Pustaka @react-three/drei menarik banyak dependensi sehingga chunk 3D
 *   membengkak sampai ±910 kB. Karena di sini hanya dibutuhkan pemuatan model
 *   dan animasi mengambang sederhana, keduanya ditulis langsung di atas
 *   three.js + react-three-fiber. Hasilnya chunk jauh lebih kecil.
 *
 * Penyesuaian otomatis:
 *   1. menghitung bounding box model,
 *   2. men-skala agar sisi terpanjang menjadi `targetSize`,
 *   3. menggeser posisi agar pusat model tepat di titik asal.
 *
 * Dengan begitu mengganti logo.glb dengan model lain tidak akan merusak
 * komposisi scene.
 *
 * Mesh bernama "WatermarkTag" disembunyikan karena menempel di tengah logo.
 */
export default function LogoModel({
  targetSize = 2.4,
  spin = true,
  spinSpeed = 0.3,
  float = true,
  floatSpeed = 1.1,
  floatAmount = 0.09,
  mouseFollow = true,
  mouseStrength = 0.28,
  scrollDriven = false,
  scrollAmount = 0.9,
  hideWatermark = true,
  ...props
}) {
  const gltf = useLoader(GLTFLoader, logoModelUrl)
  const groupRef = useRef(null)
  const innerRef = useRef(null)

  /** Salinan scene + faktor skala dan pergeseran hasil normalisasi. */
  const { object, scale, offset } = useMemo(() => {
    const clone = gltf.scene.clone(true)

    clone.traverse((child) => {
      if (!child.isMesh) return
      if (hideWatermark && /watermark/i.test(child.name || '')) child.visible = false
    })

    const box = new THREE.Box3().setFromObject(clone)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)

    const longest = Math.max(size.x, size.y, size.z) || 1
    const factor = targetSize / longest

    return {
      object: clone,
      scale: factor,
      offset: [-center.x * factor, -center.y * factor, -center.z * factor],
    }
  }, [gltf, targetSize, hideWatermark])

  useFrame((state, delta) => {
    const group = groupRef.current
    const inner = innerRef.current
    if (!group || !inner) return

    const time = state.clock.elapsedTime

    /* Rotasi dasar: berputar pelan tanpa henti. */
    if (spin) inner.rotation.y += delta * spinSpeed

    /* Kemiringan mengikuti kursor. */
    if (mouseFollow) {
      const targetY = state.pointer.x * mouseStrength
      const targetX = -state.pointer.y * mouseStrength * 0.6
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, targetY, 0.06)
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetX, 0.06)
    }

    /* Mengambang naik-turun. */
    const floatOffset = float ? Math.sin(time * floatSpeed) * floatAmount : 0

    /* Perpindahan mengikuti posisi gulir halaman. */
    const scrollOffset = scrollDriven
      ? (window.scrollY / Math.max(1, window.innerHeight)) * scrollAmount
      : 0

    group.position.y = THREE.MathUtils.lerp(
      group.position.y,
      floatOffset + scrollOffset,
      0.08
    )
  })

  return (
    <group ref={groupRef} {...props}>
      <group ref={innerRef}>
        <primitive object={object} scale={scale} position={offset} />
      </group>
    </group>
  )
}

/** Mulai unduh model lebih awal agar tidak ada jeda saat scene tampil. */
useLoader.preload(GLTFLoader, logoModelUrl)
