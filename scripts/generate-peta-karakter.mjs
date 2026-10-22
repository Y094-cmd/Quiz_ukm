/**
 * ============================================================================
 * Generator aset karakter folder 10 (sheet → potongan penuan per-bagi).
 * ============================================================================
 * Folder "karakter 2d/10" berisi SATU karakter utuh yang dipotong pada kanvas
 * bersama 409x610: KEPALA (3 varian di pita atas), MATA (3 ekspresi kolom),
 * AKSESORIS (beberapa barang berserakan), BADAN DAN KAKI (badan + sepatu,
 * mataposisi ASLI). Tiap sheet membawa tulisan label kecil yang harus dibuang.
 *
 * Skrip ini:
 *   1. mendekode tiap PNG (8-bit RGBA/RGB non-interlace),
 *   2. membuka komponen tinta (flood fill 4-arah) pada sheet,
 *   3. menggabungkan komponen menjadi klaster (jako<10px) lalu MENGANGKAT
 *      label teks (komponen pendek-lebar di dasar klaster) dan menulis
 *      potongan PNG kecil yang rapikan ke src/assets/karakter/,
 *   4. menyalin BADAN DAN KAKI.png apa adanya (posisi aslinya sudah benar),
 *   5. menulis peta-karakter.json: ukuran+bbox tiap berkas + "susunan" slot
 *      otomatis (kepala menumpuk di badan, mata di wajah, aksesori di leher).
 *
 * Jalankan ulang bila sheet berubah:   node scripts/generate-peta-karakter.mjs
 * ============================================================================
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { inflateSync, deflateSync } from 'node:zlib'
import path from 'node:path'

const SUMBER_AKAR = path.join(process.cwd(), 'karakter 2d', '10')
const TUJUAN = path.join(process.cwd(), 'src', 'assets', 'karakter')
const PETA_JSON = path.join(process.cwd(), 'src', 'assets', 'peta-karakter.json')

const AKAMBANG_ALPHA = 16
const JENBUR_GAP_KLASTER = 10 /* px — maks jarak antar-komponen dianggap satu klaster */
const TINGGI_MAKS_TEKS = 34 /* px — batas tinggi tulisan label (tulisan tangan besar ~22-30px) */

/* Tuning komposisi (dipuji visual lewat halaman #/karakter):
 *  - SKALA_KEPALA : kepala seadanya (114px) terlalu kecil mengimbangi torso
 *    (174px); seni asli memakai rasio ~0,9 → kepala dibesar-besarkan.
 *  - TUMPAK_KEPALA: px dagu menyalip ke arah leher badan.
 *  - ANGGENT_SEPATU: sepatu diangkat menghampiri torso (celah 40px bekas zona
 *    label di sheet membuatnya tampak melayang). */
const SKALA_KEPALA = 1.38
/* Kepala turun: dagu menumpuk kepala-kubah badan supaya tidak tampak mengapung. */
const TUMPAK_KEPALA = 20
/* Mata overlay menutup penuh mata asli kepala (art y≈9..33 dari atas kepala),
 * biar tiap ekspresi memakai satu set mata saja tanpa bayangan ganda. */
const PORSI_MATA = 0.08
const ANGGENT_SEPATU = 40

/**
 * Daerah tulisan yang MENEMPEL ke gambar (satu komponen) sehingga tak bisa
 * dibuang lewat filter komponen — dihapus manual memakai rect koordinat sheet.
 * [x1, y1, x2, y2] inklusif; koordinat kanvas asli 409x610 tiap sheet.
 */
const HAPUS_TULISAN = {
  'MATA.png': [
    [40, 198, 139, 225], /* 'Mata Diam' di bawah baris-1 */
    [40, 269, 140, 289], /* label baris-2 (bridging baris 2-3) */
    [39, 336, 140, 357], /* label baris-3 */
  ],
  'BADAN DAN KAKI.png': [
    [245, 484, 357, 503], /* 'Badan Modular' (dua kata) di bawah torso */
    [238, 583, 367, 600], /* 'Sepatu & Kaki' di bawah sepatu (y584-598) */
  ],
  'AKSESORIS.png': [
    [200, 233, 396, 256], /* label senter 'Aksesori Ajaib (Senter Pembesar)' */
    [7, 412, 194, 458], /* label baling-baling & pintu (2 baris y412-458) */
    [7, 404, 56, 411], /* teks baris-1: kiri */
    [56, 405, 194, 411], /* teks baris-1: tengah+kanan — pintu & rotor kehilangan ≤7 baris dasar */
    [28, 484, 162, 503], /* label 'Aksesori (Dorayaki)' di bawah dorayaki */
    [70, 546, 126, 570], /* tali label baris atas */
    [26, 569, 165, 603], /* tali label baris bawah */
  ],
}

