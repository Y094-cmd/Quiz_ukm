import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import { CheckCircleIcon, MailIcon, RocketIcon } from '../../../components/common/Icons.jsx'

/**
 * Langkah terakhir pendaftaran yang BERHASIL.
 *
 * Latar cerita bug: dulu wizard langsung melempar pengguna ke halaman MASUK
 * hanya dengan toast — tanpa penjelasan bahwa akun perlu dikonfirmasi lewat
 * email. Pengguna mengira pendaftarannya gagal ("bug saat daftar"), lalu
 * mencoba menekan tombol kembali peramban dan mendarat di dasbor dengan
 * sesi lama yang profilnya tidak sinkron.
 *
 * Layar ini menegaskan apa yang TEPAT terjadi beserta langkahnya, sehingga
 * tidak ada rasa "terdampar".
 */
export default function StepSukses({ email, onLanjutMasuk }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full border border-success/35 bg-success/12">
          <CheckCircleIcon className="h-7 w-7 text-success" />
        </span>

        <h1 className="font-display text-xl font-bold tracking-tight text-chalk">
          Akun berhasil dibuat
        </h1>
        <p className="text-sm text-chalk-mute">
          Satu langkah terakhir: CodeLabz mengirim tautan konfirmasi ke email Anda
          untuk memastikan bahwa alamat itu benar milik Anda.
        </p>
      </div>

      <Card padding="md" className="flex items-center gap-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-blue/15 text-accent-blue">
          <MailIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wide text-chalk-faint">
            Tautan dikirim ke
          </p>
          <p className="truncate font-display text-sm font-extrabold text-chalk">{email}</p>
        </div>
      </Card>

      <ol className="flex flex-col gap-2 rounded-card border border-hairline bg-surface/60 px-4 py-3.5 text-sm text-chalk-soft">
        <li className="flex gap-2.5">
          <span className="font-mono text-xs font-bold text-accent-cyan">1.</span>
          Buka kotak masuk email Anda (cek juga folder promosi/spam).
        </li>
        <li className="flex gap-2.5">
          <span className="font-mono text-xs font-bold text-accent-cyan">2.</span>
          Klik tautan konfirmasinya di peramban yang sama.
        </li>
        <li className="flex gap-2.5">
          <span className="font-mono text-xs font-bold text-accent-cyan">3.</span>
          Kembali ke CodeLabz dan masuk dengan email + kata sandi Anda.
        </li>
      </ol>

      <Button variant="brand" size="lg" full leadingIcon={RocketIcon} onClick={onLanjutMasuk}>
        Lanjut ke halaman masuk
      </Button>
    </div>
  )
}
