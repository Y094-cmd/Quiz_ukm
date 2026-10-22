/**
 * ============================================================================
 * FILE 4 — Jembatan GLM-5.3 Flash → KarakterState (parser + panggilan API).
 * ============================================================================
 * Alur kirimPerintahKarakter({ prompt }):
 *   1. Jika VITE_GLM_ENDPOINT + VITE_GLM_API_KEY terisi di .env → POST ke
 *      endpoint chat-completions (format OpenAI) membawa SYSTEM_PROMPT_GLM,
 *      ekstrak JSON ketat dari jawaban, lalu validasi.
 *   2. Jika belum terisi → parser kata kunci lokal (simulasi NLU) supaya
 *      Karakter Studio tetap hidup saat demo tanpa jaringan/kunci API.
 *
 * Semua jalur menuju saringState(): validator dengan fallback aman — jawaban
 * GLM "nakal" (markdown, teks bauran, nilai asing) tidak bisa merusak UI;
 * hanya diberi peringatan konsol dan jatuh ke nilai default.
 * ============================================================================
 */
import type {
  HasilKendaliKarakter,
  KarakterAksi,
  KarakterEkspresi,
  KarakterPermintaan,
  KarakterState,
} from '../types/character'
import { AKSESORI_BERKAS, KARAKTER_AWAL } from '../utils/characterRegistry'

/* ---------------------------------------------------------------------------
 * Konfigurasi endpoint (ambil dari env, tanpa hardcode rahasia di kode).
 * --------------------------------------------------------------------------- */
const LINGKUNGAN = import.meta.env as Record<string, string | undefined>
const ENDPOINT = (LINGKUNGAN.VITE_GLM_ENDPOINT ?? '').trim()
const KUNCI_API = (LINGKUNGAN.VITE_GLM_API_KEY ?? '').trim()

/** true bila Studio memanggil GLM API asli; false = pakai simulasi lokal. */
export const GLM_SIAP = ENDPOINT.length > 0 && KUNCI_API.length > 0

/**
 * Contoh System Prompt ideal untuk dikirim ke GLM-5.3 Flash — tujuannya DUA:
 *   1. Mengunci bentuk jawaban ke JSON murni (tanpa markdown / basa-basi).
 *   2. Mengunci nilai enum supaya saringState hampir selalu menerima langsung.
 * Selalu kirim ini sebagai pesan pertama (role: 'system').
 */
export const SYSTEM_PROMPT_GLM = [
  'Kamu adalah pengendali karakter mascot kuis bergaya Kahoot.',
  'Tugasmu menerjemahkan perintah bahasa Indonesia/Inggris dari pengguna menjadi SATU objek JSON murni: tanpa penjelasan, tanpa markdown, tanpa kutip pembungkus.',
  '',
  'Skema JSON yang wajib: {"action": "<idle|jump|bounce|wave|shake>", "expression": "<happy|sad|angry|surprised|neutral>", "accessory": <string|null>, "message": "<string>"}',
  '',
  'Aturan:',
  '- action: kata kerja fisik (lompat→jump, memantul→bounce, lambai tangan→wave, gemetar→shake, diam→idle).',
  '- expression: emosi wajah (senang→happy, sedih→sad, marah→angry, kaget→surprised, netral→neutral).',
  '- accessory: HARUS salah satu dari ["aksesoris-1","aksesoris-2","aksesoris-3","aksesoris-5","aksesoris-6","aksesoris-7","aksesoris-8"], atau null bila perintah tidak menyebut aksesori.',
  '- message: dialog pendek maksimal 140 karakter, bahasa Indonesia, sesuai emosi mascot.',
  '- Kembalikan HANYA objek JSON; tidak ada karakter lain di luar objek.',
].join('\n')

/* Nilai enum sah — validator memakai daftar ini sebagai gerbang kebenaran. */
const AKSI_VALID: KarakterAksi[] = ['idle', 'jump', 'bounce', 'wave', 'shake']
const EKSPRESI_VALID: KarakterEkspresi[] = ['happy', 'sad', 'angry', 'surprised', 'neutral']

/** State kosong yang dipakai saat jawaban gagal (UI mempertahankan pose lama). */
function stateAwal(): KarakterState {
  return {
    action: KARAKTER_AWAL.action,
    expression: KARAKTER_AWAL.expression,
    accessory: null,
    message: '',
  }
}

