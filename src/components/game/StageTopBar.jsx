import BrandLogo from '../brand/BrandLogo.jsx'
import Badge from '../ui/Badge.jsx'
import IconButton from '../ui/IconButton.jsx'
import { CloseIcon, GroupsIcon } from '../common/Icons.jsx'

/**
 * Bilah atas untuk layar panggung (host, hasil, peringkat, podium).
 * Dipakai bersama agar tampilan layar panggung tetap seragam.
 */
export default function StageTopBar({
  pin,
  quizTitle,
  participants = 0,
  right = null,
  exitTo = '/dashboard',
}) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-elevated px-4">
      <BrandLogo height={24} />

      {quizTitle ? (
        <span className="hidden text-xs font-bold text-chalk-faint sm:block">{quizTitle}</span>
      ) : null}

      <span className="ml-auto flex items-center gap-3">
        {pin ? <span className="text-pin text-sm text-accent-cyan">{pin}</span> : null}

        {participants > 0 ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-chalk-mute">
            <GroupsIcon className="h-4 w-4" />
            {participants}
          </span>
        ) : null}

        {right}

        <IconButton
          icon={CloseIcon}
          label="Keluar dari layar panggung"
          size="sm"
          onClick={() => {
            window.location.hash = exitTo
          }}
        />
      </span>
    </header>
  )
}

/** Bilah kendali bawah untuk layar panggung. */
export function StageControls({ children, status = null }) {
  return (
    <nav className="flex h-14 shrink-0 items-center gap-2 border-t border-hairline bg-elevated px-4">
      {status ? <Badge tone="neutral" size="sm">{status}</Badge> : null}
      <span className="ml-auto flex items-center gap-2">{children}</span>
    </nav>
  )
}
