import { cn } from '../../lib/cn.js'

import * as G8 from './geometriKarakter8.js'
import { GEOMETRI_BINGKAI } from './geometriBingkai.js'

/* ---- aset karakter-8 (anjing) ---- */
import badanPng8 from '../../assets/characters/karakter-8/badan.png'
import kakiPng8 from '../../assets/characters/karakter-8/kaki.png'
import kepalaPng8 from '../../assets/characters/karakter-8/kepala-2.png'
import mataDiamPng8 from '../../assets/characters/karakter-8/mata-diam.png'
import mataSedihPng8 from '../../assets/characters/karakter-8/mata-sedih.png'
import mataSenangPng8 from '../../assets/characters/karakter-8/mata-senang.png'
import tanganKananPng8 from '../../assets/characters/karakter-8/tangan-kanan.png'
import tanganKiriPng8 from '../../assets/characters/karakter-8/tangan-kiri.png'
import aksesorisPng8 from '../../assets/characters/karakter-8/aksesoris-1.png'

/* ---- aset karakter-4 (kelinci / "Anyinha") ---- */
import badanPng4 from '../../assets/characters/karakter-4/badan.png'
import kakiPng4 from '../../assets/characters/karakter-4/kaki.png'
import kepalaPng4 from '../../assets/characters/karakter-4/kepala.png'
import mataDiamPng4 from '../../assets/characters/karakter-4/mata-diam.png'
import mataSedihPng4 from '../../assets/characters/karakter-4/mata-sedih.png'
import mataSenangPng4 from '../../assets/characters/karakter-4/mata-senang.png'
import tanganPng4 from '../../assets/characters/karakter-4/tangan.png'
import aksesorisPng4 from '../../assets/characters/karakter-4/aksesoris.png'

/* ---- aset karakter-5 (penguin / "Konan") ---- */
import badanPng5 from '../../assets/characters/karakter-5/badan.png'
import kakiPng5 from '../../assets/characters/karakter-5/kaki.png'
import kepalaPng5 from '../../assets/characters/karakter-5/kepala.png'
import mataSedihPng5 from '../../assets/characters/karakter-5/mata-sedih.png'
import mataSenangPng5 from '../../assets/characters/karakter-5/mata-senang.png'
import tanganPng5 from '../../assets/characters/karakter-5/tangan.png'
import aksesorisPng5 from '../../assets/characters/karakter-5/aksesoris.png'

/**
 * ============================================================================
 * GAMEAVATAR — karakter peserta 2D BERLAPIS (kode murni, bukan Rive)
 * ============================================================================
 * Menyusun potongan PNG transparan per-folder (kaki/badan/tangan/kepala/mata/
 * aksesoris) memakai geometri terkalibrasi, lalu memberi kehidupan lewat
 * animasi CSS murni:
 *
 *   diam  → bernapas pelan (idle),
 *   benar → mata senang + lompat-lompat (+ dua tangan terangkat utk karakter-8),
 *   salah → mata sedih + air mata + badan menunduk sedikit.
 *
 * Ekspresi dipilih dari `suasana`; folder sosok dari `folder` (lihat
 * `lapisanKarakter.js`). Karakter tanpa aset berlapis tidak memakai
 * komponen ini (pemanggil cek `lapisanAda()`).
 * ============================================================================
 */

const TANGKAIAN = {
  'karakter-8': {
    geo: G8,
    dasar: {
      kaki: kakiPng8,
      badan: badanPng8,
      'tangan-kiri': tanganKiriPng8,
      'tangan-kanan': tanganKananPng8,
      kepala: kepalaPng8,
    },
    aksesoris: { 'aksesoris-1': aksesorisPng8 },
    mata: { 'mata-diam': mataDiamPng8, 'mata-senang': mataSenangPng8, 'mata-sedih': mataSedihPng8 },
    /** karakter-8 punya dua berkas tangan lepas → pose rotasi lengan saat senang. */
    rotasiLengan: true,
  },
  'karakter-4': {
    geo: GEOMETRI_BINGKAI['karakter-4'],
    dasar: { kaki: kakiPng4, badan: badanPng4, tangan: tanganPng4, kepala: kepalaPng4 },
    aksesoris: { aksesoris: aksesorisPng4 },
    mata: { 'mata-diam': mataDiamPng4, 'mata-senang': mataSenangPng4, 'mata-sedih': mataSedihPng4 },
    rotasiLengan: false,
  },
  'karakter-5': {
    geo: GEOMETRI_BINGKAI['karakter-5'],
    dasar: { kaki: kakiPng5, badan: badanPng5, tangan: tanganPng5, kepala: kepalaPng5 },
    aksesoris: { aksesoris: aksesorisPng5 },
    mata: { 'mata-senang': mataSenangPng5, 'mata-sedih': mataSedihPng5 },
    rotasiLengan: false,
  },
}

