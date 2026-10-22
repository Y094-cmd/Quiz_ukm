/**
 * ============================================================================
 * FILE 2 — Registry aset & geometri karakter 2D bergaya Kahoot.
 * ============================================================================
 * Sumber aset: src/assets/karakter (salinan "karakter 2d/5" yang ikut repo —
 * folder mentah sengaja di-gitignore, salinan ini justru memastikan build
 * Vercel selalu menemukannya). Semuanya PNG transparan berbagi kanvas 408x612.
 * Dua data yang dilampirkan:
 *
 *   1. URL_PETA — hasil import.meta.glob: nama berkas → URL aset bundel.
 *   2. petaKarakter — peta bounding-box yang dihasilkan
 *      scripts/generate-peta-karakter.mjs (posisi + ukuran isi kaca tiap PNG).
 *
 * Karena setiap potongan digambar di posisi acak di dalam kanvasnya, komponen
 * tidak menempelkan PNG mentah; ia menggeser gambar (offset negatif) sehingga
 * AREA ISI-nya persis masuk ke slot di SLOT_BAGIAN. Berganti berkas (misal
 * ekspresi mata happy → sad) otomatis ter-rekalkulasi dari bbox masing-masing,
 * tanpa perlu menyentuh kode komponen.
 * ============================================================================
 */
import type { CSSProperties } from 'react'

import type { KarakterEkspresi } from '../types/character'
import petaJson from '../assets/peta-karakter.json'

/** peta-karakter.json — dibangkitkan ulang oleh generate-peta-karakter.mjs. */
interface EntriPeta {
  w: number
  h: number
  bbox: { x: number; y: number; w: number; h: number }
  gagal?: string
}
const PETA = petaJson as unknown as Record<string, EntriPeta>

