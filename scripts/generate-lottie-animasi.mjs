/**
 * ============================================================================
 * Pembangkit animasi Lottie "Karakter Kahoot-style" (aset 2D).
 * ============================================================================
 * Menghasilkan tiga berkas JSON di src/assets/lottie/:
 *
 *   character-idle.json   — 'diam'   : napas pelan + kedipan mata (2 detik)
 *   character-jump.json   — 'lompat' : jongkok, melompat, mendarat memantul (1,6 detik)
 *   character-happy.json  — 'senang' : goyang kiri-kanan + kilau (2 detik)
 *
 * Keputusan teknis:
 *   - Kanvas 220x220, 60 fps, sehingga ip=0, op=jumlah frame.
 *   - Seluruh bentuk digambar berpusat di (0,0) dengan kaki pada y = 50.
 *     Transformasi lapisan memakai anchor [0,50] (titik kaki) supayamemantul
 *     dan menari terasa bertumpu pada tanah, bukan melayang.
 *   - Aturan tumpukan Lottie: elemen pertama pada array digambar paling atas
 *     (berlaku untuk layers maupun isi grup), jadi wajah selalu ditulis dulu,
 *     badan paling akhir.
 *   - Gaya visualnya meniru CharacterAvatar.jsx: sosok bulat aksen biru
 *     #38BDF8, garis luar gelap rgba(2,6,23,0.55), mata bulat dengan kilau
 *     putih — supaya nyambung dengan avatar SVG yang sudah ada.
 *
 * Jalankan ulang bila ingin mengubah animasi:
 *   node scripts/generate-lottie-animasi.mjs
 * ============================================================================
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const TUJUAN = path.join(process.cwd(), 'src', 'assets', 'lottie')

/* ------------------------------ Bahan warna ------------------------------ */

const WARNA = {
  badan: [0.2196, 0.7412, 0.9725, 1], // #38BDF8 — aksen default avatar peserta
  garis: [0.0078, 0.0235, 0.0902, 0.55], // rgba(2,6,23,0.55) — garis luar sosok
  tinta: [0.0588, 0.0863, 0.1647, 1], // #0F172A — mata dan mulut
  kilau: [0.9725, 0.9804, 0.9882, 1], // #F8FAFC — kilau pada mata
  kuning: [0.9804, 0.8, 0.0824, 1], // #FACC15 — taburan kilau
  koral: [0.9843, 0.4431, 0.5216, 1], // #FB7185
  sian: [0.1333, 0.8275, 0.9333, 1], // #22D3EE
}

/* ------------------------------ Alat bantu ------------------------------- */

const statis = (k) => ({ a: 0, k })

/** Lengkungan halus (ease in-out standar) untuk `dim` dimensi. */
const halus = (dim) => ({
  i: { x: Array(dim).fill(0.42), y: Array(dim).fill(1) },
  o: { x: Array(dim).fill(0.58), y: Array(dim).fill(0) },
})

/**
 * Ubah daftar pasangan [waktuFrame, nilai] menjadi properti animasi.
 * Keyframe terakhir cukup berisi waktu + nilai; setelah itu nilainya ditahan.
 * Supaya perulangan (loop) mulus, nilai pada keyframe akhir harus sama dengan
 * nilai pada frame 0.
 */
function danai(dim, pasangan) {
  return {
    a: 1,
    k: pasangan.map(([t, s], indeks) => {
      const kf = { t, s }
      if (indeks < pasangan.length - 1) Object.assign(kf, halus(dim))
      return kf
    }),
  }
}

/** Transform identitas milik grup bentuk. */
const transformGrup = () => ({
  ty: 'tr',
  p: statis([0, 0]),
  a: statis([0, 0]),
  s: statis([100, 100]),
  r: statis(0),
  o: statis(100),
  sk: statis(0),
  sa: statis(0),
})

/** Bentuk elips berisi warna; opsional diberi garis tepi 4px. */
function elipse(nm, pusat, ukuran, warnaIsi, warnaGaris = null) {
  const isi = [
    { ty: 'fl', nm: 'isi', c: statis(warnaIsi), o: statis(100), r: 1, hd: false },
  ]
  if (warnaGaris) {
    isi.unshift({
      ty: 'st',
      nm: 'garis-tepi',
      c: statis(warnaGaris),
      o: statis(100),
      w: statis(4),
      lc: 2,
      lj: 2,
      ml: 4,
      hd: false,
    })
  }
  return {
    ty: 'gr',
    nm: `grup-${nm}`,
    it: [{ ty: 'el', nm, p: statis(pusat), s: statis(ukuran), d: 1, hd: false }, ...isi, transformGrup()],
    hd: false,
  }
}

