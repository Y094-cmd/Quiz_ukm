#!/usr/bin/env node
/**
 * verif-rangka.mjs — verifikasi ANGKA tanpa melihat layar.
 *
 * 1. Posisi dunia SETIAP attachment (bukan hanya yang terpasang default)
 *    dibandingkan dengan susunan kanvas di src/assets/peta-karakter.json
 *    (pusat X/Y harus sama ±0,6 px).
 * 2. Rentang gerak kepala/badan selama animasi (termasuk translate hip saat
 *    jump) dicetak supaya dapat dicek apakah masih di dalam kanvas 409x610.
 *
 * Kanvas: cx = wx + 204.5 ; cy = 610 - wy   (409x610, y ke bawah)
 */
import { readFileSync } from 'node:fs'

const sk = JSON.parse(readFileSync('scripts/spine-work/skeleton.json', 'utf8'))
const peta = JSON.parse(readFileSync('src/assets/peta-karakter.json', 'utf8'))
const BONES = Object.fromEntries(
  sk.bones.map((b) => [b.name, { parent: b.parent, x: b.x ?? 0, y: b.y ?? 0 }]),
)

const rot = (deg) => {
  const r = (deg * Math.PI) / 180
  return [Math.cos(r), -Math.sin(r), Math.sin(r), Math.cos(r)]
}
const mul = (R, v) => [R[0] * v[0] + R[1] * v[1], R[2] * v[0] + R[3] * v[1]]
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const gandakan = (A, B) => [
  A[0] * B[0] + A[1] * B[2],
  A[0] * B[1] + A[1] * B[3],
  A[2] * B[0] + A[3] * B[2],
  A[2] * B[1] + A[3] * B[3],
]

function rotChain(boneName, angleOf) {
  const b = BONES[boneName]
  if (!b?.parent) return [1, 0, 0, 1]
  return gandakan(rotChain(b.parent, angleOf), rot(angleOf(boneName)))
}

function worldPos(boneName, angleOf, transOf = () => null) {
  const b = BONES[boneName]
  if (!b?.parent) return [0, 0]
  const t = transOf(boneName) ?? { x: 0, y: 0 }
  return add(
    worldPos(b.parent, angleOf, transOf),
    mul(rotChain(b.parent, angleOf), [b.x + (t.x ?? 0), b.y + (t.y ?? 0)]),
  )
}

/** Attachment apa pun dari skin (tidak bergantung pada attachment default). */
function attachmentOf(slotName, attName) {
  const slot = sk.slots.find((s) => s.name === slotName)
  if (!slot) return null
  const at = sk.skins[0].attachments[slotName]?.[attName]
  if (!at) return null
  return { ...at, bone: slot.bone }
}

const toCanvas = (w) => ({ x: w[0] + 204.5, y: 610 - w[1] })

function makeInterp(keyframes, field) {
  return (t) => {
    if (!keyframes?.length) return 0
    if (t <= keyframes[0].time) return keyframes[0][field] ?? 0
    for (let i = 1; i < keyframes.length; i++) {
      if (t <= keyframes[i].time) {
        const [t0, t1] = [keyframes[i - 1].time, keyframes[i].time]
        const [v0, v1] = [keyframes[i - 1][field] ?? 0, keyframes[i][field] ?? 0]
        const f = t1 === t0 ? 0 : (t - t0) / (t1 - t0)
        return v0 + (v1 - v0) * f
      }
    }
    return keyframes[keyframes.length - 1][field] ?? 0
  }
}

function makeAngleOf(anim) {
  const defs = {}
  for (const [bname, def] of Object.entries(anim.bones || {})) {
    if (def.rotate) defs[bname] = makeInterp(def.rotate, 'value')
  }
  return (bname, t) => defs[bname]?.(t) ?? 0
}

function makeTranslateOf(anim) {
  const defs = {}
  for (const [bname, def] of Object.entries(anim.bones || {})) {
    if (def.translate) {
      defs[bname] = {
        x: makeInterp(def.translate, 'x'),
        y: makeInterp(def.translate, 'y'),
      }
    }
  }
  return (bname, t) => {
    const f = defs[bname]
    return f ? { x: f.x(t), y: f.y(t) } : null
  }
}

/* Pemetaan berkas peta → slot/attachment (badan-1 memakai slot `badan`;
 * badan-2 sudah dipisah menjadi slot sepatu). */
const SLOT_PETA = {
  'badan-1.png': { slot: 'badan', att: 'badan-1' },
  'badan-2.png': { slot: 'sepatu', att: 'badan-2' },
}

