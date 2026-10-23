/**
 * rakit-config.mjs — jembatan peta-karakter.json → config build_spine_json.py.
 *
 * Sumber geometri TUNGGAL = `susunan` di src/assets/peta-karakter.json (slot
 * yang sudah dipresisi-kan lewat centroid mata + tangan). Hasil SIFT
 * spine-work/layout.json dipakai HANYA sebagai validasi silang.
 *
 * Pemetaan koordinat (kanvas 409x610, y ke bawah) → ruang tulang Spine
 * (x kanan+, y ke ATAS, bounding box x ∈ [-204.5, 204.5], y ∈ [0, 610]):
 *     spineX(cx) = cx - 409/2
 *     spineY(cy) = 610 - cy
 *
 * Rangka tulang:
 *   root(0,0) → hip(sama titik root) → torso(pusat badan-1)
 *                                   → head(pusat kepala-1)   (mata nempel di sini)
 *                                   → tangan(pusat rata-rata aksesori)
 *                                   → lengan-g/lengan-d (bahu → guansi,
 *                                     untuk animasi melambai ala sombrero)
 *   Slot urutan (z bawah→atas sama seperti app): sepatu, badan, guansi-g,
 *   guansi-d, kepala-1..3, mata-1..3, aksesori-1..5.
 *
 * LENGAN (rig v2): bahu kiri (240,350) & guansi kiri (206,342) — guansi
 * melayang di sisi badan, bahu kanan (355,350) & guansi kanan (384,342)
 * (kanvas 409 tidak cukup lebar untuk cermin penuh — guansi kanan nempel
 * badan). Semua koordinat KANVAS, har berkalibrasi bila aset ubah.
 */
import { readFileSync, writeFileSync } from 'node:fs'

const peta = JSON.parse(readFileSync('src/assets/peta-karakter.json', 'utf8'))
const susunan = peta.susunan
const KW = susunan.kanvas.w
const KH = susunan.kanvas.h
const half = KW / 2

const spineX = (cx) => cx - half
const spineY = (cy) => KH - cy

/* --- dimensi ter-render & pusat slot tiap berkas --- */
function meta(berkas, slot) {
  const entri = peta[berkas]
  if (!entri) throw new Error(`peta hilang untuk ${berkas}`)
  const skala = slot.width / entri.w
  return {
    berkas,
    stem: berkas.replace(/\.(png|webp)$/i, ''),
    lebar: +(entri.w * skala).toFixed(2),
    tinggi: +(entri.h * skala).toFixed(2),
    pusatX: slot.x + slot.width / 2,
    pusatY: slot.y + (entri.h * skala) / 2,
  }
}
const fungsi = {
  badan: Object.entries(susunan.badan).map(([k, s]) => meta(k, s)),
  kepala: Object.entries(susunan.kepala).map(([k, s]) => meta(k, s)),
  mata: Object.entries(susunan.mata).map(([k, s]) => meta(k, s)),
  aksesori: Object.entries(susunan.aksesori).map(([k, s]) => meta(k, s)),
}
const kepala1 = fungsi.kepala.find((m) => m.stem === 'kepala-1')
const badan01 = fungsi.badan.find((m) => m.stem === 'badan-1')
const badan02 = fungsi.badan.find((m) => m.stem === 'badan-2')
const mataTerurut = [...fungsi.mata].sort((a, b) => a.stem.localeCompare(b.stem, 'id'))
const aksesoriTerurut = [...fungsi.aksesori].sort((a, b) => a.stem.localeCompare(b.stem, 'id'))

/* pusat tangan = rata-rata pusat seluruh aksesori (mereka diselenggarakan
 * vertikal di titik yang sama oleh generator). */
const tanganX = aksesoriTerurut.reduce((t, m) => t + m.pusatX, 0) / aksesoriTerurut.length
const tanganY = aksesoriTerurut.reduce((t, m) => t + m.pusatY, 0) / aksesoriTerurut.length

/* --- tulang --- */
const torsoX = spineX(badan01.pusatX)
const torsoY = spineY(badan01.pusatY)
const headX = spineX(kepala1.pusatX)
const headY = spineY(kepala1.pusatY)
const tanganSpineX = spineX(tanganX)
const tanganSpineY = spineY(tanganY)

const jarakTorsoHead = Math.hypot(headX - torsoX, headY - torsoY)
const jarakTorsoTangan = Math.hypot(tanganSpineX - torsoX, tanganSpineY - torsoY)

