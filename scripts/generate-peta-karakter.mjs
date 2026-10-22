/**
 * ============================================================================
 * Pemindai aset "karakter 2d/5" — menghasilkan peta bounding-box transparan.
 * ============================================================================
 * Mengapa perlu? Bagian karakter (kepala, mata, baju, tangan, kaki, aksesori)
 * diekspor sebagai kanvas besar dengan area kosong transparan di sekitarnya.
 * Untuk menyusun karakter lewat CSS (layer tempel), komponen butuh tahu:
 *   - ukuran kanvas tiap PNG (w, h),
 *   - kotak inang/isi (bbox) — area berisi piksel tidak-transparan.
 *
 * Dari dua angka itu, komponen menghitung offset CSS (persen) sehingga bagian
 * yang tampak persis menempati slot yang ditentukan di characterRegistry —
 * tanpa nebak-nebak posisi.
 *
 * Penanganan:
 *   - Mendukung PNG 8-bit: colorType 6 (RGBA) atau 2 (RGB, dianggap opak).
 *   - Interlaced / bitDepth != 8 / colorType lain  -> langkahi (bbox = kanvas
 *     penuh) dan diberi peringatan, kode tetap jalan.
 *
 * Jalankan ulang setiap kali potongan karakter diubah:
 *   node scripts/generate-peta-karakter.mjs
 * ============================================================================
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import path from 'node:path'

const TUJUAN = path.join(process.cwd(), 'src', 'assets')

/* Folder yang dipindai: salinan aset yang ikut repo (src/assets/karakter).
 * Salinan asalnya "karakter 2d/5" yang di-gitignore; salin manual bila ada
 * potongan baru:  Copy-Item 'karakter 2d\5\*.png' 'src\assets\karakter'
 * lalu jalankan ulang skrip ini.                                              */
const SUMBER = path.join(process.cwd(), 'src', 'assets', 'karakter')

/* ------------------------- Dekoder PNG minimalis ------------------------- */

/** Baca chunk IHDR + gabung seluruh IDAT. */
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
    const akhir = mulai + panjang

    if (jenis === 'IHDR') {
      ihdr = {
        width: buffer.readUInt32BE(mulai),
        height: buffer.readUInt32BE(mulai + 4),
        bitDepth: buffer[mulai + 8],
        colorType: buffer[mulai + 9],
        interlace: buffer[mulai + 12],
      }
    } else if (jenis === 'IDAT') {
      idat.push(buffer.subarray(mulai, akhir))
    }
    offset = akhir + 4 // +4crc
  }
  return { ihdr, idat }
}

/**
 * Gaut filter bawaan PNG (0-4) tiap baris sehingga piksel bisa dibaca.
 * Mengembalikan Uint8Array tanpa byte filter.
 */
function gautFilter(raw, width, height, bpp) {
  const stride = width * bpp
  const keluar = new Uint8Array(stride * height)
  const pos = new Uint8Array(stride) // baris aktif
  const prev = new Uint8Array(stride) // baris sebelumnya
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
        const kandidat = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
        nilai = (nilai + kandidat) & 0xff
      }
      pos[x] = nilai
      keluar[y * stride + x] = nilai
    }
    prev.set(pos, 0)
  }
  return { piksel: keluar, stride }
}

/** Kembalikan {w,h,bbox} dari satu PNG. bbox dihitung dari alpha > ambang. */
function analisaPNG(buffer) {
  const { ihdr, idat } = bacaChunk(buffer)
  if (!ihdr) throw new Error('chunk IHDR tidak ditemukan')
  const { width, height, bitDepth, colorType, interlace } = ihdr
  if (interlace !== 0) throw new Error('PNG interlaced tidak didukung')
  if (bitDepth !== 8) throw new Error(`bitDepth ${bitDepth} tidak didukung`)
  if (colorType !== 6 && colorType !== 2) throw new Error(`colorType ${colorType} tidak didukung`)

  const bpp = colorType === 6 ? 4 : 3
  const { piksel } = gautFilter(inflateSync(Buffer.concat(idat)), width, height, bpp)

  const alphaIndex = colorType === 6 ? 3 : null
  const ambang = 16
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  let transparan = 0
  let opak = 0

  for (let y = 0; y < height; y += 1) {
    const baris = y * (width * bpp)
    for (let x = 0; x < width; x += 1) {
      const alpha = alphaIndex === null ? 255 : piksel[baris + x * bpp + alphaIndex]
      if (alpha <= ambang) {
        transparan += 1
      } else {
        opak += 1
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }

  const kosong = maxX === -1
  return {
    w: width,
    h: height,
    // Bagian berisi tinta (piksel terlihat): selalu dibulatkan ke dinding pixel.
    bbox: kosong
      ? { x: 0, y: 0, w: width, h: height }
      : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
    statistik: { opak, transparan },
  }
}

/* -------------------------------- Eksekusi -------------------------------- */

const hasil = {}
const catatan = []
for (const nama of readdirSync(SUMBER).filter((f) => f.endsWith('.png'))) {
  try {
    hasil[nama] = analisaPNG(readFileSync(path.join(SUMBER, nama)))
    const { w, h, bbox } = hasil[nama]
    const persen = ((hasil[nama].statistik.opak / (w * h)) * 100).toFixed(1)
    console.log(
      `${nama.padEnd(16)} kanvas ${w}x${h}  isi x=${bbox.x} y=${bbox.y} w=${bbox.w} h=${bbox.h}  (opak ${persen}%)`,
    )
  } catch (tertangkap) {
    catatan.push(`${nama}: ${tertangkap.message}`)
    // Fallback aman: anggap seluruh kanvas adalah isi.
    hasil[nama] = { w: 0, h: 0, bbox: { x: 0, y: 0, w: 1, h: 1 }, gagal: tertangkap.message }
  }
}
if (catatan.length) console.warn('\nTerlewati:', catatan.join('\n  '))

mkdirSync(TUJUAN, { recursive: true })
const berkas = path.join(TUJUAN, 'peta-karakter.json')
writeFileSync(berkas, `${JSON.stringify(hasil, null, 2)}\n`, 'utf8')
console.log(`\nPeta ditulis ke src/assets/peta-karakter.json (${Object.keys(hasil).length} aset)`)