/* URL semua PNG folder 5 lewat scanning glob (eager) supaya bundel memuatnya. */
const URL_PETA = import.meta.glob('../assets/karakter/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

const FOLDER = '/src/assets/karakter/'

/** Kunci aset tak dikenal → null + peringatan; komponen boleh skip layer. */
export function urlBagian(berkas: string): string | null {
  const url = URL_PETA[`../assets/karakter/${berkas}`]
  if (!url) console.warn(`[characterRegistry] Aset PNG tidak ditemukan: ${berkas}`)
  return url ?? null
}

/** Impor JSON tidak tergantung urutan deklarasi; `!` aman karena berkas ada. */
const KANVAS = {
  /* Semua aset folder ini berbagi 408x612 (hasil pemindaian). */
  w: PETA['KEPALA 1.png'] ? PETA['KEPALA 1.png'].w : 408,
  h: PETA['KEPALA 1.png'] ? PETA['KEPALA 1.png'].h : 612,
}

/* ---------------------------------------------------------------------------
 * GEOMETRI PANGGUNG
 *
 * Container karakter memakai aspek 9:11 (lebar:tinggi). `top`/`height` punya
 * satuan persen TINGGI, sedangkan `left`/`width` persen LEBAR — maka konversi
 * px → persen tinggi butuh faktor RASIO (W/H = 9/11).
 *
 * SLOT_BAGIAN adalah posisi-slot INANG (tempat area isi PNG harus berada).
 * Nilainya bisa di-tuning tanpa menyentuh komponen.
 * --------------------------------------------------------------------------- */
export const RASIO_PANGGUNG = 9 / 11

export type KunciBagian = 'kepala' | 'mata' | 'badan' | 'tangan' | 'kaki' | 'aksesori'

export interface SlotBagian {
  left: number
  top: number
  width: number
  zIndex: number
}

export const SLOT_BAGIAN: Record<KunciBagian, SlotBagian> = {
  /* Kepala besar khas Kahoot; mata berada pada garis mata wajah kepala. */
  kepala: { left: 27, top: 2, width: 46, zIndex: 40 },
  mata: { left: 40, top: 20, width: 20, zIndex: 45 },
  badan: { left: 35, top: 38, width: 30, zIndex: 20 },
  tangan: { left: 33, top: 40, width: 34, zIndex: 30 },
  kaki: { left: 37, top: 70, width: 26, zIndex: 10 },
  aksesori: { left: 44.5, top: 40, width: 11, zIndex: 50 },
}

/** Hitung style CSS agar isi PNG menempati slot inangnya persis. */
export function gayaLapisan(slot: SlotBagian, berkas: string): CSSProperties | null {
  const entri = PETA[berkas]
  if (!entri || entri.gagal) {
    console.warn(`[characterRegistry] Peta bbox hilang untuk ${berkas}; layer dilewati.`)
    return null
  }
  /* skala: berapa persen-lebar panggung untuk setiap 1px aset. */
  const skala = slot.width / entri.bbox.w
  return {
    position: 'absolute',
    zIndex: slot.zIndex,
    left: `${slot.left - entri.bbox.x * skala}%`,
    top: `${slot.top - entri.bbox.y * skala * RASIO_PANGGUNG}%`,
    width: `${entri.w * skala}%`,
    height: `${entri.h * skala * RASIO_PANGGUNG}%`,
  }
}

/* ---------------------------------------------------------------------------
 * DAFTAR VARIANT — bisa diperluas cukup dengan menambah entri + PNG baru.
 * id yang lewat sini menjadi kontrak API (field accessory) — jangan ganti
 * sembarangan tanpa menyesuaikan SYSTEM_PROMPT_GLM.
 * --------------------------------------------------------------------------- */

export interface OpsiBagian {
  id: string
  label: string
  berkas: string
}

/** KEPALA 3.png dipangkas dari daftar: cuma rambut tanpa wajah, tak layak jadi kepala penuh. */
export const KEPALA_OPSI: OpsiBagian[] = [
  { id: 'kepala-berambut', label: 'Kepala berambut biru', berkas: 'KEPALA 2.png' },
  { id: 'kepala-botak', label: 'Kepala botak', berkas: 'KEPALA 1.png' },
]

export const BAJU_OPSI: OpsiBagian[] = [
  { id: 'baju-rompi', label: 'Rompi awan', berkas: 'BAJU 3.png' },
  { id: 'baju-jubah', label: 'Jubah awan', berkas: 'BAJU 2.png' },
]

export const KAKI_BERKAS = 'KAKI.png'
export const TANGAN_BERKAS = 'TANGAN.png'

export interface OpsiAksesori {
  id: string
  label: string
  berkas: string | null
}
export const AKSESORI_OPSI: OpsiAksesori[] = [
  { id: 'aksesoris-1', label: 'Pita merah', berkas: 'AKSESORIS.png' },
  { id: 'aksesoris-2', label: 'Aksesoris 2', berkas: 'AKSESORIS 2.png' },
  { id: 'aksesoris-3', label: 'Aksesoris 3', berkas: 'AKSESORIS 3.png' },
  { id: 'aksesoris-5', label: 'Aksesoris 5', berkas: 'AKSESORIS 5.png' },
  { id: 'aksesoris-6', label: 'Aksesoris 6', berkas: 'AKSESORIS 6.png' },
  { id: 'aksesoris-7', label: 'Origami kupu kupu', berkas: 'AKSESORIS 7.png' },
  { id: 'aksesoris-8', label: 'Aksesoris 8', berkas: 'AKSESORIS 8.png' },
]

/** Peta id → berkas untuk validasi cepat (dipakai glmService). */
export const AKSESORI_BERKAS: Record<string, string> = AKSESORI_OPSI.reduce(
  (akumulasi, opsi) => {
    if (opsi.berkas) akumulasi[opsi.id] = opsi.berkas
    return akumulasi
  },
  {} as Record<string, string>,
)

/*
 * Ekspresi → aset mata. null berarti pakai wajah asli kepala (tak ada layer
 * mata tambahan). 'angry' & 'surprised' menunggu aset ekspresi khusus —
 * disetel sementara ke seni paling mendekat + komentar menandai placeholder;
 * begitu PNG ekspresi baru ada, cukup tukar string di baris ini.
 */
export const MATA_EKSPRESI: Record<KarakterEkspresi, string | null> = {
  neutral: null, // wajah bawaan kepala sudah membawa mata terlukis
  happy: 'MATA 3.png', // mata terpejam menyengat
  sad: 'MATA 4.png', // mata berkaca-kaca (air mata)
  angry: 'MATA 2.png', // PLACEHOLDER — aset mata marah belum tersedia
  surprised: 'MATA 4.png', // PLACEHOLDER — aset mata kaget belum tersedia
}

/** Daftar id aksesori yang sah; dipakai validator jawaban GLM. */
export const DAFTAR_AKSESORI_ID: string[] = AKSESORI_OPSI.map((opsi) => opsi.id)

/** Cari label aksesori (untuk UI chip); id tak dikenal → label generik. */
export function labelAksesori(id: string | null): string {
  if (!id) return 'tanpa aksesoris'
  return AKSESORI_OPSI.find((opsi) => opsi.id === id)?.label ?? id
}

/* ---------------------------------------------------------------------------
 * STATE AWAL + telusur opsi (untuk Studio/validasi).
 * --------------------------------------------------------------------------- */
export const KARAKTER_AWAL = {
  action: 'idle',
  expression: 'neutral',
  accessory: null,
  message: 'Halo! Aku karakter kalian. Coba bilang: lompat tinggi!',
} as const

/** Cari opsi varian berdasar id; id tak dikenal → jatuh ke opsi bawaan. */
export function opsiBagianFor(opsi: OpsiBagian[], id: string | undefined, fallback = 0): OpsiBagian {
  return opsi.find((item) => item.id === id) ?? opsi[fallback] ?? opsi[0]
}
