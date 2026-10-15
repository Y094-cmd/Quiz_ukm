/**
 * Memilih warna teks yang kontras di atas latar berwarna.
 *
 * Dipakai kartu pilihan pada wizard registrasi: latar kuning dan hijau
 * membutuhkan teks gelap, sedangkan biru dan ungu membutuhkan teks putih.
 *
 * Perhitungan memakai luminansi relatif sederhana (bukan rumus WCAG penuh),
 * tetapi sudah cukup untuk memilih antara dua warna teks.
 */
export function readableTextOn(hex) {
  const clean = String(hex || '').replace('#', '')
  if (clean.length !== 6) return '#FFFFFF'

  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)

  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  return luminance > 0.62 ? '#0B0F19' : '#FFFFFF'
}

export default readableTextOn
