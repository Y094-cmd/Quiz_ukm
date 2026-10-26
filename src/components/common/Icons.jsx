/**
 * Kumpulan ikon SVG inline.
 * Semua ikon memakai stroke="currentColor" agar warna mengikuti teks induknya.
 * Tidak ada ikon emoji di seluruh proyek.
 */

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export function UserIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 20c0-3.8 3.2-5.8 7.2-5.8s7.2 2 7.2 5.8" />
    </svg>
  )
}

export function CompassIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </svg>
  )
}

export function GraduationCapIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M2.5 8.5L12 4l9.5 4.5L12 13z" />
      <path d="M6.5 10.8V16c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-5.2" />
    </svg>
  )
}

export function PlayIcon({ className = 'w-5 h-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      {...base}
      fill="currentColor"
      stroke="none"
    >
      <path d="M7 4.5l12 7.5-12 7.5z" />
    </svg>
  )
}

export function WandIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M5 19l9.5-9.5" />
      <path d="M15.5 4.2l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" />
      <path d="M6 3l.5 1.2L7.7 4.7 6.5 5.2 6 6.4 5.5 5.2 4.3 4.7l1.2-.5z" />
    </svg>
  )
}

export function DiceIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="3.5" y="3.5" width="8" height="8" rx="1.6" />
      <rect x="12.5" y="12.5" width="8" height="8" rx="1.6" />
      <path
        d="M15 6.2l.2 1.4 1.3.2-1.3.2-.2 1.4-.2-1.4-1.3-.2 1.3-.2z"
        fill="currentColor"
      />
      <path
        d="M6.6 6.2l.2 1.4 1.3.2-1.3.2-.2 1.4-.2-1.4-1.3-.2 1.3-.2z"
        fill="currentColor"
      />
    </svg>
  )
}

export function SearchIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21" />
    </svg>
  )
}

export function GlobeIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18" />
    </svg>
  )
}

export function ChevronRightIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2.2}>
      <path d="M9 5l7 7-7 7" />
    </svg>
  )
}

export function ChevronDownIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2.2}>
      <path d="M5 9l7 7 7-7" />
    </svg>
  )
}

export function ChevronUpIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2.2}>
      <path d="M5 15l7-7 7 7" />
    </svg>
  )
}

export function ArrowLeftIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2.2}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  )
}

export function ArrowRightIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2.2}>
      <path d="M9 5l7 7-7 7" />
    </svg>
  )
}

export function MenuIcon({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  )
}

export function CloseIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

export function BellIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M18 15V10a6 6 0 10-12 0v5l-1.6 2.4A1 1 0 005.2 19h13.6a1 1 0 00.8-1.6z" />
      <path d="M9.8 21.2a2.4 2.4 0 004.4 0" />
    </svg>
  )
}

export function StarIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M12 3.5l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.9l6.1-.8z" />
    </svg>
  )
}

export function PauseIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" stroke="none">
      <rect x="7" y="5" width="3.5" height="14" rx="1" />
      <rect x="13.5" y="5" width="3.5" height="14" rx="1" />
    </svg>
  )
}

export function ClockIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  )
}

export function MedalIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="9" r="3" />
      <circle cx="12" cy="9" r="6" />
      <path d="M9.5 14.2L8 21l4-2 4 2-1.5-6.8" />
    </svg>
  )
}

export function DotsIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" stroke="none">
      <circle cx="6" cy="12" r="1.9" />
      <circle cx="12" cy="12" r="1.9" />
      <circle cx="18" cy="12" r="1.9" />
    </svg>
  )
}

export function ShapesIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 8h6V4H4zM14 4h6v6h-6zM15.5 13.5l3 5.5h-6z" />
      <rect x="4" y="13" width="7" height="6" rx="1" />
    </svg>
  )
}

export function ImageIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.6" />
      <path d="M4 17l4.5-4 3.5 3 3-2.5L20 17.5" />
    </svg>
  )
}

export function SlidersIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M6 3v5M6 12v9M12 3v9M12 16v5M18 3v2M18 9v12" />
      <circle cx="6" cy="10" r="2" />
      <circle cx="12" cy="14" r="2" />
      <circle cx="18" cy="7" r="2" />
    </svg>
  )
}

export function PaletteIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M12 3.5a8.5 8.5 0 100 17c1.6 0 2-1 2-1.8s-.8-1.4-.8-2.2c0-.9.7-1.6 1.7-1.6H16a5 5 0 005-5c0-3.6-4-6.4-9-6.4z" />
      <circle cx="8" cy="11" r="1.1" fill="currentColor" />
      <circle cx="11.5" cy="7.8" r="1.1" fill="currentColor" />
      <circle cx="15.4" cy="9.6" r="1.1" fill="currentColor" />
    </svg>
  )
}

export function CheckIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.5 12.5l5 5 10-11" />
    </svg>
  )
}

