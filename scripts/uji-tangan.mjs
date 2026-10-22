/**
 * Peta ASCII badan-1.png & kepala-1.png — memvisualkan warna per blok
 * supaya letak tangan / mata / mulut terbaca tanpa mendecak-pass.
 *  '.' transparan   '#' gelap   'B' biru   'W' putih/terang
 *  'R' merah        'Y' emas    '?' warna lain
 */
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

const AKAMBANG_ALPHA = 16

function bacaChunk(buffer) {
  const tanda = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  if (!buffer.subarray(0, 8).equals(tanda)) throw new Error('tanda PNG tidak valid')
  let offset = 8
  let ihdr = null
  const idat = []
  while (offset + 8 <= buffer.length) {
    const panjang = buffer.readUInt32BE(offset)
    const jenis = buffer.toString('latin1', offset + 4, offset + 8)
    const mulai = offset + 8
    if (jenis === 'IHDR') {
      ihdr = { width: buffer.readUInt32BE(mulai), height: buffer.readUInt32BE(mulai + 4) }
    } else if (jenis === 'IDAT') {
      idat.push(buffer.subarray(mulai, mulai + panjang))
    }
    offset = mulai + panjang + 4
  }
  return { ihdr, idat }
}

function gautFilter(raw, width, height, bpp) {
  const stride = width * bpp
  const keluar = new Uint8Array(stride * height)
  const pos = new Uint8Array(stride)
  const prev = new Uint8Array(stride)
  let kursor = 0
  for (let y = 0; y < height; y += 1) {
    const filter = raw[kursor]
    kursor += 1
    pos.set(raw.subarray(kursor, kursor + stride), 0)
    kursor += stride
    for (let x = 0; x < stride; x += 1) {
      const a = x >= bpp ? pos[x - bpp] : 0
      const b = prev[x]
      const c = x >= bpp ? prev[x - bpp] : 0
      let nilai = pos[x]
      if (filter === 1) nilai = (nilai + a) & 0xff
      else if (filter === 2) nilai = (nilai + b) & 0xff
      else if (filter === 3) nilai = (nilai + ((a + b) >> 1)) & 0xff
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a)
        const pb = Math.abs(p - b)
        const pc = Math.abs(p - c)
        nilai = (nilai + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff
      }
      pos[x] = nilai
    }
    keluar.set(pos, y * stride)
    prev.set(pos, 0)
  }
  return keluar
}

function dekode(nama) {
  const buffer = readFileSync(nama)
  const { ihdr, idat } = bacaChunk(buffer)
  return { w: ihdr.width, h: ihdr.height, d: gautFilter(inflateSync(Buffer.concat(idat)), ihdr.width, ihdr.height, 4) }
}

function lambang(r, g, b) {
  if (r <= 80 && g <= 80 && b <= 90) return '#'
  if (b > 110 && b > r + 25) return 'B'
  if (r > 150 && g < 110 && b < 110) return 'R'
  if (r >= 200 && g >= 170 && b <= 120) return 'Y'
  if (r >= 215 && g >= 215 && b >= 200) return 'W'
  return '?'
}

function peta(nama, langkah) {
  const { w, h, d } = dekode(nama)
  console.log(`\n== ${nama} (${w}x${h}) langkah ${langkah} ==`)
  const kelasX = Math.ceil(w / langkah)
  const kelasY = Math.ceil(h / langkah)
  const hitung = new Map()
  const ambil = (kx, ky) => `${kx},${ky}`
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4
      if (d[i + 3] <= AKAMBANG_ALPHA) continue
      const k = ambil((x / langkah) | 0, (y / langkah) | 0)
      hitung.set(k, (hitung.get(k) || 0) + 1)
    }
  }
  const rasio = langkah * langkah * 0.5
  for (let ky = 0; ky < kelasY; ky += 1) {
    let baris = ''
    for (let kx = 0; kx < kelasX; kx += 1) {
      const n = hitung.get(ambil(kx, ky)) || 0
      if (n === 0) {
        baris += ' '
        continue
      }
      /* Warna dominan: periksa piksel tengah blok, pilih mayoritas sederhana via
         sampel 5 piksel (tengah + 4 diagonal) supaya outline ikut terbaca. */
      const cx = (kx + 0.5) * langkah
      const cy = (ky + 0.5) * langkah
      const sampel = [
        [cx, cy],
        [kx * langkah + 1, cy],
        [Math.min(w - 1, (kx + 1) * langkah - 1), cy],
        [cx, ky * langkah + 1],
        [cx, Math.min(h - 1, (ky + 1) * langkah - 1)],
      ]
      const skor = {}
      for (const [sx, sy] of sampel) {
        const iX = ((sy | 0) * w + (sx | 0)) * 4
        if (d[iX + 3] <= AKAMBANG_ALPHA) continue
        const k = lambang(d[iX], d[iX + 1], d[iX + 2])
        skor[k] = (skor[k] || 0) + 1
      }
      let terbaik = '?'
      let terBanyak = 0
      for (const [k, v] of Object.entries(skor)) if (v > terBanyak) { terbaik = k; terBanyak = v }
      baris += terbaik
    }
    void rasio
    console.log(`${String(ky * langkah).padStart(3)}|${baris}`)
  }
}

peta('src/assets/karakter/kepala-1.png', 3)
peta('src/assets/karakter/mata-1.png', 3)
peta('src/assets/karakter/mata-2.png', 3)
peta('src/assets/karakter/mata-3.png', 3)
peta('src/assets/karakter/badan-1.png', 4)

/* --- fokus lengan badan-1: baris 118..172, langkah 2, dengan penggaris kolom --- */
const badan2 = dekode('src/assets/karakter/badan-1.png')
console.log(`\n== badan-1 zona lengan y118..172 (langkah 2), kolom = x/2 ==`)
const mulaiY = 118
const akhirY = 172
for (let y = mulaiY; y < akhirY; y += 2) {
  let baris = ''
  for (let x = 0; x < badan2.w; x += 2) {
    let hitam = 0
    let putih = 0
    for (let dy = 0; dy < 2; dy += 1) {
      const i = ((y + dy) * badan2.w + x) * 4
      for (let dx = 0; dx < 2; dx += 1) {
        const j = i + dx * 4
        if (badan2.d[j + 3] <= AKAMBANG_ALPHA) continue
        const [r, g, b] = [badan2.d[j], badan2.d[j + 1], badan2.d[j + 2]]
        if (r >= 215 && g >= 215 && b >= 195) putih += 1
        else if (r <= 85 && g <= 85 && b <= 95) hitam += 1
      }
    }
    baris += putih > 1 ? 'W' : hitam > 1 ? '#' : '.'
  }
  console.log(`${String(y).padStart(3)}|${baris}`)
}
/* penggaris posisi x supaya mudah mencocokkan */
const skala = 2
const ruler = '    ' + Array.from({ length: 44 }, (_, i) => (i % 5 === 0 ? String((i * skala) / 10 % 10) : ' ')).join('')
console.log(ruler)
