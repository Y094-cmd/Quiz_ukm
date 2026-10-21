import { Router } from 'express'

const router = Router()

const RE_PIN = /^\d{6}$/

/**
 * POST /api/game/join — validasi sisi server untuk form "Gabung".
 *
 * Tanggung jawab endpoint ini: memvalidasi BENTUK masukan (PIN 6 angka,
 * nama 2–20 karakter) dan membalas JSON terstruktur.
 *
 * Sengaja TIDAK mengecek PIN ke tabel `game_sessions`: policy RLS pada tabel
 * itu hanya membuka baris untuk host dan peserta yang SUDAH bergabung
 * (`game_sessions_host_all`, `game_sessions_player_select`), sehingga "PIN
 * tidak ada" dan "PIN tidak terlihat" tidak bisa dibedakan dari luar — server
 * bisa SALAH menolak PIN yang valid. Keabsahan PIN tetap menjadi wewenang
 * database lewat RPC `join_game_session` yang dipanggil frontend saat peserta
 * benar-benar bergabung.
 *
 * Bentuk balasan:
 *   400 { success:false, message, errors }  -> masukan tidak valid
 *   200 { success:true,  message, data }    -> lolos validasi
 */
router.post('/join', async (req, res, next) => {
  try {
    const pin = String(req.body?.pin ?? '').trim()
    const nickname = String(req.body?.nickname ?? '').trim()

    const errors = {}
    if (!RE_PIN.test(pin)) errors.pin = 'Game PIN harus 6 angka.'
    if (nickname.length < 2) errors.nickname = 'Nama minimal 2 karakter.'
    else if (nickname.length > 20) errors.nickname = 'Nama maksimal 20 karakter.'

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, message: 'Validasi gagal.', errors })
    }

    return res.json({
      success: true,
      message: 'Format PIN dan nama valid menurut server. Peserta boleh lanjut bergabung.',
      data: { pin, nickname, checkedAt: new Date().toISOString() },
    })
  } catch (issue) {
    return next(issue)
  }
})

export default router
