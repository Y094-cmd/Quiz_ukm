/**
 * uji-susun-komposit — rakit SEMUA lapisan mengikuti slot di peta-karakter.json
 * ke kanvas 409x610, tulis PNG hasilnya untuk cibara visual presisi:
 *   uji-susun-happy.png    (badan + sepatu + kepala-1 + mata-2)
 *   uji-susun-dorayaki.png (idem + aksesoris-4 di tangan)
 *   uji-susun-sedih.png    (badan + sepatu + kepala-1 + mata-3)
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { inflateSync, deflateSync } from 'node:zlib'

const peta = JSON.parse(readFileSync('src/assets/peta-karakter.json', 'utf8'))
const susunan = peta.susunan
const KW = susunan.kanvas.w
const KH = susunan.kanvas.h

/* --- dekoder/filter PNG (beda antar-berkas input), plus penulis PNG --- */
function bacaChunk(buffer) {
  const tanda = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  if (!buffer.subarray(0, 8).equals(tanda)) throw new Error('bukan PNG')
  let o = 8
  let ihdr = null
  const idat = []
  while (o + 8 <= buffer.length) {
    const L = buffer.readUInt32BE(o)
    const J = buffer.toString('latin1', o + 4, o + 8)
    const m = o + 8
    if (J === 'IHDR') ihdr = { w: buffer.readUInt32BE(m), h: buffer.readUInt32BE(m + 4) }
    else if (J === 'IDAT') idat.push(buffer.subarray(m, m + L))
    o = m + L + 4
  }
  return { ihdr, idat }
}

function gautFilter(raw, w, h, bpp) {
  const stride = w * bpp
  const out = new Uint8Array(stride * h)
  const pos = new Uint8Array(stride)
  const prev = new Uint8Array(stride)
  let k = 0
  for (let y = 0; y < h; y++) {
    const f = raw[k++]
    pos.set(raw.subarray(k, k + stride), 0)
    k += stride
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? pos[x - bpp] : 0
      const b = prev[x]
      const c = x >= bpp ? prev[x - bpp] : 0
      let v = pos[x]
      if (f === 1) v = (v + a) & 255
      else if (f === 2) v = (v + b) & 255
      else if (f === 3) v = (v + ((a + b) >> 1)) & 255
      else if (f === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255
      }
      pos[x] = v
    }
    out.set(pos, y * stride)
    prev.set(pos, 0)
  }
  return out
}

function dekode(nama) {
  const { ihdr, idat } = bacaChunk(readFileSync(nama))
  return { w: ihdr.w, h: ihdr.h, d: gautFilter(inflateSync(Buffer.concat(idat)), ihdr.w, ihdr.h, 4) }
}

/* beda:-over aba (sampel + ukuran sederhana), tulis PNG RGBA full */
function crc32(buf) {
  let c, t
  const tabel = []
  for (let n = 0; n < 256; n++) {
    c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    tabel[n] = c
  }
  let crc = 0xffffffff
  for (const B of buf) crc = tabel[(crc ^ B) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}
function potongChunk(jenis, isi) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(isi.length)
  const badan = Buffer.concat([Buffer.from(jenis, 'latin1'), isi])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(badan))
  return Buffer.concat([len, badan, crc])
}
function tulisPNG(w, h, d) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const stride = w * 4
  const raw = Buffer.alloc((stride + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0
    Buffer.from(d.buffer, d.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    potongChunk('IHDR', ihdr),
    potongChunk('IDAT', deflateSync(raw)),
    potongChunk('IEND', Buffer.alloc(0)),
  ])
}

/* --- kanvas kosong + render lapisan --- */
function buatKanvas() {
  return { w: KW, h: KH, d: new Uint8Array(KW * KH * 4) }
}
function render(k, gambar, slot) {
  const skala = slot.width / gambar.w
  const dw = Math.round(gambar.w * skala)
  const dh = Math.round(gambar.h * skala)
  const ox = Math.round(slot.x)
  const oy = Math.round(slot.y)
  for (let dy = 0; dy < dh; dy++) {
    const ky = oy + dy
    if (ky < 0 || ky >= k.h) continue
    const sy = Math.min(gambar.h - 1, Math.floor(dy / skala))
    for (let dx = 0; dx < dw; dx++) {
      const kx = ox + dx
      if (kx < 0 || kx >= k.w) continue
      const sx = Math.min(gambar.w - 1, Math.floor(dx / skala))
      const si = (sy * gambar.w + sx) * 4
      const al = gambar.d[si + 3]
      if (al <= 8) continue
      const ti = (ky * k.w + kx) * 4
      const ta = al / 255
      k.d[ti] = Math.round(gambar.d[si] * ta + k.d[ti] * (1 - ta))
      k.d[ti + 1] = Math.round(gambar.d[si + 1] * ta + k.d[ti + 1] * (1 - ta))
      k.d[ti + 2] = Math.round(gambar.d[si + 2] * ta + k.d[ti + 2] * (1 - ta))
      k.d[ti + 3] = Math.round(255 * ta + k.d[ti + 3] * (1 - ta))
    }
  }
}

function rakit(daftar) {
  const k = buatKanvas()
  for (const [berkas, kelompok] of daftar) {
    const g = dekode(`src/assets/karakter/${berkas}`)
    render(k, g, susunan[kelompok][berkas])
  }
  return k
}

function rakitKeterangan(k) {
  k.bubble = 'Hup! Melayang!'
}

/* komposisi 1: happy */
const k1 = rakit([
  ['badan-2.png', 'badan'],
  ['badan-1.png', 'badan'],
  ['kepala-1.png', 'kepala'],
  ['mata-2.png', 'mata'],
])
writeFileSync('uji-susun-happy.png', tulisPNG(k1.w, k1.h, k1.d))

/* komposisi 2: sedih */
const k2 = rakit([
  ['badan-2.png', 'badan'],
  ['badan-1.png', 'badan'],
  ['kepala-1.png', 'kepala'],
  ['mata-3.png', 'mata'],
])
writeFileSync('uji-susun-sedih.png', tulisPNG(k2.w, k2.h, k2.d))

/* komposisi 3: happy + dorayaki di tangan */
const k3 = rakit([
  ['badan-2.png', 'badan'],
  ['badan-1.png', 'badan'],
  ['kepala-1.png', 'kepala'],
  ['mata-2.png', 'mata'],
  ['aksesoris-4.png', 'aksesori'],
])
writeFileSync('uji-susun-dorayaki.png', tulisPNG(k3.w, k3.h, k3.d))

console.log('uji-susun-happy.png, uji-susun-sedih.png, uji-susun-dorayaki.png ditulis')
void rakitKeterangan
