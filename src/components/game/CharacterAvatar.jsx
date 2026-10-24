import { cn } from '../../lib/cn.js'
import { CheckIcon } from '../common/Icons.jsx'

/**
 * ============================================================================
 * Avatar karakter peserta — DIGAMBAR KODE SEPENUHNYA (SVG)
 * ============================================================================
 * Menggantikan dua sistem lama (lambang inisial + karakter 2D berlapis) yang
 * keduanya sudah dihentikan. Gaya visualnya segaris dengan sosok panggung
 * podium: badan sederhana berwarna + wajah + satu kelengkapan khas.
 *
 * Tidak ada satu pun berkas gambar di sini — seluruh bentuk dihitung dari data
 * karakter { color, bentuk, akses } di karakterPeserta.js, jadi menambah menu
 * karakter baru tidak butuh aset sama sekali.
 *
 * Prop:
 *   character — entri CHARACTERS (lihat karakterPeserta.js)
 *   ekspresi  — 'diam' | 'senang' | 'sedih' (dipakai layar umpan balik)
 *   size      — 'xs' | 'sm' | 'md' | 'lg'
 *   showName  — tampilkan label nama kecil di bawah avatar
 *   selected  — tandai centang (dipakai pemilih karakter)
 * ============================================================================
 */

const UKURAN = {
  xs: 'h-11 w-11',
  sm: 'h-14 w-14',
  md: 'h-24 w-24',
  lg: 'h-40 w-40',
  xl: 'h-56 w-56',
}

/* Warna tetap avatar (garis luar, mata, mulut) — kontras di tema gelap. */
const GARIS = 'rgba(2, 6, 23, 0.55)'
const TINTA = '#0F172A'

/** Geser warna heksadesimal mendekati putih (tetap positif) atau hitam. */
function naungan(hex, tetek) {
  const angka = hex.replace('#', '')
  const penuh = angka.length === 3 ? angka.split('').map((c) => c + c).join('') : angka
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(penuh.slice(i, i + 2), 16))
  const tujuan = tetek > 0 ? 255 : 0
  const porsi = Math.abs(tetek)
  const campur = (nilai) => Math.round(nilai + (tujuan - nilai) * porsi)
  return `rgb(${campur(r)}, ${campur(g)}, ${campur(b)})`
}

/* Tinggi wajah per bentuk badan (pusat mata). */
const WAJAH_Y = { bulat: 72, kapsul: 64, kubus: 66, segitiga: 80, berlian: 68 }

/* Badan per bentuk — semua digambar dalam kanvas 128×128. */
function Badan({ bentuk, color, idGradasi }) {
  const isi = `url(#${idGradasi})`
  const sisi = { fill: isi, stroke: GARIS, strokeWidth: 3 }

  if (bentuk === 'kapsul') {
    return <rect x="30" y="28" width="68" height="86" rx="34" {...sisi} />
  }
  if (bentuk === 'kubus') {
    return <rect x="24" y="34" width="80" height="80" rx="18" {...sisi} />
  }
  if (bentuk === 'segitiga') {
    return (
      <path
        d="M64 26 L112 104 Q116 112 106 112 L22 112 Q12 112 16 104 Z"
        {...sisi}
        strokeLinejoin="round"
      />
    )
  }
  if (bentuk === 'berlian') {
    return (
      <path
        d="M64 20 L112 72 L64 120 L16 72 Z"
        {...sisi}
        strokeLinejoin="round"
      />
    )
  }
  /* 'bulat' */
  return <ellipse cx="64" cy="76" rx="44" ry="42" {...sisi} />
}

