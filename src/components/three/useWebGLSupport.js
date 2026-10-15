import { useState } from 'react'

/**
 * Deteksi dukungan WebGL di perangkat pengguna.
 *
 * Hasilnya di-cache supaya canvas percobaan hanya dibuat sekali per sesi.
 * Kembalian:
 *   true  perangkat mendukung WebGL
 *   false tidak mendukung -> tampilkan fallback gambar
 */
let cachedResult = null

function detect() {
  if (cachedResult !== null) return cachedResult

  try {
    const canvas = document.createElement('canvas')
    const context =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')

    cachedResult = Boolean(context)

    // Lepaskan konteks percobaan agar tidak memakan slot GPU.
    if (context && typeof context.getExtension === 'function') {
      const loseContext = context.getExtension('WEBGL_lose_context')
      if (loseContext) loseContext.loseContext()
    }
  } catch {
    cachedResult = false
  }

  return cachedResult
}

export default function useWebGLSupport() {
  const [supported] = useState(detect)
  return supported
}

export { detect as detectWebGLSupport }