/* --------------------------- Dekoder PNG --------------------------- */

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
      ihdr = {
        width: buffer.readUInt32BE(mulai),
        height: buffer.readUInt32BE(mulai + 4),
        bitDepth: buffer[mulai + 8],
        colorType: buffer[mulai + 9],
        interlace: buffer[mulai + 12],
      }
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

/** Dekode penuh RGBA (RGB juga diperluas ke RGBA opak). */
function dekodeRGBA(buffer) {
  const { ihdr, idat } = bacaChunk(buffer)
  if (!ihdr) throw new Error('IHDR hilang')
  const { width, height, bitDepth, colorType, interlace } = ihdr
  if (interlace !== 0) throw new Error('PNG interlace tak didukung')
  if (bitDepth !== 8) throw new Error(`bitDepth ${bitDepth} tak didukung`)
  if (colorType !== 6 && colorType !== 2) throw new Error(`colorType ${colorType} tak didukung`)
  const bpp = colorType === 6 ? 4 : 3
  const dasar = gautFilter(inflateSync(Buffer.concat(idat)), width, height, bpp)
  if (colorType === 6) return { w: width, h: height, piksel: dasar }

  const rgb = new Uint8Array(width * height * 4)
  for (let i = 0, j = 0; i < width * height; i += 1, j += 4) {
    rgb[j] = dasar[i * 3]
    rgb[j + 1] = dasar[i * 3 + 1]
    rgb[j + 2] = dasar[i * 3 + 2]
    rgb[j + 3] = 255
  }
  return { w: width, h: height, piksel: rgb }
}

/* --------------------------- Encoder PNG --------------------------- */

const TABEL_CRC = (() => {
  const tabel = new Int32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    tabel[n] = c
  }
  return tabel
})()

function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i += 1) c = TABEL_CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

