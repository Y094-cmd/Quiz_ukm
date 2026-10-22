/**
 * ============================================================================
 * FILE 1 — Skema kontrol karakter 2D bergaya Kahoot (kontrak GLM ↔ React).
 * ============================================================================
 * Bentuk JSON inilah yang diminta dari GLM-5.3 Flash:
 *
 *   { "action": "jump", "expression": "happy", "accessory": "aksesoris-1",
 *     "message": "Yeay, jawaban benar!" }
 *
 * Nama field DIKUNCI pada kontrak API (huruf kecil Inggris) sehingga prompt
 * GLM, validator, dan komponen pakai kunci yang sama persis. Nilai tak dikenal
 * dipetakan ke fallback aman di src/services/glmService.ts.
 * ============================================================================
 */

/** Aksi fisik karakter; dipetakan ke animasi CSS di KahootCharacter. */
export type KarakterAksi = 'idle' | 'jump' | 'bounce' | 'wave' | 'shake'

/** Ekspresi wajah; dipetakan ke aset mata (layer) di characterRegistry. */
export type KarakterEkspresi = 'happy' | 'sad' | 'angry' | 'surprised' | 'neutral'

/** Aksesori opsional berupa id aset (mis. 'aksesoris-1'); null = tanpa aksesori. */
export type KarakterAksesori = string | null

/** Keadaan lengkap karakter pada satu momen — satu-satunya sumber kebenaran UI. */
export interface KarakterState {
  action: KarakterAksi
  expression: KarakterEkspresi
  accessory: KarakterAksesori
  /** Balon ucapan; string kosong berarti balon disembunyikan. */
  message: string
}

/** Kueri bahasa alami pengguna sebelum dikirim ke GLM-5.3 Flash. */
export interface KarakterPermintaan {
  prompt: string
}

/** Hasil pengait perintah: siapa penerjemahnya, sah atau tidak, dan state baru. */
export interface HasilKendaliKarakter {
  ok: boolean
  /** 'glm' = hasil API GLM, 'simulasi' = parser kata kunci lokal. */
  sumber: 'glm' | 'simulasi'
  state: KarakterState
  /** Hanya terisi saat ok = false; UI memakainya sebagai notifikasi. */
  pesanGagal?: string
}