/** Kurva garis doyong — dipakai untuk mata senang berbentuk "^". */
function kurva(nm, v, o, i, warnaGaris, lebar = 4) {
  return {
    ty: 'gr',
    nm: `grup-${nm}`,
    hd: false,
    it: [
      { ty: 'sh', nm, ks: { a: 0, k: { c: false, v, o, i } }, hd: false },
      {
        ty: 'st',
        nm: 'garis-tepi',
        c: statis(warnaGaris),
        o: statis(100),
        w: statis(lebar),
        lc: 2,
        lj: 2,
        ml: 4,
        hd: false,
      },
      transformGrup(),
    ],
  }
}

/** Lapisan bentuk (ty: 4) dengan transformasi transformasi `ks`. */
function lapisan(ind, nm, ks, shapes, op) {
  return {
    ddd: 0,
    ind,
    ty: 4,
    nm,
    sr: 1,
    ks,
    ao: 0,
    shapes,
    ip: 0,
    op,
    st: 0,
    bm: 0,
  }
}

/** Komposisi akar: kanvas 220x220 @60fps, tanpa aset tambahan. */
function komposisi(nm, op, layers) {
  return {
    v: '5.7.4',
    fr: 60,
    ip: 0,
    op,
    w: 220,
    h: 220,
    nm,
    ddd: 0,
    assets: [],
    layers,
    markers: [],
  }
}

/* ------------------------- Bagian-bagian karakter ------------------------- */
/* Digambar di sekeliling (0,0); bagian bawah badan (kaki) berada di y = 50.  */

const badan = () => elipse('badan', [0, 0], [118, 96], WARNA.badan, WARNA.garis)

/** Mata bulat berkilau (dipakai 'diam' dan 'lompat'). */
const mataDiam = [
  elipse('kilat-kiri', [-21, -3], [6, 6], WARNA.kilau),
  elipse('kilat-kanan', [27, -3], [6, 6], WARNA.kilau),
  elipse('mata-kiri', [-24, 0], [18, 18], WARNA.tinta),
  elipse('mata-kanan', [24, 0], [18, 18], WARNA.tinta),
]

/** Mata menyiput senang "^" — kurva garis tinta. */
const mataSenang = [
  kurva(
    'mata-kiri',
    [
      [-30, -4],
      [-18, -4],
    ],
    [
      [4.5, -5.5],
      [0, 0],
    ],
    [
      [0, 0],
      [-4.5, -5.5],
    ],
    WARNA.tinta,
  ),
  kurva(
    'mata-kanan',
    [
      [18, -4],
      [30, -4],
    ],
    [
      [4.5, -5.5],
      [0, 0],
    ],
    [
      [0, 0],
      [-4.5, -5.5],
    ],
    WARNA.tinta,
  ),
]

const mulutDiam = elipse('mulut', [0, 13], [20, 8], WARNA.tinta)
const mulutLompat = elipse('mulut', [0, 15], [24, 11], WARNA.tinta)
const mulutSenang = elipse('mulut', [0, 17], [32, 14], WARNA.tinta)

/** Taburan titik kilau di sekitar kepala untuk aksi 'senang'. */
const TABURAN = [
  [[-52, -34], [12, 12], WARNA.kuning],
  [[52, -34], [14, 14], WARNA.koral],
  [[-58, 6], [10, 10], WARNA.sian],
  [[58, 6], [12, 12], WARNA.kuning],
  [[-28, -54], [10, 10], WARNA.koral],
  [[28, -54], [12, 12], WARNA.sian],
]
const kilauan = TABURAN.map(([pusat, ukuran, warna], indeks) =>
  elipse(`tabur-${indeks}`, pusat, ukuran, warna),
)

/* --------------------------------- 'diam' -------------------------------- */
/* Lapisan terpisah: badan bernapas (tekan-leper), mata berkedip sekali.     */

