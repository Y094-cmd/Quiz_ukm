/**
 * Musik lobi — STATIC, tanpa berkas audio.
 *
 * Satu lagu lobi sederhana (gaya chiptune lembut) yang dibangkitkan langsung
 * oleh Web Audio API: melodi segi tiga + bas pelan. Tujuannya lobi host tidak
 * terasa bisu saat menunggu peserta, tanpa menambah bobot berkas.
 *
 * ATURAN DIPUTAR:
 *  - Secara bawaan TIDAK menyala. Host menyalakan dari tombol pengeras suara
 *    di lobi atau dari modal Pengaturan ("Musik lobi").
 *  - Pilihan tersimpan di `codelabz-quiz-host-pengaturan` (lihat HostView),
 *    sehingga sesi berikutnya mencoba memutar otomatis saat lobi terbuka.
 *  - Web Audio butuh "sticky activation": setelah host menekan tombol apa pun
 *    di halaman, pemutar boleh mulai. Bila peramban menolak, tombol tampil
 *    MATI dan menyala setelah ditekan.
 *
 * Volume rendah mengikuti peran lagu lobi: latar, bukan pagun utama.
 */

const LAMA_LANGKAH = 0.312 /* senar-8 pada tempo ≈ 96 bpm */

/* Melodi 16 langkah (C mayor pentatonik, rasa cerah) + bas pelan. Nada 0 = diam. */
const MELODI = [
  523.25, 659.25, 783.99, 659.25,
  587.33, 523.25, 392.0, 587.33,
  523.25, 659.25, 783.99, 880.0,
  1046.5, 783.99, 659.25, 523.25,
]
const BAS = [
  130.81, 0, 110.0, 0,
  98.0, 0, 110.0, 0,
  130.81, 0, 110.0, 0,
  87.31, 0, 110.0, 0,
]

let konteks = null
let induk = null
let pengayaJeda = null
let langkah = 0
let jadwal = 0
let aktif = false

function siapkan() {
  if (konteks) return

  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return /* peramban tanpa Web Audio — lapang dada, musik dilewati */

  konteks = new AC()
  induk = konteks.createGain()
  induk.gain.value = 0.14
  const lembut = konteks.createBiquadFilter()
  lembut.type = 'lowpass'
  lembut.frequency.value = 5200
  induk.connect(lembut)
  lembut.connect(konteks.destination)
}

/** Satu nada: segi tiga dengan pembungkus naik-cepat-peluh. */
function nada(frekvuensi, saat, lama, jenis, volume) {
  if (!frekvuensi) return

  const getar = konteks.createOscillator()
  getar.type = jenis
  getar.frequency.value = frekvuensi

  const celup = konteks.createGain()
  celup.gain.setValueAtTime(0.0001, saat)
  celup.gain.linearRampToValueAtTime(volume, saat + 0.012)
  celup.gain.exponentialRampToValueAtTime(0.0001, saat + lama)

  getar.connect(celup)
  celup.connect(induk)
  getar.start(saat)
  getar.stop(saat + lama + 0.02)
}

/* Lihat-jauh 0.2 detik: interval kecil menjadwalkan nada lebih dulu dari saat
 * suaranya — musik tidak tersendat bila peramban sesekali sibuk. */
function jadwalkan() {
  if (!konteks) return

  while (jadwal < konteks.currentTime + 0.2) {
    const i = langkah % 16
    const melodi = MELODI[i]
    const bas = BAS[i]

    if (melodi) nada(melodi, jadwal, 0.26, 'triangle', 0.55)
    if (bas) nada(bas, jadwal, 0.3, 'sine', 0.7)
    if (i % 4 === 0) nada(1600, jadwal, 0.05, 'square', 0.03) /* sentutan lampu */

    langkah += 1
    jadwal += LAMA_LANGKAH
  }
}

/** Mulai memutar lagu lobi. Aman dipanggil berulang. */
export function mulaiMusikLobi() {
  siapkan()
  if (!konteks || aktif) return

  if (konteks.state === 'suspended') {
    konteks.resume().catch(() => {
      /* peramban masih menolak sampai interaksi berikutnya; pemutar menunggu */
    })
  }

  aktif = true
  jadwal = konteks.currentTime + 0.06
  if (induk) induk.gain.setValueAtTime(0.14, konteks.currentTime)
  pengayaJeda = window.setInterval(jadwalkan, 120)
  jadwalkan()
}

/** Hentikan musik. Aman saat belum pernah menyala. */
export function hentikanMusikLobi() {
  if (!aktif) return

  aktif = false
  if (pengayaJeda) {
    window.clearInterval(pengayaJeda)
    pengayaJeda = null
  }
  if (konteks && induk) {
    induk.gain.setTargetAtTime(0.0001, konteks.currentTime, 0.2)
  }
}

/** Benar bila lagu lobi sedang diputar. */
export function musikLobiAktif() {
  return aktif
}
