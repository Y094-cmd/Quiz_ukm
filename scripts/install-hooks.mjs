#!/usr/bin/env node
/**
 * Memasang git hook penjaga rahasia.
 *
 * Hook git TIDAK ikut tersimpan di repositori (isinya ada di `.git/hooks/`),
 * jadi skrip ini disimpan agar bisa dipasang ulang kapan saja — misalnya
 * setelah clone baru di komputer lain.
 *
 *   node scripts/install-hooks.mjs
 */
import fs from 'node:fs'
import path from 'node:path'

const hookPath = path.join('.git', 'hooks', 'pre-commit')

const isi = `#!/bin/sh
# Dipasang otomatis oleh scripts/install-hooks.mjs
# Membatalkan commit bila berkas .env atau kunci rahasia ikut ter-stage.
#
# Daftar berkas dikumpulkan DI SINI (oleh shell), lalu diteruskan ke skrip
# lewat stdin. Skrip tidak memanggil git sendiri, karena di sebagian
# lingkungan proses node tidak diizinkan menjalankan git.
if command -v node >/dev/null 2>&1; then
  git diff --cached --name-only --diff-filter=ACMR | node scripts/guard-secrets.mjs --stdin || exit 1
else
  echo "PERINGATAN: node tidak ditemukan, penjaga rahasia dilewati." >&2
fi
`

if (!fs.existsSync('.git')) {
  console.error('Bukan repositori git — jalankan dari akar proyek.')
  process.exit(1)
}

fs.mkdirSync(path.dirname(hookPath), { recursive: true })
fs.writeFileSync(hookPath, isi, { mode: 0o755 })
try {
  fs.chmodSync(hookPath, 0o755)
} catch {
  // Windows tidak selalu mendukung chmod; git for Windows tetap menjalankan hook.
}

console.log('Hook terpasang:', hookPath)
