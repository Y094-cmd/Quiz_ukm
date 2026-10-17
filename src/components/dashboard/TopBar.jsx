import { cn } from '../../lib/cn.js'
import { BellIcon, MenuIcon, SearchIcon } from '../common/Icons.jsx'
import IconButton from '../ui/IconButton.jsx'
import Input from '../ui/Input.jsx'
import PlayerBadge from '../game/PlayerBadge.jsx'

/**
 * Bilah atas area kerja.
 *
 * `onOpenMenu` hanya ditampilkan di layar kecil, tempat sidebar berubah
 * menjadi drawer.
 */
export default function TopBar({
  title,
  searchPlaceholder = 'Cari kuis...',
  searchValue,
  onSearch,
  onOpenMenu,
  userName = 'Pengguna',
  actions = null,
  className = '',
}) {
  return (
    <div className={cn('flex h-16 items-center gap-3 px-gutter lg:px-gutter-lg', className)}>
      {onOpenMenu ? (
        <IconButton
          icon={MenuIcon}
          label="Buka menu"
          onClick={onOpenMenu}
          className="lg:hidden"
        />
      ) : null}

      {title ? (
        <h1 className="font-display text-lg font-bold tracking-tight text-chalk">{title}</h1>
      ) : null}

      <div className="ml-auto hidden w-full max-w-xs md:block">
        <Input
          id="topbar-search"
          type="search"
          placeholder={searchPlaceholder}
          leadingIcon={SearchIcon}
          value={searchValue}
          onChange={(event) => onSearch?.(event.target.value)}
          className="h-10"
        />
      </div>

      <div className="ml-auto flex min-w-0 items-center gap-2 md:ml-0">
        {actions}

        <IconButton icon={BellIcon} label="Notifikasi" />

        {/*
         * `min-w-0` + `max-w` membuat nama akun terpotong dengan elipsis di
         * ponsel sempit alih-alih memaksa seluruh halaman melebar 7px.
         */}
        <PlayerBadge
          name={userName}
          size="sm"
          className="min-w-0 max-w-[124px] border-0 bg-transparent px-1 py-0 sm:max-w-none"
        />
      </div>
    </div>
  )
}
