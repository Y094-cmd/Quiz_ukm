import { useRef } from 'react'
import { extend, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

/**
 * OrbitControls tanpa pustaka drei.
 *
 * three.js sudah menyediakan OrbitControls di folder examples, sehingga tidak
 * perlu menambah dependensi hanya untuk memutarkan kamera.
 */
extend({ OrbitControls })

export default function OrbitControlsHelper({
  enablePan = false,
  enableZoom = false,
  minPolarAngle = Math.PI / 3.2,
  maxPolarAngle = Math.PI / 1.7,
  autoRotate = false,
  autoRotateSpeed = 0.6,
}) {
  const controlsRef = useRef(null)
  const { camera, gl } = useThree()

  useFrame(() => {
    controlsRef.current?.update()
  })

  return (
    <orbitControls
      ref={controlsRef}
      args={[camera, gl.domElement]}
      enablePan={enablePan}
      enableZoom={enableZoom}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={minPolarAngle}
      maxPolarAngle={maxPolarAngle}
      autoRotate={autoRotate}
      autoRotateSpeed={autoRotateSpeed}
    />
  )
}
