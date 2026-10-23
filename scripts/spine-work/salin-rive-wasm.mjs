#!/usr/bin/env node
/**
 * salin-rive-wasm.mjs — salin runtime WASM Rive dari node_modules ke
 * public/vendor/rive supaya halaman Rive tidak mengambil WASM dari CDN
 * (unpkg/jsdelivr sering diblokir di jaringan sekolah).
 *
 * Jalankan bila versi @rive-app/canvas berubah:  npm run rive:wasm
 */
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const asal = 'node_modules/@rive-app/canvas'
const tujuan = 'public/vendor/rive'
const berkas = ['rive.wasm', 'rive_fallback.wasm']

mkdirSync(tujuan, { recursive: true })
for (const nama of berkas) {
  copyFileSync(join(asal, nama), join(tujuan, nama))
  console.log(`  ${nama}`)
}
console.log(`runtime WASM Rive disalin ke ${tujuan}`)
