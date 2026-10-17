import { cn } from '../../lib/cn.js'

import {
  EKSPRESI_MATA,
  LAPIS_AKSESORIS,
  LAPIS_DASAR,
  RASIO_KANVAS,
  WARNA_KULIT,
  gayaEkspresi,
  gayaLapisan,
  gayaOkluder,
} from './geometriKarakter8.js'

import badanPng from '../../assets/characters/karakter-8/badan.png'
import kakiPng from '../../assets/characters/karakter-8/kaki.png'
import kepalaPng from '../../assets/characters/karakter-8/kepala-2.png'
import mataDiamPng from '../../assets/characters/karakter-8/mata-diam.png'
import mataSedihPng from '../../assets/characters/karakter-8/mata-sedih.png'
import mataSenangPng from '../../assets/characters/karakter-8/mata-senang.png'
import tanganKananPng from '../../assets/characters/karakter-8/tangan-kanan.png'
import tanganKiriPng from '../../assets/characters/karakter-8/tangan-kiri.png'
import aksesorisPng from '../../assets/characters/karakter-8/aksesoris-1.png'

/**
 * ============================================================================
 * GAMEAVATAR — karakter peserta 2D BERLAPIS (kode murni, bukan Rive)
 * ============================================================================
 * Menyusun potongan PNG transparan (kaki/badan/tangan/kepala/mata/aksesoris)
 * dengan posisi hasil kalibrasi (`geometriKarakter8.js`), lalu memberi
 * kehidupan lewat animasi CSS murni:
 *
 *   diam  → bernaphas pelan (idle),
 *   benar → mata senang + lompat-lompat + dua tangan terangkat,
 *   salah → mata sedih + air mata + badan menunduk sedikit.
 *
 * Ekspresi dipilih dari `suasana`; bila karakter tidak punya aset berlapis,
 * pemakai memeriksa `lapisanAda()` lebih dulu (lihat `lapisanKarakter.js`).
 * ============================================================================
 */

const BERKAS = {
  kaki: kakiPng,
  badan: badanPng,
  'tangan-kiri': tanganKiriPng,
  'tangan-kanan': tanganKananPng,
  kepala: kepalaPng,
  'aksesoris-1': aksesorisPng,
}

const LEMBAR_MATA = {
  diam: mataDiamPng,
  senang: mataSenangPng,
  sedih: mataSedihPng,
}

/** suasana → lembar ekspresi mata. */
const MATA_DARI_SUASANA = { diam: 'diam', benar: 'senang', salah: 'sedih' }

/** Kelas animasi seluruh sosok per suasana. */
const ANIMASI = {
  diam: 'animate-avatar-napas',
  benar: 'animate-avatar-lompat',
  salah: 'animate-avatar-tunduk',
}

/** Pose lengan: diam = tergantung santai; benar = terangkat meriahan. */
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

export default function GameAvatar({ suasana = 'diam', muat = 'lebar', className = '', style }) {
  const namaMata = MATA_DARI_SUASANA[suasana] || 'diam'
  const ekspresi = EKSPRESI_MATA[namaMata]
  const lengan = poseLengan(suasana)

  return (
    <div
      className={cn('relative select-none', ANIMASI[suasana] || ANIMASI.diam, className)}
      style={
        muat === 'tinggi'
          ? { aspectRatio: RASIO_KANVAS, height: '100%', width: 'auto', ...style }
          : { aspectRatio: RASIO_KANVAS, ...style }
      }
      aria-hidden="true"
    >
      {LAPIS_DASAR.map((lapis) => (
        <img
          key={lapis.id}
          src={BERKAS[lapis.id]}
          alt=""
          draggable="false"
          className={cn(
            'pointer-events-none',
            lapis.id === 'tangan-kiri' || lapis.id === 'tangan-kanan'
              ? 'transition-transform duration-500 ease-smooth'
              : ''
          )}
          style={{ ...gayaLapisan(lapis), ...(lengan[lapis.id] || {}) }}
          loading="eager"
        />
      ))}

      {/* Penutup kawasan mata (di ATAS kepala, di BAWAH lembar ekspresi) */}
      {ekspresi.okluder ? (
        <div
          className="absolute"
          style={{
            ...gayaOkluder(ekspresi.okluder),
            background: WARNA_KULIT,
            borderRadius: '50%',
            filter: 'blur(2px)',
          }}
        />
      ) : null}

      {/* Lembar ekspresi digambar setelah lapisan dasar, sebelum aksesoris */}
      <img
        key={namaMata}
        src={LEMBAR_MATA[namaMata]}
        alt=""
        draggable="false"
        className="pointer-events-none animate-fade-in"
        style={gayaEkspresi(ekspresi)}
      />

      <img
        src={BERKAS[LAPIS_AKSESORIS.id]}
        alt=""
        draggable="false"
        className="pointer-events-none"
        style={gayaLapisan(LAPIS_AKSESORIS)}
      />
    </div>
  )
}
