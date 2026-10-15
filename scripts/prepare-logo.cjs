/**
 * Menyiapkan berkas logo untuk aplikasi.
 *
 * Catatan penting: berkas logo.jpeg yang tersimpan berisi logo biru gelap
 * di atas latar hitam (nilai kanal tertinggi hanya R51 G93 B200, tidak ada
 * piksel putih). Karena itu latar hitam dijadikan transparan dan warnanya
 * dinormalkan ke biru brand CodeLabz, sementara bentuk logo tetap mengikuti
 * berkas asli.
 *
 * Keluaran:
 *   src/assets/codelabz-logo.png  lambang + wordmark
 *   src/assets/codelabz-mark.png  hanya lambang
 *   src/assets/codelabz-word.png  hanya wordmark "codeLabz;"
 */
const fs = require('fs')
const path = require('path')
const jpeg = require('jpeg-js')
const { PNG } = require('pngjs')

const BRAND = { r: 0x1a, g: 0x6f, b: 0xd6 }

const root = path.resolve(__dirname, '..')
const srcPath = path.join(root, 'logo.jpeg')
const outDir = path.join(root, 'src', 'assets')
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true })

const raw = jpeg.decode(fs.readFileSync(srcPath), { useTArray: true })
const { width, height } = raw
const data = raw.data
console.log('Sumber:', width, 'x', height)

// 1. Referensi kecerahan: persentil 95 dari piksel di atas derau,
//    supaya bagian tebal logo benar-benar opaque
const samples = []
for (let i = 0; i < data.length; i += 4) {
  const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
  if (lum > 15) samples.push(lum)
}
samples.sort((a, b) => a - b)
const refLum = samples[Math.floor(samples.length * 0.95)] || 1
console.log('Kecerahan p95:', refLum.toFixed(1), 'dari', samples.length, 'piksel')

// 2. Alpha dari kecerahan, warna diarahkan ke biru brand
const rowInk = new Array(height).fill(0)
const colInk = new Array(width).fill(0)

for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4
    const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
    let a = lum / refLum
    if (a < 0.12) a = 0 // buang derau JPEG pada area hitam
    else if (a > 0.85) a = 1
    const alpha = Math.round(a * 255)

    data[i] = BRAND.r
    data[i + 1] = BRAND.g
    data[i + 2] = BRAND.b
    data[i + 3] = alpha

    if (alpha > 90) {
      rowInk[y] += 1
      colInk[x] += 1
    }
  }
}

// 3. Batas konten
let yMin = 0
let yMax = height - 1
let xMin = 0
let xMax = width - 1
while (yMin < height && rowInk[yMin] < 3) yMin++
while (yMax > 0 && rowInk[yMax] < 3) yMax--
while (xMin < width && colInk[xMin] < 3) xMin++
while (xMax > 0 && colInk[xMax] < 3) xMax--
console.log('Konten: x', xMin, '..', xMax, 'y', yMin, '..', yMax)

// 4. Celah baris kosong terbesar = pemisah lambang dan wordmark
let gapStart = -1
let gapEnd = -1
let best = 0
let runStart = -1
for (let y = yMin; y <= yMax; y++) {
  if (rowInk[y] < 3) {
    if (runStart < 0) runStart = y
  } else if (runStart >= 0) {
    const run = y - runStart
    if (run > best) {
      best = run
      gapStart = runStart
      gapEnd = y
    }
    runStart = -1
  }
}
const splitY = gapStart >= 0 ? Math.round((gapStart + gapEnd) / 2) : -1
console.log('Celah:', gapStart, '..', gapEnd, 'pemisah y =', splitY)

// 5. Potong dan simpan
function save(rect, name) {
  const png = new PNG({ width: rect.w, height: rect.h })
  for (let y = 0; y < rect.h; y++) {
    for (let x = 0; x < rect.w; x++) {
      const src = ((rect.y + y) * width + (rect.x + x)) * 4
      const dst = (y * rect.w + x) * 4
      png.data[dst] = data[src]
      png.data[dst + 1] = data[src + 1]
      png.data[dst + 2] = data[src + 2]
      png.data[dst + 3] = data[src + 3]
    }
  }
  fs.writeFileSync(path.join(outDir, name), PNG.sync.write(png))
  console.log('Tersimpan', name, rect.w, 'x', rect.h)
}

const pad = 4
const fx = Math.max(0, xMin - pad)
const fy = Math.max(0, yMin - pad)
const fw = Math.min(width, xMax + pad) - fx
const fh = Math.min(height, yMax + pad) - fy

save({ x: fx, y: fy, w: fw, h: fh }, 'codelabz-logo.png')

if (splitY > fy) {
  save({ x: fx, y: fy, w: fw, h: splitY - fy }, 'codelabz-mark.png')
  save({ x: fx, y: splitY, w: fw, h: fy + fh - splitY }, 'codelabz-word.png')
}

console.log('Selesai')