const idle = komposisi('character-idle', 120, [
  // Urutan array = tumpukan dari atas: mata, mulut, badan.
  lapisan(
    1,
    'mata',
    {
      o: statis(100),
      r: statis(0),
      p: statis([110, 124, 0]),
      a: statis([0, 0, 0]),
      s: danai(3, [
        [0, [100, 100, 100]],
        [58, [100, 100, 100]],
        [66, [100, 12, 100]],
        [76, [100, 100, 100]],
      ]),
    },
    mataDiam,
    120,
  ),
  lapisan(
    2,
    'mulut',
    {
      o: statis(100),
      r: statis(0),
      p: statis([110, 153, 0]),
      a: statis([0, 0, 0]),
      s: statis([100, 100, 100]),
    },
    [mulutDiam],
    120,
  ),
  lapisan(
    3,
    'badan',
    {
      o: statis(100),
      r: statis(0),
      p: statis([110, 190, 0]),
      a: statis([0, 50, 0]),
      s: danai(3, [
        [0, [100, 100, 100]],
        [30, [104, 95, 100]],
        [70, [97, 103, 100]],
        [120, [100, 100, 100]],
      ]),
    },
    [badan()],
    120,
  ),
])

/* -------------------------------- 'lompat' ------------------------------- */
/* Satu lapisan utuh agar wajah ikut melompat: jongkok -> melenting ->
 * mendarat leper -> pulih. Nilai akhir = frame 0 supaya loop mulus.          */

const jump = komposisi('character-jump', 96, [
  lapisan(
    1,
    'karakter',
    {
      o: statis(100),
      r: statis(0),
      a: statis([0, 50, 0]),
      p: danai(3, [
        [0, [110, 185, 0]],
        [8, [110, 185, 0]],
        [40, [110, 95, 0]],
        [48, [110, 95, 0]],
        [72, [110, 185, 0]],
      ]),
      s: danai(3, [
        [0, [100, 100, 100]],
        [8, [100, 100, 100]],
        [16, [112, 86, 100]],
        [40, [94, 112, 100]],
        [72, [94, 112, 100]],
        [80, [118, 82, 100]],
        [90, [100, 100, 100]],
      ]),
    },
    [...mataDiam, mulutLompat, badan()],
    96,
  ),
])

/* -------------------------------- 'senang' ------------------------------- */
/* Goyangan rotasi dari kaki + denyut skala, ditambah taburan kilau yang     *
 * muncul-luntur di awal putaran.                                           */

const happy = komposisi('character-happy', 120, [
  lapisan(
    1,
    'kilauan',
    {
      o: danai(1, [
        [0, [0]],
        [12, [100]],
        [70, [100]],
        [88, [0]],
      ]),
      r: statis(0),
      p: statis([110, 112, 0]),
      a: statis([0, 0, 0]),
      s: statis([100, 100, 100]),
    },
    kilauan,
    120,
  ),
  lapisan(
    2,
    'karakter',
    {
      o: statis(100),
      r: danai(1, [
        [0, [0]],
        [16, [-9]],
        [40, [0]],
        [64, [8]],
        [88, [0]],
      ]),
      a: statis([0, 50, 0]),
      p: statis([110, 190, 0]),
      s: danai(3, [
        [0, [100, 100, 100]],
        [60, [106, 106, 100]],
        [110, [100, 100, 100]],
      ]),
    },
    [...mataSenang, mulutSenang, badan()],
    120,
  ),
])

/* ---------------------------- Tulis berkas akhir -------------------------- */

const BERKAS = [
  ['character-idle.json', idle],
  ['character-jump.json', jump],
  ['character-happy.json', happy],
]

try {
  await mkdir(TUJUAN, { recursive: true })
  for (const [nama, data] of BERKAS) {
    const isi = `${JSON.stringify(data, null, 2)}\n`
    JSON.parse(isi) // jaminan berkas sah sebelum ditulis
    await writeFile(path.join(TUJUAN, nama), isi, 'utf8')
    console.log(`o ${nama} — ${data.layers.length} lapisan, ${data.op} frame`)
  }
  console.log(`Selesai: ${BERKAS.length} berkas di src/assets/lottie/`)
} catch (tertangkap) {
  console.error('Gagal membuat animasi:', tertangkap)
  process.exitCode = 1
}
