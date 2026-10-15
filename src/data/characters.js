/**
 * ============================================================================
 * KARAKTER PESERTA
 * ============================================================================
 * 30 karakter yang dapat dipilih peserta saat bergabung.
 *
 * STATUS ASET: model 3D belum tersedia. Setiap entri punya kolom `modelUrl`
 * yang masih null. Begitu berkas .glb disiapkan, cukup isi kolom itu dengan
 * alamat modelnya — komponen CharacterAvatar akan otomatis menampilkan versi
 * 3D dan tidak ada kode lain yang perlu diubah.
 *
 *   modelUrl: null                          -> tampil lambang cadangan (sekarang)
 *   modelUrl: '/characters/rubah.glb'       -> tampil model 3D bergerak
 *
 * Saran berkas model (agar ringan di ponsel):
 *   format .glb, ukuran < 400 KB per karakter, animasi idle bila memungkinkan.
 *
 * Berkas ini BUKAN data palsu: karakter adalah bagian tetap dari produk, bukan
 * hasil simulasi permainan. Data permainan yang sesungguhnya (skor, peserta,
 * jawaban) seluruhnya berasal dari Supabase.
 * ============================================================================
 */

export const CHARACTERS = [
  { id: 'rubah', name: 'Rubah', color: '#FB7185', modelUrl: null },
  { id: 'panda', name: 'Panda', color: '#94A3B8', modelUrl: null },
  { id: 'koala', name: 'Koala', color: '#A78BFA', modelUrl: null },
  { id: 'singa', name: 'Singa', color: '#FBBF24', modelUrl: null },
  { id: 'harimau', name: 'Harimau', color: '#FB923C', modelUrl: null },
  { id: 'gajah', name: 'Gajah', color: '#60A5FA', modelUrl: null },
  { id: 'jerapah', name: 'Jerapah', color: '#FACC15', modelUrl: null },
  { id: 'zebra', name: 'Zebra', color: '#E2E8F0', modelUrl: null },
  { id: 'penguin', name: 'Penguin', color: '#38BDF8', modelUrl: null },
  { id: 'beruang', name: 'Beruang', color: '#B45309', modelUrl: null },
  { id: 'kelinci', name: 'Kelinci', color: '#F9A8D4', modelUrl: null },
  { id: 'kucing', name: 'Kucing', color: '#FDBA74', modelUrl: null },
  { id: 'anjing', name: 'Anjing', color: '#D6A97A', modelUrl: null },
  { id: 'monyet', name: 'Monyet', color: '#A16207', modelUrl: null },
  { id: 'kuda', name: 'Kuda', color: '#92400E', modelUrl: null },
  { id: 'sapi', name: 'Sapi', color: '#F5F5F4', modelUrl: null },
  { id: 'kambing', name: 'Kambing', color: '#D4D4D8', modelUrl: null },
  { id: 'ayam', name: 'Ayam', color: '#EF4444', modelUrl: null },
  { id: 'bebek', name: 'Bebek', color: '#FCD34D', modelUrl: null },
  { id: 'burunghantu', name: 'Burung Hantu', color: '#8B5CF6', modelUrl: null },
  { id: 'katak', name: 'Katak', color: '#4ADE80', modelUrl: null },
  { id: 'ikan', name: 'Ikan', color: '#22D3EE', modelUrl: null },
  { id: 'hiu', name: 'Hiu', color: '#64748B', modelUrl: null },
  { id: 'gurita', name: 'Gurita', color: '#C084FC', modelUrl: null },
  { id: 'kurakura', name: 'Kura-kura', color: '#65A30D', modelUrl: null },
  { id: 'ular', name: 'Ular', color: '#84CC16', modelUrl: null },
  { id: 'buaya', name: 'Buaya', color: '#15803D', modelUrl: null },
  { id: 'kadal', name: 'Kadal', color: '#0EA5E9', modelUrl: null },
  { id: 'landak', name: 'Landak', color: '#78716C', modelUrl: null },
  { id: 'tupai', name: 'Tupai', color: '#EA580C', modelUrl: null },
]

/** Ambil karakter berdasarkan id. */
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

export default CHARACTERS
