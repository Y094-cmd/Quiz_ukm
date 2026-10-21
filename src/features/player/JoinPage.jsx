import { useEffect, useState } from 'react'

import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import BrandLogo from '../../components/brand/BrandLogo.jsx'
import PinInput from '../../components/game/PinInput.jsx'
import { BoltIcon } from '../../components/common/Icons.jsx'
import { signInAnonymously } from '../../lib/auth.js'
import { BackendError, backendEnabled, checkJoinOnServer } from '../../lib/backendApi.js'
import { joinGameSession, getSessionByPin } from '../../data/api/game.js'
import { pickRandomCharacter } from '../../data/karakterPeserta.js'
import { simpanSesiPeserta } from '../../lib/pesertaSesi.js'
import { RULES, validate } from '../../lib/validators.js'
import toast from '../../components/ui/toast.js'

function pesanKesalahan(issue) {
  const pesan = issue?.message || ''
  if (/failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(pesan)) {
    return 'Tidak bisa menghubungi server. Periksa koneksi internet lalu coba lagi.'
  }
  return pesan || 'Terjadi kesalahan. Coba lagi.'
}

/**
 * Halaman masuk peserta — PUBLIK.
 *
 * Peserta TIDAK perlu punya akun dan TIDAK diarahkan ke halaman Masuk.
 * Identitas mereka dibuat otomatis (masuk anonim Supabase), lalu mereka
 * dibawa ke ruang tunggu di halaman terpisah.
 *
 * Alur: PIN -> nama -> karakter acak -> #/waiting
 */
export default function JoinPage({ params = {}, navigate }) {
  const [pin, setPin] = useState(params.pin || '')
  const [nickname, setNickname] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // Siapkan identitas anonim lebih awal supaya saat menekan Gabung
    // tidak ada jeda tambahan.
    signInAnonymously().catch(() => {
      // Galat sebenarnya ditampilkan saat peserta menekan Gabung.
    })
  }, [])

  const gabung = async () => {
    const pesanPin = validate(pin, [[RULES.digits, 6, 'Game PIN harus 6 angka.']])
    const pesanNama = validate(nickname, [
      [RULES.required, 'Nama tidak boleh kosong.'],
      [RULES.minLength, 2, 'Nama minimal 2 karakter.'],
      [RULES.maxLength, 20, 'Nama maksimal 20 karakter.'],
    ])

    const berikut = {}
    if (pesanPin) berikut.pin = pesanPin
    if (pesanNama) berikut.nickname = pesanNama
    setErrors(berikut)
    if (Object.keys(berikut).length > 0) return

    setBusy(true)
    try {
      await signInAnonymously()

      /*
       * Validasi TAMBAHAN di backend Express (pemisahan tugas UI vs server).
       * Aktif hanya bila backend tersedia (mode pengembangan, atau
       * VITE_API_URL diisi). Server yang tidak terjangkau TIDAK memblokir:
       * alur lama ke Supabase tetap dipakai.
       */
      if (backendEnabled) {
        try {
          await checkJoinOnServer({ pin, nickname: nickname.trim() })
        } catch (issue) {
          const ditolakServer =
            issue instanceof BackendError && issue.status >= 400 && issue.status < 500
          if (ditolakServer) throw new Error(issue.message)
          toast.error('Server backend dilewati', 'Tidak terjangkau — melanjutkan lewat Supabase.')
        }
      }

      /*
       * Baca pengaturan host lewat RPC lookup (tabel sesi tertutup RLS bagi
       * peserta baru). Lobi terkunci menolak peserta SEBELUM joinGameSession
       * dipanggil. Bila migrasi 0012 belum dijalankan, pemeriksaan awal
       * dilewati dan RPC join yang memutuskan.
       */
      const info = await getSessionByPin(pin)

      if (!info) {
        throw new Error('PIN tidak ditemukan. Periksa kembali PIN di layar host.')
      }

      if (info.prefs?.kunciLobi) {
        throw new Error('Lobi terkunci. Host menutup sesi untuk peserta baru.')
      }

      const pengaturan = info.prefs || null

      // Karakter diberikan ACAK — atau dilewati bila host mematikan karakter.
      const karakter = pengaturan?.karakter === false ? null : pickRandomCharacter([])

      // PIN dan nama divalidasi SERVER, bukan hanya di peramban.
      const hasil = await joinGameSession(pin, nickname.trim(), karakter?.id || null)

      simpanSesiPeserta({
        sessionId: hasil.sessionId,
        playerId: hasil.playerId,
        nickname: nickname.trim(),
        characterId: karakter?.id || null,
        pin,
        quizTitle: hasil.quizTitle,
        pengaturan,
      })

      if (typeof navigate === 'function') navigate('waiting')
      else window.location.hash = '/waiting'
    } catch (issue) {
      const pesan = pesanKesalahan(issue)
      setErrors({ pin: pesan })
      toast.error('Gagal bergabung', pesan)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-canvas text-chalk">
      <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-8 px-gutter py-10">
        <BrandLogo variant="full" height={88} />

        <Card padding="lg" className="flex w-full max-w-md flex-col gap-5">
          <div className="flex flex-col items-center gap-2 text-center">
            <Badge tone="cyan" dot>
              Masuk sebagai peserta
            </Badge>
            <p className="text-sm text-chalk-mute">
              Tidak perlu akun. Cukup PIN dari layar host dan nama tampilan.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-center text-sm font-bold text-chalk-soft">Game PIN</label>
            <PinInput
              value={pin}
              autoFocus
              onChange={(next) => {
                setPin(next)
                if (errors.pin) setErrors((current) => ({ ...current, pin: undefined }))
              }}
              onComplete={() => setErrors((current) => ({ ...current, pin: undefined }))}
            />
            {errors.pin ? (
              <p role="alert" className="text-center text-xs font-bold text-danger">
                {errors.pin}
              </p>
            ) : (
              <p className="text-center text-xs font-semibold text-chalk-faint">PIN ada di layar host</p>
            )}
          </div>

          <Input
            id="join-nickname"
            label="Nama tampilan"
            placeholder="Masukkan nama Anda"
            value={nickname}
            maxLength={20}
            onChange={(event) => {
              setNickname(event.target.value)
              if (errors.nickname) setErrors((current) => ({ ...current, nickname: undefined }))
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') gabung()
            }}
            error={errors.nickname}
            hint="Nama ini tampil di layar host. Sebaiknya jangan nama asli."
            required
          />

          <Button variant="brand" size="lg" full loading={busy} onClick={gabung}>
            {busy ? 'Menghubungkan' : 'Gabung sekarang'}
          </Button>
        </Card>

        <p className="flex items-center gap-2 text-center text-xs font-semibold text-chalk-faint">
          <BoltIcon className="h-4 w-4 text-accent-cyan" />
          Tanpa pemasangan aplikasi · karakter dapat diganti di ruang tunggu
        </p>
      </main>
    </div>
  )
}