function Mata({ ekspresi, wajahY }) {
  const kiri = 49
  const kanan = 79
  const atas = wajahY - 2

  if (ekspresi === 'senang') {
    return (
      <g stroke={TINTA} strokeWidth="4" strokeLinecap="round" fill="none">
        <path d={`M${kiri - 6} ${atas + 2} Q${kiri} ${atas - 7} ${kiri + 6} ${atas + 2}`} />
        <path d={`M${kanan - 6} ${atas + 2} Q${kanan} ${atas - 7} ${kanan + 6} ${atas + 2}`} />
      </g>
    )
  }

  if (ekspresi === 'sedih') {
    return (
      <g>
        <circle cx={kiri} cy={atas + 3} r="5" fill={TINTA} />
        <circle cx={kanan} cy={atas + 3} r="5" fill={TINTA} />
        <circle cx={kiri + 1.6} cy={atas + 1.4} r="1.6" fill="#F8FAFC" />
        <circle cx={kanan + 1.6} cy={atas + 1.4} r="1.6" fill="#F8FAFC" />
        {/* kening melengkung ke atas di sisi luar — tanda merosot semangat */}
        <g stroke={TINTA} strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d={`M${kiri - 7} ${atas - 7} Q${kiri - 1} ${atas - 10} ${kiri + 6} ${atas - 6}`} />
          <path d={`M${kanan + 7} ${atas - 7} Q${kanan + 1} ${atas - 10} ${kanan - 6} ${atas - 6}`} />
        </g>
      </g>
    )
  }

  /* 'diam' — mata terbuka dengan kilau putih */
  return (
    <g>
      <circle cx={kiri} cy={atas} r="6" fill={TINTA} />
      <circle cx={kanan} cy={atas} r="6" fill={TINTA} />
      <circle cx={kiri + 2} cy={atas - 2} r="2" fill="#F8FAFC" />
      <circle cx={kanan + 2} cy={atas - 2} r="2" fill="#F8FAFC" />
    </g>
  )
}

function Mulut({ ekspresi, wajahY }) {
  const tengah = wajahY + 14
  if (ekspresi === 'senang') {
    return (
      <path
        d={`M52 ${tengah - 4} Q64 ${tengah + 10} 76 ${tengah - 4} Z`}
        fill={TINTA}
        stroke={TINTA}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    )
  }
  if (ekspresi === 'sedih') {
    return (
      <path
        d={`M54 ${tengah + 4} Q64 ${tengah - 4} 74 ${tengah + 4}`}
        fill="none"
        stroke={TINTA}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    )
  }
  return (
    <path
      d={`M52 ${tengah - 3} Q64 ${tengah + 6} 76 ${tengah - 3}`}
      fill="none"
      stroke={TINTA}
      strokeWidth="3.6"
      strokeLinecap="round"
    />
  )
}

/* Kelengkapan khas per karakter — menambah pembeda antar 30 sosok. */
function Kelengkapan({ akses, bentuk, color }) {
  const atasBadan = { bulat: 34, kapsul: 28, kubus: 34, segitiga: 26, berlian: 20 }[bentuk]

  if (akses === 'antena') {
    const pangkal = bentuk === 'berlian' ? 20 : atasBadan + 4
    return (
      <g stroke={GARIS} strokeWidth="3">
        <line x1="64" y1={pangkal + 2} x2="64" y2={pangkal - 12} />
        <circle cx="64" cy={pangkal - 18} r="6.5" fill="#F8FAFC" />
        <circle cx="64" cy={pangkal - 18} r="3" fill={color} stroke="none" />
      </g>
    )
  }

  if (akses === 'mahkota') {
    return (
      <g stroke={GARIS} strokeWidth="2.6" strokeLinejoin="round">
        <path
          d={`M42 ${atasBadan + 6} L42 ${atasBadan - 9} L53 ${atasBadan} L64 ${atasBadan - 12} L75 ${atasBadan} L86 ${atasBadan - 9} L86 ${atasBadan + 6} Z`}
          fill="#FACC15"
        />
        <circle cx="64" cy={atasBadan - 15} r="3" fill="#FB7185" stroke="none" />
      </g>
    )
  }

  if (akses === 'topi') {
    return (
      <g stroke={GARIS} strokeWidth="2.6">
        <path
          d={`M40 ${atasBadan + 4} Q64 ${atasBadan - 18} 88 ${atasBadan + 4} Z`}
          fill={naungan(color, 0.25)}
        />
        <rect x="86" y={atasBadan} width="16" height="5" rx="2.5" fill={naungan(color, -0.35)} />
      </g>
    )
  }

  if (akses === 'kacamata') {
    return (
      <g stroke={GARIS} strokeWidth="2.8" fill="rgba(8, 15, 31, 0.82)">
        <rect x="38" y="56" width="22" height="18" rx="6" />
        <rect x="68" y="56" width="22" height="18" rx="6" />
        <line x1="60" y1="64" x2="68" y2="64" />
        <line x1="38" y1="63" x2="30" y2="64" />
        <line x1="90" y1="63" x2="98" y2="64" />
      </g>
    )
  }

  if (akses === 'bintang') {
    return (
      <g transform="translate(64 98) scale(1.15)" stroke={GARIS} strokeWidth="2.4" strokeLinejoin="round">
        <path
          d="M0 -9 L2.6 -2.9 L9 -2.9 L3.9 1.4 L6 8 L0 4.2 L-6 8 L-3.9 1.4 L-9 -2.9 L-2.6 -2.9 Z"
          fill="#FACC15"
        />
      </g>
    )
  }

  /* 'jsata' — polos, hanya simbol dada kecil */
  return (
    <g opacity="0.85">
      <rect x="56" y="94" width="16" height="7" rx="3.5" fill={naungan(color, -0.4)} stroke={GARIS} strokeWidth="2" />
    </g>
  )
}

