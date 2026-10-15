/**
 * Validasi masukan di sisi klien.
 *
 * PENTING: validasi ini hanya untuk kenyamanan pengguna (umpan balik cepat).
 * Server tetap WAJIB memvalidasi ulang seluruh masukan pada Phase 6/7 —
 * validasi di frontend tidak boleh dianggap sebagai pengaman.
 */

export const RULES = {
  required: (value) => String(value ?? '').trim().length > 0,
  minLength: (value, length) => String(value ?? '').trim().length >= length,
  maxLength: (value, length) => String(value ?? '').trim().length <= length,
  digits: (value, length) => new RegExp(`^\\d{${length}}$`).test(String(value ?? '').trim()),
  range: (value, min, max) => {
    const number = Number(value)
    return Number.isFinite(number) && number >= min && number <= max
  },
}

/**
 * Memvalidasi satu nilai terhadap daftar aturan.
 * Mengembalikan pesan galat pertama, atau null bila lolos.
 *
 *   validate(pin, [[RULES.digits, 6, 'PIN harus 6 angka.']])
 */
export function validate(value, checks = []) {
  for (const [rule, ...rest] of checks) {
    const message = rest.pop()
    const args = rest
    if (!rule(value, ...args)) return message
  }
  return null
}

/** Memvalidasi sekumpulan kolom sekaligus. */
export function validateAll(schema) {
  const errors = {}
  for (const [field, checks] of Object.entries(schema)) {
    const message = validate(checks.value, checks.rules)
    if (message) errors[field] = message
  }
  return errors
}

/** Benar bila tidak ada galat sama sekali. */
export function isValid(errors) {
  return Object.keys(errors).length === 0
}

export default { RULES, validate, validateAll, isValid }
