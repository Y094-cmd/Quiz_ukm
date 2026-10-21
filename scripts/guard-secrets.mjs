#!/usr/bin/env node
/**
 * Penjaga rahasia — mencegah kunci masuk ke repositori.
 *
 * CARA PAKAI
 *   Daftar berkas yang di-stage diberikan lewat stdin (dikumpulkan oleh shell,
 *   BUKAN oleh skrip ini):
 *
 *     git diff --cached --name-only --diff-filter=ACMR | node scripts/guard-secrets.mjs --stdin
 *
 *   Dijalankan otomatis oleh git hook `pre-commit`
 *   (pasang dengan: node scripts/install-hooks.mjs).
 *
 * KENAPA TIDAK MEMANGGIL GIT SENDIRI
 *   Di sebagian lingkungan, proses node tidak diizinkan menjalankan git
 *   (`spawnSync git EBUSY`). Bila skrip ini bergantung pada itu, hook akan
 *   crash dan MEMBLOKIR SEMUA COMMIT. Karena itu daftar berkas diterima dari
 *   luar, dan seluruh isi skrip dibungkus penangkap galat yang gagal dengan
 *   aman (tidak memblokir).
 *
 * YANG DIPERIKSA
 *   1. Nama berkas tidak boleh berupa berkas environment (`.env`, `.env.local`,
 *      `.env.production`, ...). Pengecualian: templat seperti `.env.example`
 *      (isinya tetap dipindai sebagai teks biasa).
 *   2. Isi berkas tidak boleh mengandung kunci sungguhan: `service_role`,
 *      Personal Access Token Supabase (`sbp_...`), kunci API berawalan `sk-`,
 *      atau baris `VITE_SUPABASE_ANON_KEY=` yang benar-benar berisi nilai.
 *
 * KODE KELUAR
 *   0 = aman (atau penjaga gagal memeriksa — commit dibiarkan lewat)
 *   1 = ditemukan pelanggaran, commit harus dibatalkan
 */
import fs from 'node:fs'

const ENV_ANY = /(^|\/)\.env(\..+)?$/

/**
 * Templat environment (mis. `.env.example`) BOLEH di-commit selama isinya
 * kosong — isinya tetap dipindai CONTENT_RULES di bawah, sehingga templat
 * yang tidak sengaja diisi kunci tetap tertangkap.
 */
const ENV_TEMPLATE = /(^|\/)\.env\.(example|sample|template)$/

/**
 * Pola isi yang menandakan kunci sungguhan, bukan sekadar sebutan.
 *
 * PENTING: pola harus spesifik. Pola naif seperti /service_role/ akan
 * menandai dokumentasi dan skrip ini sendiri, lalu memblokir commit yang sah.
 */
const CONTENT_RULES = [
  { label: 'Personal Access Token Supabase (sbp_...)', re: /\bsbp_[A-Za-z0-9]{20,}/ },
  { label: 'kunci API berawalan sk- (OpenRouter/OpenAI)', re: /\bsk-[A-Za-z0-9-]{20,}/ },
  {
    label: 'kunci service_role yang benar-benar diisi',
    re: /\bSUPABASE_SERVICE_ROLE(_KEY)?\s*[:=]\s*['"]?\S{20,}/i,
  },
  {
    label: 'service_role di dalam payload token',
    re: /"role"\s*:\s*"service_role"/,
  },
  {
    label: 'baris VITE_SUPABASE_ANON_KEY yang berisi nilai',
    re: /^[ \t]*VITE_SUPABASE_ANON_KEY[ \t]*=[ \t]*\S+/m,
  },
  {
    label: 'kunci rahasia berbentuk JWT panjang',
    re: /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,
  },
]

/** Berkas biner dan aset tidak perlu dipindai isinya. */
const SKIP_CONTENT = /\.(png|jpe?g|gif|webp|ico|glb|gltf|mp4|pdf|woff2?|ttf|eot|zip)$/i

/** Membaca daftar berkas dari stdin. */
function readFileList() {
  let raw = ''
  try {
    raw = fs.readFileSync(0, 'utf8')
  } catch {
    raw = ''
  }
  return raw
    .split('\n')
    .map((line) => line.trim().replace(/^"|"$/g, ''))
    .filter(Boolean)
}

function main() {
  const useStdin = process.argv.includes('--stdin')
  const files = useStdin ? readFileList() : process.argv.slice(2).filter((a) => !a.startsWith('--'))

  if (files.length === 0) {
    console.log(
      'Penjaga rahasia: tidak ada berkas untuk diperiksa.\n' +
        'Pakai:  git diff --cached --name-only --diff-filter=ACMR | node scripts/guard-secrets.mjs --stdin'
    )
    return 0
  }

  const problems = []

  for (const file of files) {
    if (ENV_ANY.test(file) && !ENV_TEMPLATE.test(file)) {
      problems.push(`${file}  ->  berkas environment berisi kunci tidak boleh di-commit`)
      continue
    }

    if (SKIP_CONTENT.test(file)) continue

    let content = ''
    try {
      content = fs.readFileSync(file, 'utf8')
    } catch {
      continue // berkas terhapus atau tidak terbaca — lewati
    }

    for (const rule of CONTENT_RULES) {
      if (rule.re.test(content)) {
        problems.push(`${file}  ->  terdeteksi ${rule.label}`)
        break
      }
    }
  }

  if (problems.length > 0) {
    console.error('')
    console.error('COMMIT DIBATALKAN — penjaga rahasia menemukan masalah:')
    console.error('')
    for (const p of problems) console.error('  - ' + p)
    console.error('')
    console.error('Perbaiki dulu, lalu commit ulang.')
    console.error('Bila Anda benar-benar yakin aman: git commit --no-verify')
    console.error('')
    return 1
  }

  console.log(`Penjaga rahasia: ${files.length} berkas diperiksa, tidak ada kunci terdeteksi.`)
  return 0
}

try {
  process.exitCode = main()
} catch (error) {
  // Penjaga yang rusak TIDAK BOLEH menghalangi pekerjaan. Beri tahu, lalu izinkan.
  console.error('PERINGATAN: penjaga rahasia gagal memeriksa (' + error.message + ').')
  console.error('Commit dibiarkan lewat — periksa manual sebelum push.')
  process.exitCode = 0
}
