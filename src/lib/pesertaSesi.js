/**
 * Sesi peserta yang bertahan antar halaman.
 *
 * MENGAPA PERLU
 * -------------
 * Alur peserta kini terbagi menjadi halaman terpisah:
 *   #/join    masukkan PIN dan nama
 *   #/waiting ruang tunggu
 *   #/play    menjawab soal
 *
 * Perpindahan antar halaman memuat ulang dokumen, sehingga identitas peserta
 * harus disimpan di perangkat. Dipakai sessionStorage (bukan localStorage)
 * supaya sesi peserta hilang saat tab ditutup — peserta tidak "tertinggal"
 * di dalam kuis yang sudah selesai.
 */
const KEY = 'codelabz-quiz-peserta'

export function simpanSesiPeserta(data) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // Mode privat dapat menolak sessionStorage — bukan alasan menggagalkan join.
  }
}

export function bacaSesiPeserta() {
  try {
    const mentah = window.sessionStorage.getItem(KEY)
    if (!mentah) return null
    const data = JSON.parse(mentah)
    return data && data.sessionId && data.playerId ? data : null
  } catch {
    return null
  }
}

export function hapusSesiPeserta() {
  try {
    window.sessionStorage.removeItem(KEY)
  } catch {
    // diabaikan
  }
}
