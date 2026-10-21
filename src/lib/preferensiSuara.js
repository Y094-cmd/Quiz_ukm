/**
 * Preferensi efek suara yang menetap di peramban.
 *
 * Bawaan: aktif. Pemain dan host dapat mematikannya masing-masing tanpa
 * memengaruhi perangkat lain.
 */
const KUNCI = 'codelabz-quiz-efek-suara'

export function bacaEfekSuara() {
  try {
    return localStorage.getItem(KUNCI) !== '0'
  } catch {
    return true
  }
}

export function simpanEfekSuara(aktif) {
  try {
    localStorage.setItem(KUNCI, aktif ? '1' : '0')
  } catch {
    /* mode privat atau penyimpanan penuh — abaikan */
  }
}
