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
  const dragRef = useRef(null)

  /* Rotasi sementara dari geseran pengguna; kembali ke nol saat dilepas. */
  const dragAktif = useRef(false)
  const dragRotasi = useRef({ x: 0, y: 0 })
  const pointerTerakhir = useRef({ x: 0, y: 0 })

  const koordinat = (event) => ({
    x: event.clientX ?? event.nativeEvent?.clientX ?? 0,
    y: event.clientY ?? event.nativeEvent?.clientY ?? 0,
  })

  const mulaiGeser = (event) => {
    event.stopPropagation()
    dragAktif.current = true
    pointerTerakhir.current = koordinat(event)

    /* Jangan gagalkan geseran bila pointer sudah lepas atau event sintetis. */
    try {
      event.currentTarget?.setPointerCapture?.(event.pointerId)
    } catch {
      /* pointer capture tidak wajib untuk melanjutkan rotasi */
    }

    if (event.nativeEvent?.target?.style) event.nativeEvent.target.style.cursor = 'grabbing'
  }

  const geser = (event) => {
    if (!dragAktif.current || !dragRef.current) return

    const sekarang = koordinat(event)
    const dx = sekarang.x - pointerTerakhir.current.x
    const dy = sekarang.y - pointerTerakhir.current.y
    pointerTerakhir.current = sekarang

    dragRotasi.current.y += dx * 0.008
    dragRotasi.current.x = THREE.MathUtils.clamp(
      dragRotasi.current.x + dy * 0.006,
      -1.1,
      1.1
    )

    dragRef.current.rotation.y = dragRotasi.current.y
    dragRef.current.rotation.x = dragRotasi.current.x
  }

  const selesaiGeser = (event) => {
    if (!dragAktif.current) return
    dragAktif.current = false

    try {
      event.currentTarget?.releasePointerCapture?.(event.pointerId)
    } catch {
      /* pointer capture mungkin sudah dilepas otomatis oleh peramban */
    }

    if (event.nativeEvent?.target?.style) event.nativeEvent.target.style.cursor = ''
  }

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

    /* Rotasi dasar: berputar pelan tanpa henti, berhenti sejenak saat digeser. */
    if (spin && !dragAktif.current) inner.rotation.y += delta * spinSpeed

    /*
     * Geseran hanya memutar lapisan sementara. Setelah dilepas, lapisan itu
     * ditarik kembali ke nol dengan redaman, sehingga logo kembali ke posisi
     * semula tanpa memotong putaran dasarnya.
     */
    const drag = dragRef.current
    if (drag && !dragAktif.current && (dragRotasi.current.x !== 0 || dragRotasi.current.y !== 0)) {
      const redaman = 1 - Math.exp(-delta * 10)
      const nx = THREE.MathUtils.lerp(dragRotasi.current.x, 0, redaman)
      const ny = THREE.MathUtils.lerp(dragRotasi.current.y, 0, redaman)

      dragRotasi.current.x = Math.abs(nx) < 0.0005 ? 0 : nx
      dragRotasi.current.y = Math.abs(ny) < 0.0005 ? 0 : ny
      drag.rotation.x = dragRotasi.current.x
      drag.rotation.y = dragRotasi.current.y
    }

    /* Kemiringan mengikuti kursor — tidak aktif selama pengguna menggeser. */
    if (mouseFollow && !dragAktif.current) {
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
    <group
      ref={groupRef}
      {...props}
      onPointerDown={mulaiGeser}
      onPointerMove={geser}
      onPointerUp={selesaiGeser}
      onPointerCancel={selesaiGeser}
    >
      {/* Menangkap geseran di seluruh area kanvas, termasuk bagian kosong. */}
      <mesh position={[0, 0, -2]}>
        <planeGeometry args={[24, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <group ref={dragRef}>
        <group ref={innerRef}>
          <primitive object={object} scale={scale} position={offset} />
        </group>
      </group>
    </group>
  )
}

/** Mulai unduh model lebih awal agar tidak ada jeda saat scene tampil. */
useLoader.preload(GLTFLoader, logoModelUrl)