function peringatkan(pesan: string) {
  console.warn(`[glmService] ${pesan}`)
}

/* ---------------------------------------------------------------------------
 * Validator "fall-forward": input bentuk bebas → KarakterState yang sah.
 * Setiap field diverifikasi satu per satu; yang tidak sah → nilai default.
 * --------------------------------------------------------------------------- */
export function saringState(nilai: unknown): KarakterState {
  const data = (typeof nilai === 'object' && nilai !== null ? nilai : {}) as Record<string, unknown>

  let aksi: KarakterAksi = 'idle'
  if (AKSI_VALID.includes(data.action as KarakterAksi)) {
    aksi = data.action as KarakterAksi
  } else {
    peringatkan(`action tidak dikenal: ${JSON.stringify(data.action)} → 'idle'`)
  }

  let ekspresi: KarakterEkspresi = 'neutral'
  if (EKSPRESI_VALID.includes(data.expression as KarakterEkspresi)) {
    ekspresi = data.expression as KarakterEkspresi
  } else {
    peringatkan(`expression tidak dikenal: ${JSON.stringify(data.expression)} → 'neutral'`)
  }

  /* Aksesori harus terdaftar di registry; selain itu di-null-kan agar aman. */
  let aksesori: string | null = null
  if (typeof data.accessory === 'string' && AKSESORI_BERKAS[data.accessory]) {
    aksesori = data.accessory
  } else if (data.accessory !== null && data.accessory !== undefined) {
    peringatkan(`accessory tidak dikenal: ${JSON.stringify(data.accessory)} → null`)
  }

  let pesan = ''
  if (typeof data.message === 'string') {
    pesan = data.message.trim().slice(0, 180) /* dialog dipangkas agar tidak raksasa */
  } else if (data.message !== undefined) {
    peringatkan('message bukan string → dialog disembunyikan')
  }

  return { action: aksi, expression: ekspresi, accessory: aksesori, message: pesan }
}

/* ---------------------------------------------------------------------------
 * Ekstraksi JSON ketat dari teks jawaban GLM (yang kadang membawa kotoran).
 * --------------------------------------------------------------------------- */
export function ekstrakJson(teks: string): unknown {
  const bersih = teks.replace(/```(?:json)?/g, '').trim()
  const awal = bersih.indexOf('{')
  const akhir = bersih.lastIndexOf('}')
  if (awal === -1 || akhir <= awal) return null
  try {
    return JSON.parse(bersih.slice(awal, akhir + 1))
  } catch {
    return null
  }
}

/** Parser jawaban mentah GLM: teks apa pun → KarakterState, atau lempar Error. */
export function parseJawabanGLM(teks: string): KarakterState {
  const json = ekstrakJson(teks)
  if (json === null) {
    throw new Error('Jawaban GLM tidak memuat objek JSON yang sah.')
  }
  return saringState(json)
}

/* ---------------------------------------------------------------------------
 * Panggilan endpoint — format OpenAI chat completions (kompatibel GLM/Zhipu).
 * --------------------------------------------------------------------------- */
async function panggilGLM(prompt: string): Promise<string> {
  const kontrol = new AbortController()
  const batas = setTimeout(() => kontrol.abort(), 20_000)
  try {
    const jawaban = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${KUNCI_API}`,
      },
      body: JSON.stringify({
        model: 'glm-5.3-flash',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT_GLM },
          { role: 'user', content: prompt },
        ],
        temperature: 0.4,
        stream: false,
      }),
      signal: kontrol.signal,
    })
    if (!jawaban.ok) {
      throw new Error(`GLM menolak permintaan (HTTP ${jawaban.status}).`)
    }
    const data = (await jawaban.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>
    }
    const teks = data.choices?.[0]?.message?.content
    if (typeof teks !== 'string' || teks.trim() === '') {
      throw new Error('Jawaban GLM kosong atau formatnya tidak dikenal.')
    }
    return teks
  } finally {
    clearTimeout(batas)
  }
}

