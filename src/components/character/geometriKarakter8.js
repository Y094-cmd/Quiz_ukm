/**
 * ============================================================================
 * GEOMETRI KARAKTER 8 (berlapis PNG)
 * ============================================================================
 * Angka diambil dari kalibrasi komposit yang terbukti (skrip Python kalibrasi
 * lapisan mata): kanvas 640×940 piksel, penskalaan lapisan dasar 2,2×, dan
 * lapisan mata 1,8229× ukuran aslinya supaya iris menutup mata tergambar di
 * kepala dengan margin 1,45.
 *
 * Semua posisi/ukuran di ekspor berbentuk PERSEN untuk gaya CSS:
 *   x, w → persen dari LEBAR kanvas (640)
 *   y, h → persen dari TINGGI kanvas (940)
 *
 * URUTAN LAPISAN (bawah → atas) mengikuti komposit uji yang lolos:
 *   kaki → badan → tangan kiri → tangan kanan → kepala → mata → aksesoris.
 * ============================================================================
 */

const KANVAS = { lebar: 640, tinggi: 940 }

/** Persen lebar kanvas dari pixel kanvas. */
const fw = (px) => Number(((px / KANVAS.lebar) * 100).toFixed(3))
/** Persen tinggi kanvas dari pixel kanvas. */
const fh = (px) => Number(((px / KANVAS.tinggi) * 100).toFixed(3))

/** Skala lapisan dasar (proven komposit). */
const S = 2.2
/** Faktor lembar mata terhadap ukuran aslinya bukan 2,2× — hasil kalibrasi. */
const FAKTOR_MATA = 1.8229

/** Pasang-mata kepala dalam pixel kanvas (pusat dua mata). */
const PUSAT_MATA = { x: 322.2, y: 214.9 }

/* Kumpulan lapisan dasar, SEMUA dalam pixel kanvas { x, y, w }. */
const DASAR_PX = {
  kaki: { x: 186.9, y: 771.6, w: 121 * S },
  badan: { x: 137.4, y: 295.6, w: 166 * S },
  'tangan-kiri': { x: 53.4, y: 335.6, w: 50 * S },
  'tangan-kanan': { x: 476.6, y: 335.6, w: 49 * S },
  kepala: { x: 192.4, y: 40, w: 116 * S },
  aksesoris: { x: 111, y: 415.6, w: 190 * S },
}

/** Mengubah ukuran PIXEL KANVAS → persen ringan untuk CSS. */
const persen = ({ x, y, w }) => ({ x: fw(x), y: fh(y), w: fw(w) })

/**
 * Lapisan dasar (persen) dalam URUTAN tumpukan, bawah ke atas.
 * Setiap elemn: { id, x (%), y (%), w (%) } — ketinggian mengikuti rasio gambar.
 */
export const LAPIS_DASAR = [
  'kaki',
  'badan',
  'tangan-kiri',
  'tangan-kanan',
  'kepala',
].map((id) => ({ id, ...persen(DASAR_PX[id]) }))

/** Lapisan teratas (aksesoris digambar paling depan, setelah mata). */
export const LAPIS_AKSESORIS = { id: 'aksesoris-1', ...persen(DASAR_PX.aksesoris) }

/**
 * Ekspresi mata. Lembar PNG asli 113×29 (diam), 109×25 (senang), 109×49 (sedih)
 * digambar pada FAKTOR_MATA lalu berpusat berdasar titik koreksi:
 *   - diam: pusat lembar = pusat mata kepala (kalibrasi asli, terbukti).
 *   - sedih: pusat lembar ≈ pusat mata, turun 6 px kanvas (air mata menggantung
 *     di bawah garis mata — probe visual).
 *   - senang: arc tertutup lebih pendek dari mata tergambar kepala, sehingga
 *     arc sejajar dengan garis mata bawah + PENUTUP kulit menutupi mata
 *     tertanam; warna kulit hasil sampel #EAB9A3 piksel pipi kepala.
 */
export const EKSPRESI_MATA = {
  diam: {
    berkas: 'mata-diam',
    lebarPx: 113 * FAKTOR_MATA,
    tinggiPx: 29 * FAKTOR_MATA,
    pusat: { ...PUSAT_MATA },
    koreksiY: 0,
    okluder: null,
  },
  senang: {
    berkas: 'mata-senang',
    lebarPx: 109 * FAKTOR_MATA,
    tinggiPx: 25 * FAKTOR_MATA,
    pusat: { ...PUSAT_MATA },
    koreksiY: 14, // turun: arc duduk di garis mata bawaan (px kanvas)
    /*
     * Penutup kawasan mata tertanam kepala — pusatnya sedikit di BAWAH
     * pasang-mata supaya tepi atasnya tidak memotong bawah band kepala,
     * tetapi tetap menutup seluruh mata (207–223 px kanvas) termasuk putihnya.
     * Ditampilkan DI ATAS lapisan kepala (urutan di GameAvatar), jadi harus
     * pas: terlalu tinggi memotong band, terlalu rendah meninggalkan mata.
     */
    okluder: { x: 322.2, y: 224, w: 132, h: 46 },
  },
  sedih: {
    berkas: 'mata-sedih',
    lebarPx: 109 * FAKTOR_MATA,
    tinggiPx: 49 * FAKTOR_MATA,
    pusat: { ...PUSAT_MATA },
    koreksiY: 6,
    okluder: null,
  },
}

/** Gaya CSS <img> untuk lapisan dasar/aksesoris persen. */
export const gayaLapisan = ({ x, y, w }) => ({
  position: 'absolute',
  left: `${x}%`,
  top: `${y}%`,
  width: `${w}%`,
})

/** Gaya CSS untuk lembar ekspresi (koreksiY dalam pct tinggi kanvas). */
export const gayaEkspresi = ({ lebarPx, tinggiPx, pusat, koreksiY }) => ({
  position: 'absolute',
  left: `${fw(pusat.x - lebarPx / 2)}%`,
  top: `${fh(pusat.y - tinggiPx / 2 + koreksiY)}%`,
  width: `${fw(lebarPx)}%`,
})

/** Gaya elips penutup mata. { x, y } = pusat elips dalam px kanvas. */
export const gayaOkluder = ({ x, y, w, h }) => ({
  position: 'absolute',
  left: `${fw(x - w / 2)}%`,
  top: `${fh(y - h / 2)}%`,
  width: `${fw(w)}%`,
  height: `${fh(h)}%`,
})

/** Rasio kanvas untuk kotak komponen. */
export const RASIO_KANVAS = '640/940'

/** Warna kulit hasil sampel (untuk penutup). */
export const WARNA_KULIT = '#EAB9A3'
