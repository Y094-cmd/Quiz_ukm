/**
 * ============================================================================
 * Pratinjau statis komposisi karakter — memakai RUMUS yang sama seperti
 * src/utils/characterRegistry.ts (bbox → slot).
 * ============================================================================
 * Menghasilkan preview-karakter.html di akar proyek: tiga kartu panggung
 * (kombinasi bawaan / senang + pita / wajah botak + jubah) untuk memeriksa
 * kerapatan tumpukan tanpa menjalankan aplikasi.
 *
 * Jalankan: node scripts/preview-karakter.mjs
 * ============================================================================
 */
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const PETA_JSON = JSON.parse(
  readFileSync(path.join(process.cwd(), 'src', 'assets', 'peta-karakter.json'), 'utf8'),
)

/* Kanvas aset semua potongan (dipindai unggul: pakai entri pertama yang ada). */
const contoh = PETA_JSON['KEPALA 1.png'] ?? { w: 408, h: 612 }
const R = contoh.w / contoh.h // RASIO_PANGGUNG mengikuti kanvas aset

/* Slot px-kanvas + z-index — klon SLOT_BAGIAN & URUTAN_LAYER dari registry. */
const SLOT = {
  kepala: { x: 99, y: 14, width: 210, z: 40 },
  mata: { x: 149, y: 128, width: 110, z: 45 },
  badan: { x: 119, y: 240, width: 170, z: 20 },
  tangan: { x: 129, y: 300, width: 150, z: 30 },
  kaki: { x: 139, y: 450, width: 130, z: 10 },
  aksesori: { x: 206, y: 272, width: 64, z: 50 },
}

/** Klon gayaLapisan(): geser-menskalakan hingga isi PNG pas ke slot. */
function gaya(slot, berkas) {
  const entri = PETA_JSON[berkas]
  if (!entri) throw new Error(`peta hilang: ${berkas}`)
  const skala = slot.width / entri.bbox.w
  return {
    left: `${(((slot.x - entri.bbox.x * skala) / contoh.w) * 100).toFixed(2)}%`,
    top: `${(((slot.y - entri.bbox.y * skala) / contoh.h) * 100).toFixed(2)}%`,
    width: `${(((entri.w * skala) / contoh.w) * 100).toFixed(2)}%`,
    height: `${(((entri.h * skala) / contoh.h) * 100).toFixed(2)}%`,
    zIndex: slot.z,
  }
}

/** Kotak debug slot (dalam persen panggung). */
function kotak(kunci) {
  const slot = SLOT[kunci]
  return {
    left: `${((slot.x / contoh.w) * 100).toFixed(2)}%`,
    top: `${((slot.y / contoh.h) * 100).toFixed(2)}%`,
    width: `${((slot.width / contoh.w) * 100).toFixed(2)}%`,
    height: `${((slot.width / contoh.h) * 100).toFixed(2)}%`,
  }
}

function kartu(judul, lapisan) {
  const kaca = lapisan
    .map(
      ([kunci, berkas]) =>
        `<img src="${encodeURI(`src/assets/karakter/${berkas}`)}" alt="" style="position:absolute;${
          (p => `left:${p.left};top:${p.top};width:${p.width};height:${p.height};z-index:${p.zIndex};`)(gaya(SLOT[kunci], berkas))
        }pointer-events:none;">`,
    )
    .join('\n      ')
  const tanda = lapisan
    .map(
      ([kunci]) =>
        `<span style="position:absolute;left:${kotak(kunci).left};top:${kotak(kunci).top};width:${kotak(kunci).width};height:${
          kotak(kunci).height
        };z-index:99;outline:1px dashed rgba(52,211,153,.7);">
        </span>`,
    )
    .join('\n      ')
  return `
  <section>
    <h2>${judul}</h2>
    <div class="panggung">
      <span class="luar"></span>
      ${kaca}
      ${tanda}
    </div>
    <p class="ketilha">${lapisan.map(([kunci, berkas]) => `${kunci}=${berkas}`).join(' · ')}</p>
  </section>`
}

const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Pratinjau Komposisi Karakter 2D</title>
<style>
  body { background:#0f172a; color:#e2e8f0; font-family:system-ui,Segoe UI,sans-serif; display:flex; gap:32px; padding:32px; flex-wrap:wrap; }
  h2 { font-size:14px; margin:0 0 10px; }
  .panggung { position:relative; width:240px; aspect-ratio:408/612; background:
    radial-gradient(60% 40% at 50% 0%, rgba(139,92,246,.25), transparent 70%),
    repeating-linear-gradient(0deg, rgba(148,163,184,.08) 0 1px, transparent 1px 22px),
    repeating-linear-gradient(90deg, rgba(148,163,184,.08) 0 1px, transparent 1px 22px),
    #111827; border:1px solid rgba(148,163,184,.2); border-radius:16px; overflow:hidden; }
  .panggung img { max-width:none; user-select:none; }
  .luar { position:absolute; bottom:4%; left:50%; transform:translateX(-50%); width:46%; height:4%;
    background:rgba(2,6,23,.75); border-radius:100%; filter:blur(5px); z-index:5; }
  .ketilha { font:11px monospace; color:#94a3b8; margin-top:8px; max-width:240px; }
</style>
</head>
<body>
  ${kartu('A — Bawaan (KEPALA 2 + BAJU 3, tanpa overlay mata)', [
    ['kaki', 'KAKI.png'],
    ['badan', 'BAJU 3.png'],
    ['tangan', 'TANGAN.png'],
    ['kepala', 'KEPALA 2.png'],
  ])}
  ${kartu('B —happy: overlay MATA 3 + pita', [
    ['kaki', 'KAKI.png'],
    ['badan', 'BAJU 3.png'],
    ['tangan', 'TANGAN.png'],
    ['kepala', 'KEPALA 2.png'],
    ['mata', 'MATA 3.png'],
    ['aksesori', 'AKSESORIS.png'],
  ])}
  ${kartu('C — sad + baju jubah + kepala botak', [
    ['kaki', 'KAKI.png'],
    ['badan', 'BAJU 2.png'],
    ['tangan', 'TANGAN.png'],
    ['kepala', 'KEPALA 1.png'],
    ['mata', 'MATA 4.png'],
    ['aksesori', 'AKSESORIS 7.png'],
  ])}
</body>
</html>
`

writeFileSync(path.join(process.cwd(), 'preview-karakter.html'), html, 'utf8')
console.log('preview-karakter.html dibuat — buka lewat file:// untuk mengecek komposisi.')
