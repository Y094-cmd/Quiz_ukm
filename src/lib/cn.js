/**
 * Penggabung className sederhana.
 *
 * Dipakai untuk menyusun kelas Tailwind secara kondisional tanpa
 * menambahkan dependensi pihak ketiga.
 *
 *   cn('px-4', isActive && 'bg-accent-blue', className)
 */
export function cn(...parts) {
  return parts.filter(Boolean).join(' ')
}

export default cn
