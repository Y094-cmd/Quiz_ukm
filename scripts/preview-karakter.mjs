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

const R = 9 / 11 // RASIO_PANGGUNG (lebar:tinggi = 9:11)

const SLOT = {
  kepala: { left: 27, top: 2, width: 46, zIndex: 40 },
  mata: { left: 40, top: 20, width: 20, zIndex: 45 },
  badan: { left: 35, top: 38, width: 30, zIndex: 20 },
  tangan: { left: 33, top: 40, width: 34, zIndex: 30 },
  kaki: { left: 37, top: 70, width: 26, zIndex: 10 },
  aksesori: { left: 44.5, top: 40, width: 11, zIndex: 50 },
}

/** Klon perhitungan gayaLapisan() dari characterRegistry.ts. */
function gaya(slot, berkas) {
  const entri = PETA_JSON[berkas]
  if (!entri) throw new Error(`peta hilang: ${berkas}`)
  const skala = slot.width / entri.bbox.w
  return {
    left: `${(slot.left - entri.bbox.x * skala).toFixed(2)}%`,
    top: `${(slot.top - entri.bbox.y * skala * R).toFixed(2)}%`,
    width: `${(entri.w * skala).toFixed(2)}%`,
    height: `${(entri.h * skala * R).toFixed(2)}%`,
    zIndex: slot.zIndex,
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
  const tanda = Object.keys(SLOT)
    .map(
      (kunci) =>
        `<span style="position:absolute;left:${SLOT[kunci].left}%;top:${SLOT[kunci].top}%;width:${SLOT[kunci].width}%;height:${
          (SLOT[kunci].width / R).toFixed(1)
        }%;z-index:99;transform:translateY(-50%);outline:1px dashed rgba(52,211,153,.7);">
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
  .panggung { position:relative; width:240px; aspect-ratio:9/11; background:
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