const tulang = [
  { name: 'root' },
  { name: 'hip', parent: 'root', x: 0, y: 0, length: 30 },
  { name: 'torso', parent: 'hip', x: +torsoX.toFixed(2), y: +torsoY.toFixed(2), length: +jarakTorsoHead.toFixed(1) },
  { name: 'head', parent: 'torso', x: +(headX - torsoX).toFixed(2), y: +(headY - torsoY).toFixed(2), length: 45 },
  { name: 'tangan', parent: 'torso', x: +(tanganSpineX - torsoX).toFixed(2), y: +(tanganSpineY - torsoY).toFixed(2), length: +jarakTorsoTangan.toFixed(1) },
]

/* --- slot + attachment (offset pusat relatif tulang inang) --- */
const slotJson = []
const attachmentJson = {}

function tambahSlot(namaSlot, tulangInang, metaPart, ref) {
  slotJson.push({ name: namaSlot, bone: tulangInang, attachment: metaPart.stem })
  const dx = ref ? metaPart.pusatX - ref.pusatX : 0
  const dy = ref ? metaPart.pusatY - ref.pusatY : 0
  /* sumbu attachment (belajar dari sombrero skeleton.json): x = kanan +,
   * y = ke ATAS + → cukup balik arah y saja terhadap kanvas. */
  attachmentJson[metaPart.stem] = {
    x: +dx.toFixed(2),
    y: +(-dy).toFixed(2),
    width: metaPart.lebar,
    height: metaPart.tinggi,
  }
}

/* sepatu (badan-2) di hip → ikut melayang saat lompat, seperti CSS app.
 * Ref = tulang hip sendiri yang berada di (spine 0,0) = kanvas bawah-tengah. */
tambahSlot('sepatu', 'hip', badan02, { pusatX: KW / 2, pusatY: KH })
/* torso di torso */
tambahSlot('badan', 'torso', badan01, badan01)
/* kepala: referensi pusat tak vertikal — tulang head berada di pusat kepala-1 */
for (const m of fungsi.kepala) tambahSlot(m.stem, 'head', m, kepala1)
/* mata: nempel tulang head, diposisikan relatif pusat kepala-1 */
for (const m of mataTerurut) tambahSlot(m.stem, 'head', m, kepala1)
/* aksesori: nempel tulang tangan (pusat rata-rata aksesori) */
for (const m of aksesoriTerurut) tambahSlot(m.stem, 'tangan', m, { pusatX: tanganX, pusatY: tanganY })

/* --- TANGAN: memakai tangan bawaan badan (badan-1 sudah punya tangan) ---
 * v2 sempat menambah guansi dari sheet TANGAN, tetapi hasilnya dobel dengan
 * tangan yang sudah terlukis di badan. Sesuai keputusan desain, rig kembali
 * bersih: TIDAK ada tulang/slot lengan tambahan. Animasi wave kini mengandalkan
 * goyangan torso + kepala + hip. */

/* --- animasi custom wave — goyang torso + kepala + hip (tanpa lengan
 * tambahan; tangan mengikuti badan). Amplitudo dijaga agar seluruh badan
 * tetap di dalam kanvas 409x610. --- */
const gelombang = (titik) => titik.map(([t, a], i) => ({
  time: t,
  angle: a,
  curve: i === titik.length - 1 ? undefined : [0.25, 0, 0.75, 1],
}))
const kustomWave = {
  wave: {
    bones: {
      hip: { rotate: gelombang([[0, 0], [0.25, 2], [0.5, -2], [0.75, 2], [1.0, -2], [1.25, 1], [1.45, 0]]) },
      torso: { rotate: gelombang([[0, 0], [0.25, 4.5], [0.5, -4.5], [0.75, 4.5], [1.0, -4.5], [1.25, 2], [1.45, 0]]) },
      head: { rotate: gelombang([[0, 0], [0.25, -3], [0.5, 3], [0.75, -3], [1.0, 3], [1.25, -1.5], [1.45, 0]]) },
    },
  },
}

const konfigurasi = {
  skeleton: { name: 'karakter-quiz-ukm', width: KW, height: KH },
  bones: tulang,
  slots: slotJson,
  attachments: attachmentJson,
  animations: ['idle', 'jump'],
  custom_animations: kustomWave,
}

writeFileSync('scripts/spine-work/config.json', JSON.stringify(konfigurasi, null, 2))

console.log(`kanvas ${KW}x${KH} → tulang:`)
for (const b of tulang) console.log(`  ${b.name}\t${b.parent ?? '(root)'}\t (${b.x ?? 0}, ${b.y ?? 0})`)
console.log(`pusat tangan kanvas: (${tanganX.toFixed(1)}, ${tanganY.toFixed(1)})`)
console.log(`slot: ${slotJson.length}, attachment: ${Object.keys(attachmentJson).length}`)
console.log('config.json ditulis')