/** suasana → lembar ekspresi mata. */
const MATA_DARI_SUASANA = { diam: 'diam', benar: 'senang', salah: 'sedih' }

/** Kelas animasi seluruh sosok per suasana. */
const ANIMASI = {
  diam: 'animate-avatar-napas',
  benar: 'animate-avatar-lompat',
  salah: 'animate-avatar-tunduk',
}

/** Pose lengan karakter-8: diam = tergantung santai; benar = terangkat meriahan. */
const poseLengan = (suasana) => {
  if (suasana !== 'benar') return {}
  return {
    'tangan-kiri': {
      transform: 'rotate(58deg)',
      transformOrigin: '100% 12%',
    },
    'tangan-kanan': {
      transform: 'rotate(-58deg)',
      transformOrigin: '0% 12%',
    },
  }
}

/**
 * @param {string} [folder='karakter-8'] — folder sosok berlapis (TANGKAIAN).
 */
export default function GameAvatar({ suasana = 'diam', muat = 'lebar', className = '', style, folder = 'karakter-8' }) {
  const t = TANGKAIAN[folder] || TANGKAIAN['karakter-8']
  const geo = t.geo
  const namaMata = MATA_DARI_SUASANA[suasana] || 'diam'
  const ekspresi = geo.EKSPRESI_MATA[namaMata]
  const lengan = t.rotasiLengan ? poseLengan(suasana) : {}

  return (
    <div
      className={cn('relative select-none', ANIMASI[suasana] || ANIMASI.diam, className)}
      style={
        muat === 'tinggi'
          ? { aspectRatio: geo.RASIO_KANVAS, height: '100%', width: 'auto', ...style }
          : { aspectRatio: geo.RASIO_KANVAS, ...style }
      }
      aria-hidden="true"
    >
      {geo.LAPIS_DASAR.map((lapis) => (
        <img
          key={lapis.id}
          src={t.dasar[lapis.id]}
          alt=""
          draggable="false"
          className={cn(
            'pointer-events-none',
            t.rotasiLengan && (lapis.id === 'tangan-kiri' || lapis.id === 'tangan-kanan')
              ? 'transition-transform duration-500 ease-smooth'
              : ''
          )}
          style={{ ...geo.gayaLapisan(lapis), ...(lengan[lapis.id] || {}) }}
          loading="eager"
        />
      ))}

      {/* Penutup kawasan mata (di ATAS kepala, di BAWAH lembar ekspresi) */}
      {ekspresi?.okluder ? (
        <div
          className="absolute"
          style={{
            ...geo.gayaOkluder(ekspresi.okluder),
            background: geo.WARNA_KULIT,
            borderRadius: '50%',
            filter: 'blur(2px)',
          }}
        />
      ) : null}

      {/* Lembar ekspresi digambar setelah lapisan dasar, sebelum aksesoris.
          Karakter-5 tanpa lembar `diam` (mata terbuka sudah tertanam di kepala). */}
      {ekspresi?.berkas ? (
        <img
          key={namaMata}
          src={t.mata[ekspresi.berkas]}
          alt=""
          draggable="false"
          className="pointer-events-none animate-fade-in"
          style={geo.gayaEkspresi(ekspresi)}
        />
      ) : null}

      {geo.LAPIS_AKSESORIS ? (
        <img
          src={t.aksesoris[geo.LAPIS_AKSESORIS.id]}
          alt=""
          draggable="false"
          className="pointer-events-none"
          style={geo.gayaLapisan(geo.LAPIS_AKSESORIS)}
        />
      ) : null}
    </div>
  )
}
