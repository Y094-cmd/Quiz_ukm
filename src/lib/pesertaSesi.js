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

/**
 * Pilihan aksesori disimpan TERPISAH dari sesi peserta.
 *
 * Server hanya mengenal `character_id`; aksesori murni kosmetik lokal supaya
 * menu kedua tetap berfungsi tanpa migrasi basis data. Kunci terpisah dipakai
 * agar pilihan aksesori tidak ikut tertimpa saat `simpanSesiPeserta` dipanggil
 * (mis. ketika peserta mengganti karakter di ruang tunggu).
 */
const KEY_AKSESORI = 'codelabz-quiz-aksesori'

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
    window.sessionStorage.removeItem(KEY_AKSESORI)
  } catch {
    // diabaikan
  }
}

/**
 * Simpan pilihan aksesori peserta. `null` berarti sengaja polos (tanpa
 * aksesori) dan tetap disimpan supaya peserta yang sudah memilih polos tidak
 * kembali memakai aksesori bawaan karakter setelah halaman dimuat ulang.
 */
export function simpanAksesoriPeserta(aksesId) {
  try {
    window.sessionStorage.setItem(KEY_AKSESORI, JSON.stringify({ aksesId: aksesId ?? null }))
  } catch {
    // Mode privat dapat menolak sessionStorage — pilihan tetap berlaku di memori.
  }
}

/**
 * Baca pilihan aksesori peserta.
 * Mengembalikan `null` bila belum pernah memilih (bawaan: polos).
 */
export function bacaAksesoriPeserta() {
  try {
    const mentah = window.sessionStorage.getItem(KEY_AKSESORI)
    if (!mentah) return null
    const data = JSON.parse(mentah)
    if (!data || typeof data !== 'object' || !('aksesId' in data)) return null
    return data.aksesId ?? null
  } catch {
    return null
  }
}
