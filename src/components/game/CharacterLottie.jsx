import { useState } from 'react'
import { Lottie } from 'lottie-react'

import Button from '../ui/Button.jsx'
import { cn } from '../../lib/cn.js'

import idleAnimation from '../../assets/lottie/character-idle.json'
import jumpAnimation from '../../assets/lottie/character-jump.json'
import happyAnimation from '../../assets/lottie/character-happy.json'

/**
 * ============================================================================
 * Karakter animasi 2D — pemutar Lottie (lottie-react)
 * ============================================================================
 * Tiga aksi siap pakai; aset .json ada di src/assets/lottie/ dan dibuat oleh
 * scripts/generate-lottie-animasi.mjs (bisa dijalankan ulang untuk mengubahnya):
 *   'diam'    napas pelan + kedipan mata
 *   'lompat'  jongkok, melenting, mendarat memantul
 *   'senang'  goyang kiri-kanan dengan taburan kilau
 *
 * Dua cara pemakaian:
 *   1. Terkendali dari luar — mis. putusan GLM atau event permainan:
 *        <CharacterLottie aksi="senang" showControls={false} />
 *      Ganti nilai `aksi` untuk mengganti animasi tanpa memuat ulang player.
 *   2. Mandiri — tanpa prop `aksi`, tombol pilihan aksi ditampilkan sehingga
 *      cocok untuk pratinjau atau uji coba (lihat halaman #/system).
 *
 * Sosoknya sejajar dengan CharacterAvatar.jsx (aksen biru, wajah sederhana),
 * jadi aman dipasangkan di layar tunggu, umpan balik soal, atau podium.
 * ============================================================================
 */

const ANIMASI = {
  diam: idleAnimation,
  lompat: jumpAnimation,
  senang: happyAnimation,
}

/** Daftar tombol demo: id mengikuti kunci ANIMASI. */
const DAFTAR_AKSI = [
  { id: 'lompat', label: 'Lompat', variant: 'primary' },
  { id: 'senang', label: 'Senang', variant: 'success' },
  { id: 'diam', label: 'Diam', variant: 'secondary' },
]

export default function CharacterLottie({
  aksi,
  showControls = true,
  loop = true,
  autoplay = true,
  className = '',
}) {
  const [aksiDemo, setAksiDemo] = useState('diam')
  const aksiAktif = ANIMASI[aksi] ? aksi : aksiDemo

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div className="h-52 w-52">
        <Lottie animationData={ANIMASI[aksiAktif]} loop={loop} autoplay={autoplay} />
      </div>

      <p className="font-display text-sm font-bold text-chalk">Karakter Kahoot-style</p>
      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-chalk-faint">
        aksi: {aksiAktif}
      </span>

      {showControls ? (
        <div className="mt-3 flex gap-2">
          {DAFTAR_AKSI.map((item) => (
            <Button
              key={item.id}
              size="sm"
              variant={item.variant}
              aria-pressed={aksiAktif === item.id}
              onClick={() => setAksiDemo(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
