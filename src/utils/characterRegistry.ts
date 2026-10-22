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
 * Kebijakan penyusunan: PNG-png ini adalah SHEET VARIAN — tiap potongan
 * digambar di titik berbeda di kanvas bersamanya, jadi tumpukan mentah 1:1
 * tidak membentuk sosok. Kompisisi dibentuk oleh SLOT_BAGIAN: kotak target
 * (satuan px kanvas 408x612) tempat AREA ISI tiap potongan harus mendarat;
 * gayaLapisan() menggeser-menskalakan gambar supaya bbox isinya persis masuk
 * slot. Angka slot di-tuning lewat tombol debug bbox (kotak putus-putus di
 * panggung). Berganti berkas (misal mata happy → sad) otomatis terpaskan ke
 * slot yang sama dari bbox masing-masing.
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
 * GEOMETRI PANGGUNG — slot ber-satuan px kanvas
 *
 * Rasio panggung mengikuti kanvas aset (408/612). Karena panggung dan kanvas
 * kini MEMBAGI rasio yang sama, seluruh konversi px→persen konsisten: satu
 * sumbu berbagi satu faktor (x/408*100 untuk lebar, y/612*100 untuk tinggi).
 * Semua slot memakai SATUAN PXL KANVAS, bukan persen campuran (sumber bug
 * versi pertama).
 * --------------------------------------------------------------------------- */
export const RASIO_PANGGUNG = KANVAS.w / KANVAS.h

export type KunciBagian = 'kepala' | 'mata' | 'badan' | 'tangan' | 'kaki' | 'aksesori'

/** Kotak target (px kanvas) tempat AREA ISI potongan harus mendarat. */
export interface SlotBagian {
  x: number
  y: number
  width: number
}

/** Z-index semantik tiap lapisan: kaki paling bawah → aksesori paling atas. */
export const URUTAN_LAYER: Record<KunciBagian, number> = {
  kaki: 10,
  badan: 20,
  tangan: 30,
  kepala: 40,
  mata: 45,
  aksesori: 50,
}

/*
 * Nilai tuning komposisi doll (dipuji lewat toolbar debug bbox):
 *   kepala   kepala besar khas Kahoot di atas tengah
 *   mata     strip mata tepat di garis mata wajah kepala
 *   badan    torso di tengah, ada jarak leher dari kepala
 *   tangan   sepasang tangan mengapit torso
 *   kaki     telapak di bawah torso
 *   aksesori aksesori kecil di dada/lencana
 */
export const SLOT_BAGIAN: Record<KunciBagian, SlotBagian> = {
  kepala: { x: 99, y: 14, width: 210 },
  mata: { x: 149, y: 128, width: 110 },
  badan: { x: 119, y: 240, width: 170 },
  tangan: { x: 129, y: 300, width: 150 },
  kaki: { x: 139, y: 450, width: 130 },
  aksesori: { x: 206, y: 272, width: 64 },
}

/** Hitung style CSS: geser-menskalakan gambar hingga isi PNG pas ke slot. */
export function gayaLapisan(slot: SlotBagian, kunci: KunciBagian, berkas: string): CSSProperties | null {
  const entri = PETA[berkas]
  if (!entri || entri.gagal) {
    console.warn(`[characterRegistry] Peta bbox hilang untuk ${berkas}; layer dilewati.`)
    return null
  }
  /* skala = berapa px kanvas untuk setiap 1px isi gambar. */
  const skala = slot.width / entri.bbox.w
  return {
    position: 'absolute',
    zIndex: URUTAN_LAYER[kunci],
    left: `${((slot.x - entri.bbox.x * skala) / KANVAS.w) * 100}%`,
    top: `${((slot.y - entri.bbox.y * skala) / KANVAS.h) * 100}%`,
    width: `${((entri.w * skala) / KANVAS.w) * 100}%`,
    height: `${((entri.h * skala) / KANVAS.h) * 100}%`,
    /* Preflight Tailwind memasang img{max-width:100%} yang meng-clamp lebar
       berbasis persen — harus nol-kan supaya layer bisa melebihi inangnya. */
    maxWidth: 'none',
    maxHeight: 'none',
  }
}

/** Kotak debug: slot dikonversi ke persen panggung (kotak putus-putus). */
export function slotPersen(kunci: KunciBagian): CSSProperties {
  const slot = SLOT_BAGIAN[kunci]
  return {
    position: 'absolute',
    zIndex: 99,
    left: `${(slot.x / KANVAS.w) * 100}%`,
    top: `${(slot.y / KANVAS.h) * 100}%`,
    width: `${(slot.width / KANVAS.w) * 100}%`,
    height: `${(slot.width / KANVAS.h) * 100}%`,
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
