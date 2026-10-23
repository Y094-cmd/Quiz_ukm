#!/usr/bin/env node
/**
 * salin-player.mjs — salin runtime Spine Web Player dari node_modules ke
 * public/vendor/spine-player supaya situs tidak bergantung pada CDN.
 *
 * Jalankan setiap kali versi @esotericsoftware/spine-player di package.json
 * berubah:  npm run spine:player
 */
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const asal = 'node_modules/@esotericsoftware/spine-player'
const tujuan = 'public/vendor/spine-player'
const berkas = [
  ['dist/iife/spine-player.min.js', 'spine-player.min.js'],
  ['dist/spine-player.css', 'spine-player.css'],
  ['LICENSE', 'LICENSE'],
]

mkdirSync(tujuan, { recursive: true })
for (const [dari, ke] of berkas) {
  copyFileSync(join(asal, dari), join(tujuan, ke))
  console.log(`  ${ke}`)
}
console.log(`runtime spine-player disalin ke ${tujuan}`)
