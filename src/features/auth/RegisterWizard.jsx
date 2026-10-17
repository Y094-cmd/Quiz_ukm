import { useCallback, useEffect, useState } from 'react'
import AuthShell from './AuthShell.jsx'
import StepSignUpOptions from './steps/StepSignUpOptions.jsx'
import StepUserType from './steps/StepUserType.jsx'
import StepWorkplace from './steps/StepWorkplace.jsx'
import StepDone from './steps/StepDone.jsx'
import StepSukses from './steps/StepSukses.jsx'
import { stepMeta } from './stepsData.js'
import { signUpWithEmail, signInWithGoogle, useAuthSession } from '../../lib/auth.js'
import toast from '../../components/ui/toast.js'

const initialData = {
  email: '',
  password: '',
  password2: '',
  googleEmail: '',
  authMethod: null,
  marketing: false,
  groupMarketing: false,
  userType: null,
  workplace: null,
}

/**
 * RegisterWizard: orchestrator langkah registrasi.
 *
 * Urutan langkah:
 * options (Sign up) -> user-type -> workplace -> done
 *
 * Riwayat langkah disimpan sebagai stack supaya tombol Back
 * selalu tahu harus kembali ke langkah mana.
 */
export default function RegisterWizard({ onExit }) {
  const [stack, setStack] = useState(['options'])
  const [data, setData] = useState(initialData)
  const [busy, setBusy] = useState(false)
  const { user, loading } = useAuthSession()

  /**
   * Membuat akun SUNGGUHAN di Supabase, lalu menampilkan langkah sukses.
   *
   * Bug lama: pengguna dilempar begitu ke halaman MASUK hanya dengan toast.
   * Bila proyek membutuhkan konfirmasi email, dia tampak "terdampar" —
   * tidak jelas bahwa akunnya sudah jadi dan tinggal menunggu email. Kini:
   *   - Bila Supabase langsung memberikan sesi (proyek auto-confirm), pengguna
   *     dibawa ke dasbor tembus.
   *   - Bila tidak, langkah "Cek email Anda" menjelaskan langkahnya dengan
   *     tepat, dan BARU setelah itu tombol menuju halaman masuk.
   */
  const finishSignUp = useCallback(async () => {
    setBusy(true)
    try {
      const hasil = await signUpWithEmail(data.email, data.password, {
        display_name: data.email.split('@')[0],
        role: data.userType,
        workplace: data.workplace,
      })

      if (hasil?.session) {
        /* Proyek dikonfigurasi tanpa konfirmasi email — sesi sudah aktif. */
        toast.success('Akun dibuat', 'Langsung masuk ke dasbor Anda.')
        window.location.hash = '/dashboard'
        return
      }

      toast.success('Akun dibuat', 'Kami mengirim email konfirmasi. Buka tautannya sebelum masuk.')
      setStack((prev) => [...prev, 'selesai-sukses'])
    } catch (issue) {
      toast.error('Gagal mendaftar', issue.message)
    } finally {
      setBusy(false)
    }
  }, [data])

  const current = stack[stack.length - 1]
  const meta = stepMeta[current]

  /*
   * Bila pengguna SUDAH masuk dengan akun nyata, halaman daftar tidak ada
   * gunanya — langsung dasbor. Ini yang menyelamatkan perputaran tombol
   * mundur peramban: dari dasbor → masuk → (kembali) kembali ke dasbor yang
   * sama, bukan ke lembar daftar yang membingungkan.
   * Pengguna ANONIM (peserta sedang bergabung) TIDAK diarahkan — dia memang
   * boleh mendaftar akun saat sesi masih tersimpan.
   */
  useEffect(() => {
    if (!loading && user && !user.is_anonymous) window.location.hash = '/dashboard'
  }, [loading, user])

  const patch = useCallback((values) => {
    setData((prev) => ({ ...prev, ...values }))
  }, [])

  const goTo = useCallback((step) => {
    setStack((prev) => [...prev, step])
  }, [])

  const goBack = useCallback(() => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))
  }, [])

  const exitWizard = useCallback(() => {
    if (typeof onExit === 'function') onExit()
    else window.location.hash = '/landing'
  }, [onExit])

  const handleBack = () => {
    if (stack.length > 1) goBack()
    else exitWizard()
  }

  const handleGoogle = async () => {
    try {
      await signInWithGoogle()
    } catch (issue) {
      toast.error('Gagal masuk dengan Google', issue.message)
    }
  }

  const handleEmailSubmit = () => {
    patch({ authMethod: 'email' })
    goTo('user-type')
  }

  const handleUserType = (id) => {
    patch({ userType: id })
    goTo('workplace')
  }

  const handleWorkplace = (id) => {
    patch({ workplace: id })
    goTo('done')
  }

  return (
    <AuthShell onBack={handleBack} width={meta.width} stepKey={current}>
      {current === 'options' ? (
        <StepSignUpOptions
          data={data}
          patch={patch}
          onSubmit={handleEmailSubmit}
          onGoogle={handleGoogle}
        />
      ) : null}

      {current === 'user-type' ? <StepUserType data={data} onSelect={handleUserType} /> : null}

      {current === 'workplace' ? <StepWorkplace data={data} onSelect={handleWorkplace} /> : null}

      {current === 'done' ? (
        <StepDone data={data} onFinish={finishSignUp} busy={busy} />
      ) : null}

      {current === 'selesai-sukses' ? (
        <StepSukses
          email={data.email}
          onLanjutMasuk={() => {
            if (typeof onExit === 'function') onExit()
            else window.location.hash = '/login'
          }}
        />
      ) : null}
    </AuthShell>
  )
}
