/**
 * Membaca berkas gambar yang dipilih pengguna menjadi data URL.
 *
 * Dipakai Studio Kuis untuk menempelkan gambar pada pertanyaan dan sampul kuis.
 *
 * CATATAN PENTING
 * ---------------
 * Data URL hanya tersimpan di memori peramban dan hilang saat halaman dimuat
 * ulang. Pada Phase 6 berkas akan diunggah ke penyimpanan objek di server dan
 * yang disimpan hanya tautannya.
 */

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024 // 2 MB

export const ACCEPTED_IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif'

function formatSize(bytes) {
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

/**
 * Mengembalikan Promise berisi data URL gambar.
 * Menolak dengan pesan berbahasa Indonesia bila berkas tidak memenuhi syarat.
 */
export function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Tidak ada berkas yang dipilih.'))
      return
    }

    if (!String(file.type).startsWith('image/')) {
      reject(new Error('Berkas harus berupa gambar (PNG, JPG, WEBP, atau GIF).'))
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error(`Ukuran gambar maksimal ${formatSize(MAX_IMAGE_BYTES)}.`))
      return
    }

    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Gambar gagal dibaca. Coba berkas lain.'))
    reader.readAsDataURL(file)
  })
}

export default readImageFile
