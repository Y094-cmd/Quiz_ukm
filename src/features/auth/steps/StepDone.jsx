import Badge from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import { CheckCircleIcon, RocketIcon } from '../../../components/common/Icons.jsx'
import { userTypes, workplaces } from '../stepsData.js'

/**
 * Layar penutup wizard.
 *
 * CATATAN SIMULASI
 * ----------------
 * Akun belum benar-benar dibuat. Halaman ini hanya merangkum pilihan pengguna
 * dan menegaskan bahwa tidak ada data yang dikirim ke server.
 */
export default function StepDone({ data, onFinish, busy = false }) {
  const role = userTypes.find((item) => item.id === data.userType)
  const place = workplaces.find((item) => item.id === data.workplace)

  const rows = [
    { label: 'Email', value: data.email || data.googleEmail || '—' },
    { label: 'Paling sesuai', value: role ? role.label : '—' },
    { label: 'Tempat pemakaian', value: place ? place.label : '—' },
  ]

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full border border-success/35 bg-success/12">
          <CheckCircleIcon className="h-7 w-7 text-success" />
        </span>

        <h1 className="font-display text-xl font-bold tracking-tight text-chalk">
          Selamat datang di CodeLabz Quiz!
        </h1>
        <p className="text-sm text-chalk-mute">
          Akun Anda siap. Ini masih simulasi lokal — tidak ada data yang dikirim ke mana pun.
        </p>
      </div>

      <Card padding="none" className="overflow-hidden">
        <dl className="divide-y divide-hairline">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-xs font-bold text-chalk-faint">{row.label}</dt>
              <dd className="min-w-0 truncate text-sm font-extrabold text-chalk">{row.value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Badge tone="cyan" dot className="self-center">
        Autentikasi sungguhan menyusul pada Phase 6
      </Badge>

      <Button
        variant="brand"
        size="lg"
        full
        loading={busy}
        leadingIcon={RocketIcon}
        onClick={onFinish}
      >
        {busy ? 'Membuat akun' : 'Buat akun saya'}
      </Button>
    </div>
  )
}
