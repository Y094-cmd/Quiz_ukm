import BrandLogo from '../brand/BrandLogo.jsx'
import Badge from '../ui/Badge.jsx'
import IconButton from '../ui/IconButton.jsx'
import { CloseIcon, GroupsIcon } from '../common/Icons.jsx'

/**
 * Bilah atas untuk layar panggung (host, hasil, peringkat, podium).
 * Dipakai bersama agar tampilan layar panggung tetap seragam.
 *
 * CATATAN MOBILE: ponsel sempit (320px) tidak punya ruang untuk logo, PIN,
 * jumlah peserta, tombol aksi, dan tombol keluar sekaligus. Logo
 * disembunyikan di bawah 640px dan kelompok kanan diizinkan menyusut, sehingga
 * bilah ini mendoruk (truncate) alih-alih MELUber dan terpotong.
 */
export default function StageTopBar({
  pin,
  quizTitle,
  participants = 0,
  right = null,
  exitTo = '/dashboard',
}) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-hairline bg-elevated px-3 sm:gap-3 sm:px-4">
      <span className="hidden shrink-0 sm:block">
        <BrandLogo height={24} />
      </span>

      {quizTitle ? (
        <span className="hidden min-w-0 truncate text-xs font-bold text-chalk-faint sm:block">
          {quizTitle}
        </span>
      ) : null}

      <span className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
        {pin ? <span className="text-pin shrink-0 text-sm text-accent-cyan">{pin}</span> : null}

        {participants > 0 ? (
          <span className="hidden shrink-0 items-center gap-1.5 text-xs font-bold text-chalk-mute sm:inline-flex">
            <GroupsIcon className="h-4 w-4" />
            {participants}
          </span>
        ) : null}

        <span className="flex min-w-0 items-center gap-2">{right}</span>

        <IconButton
          icon={CloseIcon}
          label="Keluar dari layar panggung"
          size="sm"
          className="shrink-0"
          onClick={() => {
            window.location.hash = exitTo
          }}
        />
      </span>
    </header>
  )
}

/**
 * Bilah kendali bawah untuk layar panggung.
 *
 * CATATAN MOBILE: ponsel sempit (320px) tidak punya ruang untuk status plus
 * beberapa tombol dalam satu baris, sehingga tombol meluber dan terpotong.
 * Karena ini barisnya dibiarkan membungkus dan tingginya memakai min-h,
 * bukan tinggi tetap — tombol pindah ke baris berikutnya alih-alih terpotong.
 */
export function StageControls({ children, status = null }) {
  return (
    <nav className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-t border-hairline bg-elevated px-4 py-2">
      {status ? (
        <Badge tone="neutral" size="sm" className="shrink-0">
          {status}
        </Badge>
      ) : null}
      <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
        {children}
      </span>
    </nav>
  )
}
