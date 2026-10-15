import { Component, Suspense, lazy, useState } from 'react'

import { cn } from '../../lib/cn.js'
import Spinner from '../ui/Spinner.jsx'
import BrandLogo from '../brand/BrandLogo.jsx'
import useWebGLSupport from './useWebGLSupport.js'

/**
 * Pemuatan malas kanvas 3D.
 * Memisahkan three.js + react-three-fiber dari bundel utama.
 */
const SceneCanvas = lazy(() => import('./SceneCanvas.jsx'))

/** Menangkap galat saat inisialisasi WebGL atau pemuatan model. */
class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    // Sengaja dicatat agar kegagalan WebGL tidak hilang tanpa jejak.
    console.error('[Scene3D] gagal menampilkan scene 3D:', error)
    this.props.onError?.(error)
  }

  render() {
    if (this.state.failed) return this.props.fallback
    return this.props.children
  }
}

/** Tampilan cadangan: logo PNG yang sama, dipakai bila WebGL tidak tersedia. */
function SceneFallback({ reason = 'unsupported', fallback }) {
  if (fallback) return fallback

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <BrandLogo variant="mark" height={92} className="opacity-90 animate-float" />
      <p className="text-xs font-semibold text-chalk-faint">
        {reason === 'error'
          ? 'Tampilan 3D gagal dimuat. Menampilkan logo.'
          : 'Perangkat ini tidak mendukung tampilan 3D.'}
      </p>
    </div>
  )
}

function SceneLoading({ label }) {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <Spinner size="lg" label={label} />
    </div>
  )
}

/**
 * Pembungkus scene 3D yang aman dipakai di halaman mana pun.
 *
 * Tanggung jawab:
 *   - mendeteksi dukungan WebGL dan menampilkan fallback bila tidak ada,
 *   - memuat kanvas 3D secara lazy,
 *   - menangkap galat runtime agar halaman tidak ikut rusak.
 *
 * Contoh:
 *   <Scene3D className="h-[420px] w-full" orbit />
 */
export default function Scene3D({
  className = '',
  fallback = null,
  loadingLabel = 'Menyiapkan tampilan 3D',
  ...canvasProps
}) {
  const webglSupported = useWebGLSupport()
  const [failed, setFailed] = useState(false)

  const showFallback = failed || !webglSupported

  return (
    <div className={cn('relative overflow-hidden', className)}>
      {showFallback ? (
        <SceneFallback reason={failed ? 'error' : 'unsupported'} fallback={fallback} />
      ) : (
        <SceneErrorBoundary
          onError={() => setFailed(true)}
          fallback={<SceneFallback reason="error" fallback={fallback} />}
        >
          <Suspense fallback={<SceneLoading label={loadingLabel} />}>
            <SceneCanvas {...canvasProps} />
          </Suspense>
        </SceneErrorBoundary>
      )}
    </div>
  )
}