export function EyeIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function EyeOffIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 4l16 16" />
      <path d="M10.6 6a9.8 9.8 0 011.4-.1c6 0 9.5 6.1 9.5 6.1a17 17 0 01-2.3 3" />
      <path d="M6.4 7.6A16 16 0 002.5 12S6 18.5 12 18.5a9 9 0 003.6-.7" />
      <path d="M9.9 9.9a3 3 0 004.2 4.2" />
    </svg>
  )
}

/** Perisai admin — hanya tampil untuk pengelola aplikasi. */
export function ShieldIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M12 3l7 2.8v5.4c0 4.3-2.8 7.6-7 9.3-4.2-1.7-7-5-7-9.3V5.8z" />
      <path d="M8.8 12.2l2.2 2.2 4.2-4.4" />
    </svg>
  )
}

/** Gembok: `open` = lepas (kait terbuka), default = terkunci. */
export function LockIcon({ className = 'w-5 h-5', open = false }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      {open ? (
        <>
          <path d="M15 3a5 5 0 015 5v1.5" />
          <path d="M8.5 10V8a5 5 0 018.9-3.1" />
          <rect x="5.5" y="10" width="13" height="10" rx="2.5" />
          <path d="M12 14v3" />
        </>
      ) : (
        <>
          <rect x="5.5" y="10" width="13" height="10" rx="2.5" />
          <path d="M8.5 10V8a3.5 3.5 0 017 0v2" />
          <path d="M12 14v3" />
        </>
      )}
    </svg>
  )
}

export function FullscreenIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 9V4h5" />
      <path d="M20 15v5h-5" />
      <path d="M15 4h5v5" />
      <path d="M9 20H4v-5" />
    </svg>
  )
}

/** Pengeras suara: `dentang` = sedang berbunyi, `diam` = bisu. */
export function SpeakerIcon({ className = 'w-5 h-5', dentang = true }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M11 5L6.5 9H3.5v6h3L11 19V5z" />
      {dentang ? (
        <>
          <path d="M14.5 9.5a3.6 3.6 0 010 5" />
          <path d="M17 7.5a7 7 0 010 9" />
        </>
      ) : (
        <>
          <path d="M15.5 9.5L21 15" />
          <path d="M21 9.5L15.5 15" />
        </>
      )}
    </svg>
  )
}

export function LibraryIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 5.5h16M4 12h16M4 18.5h10" />
    </svg>
  )
}

export function ReportsIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 20V4" />
      <path d="M4 20h16" />
      <rect x="7.5" y="12" width="3" height="5" />
      <rect x="13" y="8" width="3" height="9" />
      <rect x="18" y="14" width="2.5" height="3" />
    </svg>
  )
}

export function GroupsIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
      <circle cx="16.5" cy="9.5" r="2.5" />
      <path d="M15.5 19c0-2.4.8-4 2.3-4.8 1.5.5 2.7 2 2.7 4.8" />
    </svg>
  )
}

export function SparklesIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M10 3l1.6 4.2L16 9l-4.4 1.8L10 15l-1.6-4.2L4 9l4.4-1.8z" />
      <path d="M17.5 13l.9 2.3 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" />
    </svg>
  )
}

export function HandIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M9 11V5.5a1.5 1.5 0 013 0V11" />
      <path d="M12 11V4.5a1.5 1.5 0 013 0V11" />
      <path d="M15 11V6.5a1.5 1.5 0 013 0V13c0 4-2.7 7-6.5 7S5 17.6 5 14v-2.5a1.5 1.5 0 013 0V14" />
      <path d="M9 11v4" />
    </svg>
  )
}

export function HelpIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.4 9.4a2.7 2.7 0 115.2.9c-.4.9-1.6 1.3-2 2.2-.3.6-.2 1.3-.4 1.9" />
      <path d="M12 17.4h.01" />
    </svg>
  )
}

export function RocketIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M12 3c3.2 2 5 5.4 5 9l-2.6 2.6H9.6L7 12c0-3.6 1.8-7 5-9z" />
      <path d="M9.6 14.6L7.4 19l3-1.2M14.4 14.6l2.2 4.4-3-1.2" />
      <circle cx="12" cy="10.5" r="1.4" />
    </svg>
  )
}

export function PlusIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2.4}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function MailIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="3.5" y="6" width="17" height="12" rx="2.4" />
      <path d="M4.5 7.5l7.5 5.8 7.5-5.8" />
    </svg>
  )
}

/** Menyalin kuis (duplikat). */
export function CopyIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="9" y="9" width="11" height="11" rx="2.2" />
      <path d="M5.5 15H4.8A1.8 1.8 0 013 13.2V4.8A1.8 1.8 0 014.8 3h8.4A1.8 1.8 0 0115 4.8v.7" />
    </svg>
  )
}

/** Menghapus kuis. */
export function TrashIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 7h16M9.5 7V5.2A1.2 1.2 0 0110.7 4h2.6l1.2 1.2V7M6.4 7l.8 12.1a1.4 1.4 0 001.4 1.3h6.8a1.4 1.4 0 001.4-1.3L17.6 7M10 11v6M14 11v6" />
    </svg>
  )
}

