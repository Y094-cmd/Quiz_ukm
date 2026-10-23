/**
 * ============================================================================
 * 30 KARAKTER PESERTA — SEMUANYA DIGAMBAR KODE, TANPA BERKAS ASET
 * ============================================================================
 *
 * Setiap karakter adalah sosok SVG murni yang digambar langsung oleh
 * `CharacterAvatar.jsx` (gaya sama dengan sosok panggung podium: badan
 * sederhana + wajah + kelengkapan). Tidak ada berkas gambar sama sekali.
 *
 * Kolom:
 *   id      — dikirim ke server sebagai `character_id`
 *   name    — label pemilih karakter
 *   color   — warna dasar badan (rgba untuk gradasi dibuat di komponen)
 *   bentuk  — siluet badan: 'bulat'|'kapsul'|'kubus'|'segitiga'|'berlian'
 *   akses   — kelengkapan: 'antena'|'mahkota'|'topi'|'kacamata'|'jsata'
 *             ('jsata' = tanpa kelengkapan, cukup simbol dada)
 */

export const CHARACTERS = [
  { id: 'neon', name: 'Neon', color: '#22D3EE', bentuk: 'kapsul', akses: 'antena' },
  { id: 'pixel', name: 'Pixel', color: '#A78BFA', bentuk: 'kubus', akses: 'kacamata' },
  { id: 'binar', name: 'Binar', color: '#F472B6', bentuk: 'bulat', akses: 'mahkota' },
  { id: 'chip', name: 'Chip', color: '#4ADE80', bentuk: 'kubus', akses: 'antena' },
  { id: 'volt', name: 'Volt', color: '#FACC15', bentuk: 'segitiga', akses: 'antena' },
  { id: 'orbit', name: 'Orbit', color: '#60A5FA', bentuk: 'bulat', akses: 'topi' },
  { id: 'nova', name: 'Nova', color: '#FB7185', bentuk: 'berlian', akses: 'bintang' },
  { id: 'awan', name: 'Awan', color: '#E2E8F0', bentuk: 'bulat', akses: 'jsata' },
  { id: 'aster', name: 'Aster', color: '#C084FC', bentuk: 'kapsul', akses: 'bintang' },
  { id: 'meteor', name: 'Meteor', color: '#FB923C', bentuk: 'bulat', akses: 'kacamata' },
  { id: 'quark', name: 'Quark', color: '#38BDF8', bentuk: 'segitiga', akses: 'kacamata' },
  { id: 'vector', name: 'Vector', color: '#34D399', bentuk: 'berlian', akses: 'antena' },
  { id: 'radian', name: 'Radian', color: '#FBBF24', bentuk: 'kubus', akses: 'topi' },
  { id: 'tetra', name: 'Tetra', color: '#818CF8', bentuk: 'segitiga', akses: 'bintang' },
  { id: 'prisma', name: 'Prisma', color: '#F0ABFC', bentuk: 'berlian', akses: 'mahkota' },
  { id: 'sinyal', name: 'Sinyal', color: '#F87171', bentuk: 'kapsul', akses: 'topi' },
  { id: 'logika', name: 'Logika', color: '#2DD4BF', bentuk: 'kubus', akses: 'bintang' },
  { id: 'modul', name: 'Modul', color: '#94A3B8', bentuk: 'kapsul', akses: 'jsata' },
  { id: 'kapsul', name: 'Kapsul', color: '#FDE68A', bentuk: 'kapsul', akses: 'mahkota' },
  { id: 'deret', name: 'Deret', color: '#67E8F9', bentuk: 'bulat', akses: 'kacamata' },
  { id: 'sektor', name: 'Sektor', color: '#F43F5E', bentuk: 'kubus', akses: 'topi' },
  { id: 'robot', name: 'Robot', color: '#9CA3AF', bentuk: 'kubus', akses: 'antena' },
  { id: 'kode', name: 'Kode', color: '#A3E635', bentuk: 'kapsul', akses: 'kacamata' },
  { id: 'ketik', name: 'Ketik', color: '#FCA5A5', bentuk: 'bulat', akses: 'mahkota' },
  { id: 'ombak', name: 'Ombak', color: '#0EA5E9', bentuk: 'segitiga', akses: 'jsata' },
  { id: 'komet', name: 'Komet', color: '#FDBA74', bentuk: 'berlian', akses: 'antena' },
  { id: 'zenit', name: 'Zenit', color: '#D8B4FE', bentuk: 'kapsul', akses: 'mahkota' },
  { id: 'radar', name: 'Radar', color: '#84CC16', bentuk: 'bulat', akses: 'topi' },
  { id: 'tinta', name: 'Tinta', color: '#6366F1', bentuk: 'kapsul', akses: 'bintang' },
  { id: 'kilat', name: 'Kilat', color: '#FDE047', bentuk: 'segitiga', akses: 'antena' },
]

/** Ambil karakter berdasarkan id (fallback: karakter pertama). */
export function findCharacter(id) {
  return CHARACTERS.find((item) => item.id === id) || CHARACTERS[0]
}

/**
 * Memilih karakter secara acak.
 *
 * `exclude` dipakai agar satu sesi tidak memberi karakter yang sama kepada dua
 * peserta yang berbeda bila masih ada pilihan lain.
 */
export function pickRandomCharacter(exclude = []) {
  const available = CHARACTERS.filter((item) => !exclude.includes(item.id))
  const pool = available.length > 0 ? available : CHARACTERS
  return pool[Math.floor(Math.random() * pool.length)]
}

/**
 * ============================================================================
 * MENU AKSESORI TERPISAH — kelengkapan TIDAK lagi menyatu di karakter.
 * ============================================================================
 * Peserta memilih karakter (tanpa kelengkapan apa pun) lalu menentukan
 * aksesornya lewat menu kedua. `id: null` = kosong — bawaan awal sesuai
 * permintaan: karakter tampil polos dulu, aksesori dipilih belakangan.
 * Id-nya sama dengan akses yang bisa digambar CharacterAvatar (SVG kode).
 */
export const AKSESORI = [
  { id: null, label: 'Tanpa aksesori' },
  { id: 'antena', label: 'Antena' },
  { id: 'mahkota', label: 'Mahkota' },
  { id: 'topi', label: 'Topi' },
  { id: 'kacamata', label: 'Kacamata' },
  { id: 'bintang', label: 'Bintang' },
]

/** Ambil opsi aksesori berdasarkan id (fallback: kosong). */
export function findAksesori(id) {
  return AKSESORI.find((item) => item.id === id) || AKSESORI[0]
}

export default CHARACTERS
