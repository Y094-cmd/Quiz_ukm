/**
 * ============================================================================
 * FILE 2 — Registry aset & geometri karakter 2D bergaya Kahoot (aset "10").
 * ============================================================================
 * Aset adalah potongan PNG hasil scripts/generate-peta-karakter.mjs — sheet
 * "karakter 2d/10" dipecah per komponen dan label tulisan tangannya dibuang:
 *
 *   badan-1.png      torso   (slot NATIVE — kembali ke posisi asal sheet)
 *   badan-2.png      sepasang sepatu (slot NATIVE)
 *   kepala-1..3.png  3 varian wajah (netral / senyum / terbahak)
 *   mata-1..3.png    3 varian mata (biasa / tertawa / sedih)
 *   aksesoris-1..5.png  senter, pintu, baling-baling, dorayaki, tali&kantong
 *
 * Geometri keseluruhan bersumber TUNGGAL dari `susunan` di peta-karakter.json:
 * slot kotak target (satuan px kanvas 409x610) per berkas. Daftar varian
 * diturunkan dari nama berkas (konvensi "prefiks-indeks.png") lewat
 * import.meta.glob, jadi menambah varian PNG baru cukup lempar berkasnya —
 * tanpa menyentuh TypeScript.
 * ============================================================================
 */
import type { CSSProperties } from 'react'

import type { KarakterEkspresi } from '../types/character'
import petaJson from '../assets/peta-karakter.json'