/* ---------------------------------------------------------------------------
 * 1. POSISI SETUP POSE vs PETA KANVAS
 * ------------------------------------------------------------------------- */
const diam = () => 0
const KANVAS = peta.susunan.kanvas
const kelompok = {
  badan: peta.susunan.badan,
  kepala: peta.susunan.kepala,
  mata: peta.susunan.mata,
  aksesori: peta.susunan.aksesori,
}

let gagal = 0
console.log('=== posisi attachment vs peta kanvas (pusat) ===')
for (const [namaKelompok, isi] of Object.entries(kelompok)) {
  for (const [berkas, slotPetak] of Object.entries(isi)) {
    const entri = peta[berkas]
    if (!entri) continue
    const skala = slotPetak.width / entri.w
    const harap = {
      x: slotPetak.x + slotPetak.width / 2,
      y: slotPetak.y + (entri.h * skala) / 2,
    }
    const petunjuk = SLOT_PETA[berkas]
    const namaSlot = petunjuk?.slot ?? berkas.replace(/\.png$/, '')
    const namaAtt = petunjuk?.att ?? namaSlot
    const at = attachmentOf(namaSlot, namaAtt)
    if (!at) {
      gagal += 1
      console.log(`  ${namaAtt.padEnd(14)} HILANG dari skin slot ${namaSlot}`)
      continue
    }
    const dunia = add(worldPos(at.bone, diam), mul(rotChain(at.bone, diam), [at.x, at.y]))
    const dapat = toCanvas(dunia)
    const dx = Math.abs(dapat.x - harap.x)
    const dy = Math.abs(dapat.y - harap.y)
    const status = dx <= 0.6 && dy <= 0.6 ? 'OK' : 'SELISIH'
    if (status !== 'OK') gagal += 1
    console.log(
      `  ${namaAtt.padEnd(14)} ${status.padEnd(8)} pusat rig (${dapat.x.toFixed(1)}, ${dapat.y.toFixed(1)})` +
        ` vs peta (${harap.x.toFixed(1)}, ${harap.y.toFixed(1)})`,
    )
  }
}

/* ---------------------------------------------------------------------------
 * 2. RENTANG GERAK KEPALA/BADAN PER ANIMASI (batas kanvas, termasuk translate)
 * ------------------------------------------------------------------------- */
const KEPALA_SLOT = 'kepala-1'
const BADAN_SLOT = 'badan'
console.log('\n=== rentang gerak & batas kanvas ===')
for (const [namaAnim, anim] of Object.entries(sk.animations)) {
  const times = new Set([0])
  for (const def of Object.values(anim.bones || {})) {
    for (const kf of def.rotate ?? []) times.add(kf.time)
    for (const kf of def.translate ?? []) times.add(kf.time)
  }
  const angleOf = makeAngleOf(anim)
  const transOf = makeTranslateOf(anim)
  const rows = [...times].sort((a, b) => a - b)
  const box = { kiri: Infinity, kanan: -Infinity, atas: Infinity, bawah: -Infinity }
  for (const t of rows) {
    const A = (b) => angleOf(b, t)
    const T = (b) => transOf(b, t)
    for (const [namaSlot, namaAtt] of [
      [KEPALA_SLOT, KEPALA_SLOT],
      [BADAN_SLOT, 'badan-1'],
    ]) {
      const at = attachmentOf(namaSlot, namaAtt)
      if (!at) continue
      const pusat = toCanvas(add(worldPos(at.bone, A, T), mul(rotChain(at.bone, A), [at.x, at.y])))
      box.kiri = Math.min(box.kiri, pusat.x - at.width / 2)
      box.kanan = Math.max(box.kanan, pusat.x + at.width / 2)
      box.atas = Math.min(box.atas, pusat.y - at.height / 2)
      box.bawah = Math.max(box.bawah, pusat.y + at.height / 2)
    }
  }
  const aman = box.kiri >= 0 && box.kanan <= KANVAS.w && box.atas >= 0 && box.bawah <= KANVAS.h
  if (!aman) gagal += 1
  console.log(
    `  ${namaAnim.padEnd(6)} x ${box.kiri.toFixed(1)}..${box.kanan.toFixed(1)}` +
      `  y ${box.atas.toFixed(1)}..${box.bawah.toFixed(1)}  ${aman ? 'di dalam kanvas' : 'KELUAR KANVAS'}`,
  )
}

console.log(`\n${gagal === 0 ? 'SEMUA PEMERIKSAAN LULUS' : `${gagal} PEMERIKSAAN GAGAL`}`)
process.exitCode = gagal === 0 ? 0 : 1
