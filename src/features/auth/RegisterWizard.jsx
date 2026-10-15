import { useCallback, useState } from 'react'
import AuthShell from './AuthShell.jsx'
import StepSignUpOptions from './steps/StepSignUpOptions.jsx'
import StepUserType from './steps/StepUserType.jsx'
import StepWorkplace from './steps/StepWorkplace.jsx'
import StepDone from './steps/StepDone.jsx'
import { stepMeta } from './stepsData.js'

const initialData = {
  email: '',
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

  const current = stack[stack.length - 1]
  const meta = stepMeta[current]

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

  const handleGoogle = () => {
    patch({ authMethod: 'google', googleEmail: 'gaya.baru@gmail.com' })
    goTo('user-type')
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

      {current === 'done' ? <StepDone data={data} onFinish={exitWizard} /> : null}
    </AuthShell>
  )
}