export default function CharacterAvatar({
  character,
  ekspresi = 'diam',
  size = 'md',
  showName = false,
  selected = false,
  className = '',
  /**
   * Menimpa kelengkapan bawaan karakter (menu aksesori terpisah):
   * undefined = pakai character.akses (perilaku lama), null/'' = polos
   * ('jsata'), string lain = id kelengkapan itu.
   */
  aksesId,
}) {
  const bentuk = character?.bentuk || 'bulat'
  const akses = aksesId !== undefined ? aksesId || 'jsata' : character?.akses || 'jsata'
  const color = character?.color || '#38BDF8'
  const idGradasi = `gradasi-awatar-${character?.id || 'bawaan'}`
  const wajahY = WAJAH_Y[bentuk] || 72

  /* Ekspresi sedih: badan kusam + turun sedikit, senang: naik sedikit. */
  const goyang = ekspresi === 'senang' ? '-translate-y-1' : ekspresi === 'sedih' ? 'translate-y-0.5' : ''
  const keremikan = ekspresi === 'sedih' ? 'saturate-[0.75]' : ''

  return (
    <div className="relative inline-flex flex-col items-center">
      <div
        className={cn(
          'relative grid place-items-center transition-transform duration-300',
          UKURAN[size] || UKURAN.md,
          goyang,
          keremikan,
          className
        )}
      >
        <svg viewBox="0 0 128 128" className="h-full w-full drop-shadow-[0_6px_14px_rgba(2,6,23,0.45)]" aria-hidden="true">
          <defs>
            <linearGradient id={idGradasi} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={naungan(color, 0.4)} />
              <stop offset="0.55" stopColor={color} />
              <stop offset="1" stopColor={naungan(color, -0.35)} />
            </linearGradient>
          </defs>

          {/* bayangan lantai — kesan sosok berdiri seperti di podium */}
          <ellipse cx="64" cy="121" rx="30" ry="5.5" fill="rgba(2, 6, 23, 0.4)" />

          <Badan bentuk={bentuk} color={color} idGradasi={idGradasi} />
          <Mata ekspresi={ekspresi} wajahY={wajahY} />
          <Mulut ekspresi={ekspresi} wajahY={wajahY} />
          <Kelengkapan akses={akses} bentuk={bentuk} color={color} />
        </svg>

        {selected ? (
          <span className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-accent-blue text-[#08101F] shadow-card">
            <CheckIcon className="h-4 w-4" />
          </span>
        ) : null}
      </div>

      {showName && character?.name ? (
        <span className="mt-1.5 font-display text-xs font-bold text-chalk-mute">{character.name}</span>
      ) : null}
    </div>
  )
}
