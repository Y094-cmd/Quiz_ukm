import { useState } from 'react'

import AuthShell from './AuthShell.jsx'
import Button from '../../components/ui/Button.jsx'
import Checkbox from '../../components/ui/Checkbox.jsx'
import Input from '../../components/ui/Input.jsx'
import toast from '../../components/ui/toast.js'
import { GoogleIcon } from '../../components/common/Icons.jsx'
import { RULES, validate } from '../../lib/validators.js'

/**
 * Halaman masuk.
 *
 * CATATAN SIMULASI
 * ----------------
 * Autentikasi BELUM tersambung ke Supabase. Formulir ini memvalidasi masukan
 * lalu menampilkan pesan bahwa koneksi belum aktif — bukan berpura-pura
 * berhasil masuk. Penyambungan sungguhan dikerjakan setelah skema Supabase
 * dijalankan.
 */
export default function LoginPage({ onExit }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState({})

  const submit = () => {
    const raw = {
      email:
        validate(email, [
          [RULES.required, 'Email wajib diisi.'],
          [RULES.minLength, 5, 'Email tidak valid.'],
        ]) || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : 'Format email tidak valid.'),
      password: validate(password, [[RULES.minLength, 8, 'Kata sandi minimal 8 karakter.']]),
    }

    const nextErrors = Object.fromEntries(
      Object.entries(raw).filter(([, message]) => Boolean(message))
    )
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      toast.error('Tidak bisa masuk', 'Periksa kembali email dan kata sandi Anda.')
      return
    }

    toast.warning(
      'Autentikasi belum tersambung',
      'Skema Supabase belum dijalankan, jadi proses masuk belum bisa diproses.'
    )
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

        <Button
          variant="secondary"
          full
          leadingIcon={GoogleIcon}
          onClick={() =>
            toast.warning(
              'Autentikasi belum tersambung',
              'Masuk dengan Google akan aktif setelah Supabase dikonfigurasi.'
            )
          }
        >
          Masuk dengan Google
        </Button>

        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-hairline" />
          <span className="text-xs font-bold text-chalk-faint">atau</span>
          <span className="h-px flex-1 bg-hairline" />
        </div>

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
            onClick={() =>
              toast.info('Belum tersedia', 'Pemulihan kata sandi menyusul setelah Supabase aktif.')
            }
            className="text-sm font-bold text-accent-blue underline underline-offset-2 hover:text-accent-cyan"
          >
            Lupa kata sandi?
          </button>
        </div>

        <Button variant="brand" size="lg" full onClick={submit}>
          Masuk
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