/** Wadah folder kuis. */
export function FolderIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M3.5 6.8A1.8 1.8 0 015.3 5h4.2l2 2.4h7.2a1.8 1.8 0 011.8 1.8v8.9a1.8 1.8 0 01-1.8 1.8H5.3a1.8 1.8 0 01-1.8-1.8V6.8z" />
    </svg>
  )
}

export function CheckCircleIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2.2}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.6 2.6L16 9.8" />
    </svg>
  )
}

export function CardIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="4" y="6" width="16" height="12" rx="2" />
      <path d="M8 11h3M8 14h6" />
    </svg>
  )
}

export function ScreenIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="M12 17v3M8.5 20h7" />
    </svg>
  )
}

export function BoltIcon({ className = 'w-7 h-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M13 2.5L5.5 13.5H11l-.8 8 7.3-11H12z" />
    </svg>
  )
}

export function TargetIcon({ className = 'w-7 h-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M7 2.8h10v18.4H7z" />
      <circle cx="12" cy="10" r="2.6" />
      <path d="M12 15.2v2.4" />
    </svg>
  )
}

export function TrophyIcon({ className = 'w-7 h-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M7 4h10v4.5a5 5 0 01-10 0z" />
      <path d="M7 5.5H4.5v1.2A3.3 3.3 0 007.8 10M17 5.5h2.5v1.2A3.3 3.3 0 0116.2 10" />
      <path d="M10 13.5h4V17h-4zM8 20h8" />
    </svg>
  )
}

export function NewsIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 5.5h12v13H6.5A2.5 2.5 0 014 16z" />
      <path d="M16 9h4v7.5a2.5 2.5 0 01-2.5 2.5H16z" />
    </svg>
  )
}

export function GridIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 6.5h6V11H4zM14 6.5h6V11h-6zM4 14h6v4.5H4zM14 14h6v4.5h-6z" />
    </svg>
  )
}

export function HomeIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 10.5L12 4l8 6.5" />
      <path d="M6 10v9.5h12V10" />
    </svg>
  )
}

export function CapIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M3 8.5L12 4.5l9 4-9 4z" />
      <path d="M7 11v4c0 1.7 2.2 3 5 3s5-1.3 5-3v-4" />
    </svg>
  )
}

export function BankIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M3.5 9L12 4.5 20.5 9" />
      <path d="M6 10.5v8M12 10.5v8M18 10.5v8M3.5 19.5h17" />
    </svg>
  )
}

export function CaseIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="3" y="7.5" width="18" height="12" rx="2" />
      <path d="M9 7.5V6a2 2 0 012-2h2a2 2 0 012 2v1.5M3 13h18" />
    </svg>
  )
}

export function ExternalIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M14 4h6v6M20 4l-8 8" />
      <path d="M18 14v5a1.5 1.5 0 01-1.5 1.5H5A1.5 1.5 0 013.5 19V7.5A1.5 1.5 0 015 6h5" />
    </svg>
  )
}

/**
 * Tanda Google untuk tombol masuk dengan Google.
 * Path mengikuti lambang Google 4 warna (biru, merah, kuning, hijau).
 */
export function GoogleIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

/** Pensil untuk tombol ubah karakter di ruang tunggu. */
export function PencilIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 20l4.2-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z" />
      <path d="M13.5 6.5l3 3" />
      <path d="M4 20h5" />
    </svg>
  )
}

/** Wajah tersenyum untuk tombol reaksi peserta. */
export function SmileIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.2 14.2c.9 1.3 2.2 2 3.8 2s2.9-.7 3.8-2" />
      <path d="M9 9.6h.01M15 9.6h.01" />
    </svg>
  )
}

/**
 * Peta nama ikon ke komponen, supaya data konten bisa memakai string.
 */
export const iconMap = {
  compass: CompassIcon,
  cap: CapIcon,
  play: PlayIcon,
  wand: WandIcon,
  dice: DiceIcon,
  news: NewsIcon,
  case: CaseIcon,
  bank: BankIcon,
  home: HomeIcon,
  grid: GridIcon,
  bolt: BoltIcon,
  target: TargetIcon,
  trophy: TrophyIcon,
}

export default {
  CompassIcon,
  GraduationCapIcon,
  PlayIcon,
  WandIcon,
  DiceIcon,
  SearchIcon,
  GlobeIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  MenuIcon,
  CloseIcon,
  BellIcon,
  StarIcon,
  PauseIcon,
  ShieldIcon,
  LibraryIcon,
  ReportsIcon,
  GroupsIcon,
  SparklesIcon,
  HelpIcon,
  RocketIcon,
  PlusIcon,
  MailIcon,
  CheckCircleIcon,
  ClockIcon,
  MedalIcon,
  DotsIcon,
  ShapesIcon,
  ImageIcon,
  SlidersIcon,
  PaletteIcon,
  CheckIcon,
  EyeIcon,
  CardIcon,
  ScreenIcon,
  ExternalIcon,
  PencilIcon,
  SmileIcon,
}