/* URL semua PNG folder aset lewat scanning glob (eager) supaya bundel memuat. */
const URL_PETA = import.meta.glob('../assets/karakter/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

/** peta-karakter.json — dibangkitkan ulang oleh generate-peta-karakter.mjs. */
interface EntriPeta {
  w: number
  h: number
  bbox: { x: number; y: number; w: number; h: number }
  gagal?: string
}
interface SlotSusunan {
  x: number
  y: number
  width: number
}
interface SusunanKarakter {
  kanvas: { w: number; h: number }
  badan: Record<string, SlotSusunan>
  kepala: Record<string, SlotSusunan>
  mata: Record<string, SlotSusunan>
  aksesori: Record<string, SlotSusunan>
}
const PETA = petaJson as unknown as Record<string, EntriPeta | SusunanKarakter>
const SUSUNAN = PETA.susunan as SusunanKarakter

const FOLDER = '/src/assets/karakter/'
void FOLDER

/** Kunci aset tak dikenal → null + peringatan; komponen boleh skip layer. */
export function urlBagian(berkas: string): string | null {
  const url = URL_PETA[`../assets/karakter/${berkas}`]
  if (!url) console.warn(`[characterRegistry] Aset PNG tidak ditemukan: ${berkas}`)
  return url ?? null
}

/** Kanvas aset dari susunan (409x610). */
const KANVAS = SUSUNAN.kanvas

/* Rasio panggung = rasio kanvas aset; konversi px→persen jadi satu faktor. */
export const RASIO_PANGGUNG = KANVAS.w / KANVAS.h

export type KunciBagian = 'badan' | 'sepatu' | 'kepala' | 'mata' | 'aksesori'

/** Kelompok susunan yang menampung slot suatu kunci lapisan. */
const KELOMPOK_SUSUNAN: Record<KunciBagian, 'badan' | 'kepala' | 'mata' | 'aksesori'> = {
  badan: 'badan',
  sepatu: 'badan',
  kepala: 'kepala',
  mata: 'mata',
  aksesori: 'aksesori',
}

/** Z-index semantik tiap lapisan: sepatu paling bawah → aksesori paling atas. */
export const URUTAN_LAYER: Record<KunciBagian, number> = {
  sepatu: 15,
  badan: 20,
  kepala: 40,
  mata: 45,
  aksesori: 50,
}

export interface SlotBagian {
  x: number
  y: number
  width: number
}

/** Baca slot berkas dari susunan; hilang → null + warn (komponen bisa skip). */
export function slotUntuk(kunci: KunciBagian, berkas: string): SlotBagian | null {
  const slot = SUSUNAN[KELOMPOK_SUSUNAN[kunci]]?.[berkas]
  if (!slot) {
    console.warn(`[characterRegistry] Slot susunan hilang untuk ${berkas}; layer dilewati.`)
    return null
  }
  return { x: slot.x, y: slot.y, width: slot.width }
}

/** Hitung style CSS: geser-menskalakan gambar hingga isi PNG pas ke slot. */
export function gayaLapisan(slot: SlotBagian, kunci: KunciBagian, berkas: string): CSSProperties | null {
  const entri = PETA[berkas] as EntriPeta | undefined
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

/** Kotak debug: satu slot (px kanvas) dikonversi ke persen panggung. */
export function slotPersen(slot: SlotBagian): CSSProperties {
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
 * DAFTAR VARIANT — diturunkan dari nama berkas yang tersedia di glob.
 * Konvensi: 'prefiks-N.png'. Label per indeks disimpan rapi di bawah; indeks
 * melampaui tabel diberi label generik ("Kepala 4"), jadi cukup tambah PNG.
 * --------------------------------------------------------------------------- */

const NAMA_BERKAS = Object.keys(URL_PETA).map((kunci) => kunci.split('/').pop() ?? '')

/** Deret berkas sesuai konvensi prefiks-N.png, terurut nomor. */
function daftarNomor(prefiks: string): string[] {
  return NAMA_BERKAS.map((nama) => {
    const cocok = nama.match(new RegExp(`^${prefiks}-(\\d+)\\.png$`))
    return cocok ? { nama, no: Number(cocok[1]) } : null
  })
    .filter((isi): isi is { nama: string; no: number } => isi !== null)
    .sort((a, b) => a.no - b.no)
    .map((isi) => isi.nama)
}

export interface OpsiBagian {
  id: string
  label: string
  berkas: string
}

/** Label varian; urutan mengikuti nomor berkas. */
const LABEL_KEPALA = ['Kepala netral', 'Kepala senyum', 'Kepala terbahak']
const LABEL_BADAN = ['Torso awan', 'Sepasang sepatu']

export const KEPALA_OPSI: OpsiBagian[] = daftarNomor('kepala').map((berkas, i) => ({
  id: berkas.replace('.png', ''),
  label: LABEL_KEPALA[i] ?? `Kepala ${i + 1}`,
  berkas,
}))

/** Opsi "badan" (torso). badan-2 dipisah jadi layer sepatu yang selalu tampil. */
export const SEPATU_BERKAS = 'badan-2.png'
export const BADAN_OPSI: OpsiBagian[] = daftarNomor('badan')
  .filter((berkas) => berkas !== SEPATU_BERKAS)
  .map((berkas, i) => ({
    id: berkas.replace('.png', ''),
    label: LABEL_BADAN[i] ?? `Badan ${i + 1}`,
    berkas,
  }))

export interface OpsiAksesori {
  id: string
  label: string
  berkas: string | null
}
const LABEL_AKSESORI = [
  'Senter pembesar',
  'Pintu kemana saja',
  'Baling-baling bambu',
  'Dorayaki',
  'Tali & kantong ajaib',
]

export const AKSESORI_OPSI: OpsiAksesori[] = daftarNomor('aksesoris').map((berkas, i) => ({
  id: berkas.replace('.png', ''),
  label: LABEL_AKSESORI[i] ?? `Aksesoris ${i + 1}`,
  berkas,
}))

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
 * mata tambahan). 'angry' menunggu aset mata marah — disetel null sementara;
 * begitu PNG ekspresi baru ada, cukup tukar string di baris ini.
 */
export const MATA_EKSPRESI: Record<KarakterEkspresi, string | null> = {
  neutral: null, // wajah bawaan kepala sudah membawa mata terlukis
  happy: 'mata-2.png', // mata terpejam bahagia
  sad: 'mata-3.png', // mata berkaca-kaca (air mata)
  angry: null, // PLACEHOLDER — aset mata marah belum tersedia
  surprised: 'mata-1.png', // mata bulat terbuka besar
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
