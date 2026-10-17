/**
 * ============================================================================
 * GEOMETRI BINGKAI — pabrik geometri karakter berlapis "mode bingkai"
 * ============================================================================
 * Karakter dari set `karakter 2d/…` (folder 4 & 5) memakai lembar berskala
 * seragam: setiap potongan PNG dipotong dari kanvas 408×612, lalu disusun
 * di kanvas assembly KECIL (340×320) dengan offset hasil kalibrasi komposit
 * (probe-v4/v5 yang terbukti visually):
 *
 *   kaki → badan (kerah menindih) → tangan → kepala → lembar mata → aksesoris
 *
 * Beda dengan karakter-8 (lembar kecil di-skala 2.2×), mode bingkai menempatkan
 * potongan pada posisi piksel ABSOLUT kanvas 340×320 (dikonversi ke persen).
 * Lembar ekspresi digambar 0.6–0.75× ukuran aslinya (FAKTOR_MATA per folder)
 * dan berpusat pada pasang-mata wajah masing-masing.
 * ============================================================================
 */

const fw = (px, lebar) => Number(((px / lebar) * 100).toFixed(3))
const fh = (px, tinggi) => Number(((px / tinggi) * 100).toFixed(3))

/** Gaya CSS <img> untuk lapisan dasar/aksesoris (x,y,w dalam px kanvas). */
function gayaLapisan({ x, y, w }, lebar, tinggi) {
  return { position: 'absolute', left: `${fw(x, lebar)}%`, top: `${fh(y, tinggi)}%`, width: `${fw(w, lebar)}%` }
}

/** Gaya CSS lembar ekspresi { lebarPx, tinggiPx, pusat:{x,y}, koreksiY }. */
function gayaEkspresi(it, lebar, tinggi) {
  return {
    position: 'absolute',
    left: `${fw(it.pusat.x - it.lebarPx / 2, lebar)}%`,
    top: `${fh(it.pusat.y - it.tinggiPx / 2 + it.koreksiY, tinggi)}%`,
    width: `${fw(it.lebarPx, lebar)}%`,
  }
}

/** Gaya elips penutup mata {x,y,w,h} = pusat + ukuran. */
function gayaOkluder({ x, y, w, h }, lebar, tinggi) {
  return {
    position: 'absolute',
    left: `${fw(x - w / 2, lebar)}%`,
    top: `${fh(y - h / 2, tinggi)}%`,
    width: `${fw(w, lebar)}%`,
    height: `${fh(h, tinggi)}%`,
  }
}

/**
 * `konfig`:
 *   lebar/tinggi kanvas, warnaKulit,
 *   tumpuk: [{ id, x, y, w }] px kanvas (urutan bawah→atas),
    ekspresi: { diam|senang|sedih: { berkas, lebarPx, tinggiPx, pusat, koreksiY, okluder } }
   pusat = pusat pasang-mata wajah dalam px kanvas (lembar digambar berpusat
   bbox → pasang-mata, sama seperti probe yang terbukti). */
export function buatGeometriBingkai(konfig) {
  const { lebar, tinggi } = konfig
  const gayaL = (l) => gayaLapisan(l, lebar, tinggi)

  return {
    LAPIS_DASAR: konfig.tumpuk.map((l) => ({ ...l })),
    LAPIS_AKSESORIS: konfig.aksesoris ? { id: 'aksesoris', ...konfig.aksesoris } : null,
    EKSPRESI_MATA: Object.fromEntries(
      Object.entries(konfig.ekspresi).map(([nama, e]) => [
        nama,
        {
          berkas: e.berkas,
          lebarPx: e.lebarPx,
          tinggiPx: e.tinggiPx,
          pusat: { ...e.pusat },
          koreksiY: 0,
          okluder: e.okluder || null,
        },
      ])
    ),
    gayaLapisan: gayaL,
    gayaEkspresi: (it) => gayaEkspresi(it, lebar, tinggi),
    gayaOkluder: (it) => gayaOkluder(it, lebar, tinggi),
    RASIO_KANVAS: `${lebar}/${tinggi}`,
    WARNA_KULIT: konfig.warnaKulit,
  }
}

/* ==========================================================================
 * KARAKTER 4 "Anyinha" (folder 4) — dipetakan ke id mock `kelinci`
 * ========================================================================== */
const K4 = {
  lebar: 340,
  tinggi: 320,
  warnaKulit: '#EAB9A3',
  tumpuk: [
    { id: 'kaki', x: 68.5, y: 200, w: 203 },
    { id: 'badan', x: 121, y: 89, w: 98 },
    { id: 'tangan', x: 52.5, y: 114.5, w: 235 },
    { id: 'kepala', x: 117, y: 10, w: 106 },
  ],
  aksesoris: { x: 145.5, y: 103, w: 49 }, // pusat (170, 121) = di kerah, di bawah dagu
  ekspresi: {
    diam: { berkas: 'mata-diam', lebarPx: 51, tinggiPx: 14.4, pusat: { x: 170, y: 76.5 } },
    senang: { berkas: 'mata-senang', lebarPx: 51, tinggiPx: 16.8, pusat: { x: 170, y: 76.5 }, okluder: { x: 170, y: 76.5, w: 48, h: 14 } },
    sedih: { berkas: 'mata-sedih', lebarPx: 52.8, tinggiPx: 23.4, pusat: { x: 170, y: 76.5 } },
  },
}

/* ==========================================================================
 * KARAKTER 5 "Konan" (folder 5) — dipetakan ke id mock `penguin`
 * NOTE: `diam` TIDAK punya lembar — mata terbuka sudah tertanam di kepala.
 * ========================================================================== */
const K5 = {
  lebar: 340,
  tinggi: 320,
  warnaKulit: '#F8DECB',
  tumpuk: [
    { id: 'kaki', x: 118.5, y: 235, w: 103 },
    { id: 'badan', x: 107, y: 100, w: 126 },
    { id: 'tangan', x: 123, y: 138, w: 94 },
    { id: 'kepala', x: 118.5, y: 10, w: 103 },
  ],
  aksesoris: { x: 145.5, y: 97.5, w: 49 }, // pusat (170, 122) = kerah jubah
  ekspresi: {
    diam: { berkas: null, lebarPx: 0, tinggiPx: 0, pusat: { x: 168.5, y: 82 } },
    senang: { berkas: 'mata-senang', lebarPx: 64.5, tinggiPx: 21, pusat: { x: 168.5, y: 82 }, okluder: { x: 168.5, y: 82, w: 42, h: 12 } },
    sedih: { berkas: 'mata-sedih', lebarPx: 63.4, tinggiPx: 28.8, pusat: { x: 168.5, y: 82 }, okluder: { x: 168.5, y: 82, w: 44, h: 12 } },
  },
}

/** Tankian geometri siap-pakai untuk mode bingkai. */
export const GEOMETRI_BINGKAI = {
  'karakter-4': buatGeometriBingkai(K4),
  'karakter-5': buatGeometriBingkai(K5),
}
