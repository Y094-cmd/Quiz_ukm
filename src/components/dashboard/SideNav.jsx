import BrandLogo from '../brand/BrandLogo.jsx'
import { cn } from '../../lib/cn.js'
import { useAdminStatus } from '../../lib/auth.js'
import {
  CompassIcon,
  HomeIcon,
  LibraryIcon,
  PlusIcon,
  ReportsIcon,
  ShieldIcon,
  SparklesIcon,
  UserIcon,
} from '../common/Icons.jsx'

/**
 * Navigasi samping untuk area kerja (dasbor, perpustakaan, studio).
 *
 * `items` menerima array { id, label, href, icon, badge? }.
 * Komponen ini hanya menyajikan tampilan; perpindahan halaman ditangani
 * oleh pemanggil lewat onClick.
 *
 * Butir Admin hanya ditambahkan bila akun aktif punya `is_admin` — pengajar
 * biasa tidak melihat pintu masuk ke halaman pengelolaan.
 */
export const DEFAULT_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dasbor', href: '#/dashboard', icon: HomeIcon },
  { id: 'discover', label: 'Jelajahi', href: '#/discover', icon: CompassIcon },
  { id: 'library', label: 'Perpustakaan Kuis', href: '#/library', icon: LibraryIcon },
  { id: 'studio', label: 'Studio Kuis', href: '#/studio', icon: SparklesIcon },
  { id: 'reports', label: 'Laporan', href: '#/reports', icon: ReportsIcon },
  { id: 'profile', label: 'Profil', href: '#/profile', icon: UserIcon },
]

const ADMIN_ITEM = { id: 'admin', label: 'Admin', href: '#/admin', icon: ShieldIcon }

export default function SideNav({
  items = DEFAULT_NAV_ITEMS,
  active = 'dashboard',
  onNavigate,
  onCreate,
  className = '',
}) {
  const { isAdmin } = useAdminStatus()
  const navItems = isAdmin ? [...items, ADMIN_ITEM] : items

  return (
    <nav className={cn('flex h-full flex-col gap-1 p-4', className)}>
      <a href="#/landing" className="mb-4 flex items-center px-1" aria-label="CodeLabz, beranda">
        <BrandLogo height={26} />
      </a>

      {onCreate ? (
        <button
          type="button"
          onClick={onCreate}
          className="mb-3 inline-flex h-11 items-center justify-center gap-2 rounded-panel
            bg-brand-sweep text-sm font-extrabold text-white shadow-glow-violet
            transition-transform hover:-translate-y-px"
        >
          <PlusIcon className="h-4 w-4" />
          Buat kuis baru
        </button>
      ) : null}

      <ul className="flex flex-col gap-0.5">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = item.id === active

          return (
            <li key={item.id}>
              <a
                href={item.href || '#'}
                onClick={onNavigate}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-panel px-3 py-2.5 text-sm font-bold transition-colors',
                  isActive
                    ? 'bg-accent-blue/15 text-accent-blue'
                    : 'text-chalk-mute hover:bg-white/5 hover:text-chalk'
                )}
              >
                <Icon className={cn('h-5 w-5 shrink-0', isActive ? 'text-accent-blue' : 'text-chalk-faint')} />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>

                {item.badge !== undefined ? (
                  <span className="shrink-0 rounded-pill bg-white/8 px-1.5 py-0.5 font-mono text-[11px] font-bold text-chalk-mute">
                    {item.badge}
                  </span>
                ) : null}
              </a>
            </li>
          )
        })}
      </ul>

      {/* Tautan bantuan dihapus: halaman design system bukan bagian produk. */}
    </nav>
  )
}
