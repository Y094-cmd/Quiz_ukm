import StageLayout from '../../layouts/StageLayout.jsx'
import Spinner from '../ui/Spinner.jsx'
import ErrorState from '../ui/ErrorState.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import Button from '../ui/Button.jsx'
import { LibraryIcon, PlayIcon } from '../common/Icons.jsx'

/**
 * Keadaan bukan-konten untuk layar panggung mandiri (#/result, #/leaderboard,
 * #/podium): sedang memuat, gagal, dan belum ada sesi yang dipilih.
 *
 * Ketiga halaman memakainya dengan cara yang sama, jadi keadaannya dikumpulkan
 * di satu berkas supaya tidak ditulis tiga kali dan tetap seragam.
 *
 * Semuanya memakai StageLayout agar tinggi layar tetap konsisten — termasuk saat
 * masih memuat, supaya tata letak tidak melompat begitu data tiba.
 */

export function StageLoading({ label = 'Memuat data sesi' }) {
  return (
    <StageLayout>
      <div className="flex h-full items-center justify-center">
        <Spinner size="lg" label={label} />
      </div>
    </StageLayout>
  )
}

export function StageError({ error, onRetry, title = 'Gagal memuat sesi' }) {
  return (
    <StageLayout>
      <div className="flex h-full items-center justify-center px-gutter">
        <ErrorState
          title={title}
          description={
            error?.message ||
            'Data sesi tidak dapat diambil. Sesi mungkin sudah dihapus, atau Anda tidak berhak melihatnya.'
          }
          onRetry={onRetry}
          className="max-w-lg"
        />
      </div>
    </StageLayout>
  )
}

/**
 * Ditampilkan bila alamat tidak menyertakan parameter `session`.
 *
 * Halaman ini tidak punya sesi "sendiri": ia selalu menampilkan sesi yang
 * ditunjuk alamat. Tanpa parameter, yang benar adalah menjelaskan dari mana
 * sesi itu datang, bukan menampilkan data contoh yang menyesatkan.
 */
export function StageNoSession() {
  return (
    <StageLayout>
      <div className="flex h-full items-center justify-center px-gutter">
        <EmptyState
          icon={LibraryIcon}
          title="Belum ada sesi yang dipilih"
          description="Layar ini menampilkan satu sesi permainan. Mulai sesi dari Layar Host, atau buka salah satu sesi di halaman Laporan."
          action={
            <Button
              variant="brand"
              leadingIcon={PlayIcon}
              onClick={() => {
                window.location.hash = '/host'
              }}
            >
              Buka Layar Host
            </Button>
          }
          className="max-w-lg"
        />
      </div>
    </StageLayout>
  )
}
