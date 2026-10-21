/**
 * CodeLabz Quiz — backend Express.
 *
 * Lapisan ini bersifat OPSIONAL dan TIDAK dipakai produksi: situs di Vercel
 * tetap berbicara langsung ke Supabase. Tujuannya adalah pemisahan tugas
 * (separation of concerns) — frontend menangani UI/state/form, backend
 * menangani API request, validasi server, dan contoh integrasi data.
 *
 * Jalankan dari root proyek : npm run dev        (Vite + Express sekaligus)
 * Jalankan khusus backend   : npm run dev:server
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'

import gameRoutes from './routes/game.js'
import kuisRoutes from './routes/kuis.js'
import { errorHandler, notFound } from './middleware/errors.js'

/*
 * Konfigurasi dibaca dari server/.env, dicari relatif terhadap berkas ini
 * supaya tetap benar walau server dijalankan dari folder mana pun.
 */
const folderIni = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(folderIni, '.env') })

const app = express()

/**
 * CORS: hanya origin pengembangan lokal + daftar di CORS_ORIGIN.
 * Sengaja tidak memakai wildcard `*` supaya kebiasaan aman terbawa ke
 * produksi nanti.
 */
function corsOptions() {
  const daftar = String(process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  return {
    origin(origin, callback) {
      const lokal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
      if (!origin || lokal.test(origin) || daftar.includes(origin)) return callback(null, true)
      return callback(null, false)
    },
  }
}

app.use(cors(corsOptions()))
app.use(express.json({ limit: '100kb' }))

/* Jejak kecil: setiap request API dicatat sekali di konsol server. */
app.use((req, res, next) => {
  console.log(`[api] ${req.method} ${req.originalUrl}`)
  next()
})

/** Jalur sehat — memastikan server hidup. */
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server backend hidup.',
    data: {
      uptimeDetik: Math.round(process.uptime()),
      waktu: new Date().toISOString(),
    },
  })
})

app.use('/api/game', gameRoutes)
app.use('/api/quizzes', kuisRoutes)

/* Rute tak dikenal → 404, lalu penangkap galat terpusat (selalu JSON). */
app.use(notFound)
app.use(errorHandler)

const PORT = Number(process.env.PORT || 5000)
app.listen(PORT, () => {
  console.log(`[server] CodeLabz Quiz API siap di http://localhost:${PORT}`)
})
