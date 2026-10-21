/**
 * Efek suara CodeLabz Quiz — disintesis langsung dengan Web Audio.
 *
 * Tidak ada berkas audio yang diunduh: nada dibuat saat dibutuhkan, sehingga
 * tetap ringan dan tidak bergantung pada aset berlisensi. Peramban hanya
 * mengizinkan bunyi setelah ada interaksi pengguna; bila belum diizinkan,
 * setiap fungsi di sini diam saja (tidak pernah melempar galat).
 */
let konteks = null
const waktuTerakhir = new Map()

function ambilKonteks() {
  if (typeof window === 'undefined') return null

  const AudioCtor = window.AudioContext || window.webkitAudioContext
  if (!AudioCtor) return null

  if (!konteks) {
    try {
      konteks = new AudioCtor()
    } catch {
      return null
    }
  }

  if (konteks.state === 'suspended') konteks.resume().catch(() => {})
  return konteks
}

function nada(ctx, frekuensi, mulai, durasi, { tipe = 'triangle', volume = 0.14, akhir } = {}) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const t0 = ctx.currentTime + mulai

  osc.type = tipe
  osc.frequency.setValueAtTime(frekuensi, t0)
  if (akhir) osc.frequency.exponentialRampToValueAtTime(Math.max(1, akhir), t0 + durasi)

  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durasi)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(t0)
  osc.stop(t0 + durasi + 0.04)
}

const EFEK = {
  benar: (ctx) => {
    ;[523.25, 659.25, 783.99].forEach((frekuensi, index) =>
      nada(ctx, frekuensi, index * 0.08, 0.2, { volume: 0.13 })
    )
  },
  salah: (ctx) => {
    nada(ctx, 220, 0, 0.34, { tipe: 'sawtooth', volume: 0.09, akhir: 130 })
  },
  gabung: (ctx) => {
    nada(ctx, 620, 0, 0.1, { tipe: 'sine', volume: 0.08 })
    nada(ctx, 880, 0.07, 0.11, { tipe: 'sine', volume: 0.07 })
  },
  mulai: (ctx) => {
    ;[392, 523.25, 659.25, 783.99].forEach((frekuensi, index) =>
      nada(ctx, frekuensi, index * 0.09, 0.22, { volume: 0.11 })
    )
  },
  podium: (ctx) => {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((frekuensi, index) =>
      nada(ctx, frekuensi, index * 0.13, 0.36, { volume: 0.12 })
    )
    nada(ctx, 1318.5, 0.54, 0.55, { volume: 0.09 })
  },
}

/** Jarak minimum antar bunyi yang sama, mencegah tumpukan saat ramai. */
const JEDA_MINIMUM = { gabung: 160, benar: 80, salah: 80, mulai: 300, podium: 1000 }

/*
 * Bunyi pertama bisa dipicu oleh timer atau Realtime, bukan sentuhan langsung.
 * Peramban hanya membuka AudioContext pada interaksi pengguna, jadi konteks
 * disiapkan sekali pada sentuhan/tombol pertama — bukan menunggu efek pertama.
 */
let pembukaTerpasang = false

function pasangPembukaAudio() {
  if (pembukaTerpasang || typeof window === 'undefined') return
  pembukaTerpasang = true

  const buka = () => {
    ambilKonteks()
    window.removeEventListener('pointerdown', buka)
    window.removeEventListener('keydown', buka)
  }

  window.addEventListener('pointerdown', buka, { passive: true })
  window.addEventListener('keydown', buka)
}

pasangPembukaAudio()

export function mainkanEfek(nama) {
  const bunyi = EFEK[nama]
  if (!bunyi) return

  const sekarang = Date.now()
  const terakhir = waktuTerakhir.get(nama) || 0
  if (sekarang - terakhir < (JEDA_MINIMUM[nama] || 0)) return
  waktuTerakhir.set(nama, sekarang)

  const ctx = ambilKonteks()
  if (!ctx) return

  try {
    bunyi(ctx)
  } catch {
    /* audio diblokir peramban — permainan tetap berjalan tanpa suara */
  }
}

export default mainkanEfek
