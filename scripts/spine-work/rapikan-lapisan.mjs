#!/usr/bin/env node
/**
 * rapikan-lapisan.mjs — default slot rig HARUS bersih.
 *
 * Generator menyetel attachment untuk SEMUA slot varian (kepala-1..3,
 * mata-1..3, aksesoris-1..5). Akibatnya, bila runtime gagal/terlambat
 * menukar lapisan, semua varian tampil bertumpuk (wajah ganda, aksesori
 * menumpuk). Skrip ini menyisakan HANYA satu varian default:
 *
 *   sepatu    → badan-2 (selalu)
 *   badan     → badan-1 (selalu)
 *   kepala-1  → kepala-1 (wajah dasar)
 *   kepala-2/3, mata-1..3, aksesoris-1..5 → tanpa attachment
 *
 * Runtime (SpineKarakter) tetap menambah varian yang dipilih lewat
 * slot.setAttachment; bila gagal, tampilan tetap bersih.
 */
import { readFileSync, writeFileSync } from 'node:fs'

const path = 'scripts/spine-work/skeleton.json'
const sk = JSON.parse(readFileSync(path, 'utf8'))
const tetap = new Set(['sepatu', 'badan', 'kepala-1'])

for (const slot of sk.slots) {
  if (!tetap.has(slot.name)) delete slot.attachment
}

writeFileSync(path, JSON.stringify(sk, null, 2))
console.log(`default bersih: ${sk.slots.filter((s) => s.attachment).map((s) => s.name).join(', ')}`)
