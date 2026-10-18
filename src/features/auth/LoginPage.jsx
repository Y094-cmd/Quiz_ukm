import { useEffect, useState } from 'react'

import AuthShell from './AuthShell.jsx'
import Button from '../../components/ui/Button.jsx'
import Checkbox from '../../components/ui/Checkbox.jsx'
import Input from '../../components/ui/Input.jsx'
import toast from '../../components/ui/toast.js'
import { GoogleIcon } from '../../components/common/Icons.jsx'
import { RULES, validate } from '../../lib/validators.js'
import { signInWithEmail, signInWithGoogle, sendPasswordReset, useEnabledProviders, useAuthSession } from '../../lib/auth.js'

/**
 * Halaman masuk.
 *
 * Tersambung ke Supabase Auth. Kesalahan dari server diterjemahkan ke Bahasa
 * Indonesia oleh src/lib/auth.js sebelum ditampilkan.
 */
export default function LoginPage({ onExit, params = {} }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const providers = useEnabledProviders()
  const { user, loading } = useAuthSession()

  /*
   * Yang SUDAH masuk dengan akun nyata tidak perlu lagi membuka halaman masuk.
   * Perputaran tombol mundur peramban biasanya membawa kembali ke sini — dengan
   * penjaga ini ia langsung dikembalikan ke dasbor yang legitim, bukan mampir
   * di lembar masuk yang mati.
   * Pengguna ANONIM (peserta sedang join) tetap boleh berada di sini: halaman
   * ini dipakai untuk menaikkan akun dari anonim ke akun pengajar.
   */
  useEffect(() => {
    if (!loading && user && !user.is_anonymous) window.location.hash = '/dashboard'
  }, [loading, user])

  const submit = async () => {
    const raw = {
      email:
        validate(email, [
          [RULES.required, 'Email wajib diisi.'],
          [RULES.minLength, 5, 'Email tidak valid.'],
        ]) || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : 'Format email tidak valid.'),
      password: validate(password, [[RULES.required, 'Kata sandi wajib diisi.']]),
    }

    const nextErrors = Object.fromEntries(
      Object.entries(raw).filter(([, message]) => Boolean(message))
    )
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      toast.error('Tidak bisa masuk', 'Periksa kembali email dan kata sandi Anda.')
      return
    }

    setBusy(true)
    try {
      await signInWithEmail(email, password)
      toast.success('Berhasil masuk', 'Selamat datang kembali.')

      /*
       * Bila pengguna tadi diarahkan ke sini dari halaman kerja (mis. #/studio),
       * kembalikan dia ke halaman itu. Tanpa ini, ia selalu mendarat di Dasbor
       * dan harus mencari sendiri halaman yang tadi ingin dibuka.
       *
       * CATATAN: params sudah didekode useHashRouter lewat URLSearchParams —
       * decode di sini lagi akan merusak nilai yang mengandung `%` (mis. nilai
       * acak) atau melempar URIError pada pola yang tidak cocok.
       */
      const tujuan = params.next ? params.next : 'dashboard'
      window.location.hash = `/${tujuan}`
    } catch (issue) {
      toast.error('Gagal masuk', issue.message)
      setErrors({ password: issue.message })
    } finally {
      setBusy(false)
    }
  }

  const masukGoogle = async () => {
    try {
      await signInWithGoogle()
    } catch (issue) {
      toast.error('Gagal masuk dengan Google', issue.message)
    }
  }

  const lupaSandi = async () => {
    const pesan = validate(email, [[RULES.required, 'Isi email Anda terlebih dahulu.']])
    if (pesan) {
      setErrors({ email: pesan })
      toast.error('Email belum diisi', pesan)
      return
    }
    try {
      await sendPasswordReset(email)
      toast.success('Tautan dikirim', `Periksa kotak masuk ${email.trim()}.`)
    } catch (issue) {
      toast.error('Gagal mengirim tautan', issue.message)
    }
  }

  return (
    <AuthShell onBack={() => (onExit ? onExit() : (window.location.hash = '/landing'))}>
      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-1.5">
          <h1 className="font-display text-xl font-bold tracking-tight text-chalk">Masuk</h1>
          <p className="text-sm text-chalk-mute">
            Lanjutkan ke dasbor dan kuis yang sudah Anda buat.
          </p>
        </header>

        {/*
          Tombol Google hanya muncul bila providernya benar-benar aktif di
          Supabase. Bila belum, menampilkannya hanya akan membawa pengguna ke
          halaman galat mentah "provider is not enabled".
        */}
        {providers.google ? (
          <>
            <Button variant="secondary" full leadingIcon={GoogleIcon} onClick={masukGoogle}>
              Masuk dengan Google
            </Button>

            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-hairline" />
              <span className="text-xs font-bold text-chalk-faint">atau</span>
              <span className="h-px flex-1 bg-hairline" />
            </div>
          </>
        ) : null}

        <Input
          id="login-email"
          type="email"
          label="Email"
          placeholder="nama@contoh.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (errors.email) setErrors((current) => ({ ...current, email: undefined }))
          }}
          error={errors.email}
          required
        />

        <Input
          id="login-password"
          type="password"
          label="Kata sandi"
          placeholder="Minimal 8 karakter"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (errors.password) setErrors((current) => ({ ...current, password: undefined }))
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submit()
          }}
          error={errors.password}
          required
        />

        <div className="flex items-center justify-between gap-3">
          <Checkbox
            id="login-remember"
            checked={remember}
            onChange={setRemember}
            label="Ingat saya"
          />
          <button
            type="button"
            onClick={lupaSandi}
            className="text-sm font-bold text-accent-blue underline underline-offset-2 hover:text-accent-cyan"
          >
            Lupa kata sandi?
          </button>
        </div>

        <Button variant="brand" size="lg" full loading={busy} onClick={submit}>
          {busy ? 'Memproses' : 'Masuk'}
        </Button>

        <p className="text-sm font-semibold text-chalk-mute">
          Belum punya akun?{' '}
          <button
            type="button"
            onClick={() => {
              window.location.hash = '/register'
            }}
            className="font-extrabold text-accent-blue underline underline-offset-2 hover:text-accent-cyan"
          >
            Daftar gratis
          </button>
        </p>
      </div>
    </AuthShell>
  )
}
