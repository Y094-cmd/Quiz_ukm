import { Router } from 'express'

import { daftarKuisPublik } from '../lib/supabase.js'

const router = Router()

/**
 * GET /api/quizzes — contoh integrasi data yang SAH di sisi server.
 *
 * Server membaca katalog kuis publik dengan kunci anon, dan RLS tetap menjadi
 * penjaga: hanya kuis ber-visibility 'publik' yang bisa lolos (kuis privat &
 * grup tidak pernah kembali dari database). Ini sengaja DIPISAHKAN dari alur
 * gabung peserta — lihat komentar pada rute /api/game/join.
 *
 * Balasan:
 *   200 { success:true, message, data:{ jumlah, kuis } }
 *   500 { success:false, message }  — bila Supabase tak terjangkau / belum diisi
 */
router.get('/', async (req, res, next) => {
  try {
    const rows = await daftarKuisPublik()
    return res.json({
      success: true,
      message: `Daftar kuis publik, ${rows.length} terbaru.`,
      data: { jumlah: rows.length, kuis: rows },
    })
  } catch (issue) {
    return next(issue)
  }
})

export default router
