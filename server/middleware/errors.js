/**
 * Penanganan galat terpusat.
 *
 * Semua balasan berbentuk JSON dengan bentuk seragam:
 *   { success, message, errors?, detail? }
 */

/** Rute API yang tidak dikenal. */
export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Rute tidak ditemukan: ${req.method} ${req.originalUrl}`,
  })
}

/**
 * Penangkap galat terakhir. Signature 4 argumen WAJIB agar dikenali Express.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const bodiRusak = err?.type === 'entity.parse.failed'
  const status = bodiRusak ? 400 : Number(err?.status) || 500

  if (status >= 500) console.error('[server] galat tak terduga:', err)

  res.status(status).json({
    success: false,
    message: bodiRusak ? 'Bodi request bukan JSON yang valid.' : 'Terjadi kesalahan pada server.',
    detail: process.env.NODE_ENV === 'production' ? undefined : err?.message,
  })
}