/* ---------------------------------------------------------------------------
 * Simulator NLU lokal — dipakai bila kunci API belum disediakan. Kata kunci
 * dipetes: kata kunci dicocokkan satu per satu; field yang tidak disebut
 * mempertahankan nilai state sebelumnya.
 * --------------------------------------------------------------------------- */
const DAFTAR_KATA: Array<{ uji: RegExp; potongan: Partial<KarakterState>; dialog?: string }> = [
  { uji: /\b(lompat|jump|melompat|meloncat)\b/i, potongan: { action: 'jump' }, dialog: 'Hup! Melayang!' },
  { uji: /\b(memantul|bounce|jongkok)\b/i, potongan: { action: 'bounce' }, dialog: 'Boing-boing!' },
  { uji: /\b(lambai|wave|melonceng)\b/i, potongan: { action: 'wave' }, dialog: 'Hai-i! Terima kasih sudah datang!' },
  { uji: /\b(shake|guncang|gemetar)\b/i, potongan: { action: 'shake' }, dialog: 'Krk-krk... kocar-kacir!' },
  { uji: /\b(senang|happy|gembira|hebat|bagus|menang|benar)\b/i, potongan: { expression: 'happy' }, dialog: 'Yeay! Kita hebat!' },
  { uji: /\b(sedih|sad|kalah|galau)\b/i, potongan: { expression: 'sad' }, dialog: 'Yaah... lain kali pasti menang.' },
  { uji: /\b(marah|angry|kesal)\b/i, potongan: { expression: 'angry' }, dialog: 'Argh! Jangan mengganggu!' },
  { uji: /\b(kaget|surprised|takut|astaga)\b/i, potongan: { expression: 'surprised' }, dialog: 'Eh?! Kaget aku!' },
  { uji: /\b(tenang|diam|netral|santai)\b/i, potongan: { expression: 'neutral', action: 'idle' }, dialog: 'Oke, tenang...' },
]

/** Regex terpisah untuk aksesori: kena nomor ('aksesoris 3' → 'aksesoris-3'). */
const UJI_AKSESORI = /\bakse\w*\s*-?\s*(\d)\b/i

/** Terjemahkan prompt tanpa jaringan: potong kata kunci, lalu gabung state. */
export function simulasikan(prompt: string): KarakterState {
  let potongan: Partial<KarakterState> = {}
  let dialog = ''

  for (const aturan of DAFTAR_KATA) {
    if (aturan.uji.test(prompt)) {
      potongan = { ...potongan, ...aturan.potongan }
      if (!dialog && aturan.dialog) dialog = aturan.dialog
    }
  }

  /* Aksesori dipetakan aman: id tidak terdaftar → tetap null. */
  const cocokAksesori = prompt.match(UJI_AKSESORI)
  if (cocokAksesori) {
    const id = `aksesoris-${cocokAksesori[1]}`
    if (AKSESORI_BERKAS[id]) potongan = { ...potongan, accessory: id }
  }

  return saringState({
    action: potongan.action ?? 'idle',
    expression: potongan.expression ?? 'neutral',
    accessory: potongan.accessory ?? null,
    message: dialog || 'Baik, aku terima perintahmu!',
  })
}

/**
 * Titik masuk tunggal untuk Karakter Studio. Selalu selesai dengan
 * HasilKendaliKarakter — tidak pernah melempar (UI tinggal menampilkan).
 */
export async function kirimPerintahKarakter(
  permintaan: KarakterPermintaan,
): Promise<HasilKendaliKarakter> {
  const prompt = typeof permintaan?.prompt === 'string' ? permintaan.prompt.trim() : ''

  if (!prompt) {
    return {
      ok: false,
      sumber: 'simulasi',
      pesanGagal: 'Perintah kosong — tulis prompt terlebih dahulu.',
      state: stateAwal(),
    }
  }

  if (GLM_SIAP) {
    try {
      const jawaban = await panggilGLM(prompt)
      return { ok: true, sumber: 'glm', state: parseJawabanGLM(jawaban) }
    } catch (tertangkap) {
      return {
        ok: false,
        sumber: 'glm',
        pesanGagal: tertangkap instanceof Error ? tertangkap.message : 'Panggilan GLM gagal.',
        state: stateAwal(),
      }
    }
  }

  return { ok: true, sumber: 'simulasi', state: simulasikan(prompt) }
}
