/**
 * ============================================================================
 * DATA SIMULASI — BUKAN DATA PRODUKSI
 * ============================================================================
 * Isi Quiz Library untuk pengembangan antarmuka sebelum backend tersedia.
 * Saat backend siap (Phase 4+), ganti impor dari berkas ini dengan API.
 * ============================================================================
 */

/**
 * tone menentukan warna aksen kartu, bukan data bisnis.
 * Nilai yang tersedia: blue, violet, cyan, coral.
 */
export const MOCK_LIBRARY = [
  {
    id: 'lib-1',
    title: 'Dasar Pemrograman',
    subject: 'Informatika',
    questionCount: 5,
    plays: 128,
    updatedAt: '2 jam lalu',
    tone: 'blue',
    status: 'aktif',
    favorite: true,
    owner: 'milik-saya',
  },
  {
    id: 'lib-2',
    title: 'Struktur Data & Algoritma',
    subject: 'Informatika',
    questionCount: 12,
    plays: 64,
    updatedAt: 'Kemarin',
    tone: 'violet',
    status: 'draf',
    favorite: false,
    owner: 'milik-saya',
  },
  {
    id: 'lib-3',
    title: 'Keamanan Jaringan Dasar',
    subject: 'Jaringan',
    questionCount: 8,
    plays: 41,
    updatedAt: '3 hari lalu',
    tone: 'cyan',
    status: 'aktif',
    favorite: true,
    owner: 'milik-saya',
  },
  {
    id: 'lib-4',
    title: 'Basis Data Relasional',
    subject: 'Basis Data',
    questionCount: 10,
    plays: 23,
    updatedAt: '1 minggu lalu',
    tone: 'coral',
    status: 'draf',
    favorite: false,
    owner: 'milik-saya',
  },
  {
    id: 'lib-5',
    title: 'Pengenalan Kecerdasan Buatan',
    subject: 'Informatika',
    questionCount: 15,
    plays: 312,
    updatedAt: '2 minggu lalu',
    tone: 'violet',
    status: 'aktif',
    favorite: false,
    owner: 'template',
  },
  {
    id: 'lib-6',
    title: 'Matematika: Aljabar Linear',
    subject: 'Matematika',
    questionCount: 20,
    plays: 187,
    updatedAt: '3 minggu lalu',
    tone: 'blue',
    status: 'aktif',
    favorite: false,
    owner: 'template',
  },
  {
    id: 'lib-7',
    title: 'Bahasa Inggris: Tenses',
    subject: 'Bahasa',
    questionCount: 18,
    plays: 96,
    updatedAt: '1 bulan lalu',
    tone: 'cyan',
    status: 'aktif',
    favorite: true,
    owner: 'template',
  },
  {
    id: 'lib-8',
    title: 'Sejarah Indonesia Modern',
    subject: 'Sejarah',
    questionCount: 14,
    plays: 52,
    updatedAt: '1 bulan lalu',
    tone: 'coral',
    status: 'aktif',
    favorite: false,
    owner: 'template',
  },
]

/** Tab penyaring pada halaman Quiz Library. */
export const MOCK_LIBRARY_FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'milik-saya', label: 'Milik Saya' },
  { id: 'favorit', label: 'Favorit' },
  { id: 'template', label: 'Template' },
]

/** Terapkan tab penyaring pada daftar kuis. */
export function filterLibrary(items, filterId) {
  if (filterId === 'semua') return items
  if (filterId === 'favorit') return items.filter((item) => item.favorite)
  return items.filter((item) => item.owner === filterId)
}