function chunk(jenis, data) {
  const kepala = Buffer.alloc(4)
  kepala.writeUInt32BE(data.length, 0)
  const isi = Buffer.concat([Buffer.from(jenis, 'latin1'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(isi), 0)
  return Buffer.concat([kepala, isi, crc])
}

/** Tulis PNG RGBA 8-bit (filter 0 per baris) — sederhana & benar. */
function tulisPNGRGBA(w, h, rgba) {
  const dataIhdr = Buffer.alloc(13)
  dataIhdr.writeUInt32BE(w, 0)
  dataIhdr.writeUInt32BE(h, 4)
  dataIhdr[8] = 8 // bitDepth
  dataIhdr[9] = 6 // colorType RGBA
  // 10..12 kompresi/filter/interlace = 0

  const raw = Buffer.alloc(h * (1 + w * 4))
  for (let y = 0; y < h; y += 1) {
    raw[y * (4 * w + 1)] = 0 // filter none
    rgba.copy(raw, y * (4 * w + 1) + 1, y * w * 4, (y + 1) * w * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', dataIhdr),
    chunk('IDAT', deflateSync(raw, { level: 6 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/* --------------------- Pemisan (CSV CSV sheet) --------------------- */

/** Komponen tinta via BFS 4-arah. */
function komponenTinta(w, h, piksel) {
  const tandai = new Int32Array(w * h).fill(-1)
  const daftar = []
  const antrian = new Int32Array(w * h)
  for (let i = 0; i < w * h; i += 1) {
    if (tandai[i] !== -1 || piksel[i * 4 + 3] <= AKAMBANG_ALPHA) continue
    const id = daftar.length
    let kawal = 0
    let kudus = 0
    antrian[kudus++] = i
    tandai[i] = id
    let minX = w
    let minY = h
    let maxX = -1
    let maxY = -1
    let area = 0
    while (kawal < kudus) {
      const p = antrian[kawal++]
      const px = p % w
      const py = (p / w) | 0
      area += 1
      if (px < minX) minX = px
      if (px > maxX) maxX = px
      if (py < minY) minY = py
      if (py > maxY) maxY = py
      if (px > 0 && tandai[p - 1] === -1 && piksel[(p - 1) * 4 + 3] > AKAMBANG_ALPHA) {
        tandai[p - 1] = id
        antrian[kudus++] = p - 1
      }
      if (px < w - 1 && tandai[p + 1] === -1 && piksel[(p + 1) * 4 + 3] > AKAMBANG_ALPHA) {
        tandai[p + 1] = id
        antrian[kudus++] = p + 1
      }
      if (py > 0 && tandai[p - w] === -1 && piksel[(p - w) * 4 + 3] > AKAMBANG_ALPHA) {
        tandai[p - w] = id
        antrian[kudus++] = p - w
      }
      if (py < h - 1 && tandai[p + w] === -1 && piksel[(p + w) * 4 + 3] > AKAMBANG_ALPHA) {
        tandai[p + w] = id
        antrian[kudus++] = p + w
      }
    }
    void kawal
    daftar.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, area })
  }
  return daftar
}

/**
 * Buka sheet → klaster potongan siap pakai, tanpa label teks.
 * Langkah: komponen → buang komponen "tulisan" (pendek-lebar, apa pun posisinya:
 * tulisan tangan di sheet ini tinggi 14-34px with rasio lebar >= 2,2) →
 * grupkan sisanya yang jaraknya <= GAP → bila opts.satu (kepala), pecah lagi
 * dengan gap super-ketat lalu hanya simpan sub-grup TERBESAR (membuang leher
 * kalung/lonceng yang menempel longgar di bawah wajah).
 */
function bongkarSheet(w, h, piksel, opts = {}) {
  const komponen = komponenTinta(w, h, piksel)
  if (opts.debug) {
    console.log(`  [debug komponen ${komponen.length}]`)
    komponen.forEach((c, i) =>
      console.log(`   #${i} x=${c.x} y=${c.y} w=${c.w} h=${c.h} area=${c.area} rasio=${(c.w / c.h).toFixed(1)}`),
    )
  }
  const lebar = komponen.length
  const induk = komponen.map((_, i) => i)
  const cari = (i) => (induk[i] === i ? i : (induk[i] = cari(induk[i])))
  const gap = opts.gap ?? JENBUR_GAP_KLASTER

  for (let i = 0; i < lebar; i += 1) {
    for (let j = i + 1; j < lebar; j += 1) {
      const a = komponen[i]
      const b = komponen[j]
      const jarakX = Math.max(0, Math.max(b.x - (a.x + a.w - 1), a.x - (b.x + b.w - 1)))
      const jarakY = Math.max(0, Math.max(b.y - (a.y + a.h - 1), a.y - (b.y + b.h - 1)))
      if (jarakX <= gap && jarakY <= gap) induk[cari(i)] = cari(j)
    }
  }

  const klaster = new Map()
  for (let i = 0; i < lebar; i += 1) {
    const k = cari(i)
    if (!klaster.has(k)) klaster.set(k, [])
    klaster.get(k).push(i)
  }

  const hasil = []
  for (const anggota of klaster.values()) {
    if (anggota.length === 1 && komponen[anggota[0]].area < 160) continue /* debu */
    const konten = anggota.map((i) => komponen[i])
    const kotak = konten.reduce(
      (kotak, c) => ({
        x: Math.min(kotak.x, c.x),
        y: Math.min(kotak.y, c.y),
        x2: Math.max(kotak.x2, c.x + c.w - 1),
        y2: Math.max(kotak.y2, c.y + c.h - 1),
      }),
      { x: w, y: h, x2: -1, y2: -1 },
    )

    /* Buang label: (DINONAKTIFKAN) filter rasio makan item rata seperti
     * dorayaki — pemangkasan tulisan kini penuh lewat daftar HAPUS_TULISAN. */
    let isi = konten
    if (isi.length === 0) continue /* seluruh klaster cuma tulisan */

    /* Mode "satu" (KEPALA): pecah sub-grup dengan gap super-ketat lalu hanya
     * simpan sub-grup terbesar — memisahkan leher/kalung yang menempel longgar. */
    if (opts.satu && isi.length >= 2) {
      const indukSub = isi.map((_, i) => i)
      const cariSub = (i) => (indukSub[i] === i ? i : (indukSub[i] = cariSub(indukSub[i])))
      for (let i = 0; i < isi.length; i += 1) {
        for (let j = i + 1; j < isi.length; j += 1) {
          const a = isi[i]
          const b = isi[j]
          const jarakX = Math.max(0, Math.max(b.x - (a.x + a.w - 1), a.x - (b.x + b.w - 1)))
          const jarakY = Math.max(0, Math.max(b.y - (a.y + a.h - 1), a.y - (b.y + b.h - 1)))
          if (jarakX <= 1 && jarakY <= 1) indukSub[cariSub(i)] = cariSub(j)
        }
      }
      const subGrup = new Map()
      isi.forEach((c, i) => {
        const k = cariSub(i)
        if (!subGrup.has(k)) subGrup.set(k, [])
        subGrup.get(k).push(c)
      })
      let terbaik = null
      let areaTerbaik = -1
      for (const grup of subGrup.values()) {
        const a = grup.reduce((n, c) => n + c.area, 0)
        if (a > areaTerbaik) {
          areaTerbaik = a
          terbaik = grup
        }
      }
      isi = terbaik
    }

    const area = isi.reduce((n, c) => n + c.area, 0)
    if (area < 400) continue /* sisa cuma label → seluruh klaster berlabel, ambil apa adanya? diabaikan */

    const kotakMurni = isi.reduce(
      (kotak, c) => ({
        x: Math.min(kotak.x, c.x),
        y: Math.min(kotak.y, c.y),
        x2: Math.max(kotak.x2, c.x + c.w - 1),
        y2: Math.max(kotak.y2, c.y + c.h - 1),
      }),
      { x: w, y: h, x2: -1, y2: -1 },
    )
    hasil.push({
      x: kotakMurni.x,
      y: kotakMurni.y,
      w: kotakMurni.x2 - kotakMurni.x + 1,
      h: kotakMurni.y2 - kotakMurni.y + 1,
      area,
    })
  }
  return hasil.sort((a, b) => a.y - b.y || a.x - b.x)
}

/** Pungut layering RGBA sub-kotak (sesuai bbox klaster). */
function panenRGBA(kt, w, k, kotak) {
  const keluar = Buffer.alloc(kotak.w * kotak.h * 4)
  for (let y = 0; y < kotak.h; y += 1) {
    for (let x = 0; x < kotak.w; x += 1) {
      const dari = ((kotak.y + y) * w + kotak.x + x) * 4
      const ke = (y * kotak.w + x) * 4
      if (kt[dari + 3] > AKAMBANG_ALPHA) {
        keluar[ke] = kt[dari]
        keluar[ke + 1] = kt[dari + 1]
        keluar[ke + 2] = kt[dari + 2]
        keluar[ke + 3] = kt[dari + 3]
      }
    }
  }
  return keluar
}

/* ------------------------------ Eksekusi ------------------------------ */

mkdirSync(TUJUAN, { recursive: true })
for (const lama of readdirSync(TUJUAN).filter((f) => f.endsWith('.png'))) {
  rmSync(path.join(TUJUAN, lama))
}

const peta = {}
const berkasPadanan = []

function bacaSheet(nama) {
  const buffer = readFileSync(path.join(SUMBER_AKAR, nama))
  const konten = dekodeRGBA(buffer)

  /* Hapus daerah tulisan menempel SEBELUM apapun — berlaku seragam untuk
   * sheet apapun yang memuat rect-nya. */
  for (const [x1, y1, x2, y2] of HAPUS_TULISAN[nama] ?? []) {
    for (let y = Math.max(0, y1); y <= Math.min(konten.h - 1, y2); y += 1) {
      for (let x = Math.max(0, x1); x <= Math.min(konten.w - 1, x2); x += 1) {
        konten.piksel[(y * konten.w + x) * 4 + 3] = 0
      }
    }
  }
  return konten
}

/* ---- 1. BADAN DAN KAKI — juga dipecah (ada label "Badan Modular", dst.) —
 *    potongan badan + sepatu diberi slot NATIVE (posisi asal kanvas), jadi
 *    menumpuk 1:1 hasilnya persis seperti seniman menggambar. --------------- */
const NAMA_BADAN = 'BADAN DAN KAKI.png'
const badan = bacaSheet(NAMA_BADAN)
const badanKlaster = bongkarSheet(badan.w, badan.h, badan.piksel, { debug: process.env.UJI_DEBUG === '1' })

const SUSUNAN_BADAN = {}
console.log(`\n== ${NAMA_BADAN} → ${badanKlaster.length} potongan ==`)
badanKlaster.forEach((kotak, indeks) => {
  const namaPotongan = `badan-${indeks + 1}.png`
  writeFileSync(
    path.join(TUJUAN, namaPotongan),
    tulisPNGRGBA(kotak.w, kotak.h, panenRGBA(badan.piksel, badan.w, badan.h, kotak)),
  )
  peta[namaPotongan] = {
    w: kotak.w,
    h: kotak.h,
    bbox: { x: 0, y: 0, w: kotak.w, h: kotak.h },
    statistik: { sumber: `karakter 2d/10/${NAMA_BADAN} @x${kotak.x} y${kotak.y}`, posisiAsal: kotak },
  }
  /* Slot native: kembalikan potongan TEPAT ke posisi asalnya di kanvas.
   * Sepatu (potongan kedua) diangkat menghampiri torso — celah 40px bekas
   * zona label membuatnya tampak melayang. */
  const ySepatu = badanKlaster.length === 2 && indeks === 1 ? kotak.y - ANGGENT_SEPATU : kotak.y
  SUSUNAN_BADAN[namaPotongan] = { x: kotak.x, y: ySepatu, width: kotak.w }
  console.log(
    `  ${namaPotongan.padEnd(18)} ${String(kotak.w).padStart(3)}x${String(kotak.h).padStart(3)}  asal x=${kotak.x} y=${kotak.y}`,
  )
})

/* Referensi untuk susunan kepala/mata/aksesori: modul badan paling besar
 * (ink terluas) = torso, ink paling bawah = kaki. */
const modulBadan = [...badanKlaster].sort((a, b) => b.w * b.h - a.w * a.h)[0]
const pusatBadanX = modulBadan.x + modulBadan.w / 2
const Y_BADAN = modulBadan.y

/* ---- 2. Sheet: KEPALA / MATA / AKSESORIS → potongan per klaster. ---- */
const SUSUNAN_HEBUL = { kepala: {}, mata: {}, aksesori: {} }
void 0

/* Piksel tiap potongan disimpan — dipakai pengukuran centroid mata saat
 * penataan (lihat bagian 3). */
const PIKSEL_POTONGAN = {}

const DAFTAR_SHEET = [
  { nama: 'KEPALA.png', prefiks: 'kepala', gap: 10 },
  { nama: 'MATA.png', prefiks: 'mata', gap: 26 }, /* pasangan mata berjarak 25px, baris ekspresi berjarak 27px */
  { nama: 'AKSESORIS.png', prefiks: 'aksesoris', gap: 10 },
]

/**
 * Hitung piksel MERAH (band kalung) pada satu baris rentang kolom [x1..x2].
 * Merah: r tinggi, g & b rendah — warna band #e60012-ish; lonceng emas & wajah
 * biru tak lolos ambang ini.
 */
function hitungBarisMerah(piksel, w, y, x1, x2) {
  let n = 0
  for (let x = x1; x <= x2; x += 1) {
    const i = (y * w + x) * 4
    if (piksel[i + 3] > AKAMBANG_ALPHA && piksel[i] >= 140 && piksel[i + 1] <= 100 && piksel[i + 2] <= 110) n += 1
  }
  return n
}

for (const { nama, prefiks, gap } of DAFTAR_SHEET) {
  const sheet = bacaSheet(nama)

  /* KEPALA / BADAN juga di-debug bila diminta lewat env UJI_DEBUG=1 */
  const klaster = bongkarSheet(sheet.w, sheet.h, sheet.piksel, {
    satu: prefiks === 'kepala',
    gap,
    debug: nama === 'AKSESORIS.png',
  })

  /* KEPALA: potong band kalung merah + lonceng di dasar tiap kepala — jejak
   * baris merah TERATAS dari bawah (kalung #e60012-ish) lalu batasi bbox. */
  if (prefiks === 'kepala') {
    for (const kotak of klaster) {
      let atasMerah = null
      let celah = 0
      let kena = false
      for (let y = kotak.y + kotak.h - 1; y >= kotak.y; y -= 1) {
        const merah = hitungBarisMerah(sheet.piksel, sheet.w, y, kotak.x, kotak.x + kotak.w - 1)
        if (merah >= kotak.w * 0.08) {
          atasMerah = y /* terus diperbarui → ujungnya baris merah paling atas */
          kena = true
          celah = 0
        } else if (kena) {
          celah += 1
          if (celah > 4) break /* 4 baris bebas merah berturut → band berakhir */
        }
      }
      if (atasMerah !== null) {
        /* Sisihkan 3 baris tambahan untuk sisa antialias band; dagu wajah
         * berada jauh di atas band sehingga aman tidak tersayat. */
        kotak.h = Math.max(20, atasMerah - kotak.y - 3)
      }
    }
  }

  console.log(`\n== ${nama} → ${klaster.length} potongan ==`)
  klaster.forEach((kotak, indeks) => {
    const namaPotongan = `${prefiks}-${indeks + 1}.png`
    const pikselPotongan = panenRGBA(sheet.piksel, sheet.w, sheet.h, kotak)
    writeFileSync(
      path.join(TUJUAN, namaPotongan),
      tulisPNGRGBA(kotak.w, kotak.h, pikselPotongan),
    )
    PIKSEL_POTONGAN[namaPotongan] = pikselPotongan
    peta[namaPotongan] = {
      w: kotak.w,
      h: kotak.h,
      bbox: { x: 0, y: 0, w: kotak.w, h: kotak.h },
      statistik: { sumber: `karakter 2d/10/${nama} @x${kotak.x} y${kotak.y}`, posisiAsal: kotak },
    }
    if (prefiks === 'kepala') SUSUNAN_HEBUL.kepala[namaPotongan] = kotak
    if (prefiks === 'mata') SUSUNAN_HEBUL.mata[namaPotongan] = kotak
    if (prefiks === 'aksesoris') SUSUNAN_HEBUL.aksesori[namaPotongan] = kotak
    console.log(
      `  ${namaPotongan.padEnd(18)} ${String(kotak.w).padStart(3)}x${String(kotak.h).padStart(3)}  asal x=${kotak.x} y=${kotak.y}`,
    )
  })
}

/* ---- 3. Susunan slot otomatis: kepala menumpuk badan, mata di wajah. ---- */
for (const [namaKepala, kotak] of Object.entries(SUSUNAN_HEBUL.kepala)) {
  const lebar = Math.round(kotak.w * SKALA_KEPALA)
  SUSUNAN_HEBUL.kepala[namaKepala] = {
    x: Math.round(pusatBadanX - lebar / 2),
    y: Math.round(Y_BADAN - kotak.h * SKALA_KEPALA + TUMPAK_KEPALA), /* tengkuk menyalip leher */
    width: lebar,
  }
}

/* ---- Penjodohan mata presisi (centroid tinta) ----
 * Centroid massa tinta gelap kiri/kanan mewakili pusat tiap mata. Slot mata
 * dihitung agar pasangan mata ekspresi menimpa persis pasangan mata asli di
 * wajah: skala = jarak antar-pusat mata asli ÷ jarak antar-pusat gambar
 * mata; posisinya = titik tengah massa mata asli. Ganti aset pun otomatis
 * pas, tanpa pin mengetak constanta buta-buta. */
function duaPusatTinta(piksel, w, h, mulaiBaris = 0) {
  const akhirBaris = Math.round(h * 0.45)
  const sisi = { kiri: { n: 0, x: 0, y: 0 }, kanan: { n: 0, x: 0, y: 0 } }
  for (let y = mulaiBaris; y < akhirBaris; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4
      if (piksel[i + 3] <= AKAMBANG_ALPHA) continue
      if (0.3 * piksel[i] + 0.59 * piksel[i + 1] + 0.11 * piksel[i + 2] > 85) continue
      const S = x < w / 2 ? sisi.kiri : sisi.kanan
      S.n += 1
      S.x += x
      S.y += y
    }
  }
  if (sisi.kiri.n === 0 || sisi.kanan.n === 0) return null
  const pusat = (s) => ({ x: s.x / s.n, y: s.y / s.n })
  return { kiri: pusat(sisi.kiri), kanan: pusat(sisi.kanan) }
}

const KEPALA_DASAR = SUSUNAN_HEBUL.kepala['kepala-1.png']
const INFO_KEPALA_1 = peta['kepala-1.png']
if (KEPALA_DASAR && INFO_KEPALA_1) {
  /* Lompati outline mahkota (8 baris teratas) agar tidak menimbang centroid. */
  const mataAsli = duaPusatTinta(
    PIKSEL_POTONGAN['kepala-1.png'],
    INFO_KEPALA_1.w,
    INFO_KEPALA_1.h,
    8,
  )
  const lebarMata = Math.round(KEPALA_DASAR.width * 0.58)
  const slotJatuh = () => ({
    x: Math.round(pusatBadanX - lebarMata / 2),
    y: Math.round(KEPALA_DASAR.y + KEPALA_DASAR.width * PORSI_MATA),
    width: lebarMata,
  })
  if (!mataAsli) {
    for (const namaMata of Object.keys(SUSUNAN_HEBUL.mata)) {
      SUSUNAN_HEBUL.mata[namaMata] = slotJatuh()
    }
    console.log('centroid mata asli gagal — slot mata memakai rumus PORSI')
  } else {
    const skalaKepala = KEPALA_DASAR.width / INFO_KEPALA_1.w
    const natKiri = {
      x: KEPALA_DASAR.x + mataAsli.kiri.x * skalaKepala,
      y: KEPALA_DASAR.y + mataAsli.kiri.y * skalaKepala,
    }
    const natKanan = {
      x: KEPALA_DASAR.x + mataAsli.kanan.x * skalaKepala,
      y: KEPALA_DASAR.y + mataAsli.kanan.y * skalaKepala,
    }
    const jarakNat = Math.hypot(natKanan.x - natKiri.x, natKanan.y - natKiri.y)
    const tengahNat = { x: (natKiri.x + natKanan.x) / 2, y: (natKiri.y + natKanan.y) / 2 }
    console.log(
      `mata asli: kiri (${natKiri.x.toFixed(0)},${natKiri.y.toFixed(0)}) kanan (${natKanan.x.toFixed(0)},${natKanan.y.toFixed(0)}) jarak ${jarakNat.toFixed(1)}`,
    )
    for (const namaMata of Object.keys(SUSUNAN_HEBUL.mata)) {
      const info = peta[namaMata]
      const pusatMata = duaPusatTinta(PIKSEL_POTONGAN[namaMata], info.w, info.h)
      if (!pusatMata || jarakNat === 0) {
        SUSUNAN_HEBUL.mata[namaMata] = slotJatuh()
        console.log(`${namaMata}: centroid gagal → slot PORSI`)
        continue
      }
      const jarakMata = Math.hypot(
        pusatMata.kanan.x - pusatMata.kiri.x,
        pusatMata.kanan.y - pusatMata.kiri.y,
      )
      /* Klem 0,5..1,25 mencegah skala meledak bila pengukuran nyeleneh. */
      const skalaMata = Math.min(1.25, Math.max(0.5, jarakNat / jarakMata))
      const tengahMata = {
        x: (pusatMata.kiri.x + pusatMata.kanan.x) / 2,
        y: (pusatMata.kiri.y + pusatMata.kanan.y) / 2,
      }
      SUSUNAN_HEBUL.mata[namaMata] = {
        x: Math.round(tengahNat.x - skalaMata * tengahMata.x),
        y: Math.round(tengahNat.y - skalaMata * tengahMata.y),
        width: Math.round(info.w * skalaMata),
      }
      console.log(
        `${namaMata}: skala ${skalaMata.toFixed(2)} → slot ${JSON.stringify(SUSUNAN_HEBUL.mata[namaMata])}`,
      )
    }
  }
}

/* Aksesori dipegang TANGAN (sarung tangan putih) — hasil pengukuran
 * uji-tangan: pusat sarung tangan kiri di kanvas ≈ (235, 420).
 * Item dipusatkan vertikal di tangan supaya setiap bentuk (pintu, senter,
 * dorayaki, kantong) duduk simetris di genggaman.
 * Lebar bawaan 64px, namun gambar asli tiap barang di sheet berbeda-skala
 * (pintu 39px, dorayaki 98px, senter 137px), jadi sebagian butuh koreksi:
 * wajib membesar agar terbaca atau mengecil agar tidak raksasa. */
const PUSAT_TANGAN = { x: 235, y: 420 }
const LEBAR_AKSESORI_BAWAAN = 64
const LEBAR_AKSESORI_KHUSUS = {
  'aksesoris-2.png': 48, /* pintu kecil di sheet — jangan jadi raksasa */
  'aksesoris-4.png': 92, /* dorayaki datar & lebar — besar-besarkan agar terlihat */
  'aksesoris-5.png': 72, /* tali & kantong: sedikit lebih lega */
}
for (const [nama, kotak] of Object.entries(SUSUNAN_HEBUL.aksesori)) {
  const lebar = LEBAR_AKSESORI_KHUSUS[nama] ?? LEBAR_AKSESORI_BAWAAN
  const skala = lebar / kotak.w
  SUSUNAN_HEBUL.aksesori[nama] = {
    x: Math.round(PUSAT_TANGAN.x - lebar / 2),
    y: Math.round(PUSAT_TANGAN.y - (kotak.h * skala) / 2),
    width: lebar,
  }
}

/* ---- 4. Tulis peta + susunan ke peta-karakter.json. ---- */
const keluaran = {
  ...peta,
  susunan: {
    kanvas: { w: badan.w, h: badan.h },
    badan: SUSUNAN_BADAN,
    kepala: SUSUNAN_HEBUL.kepala,
    mata: SUSUNAN_HEBUL.mata,
    aksesori: SUSUNAN_HEBUL.aksesori,
  },
}
writeFileSync(PETA_JSON, JSON.stringify(keluaran, null, 1) + '\n')
console.log(`\npeta + susunan ditulis ke src/assets/peta-karakter.json (${Object.keys(peta).length} berkas)`)

/* ---- 5. Halaman QA lokal: doll langsung dirakit + galeri potongan. ---- */
const semuaPotongan = Object.entries(peta).filter(([nama]) => nama !== NAMA_BADAN && !nama.includes(' '))
const sus = keluaran.susunan
const gaya = (slot) =>
  `position:absolute;left:${((slot.x / sus.kanvas.w) * 100).toFixed(3)}%;top:${((slot.y / sus.kanvas.h) * 100).toFixed(3)}%;` +
  `width:${((slot.width / sus.kanvas.w) * 100).toFixed(3)}%;height:${((slot.width / sus.kanvas.h) * 100).toFixed(3)}%;`

const badanLayer = Object.entries(sus.badan)
  .map(
    ([berkas, slot]) =>
      `<img src="${encodeURI(`.//src/assets/karakter/${berkas}`)}" style="${gaya(slot)}" onerror="this.style.outline='2px solid red'">`,
  )
  .join('')
const kepalaLayer = Object.entries(sus.kepala)
  .map(
    ([berkas, slot]) =>
      `<img src="${encodeURI(`.//src/assets/karakter/${berkas}`)}" style="${gaya(slot)}" onerror="this.style.outline='2px solid red'">`,
  )
  .join('')
const mataLayer = Object.entries(sus.mata)
  .map(
    ([berkas, slot]) =>
      `<img src="${encodeURI(`.//src/assets/karakter/${berkas}`)}" style="${gaya(slot)}" onerror="this.style.outline='2px solid red'">`,
  )
  .join('')

const galeri = semuaPotongan
  .map(([berkas]) => {
    const data = peta[berkas]
    return `<figure style="display:inline-block;text-align:center;margin:6px;">
      <img src="${encodeURI(`.//src/assets/karakter/${berkas}`)}" style="width:96px;image-rendering:pixelated;background:repeating-conic-gradient(#1f2a44 0% 25%, #243050 0% 50%) 50%/16px 16px;border:1px solid #475569;">
      <figcaption style="font:10px monospace;color:#94a3b8;">${berkas} ${data.w}x${data.h}</figcaption>
    </figure>`
  })
  .join('\n')

const qa = `<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><title>QA potongan folder 10</title>
<style>
  body { background:#0f172a; color:#e2e8f0; font-family:system-ui; padding:24px; }
  .stage { position:relative; width:260px; aspect-ratio:${sus.kanvas.w}/${sus.kanvas.h}; background:
    radial-gradient(60% 40% at 50% 0%, rgba(139,92,246,.2), transparent 70%), #111827;
    border:1px solid rgba(148,163,184,.3); border-radius:14px; overflow:hidden; }
  .stage img { max-width:none; }
  .baris { display:flex; gap:24px; flex-wrap:wrap; }
  h3 { color:#94a3b8; margin:18px 0 8px; }
</style></head>
<body>
  <div class="baris">
    <div>
      <h3>Rakitan: badan + 3 kepala (cek tumpuk 1:1)</h3>
      <div class="stage">${badanLayer}${kepalaLayer}</div>
    </div>
    <div>
      <h3>Tambah mata (3 varian slot sama)</h3>
      <div class="stage">${badanLayer}${kepalaLayer}${mataLayer}</div>
    </div>
  </div>
  <h3>Galeri potongan hasil bongkar sheet</h3>
  ${galeri}
</body>
</html>
`
writeFileSync(path.join(process.cwd(), 'uji-aset.html'), qa, 'utf8')
console.log('uji-aset.html dibuat — buka http://localhost:5188/uji-aset.html untuk QA.')
