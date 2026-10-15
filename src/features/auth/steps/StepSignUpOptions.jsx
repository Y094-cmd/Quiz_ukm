import Button from '../../../components/ui/Button.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Input from '../../../components/ui/Input.jsx'
import { GoogleIcon } from '../../../components/common/Icons.jsx'
import { useEnabledProviders } from '../../../lib/auth.js'

/**
 * Langkah 1: pilihan metode pendaftaran.
 *
 * CATATAN SIMULASI
 * ----------------
 * Pendaftaran Google maupun email belum terhubung ke penyedia identitas mana
 * pun. Keduanya hanya melanjutkan wizard. Integrasi autentikasi sungguhan
 * dikerjakan pada Phase 6.
 */
export default function StepSignUpOptions({ data, patch, onSubmit, onGoogle }) {
  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())
  const passwordValid = (data.password || '').length >= 6
  const passwordMatches = data.password === data.password2
  const canContinue = emailIsValid && passwordValid && passwordMatches
  const providers = useEnabledProviders()

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1.5">
        <h1 className="font-display text-xl font-bold tracking-tight text-chalk">Daftar akun</h1>
        <p className="text-sm text-chalk-mute">
          Buat akun untuk mulai menyusun dan menjalankan kuis.
        </p>
      </header>

      {/* Tombol Google hanya tampil bila providernya benar-benar aktif. */}
      {providers.google ? (
        <>
          <Button variant="secondary" full leadingIcon={GoogleIcon} onClick={onGoogle}>
            Lanjutkan dengan Google
          </Button>

          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-hairline" />
            <span className="text-xs font-bold text-chalk-faint">atau</span>
            <span className="h-px flex-1 bg-hairline" />
          </div>
        </>
      ) : null}

      <Input
        id="auth-email"
        type="email"
        label="Email"
        placeholder="nama@contoh.com"
        value={data.email}
        onChange={(event) => patch({ email: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && canContinue) onSubmit()
        }}
        hint="Kami memakai email ini hanya untuk keperluan akun."
        required
      />

      <Input
        id="auth-password"
        type="password"
        label="Kata sandi"
        placeholder="Minimal 6 karakter"
        value={data.password || ''}
        onChange={(event) => patch({ password: event.target.value })}
        hint="Minimal 6 karakter."
        required
      />

      <Input
        id="auth-password2"
        type="password"
        label="Ulangi kata sandi"
        placeholder="Ketik ulang kata sandi Anda"
        value={data.password2 || ''}
        onChange={(event) => patch({ password2: event.target.value })}
        error={
          data.password2 && !passwordMatches ? 'Kata sandi tidak sama.' : undefined
        }
        required
      />

      <div className="flex flex-col gap-4">
        <Checkbox
          id="auth-marketing"
          checked={data.marketing}
          onChange={(value) => patch({ marketing: value })}
          label="Kirimi saya rekomendasi dan penawaran CodeLabz Quiz lewat email."
        />
        <Checkbox
          id="auth-partner"
          checked={data.groupMarketing}
          onChange={(value) => patch({ groupMarketing: value })}
          label="Kirimi saya penawaran dari mitra dalam grup CodeLabz."
        />
      </div>

      <Button variant="brand" size="lg" full disabled={!canContinue} onClick={onSubmit}>
        Lanjutkan
      </Button>

      <p className="text-sm font-semibold text-chalk-mute">
        Sudah punya akun?{' '}
        <button
          type="button"
          onClick={() => {
            window.location.hash = '/dashboard'
          }}
          className="font-extrabold text-accent-blue underline underline-offset-2 hover:text-accent-cyan"
        >
          Masuk
        </button>
      </p>

      <div className="flex flex-col gap-3 border-t border-hairline pt-4">
        <p className="text-xs leading-relaxed text-chalk-faint">
          Dengan mendaftar, Anda menyetujui Syarat dan Ketentuan kami. Silakan baca juga Pemberitahuan
          Privasi dan Pemberitahuan Cookie.
        </p>
        <p className="text-xs leading-relaxed text-chalk-faint">
          Pendaftaran ini masih simulasi lokal. Tidak ada data yang dikirim ke server mana pun.
        </p>
      </div>
    </div>
  )
}
