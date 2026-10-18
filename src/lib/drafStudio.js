/**
 * Draf Studio tahan-refresh.
 *
 * MENGAPA PERLU
 * -------------
 * Studio menahan kuis di memori React dan hanya menulis ke server ketika
 * pengguna menekan tombol Simpan. Satu refresh (sengaja atau bukan) berarti
 * seluruh soal yang belum disimpan lenyap — kehilangan pekerjaan tanpa
 * peringatan. Ganti-gantinya: draf disimpan di localStorage per kuis, jadi
 * setelah refresh Studio dapat mengembalikannya lalu menunggu keputusan
 * pengguna (Simpan untuk menetapkan, atau muat ulang dari server).
 *
 * BENTUK DATA
 * -----------
 *   key   : codelabz-studio-draf-<quizId>
 *   nilai : { disimpanPada: <epoch ms>, aktifId: <id soal aktif>, quiz: <objek kuis> }
 *
 * Seluruh operasi dibungkus try/catch — localStorage bisa menolak menulis
 * (mode privat penuh, kuota) dan itu tidak layak mengganggu kerja pengguna.
 */

const AWALAN = 'codelabz-studio-draf-'

function kunci(quizId) {
  return AWALAN + String(quizId || '')
}

/** Membaca draf sebuah kuis; null bila tidak ada atau rusak. */
export function bacaDrafStudio(quizId) {
  try {
    const mentah = localStorage.getItem(kunci(quizId))
    if (!mentah) return null
    const draf = JSON.parse(mentah)
    if (!draf || typeof draf !== 'object') return null
    if (!Array.isArray(draf.quiz?.questions) || draf.quiz.questions.length === 0) return null
    if (typeof draf.quiz?.title !== 'string') return null
    return draf
  } catch {
    // Berkas rusak? Buang supaya tidak memblokir pemuatan selamanya.
    try {
      localStorage.removeItem(kunci(quizId))
    } catch {
      /* penolakan penyimpanan juga tidak apa-apa */
    }
    return null
  }
}

/** Menulis draf sebuah kuis (dipanggil dengan tunda waktu oleh Studio). */
export function simpanDrafStudio(quizId, quiz, aktifId = null) {
  try {
    localStorage.setItem(
      kunci(quizId),
      JSON.stringify({ disimpanPada: Date.now(), aktifId: aktifId || quiz.questions[0]?.id || null, quiz })
    )
  } catch {
    /* kuota/privasi: draf tidak bisa disimpan, Studio tetap berjalan */
  }
}

/** Menghapus draf — dipanggil setelah kuis tersimpan sukses di server. */
export function hapusDrafStudio(quizId) {
  try {
    localStorage.removeItem(kunci(quizId))
  } catch {
    /* tidak apa-apa */
  }
}

/**
 * Melepas draf yang kuisnya sudah tidak ada (terhapus di perangkat lain),
 * supaya localStorage tidak menimbun sisa yang tak pernah dipakai.
 */
export function bersihkanDrafStudio(idsTersimpan = []) {
  try {
    const setTersimpan = new Set(idsTersimpan.map(String))
    const sisa = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const kunci_i = localStorage.key(i)
      if (kunci_i && kunci_i.startsWith(AWALAN)) sisa.push(kunci_i)
    }
    sisa.forEach((kunci_i) => {
      const id = kunci_i.slice(AWALAN.length)
      if (!setTersimpan.has(id)) localStorage.removeItem(kunci_i)
    })
  } catch {
    /* tidak apa-apa */
  }
}

export default {
  baca: bacaDrafStudio,
  simpan: simpanDrafStudio,
  hapus: hapusDrafStudio,
  bersihkan: bersihkanDrafStudio,
}
