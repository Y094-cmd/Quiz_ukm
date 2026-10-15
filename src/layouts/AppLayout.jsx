import { cn } from '../lib/cn.js'

/**
 * Layout aplikasi: sidebar tetap di kiri (desktop) + bilah atas + konten.
 *
 * Dipakai halaman kerja seperti Creator Dashboard dan Quiz Library pada
 * Phase 2. Sidebar disembunyikan di bawah breakpoint lg; halaman yang
 * membutuhkan drawer di ponsel dapat merender `mobileSidebar` sendiri.
 */
export default function AppLayout({
  sidebar = null,
  topbar = null,
  children,
  contentClassName = '',
  className = '',
}) {
  return (
    <div className={cn('flex min-h-screen bg-canvas text-chalk', className)}>
      {sidebar ? (
        <aside className="hidden w-64 shrink-0 border-r border-hairline bg-elevated lg:flex lg:flex-col">
          {sidebar}
        </aside>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {topbar ? (
          <header className="sticky top-0 z-backdrop border-b border-hairline bg-canvas/85 backdrop-blur-md">
            {topbar}
          </header>
        ) : null}

        <main className={cn('flex-1 px-gutter py-6 lg:px-gutter-lg', contentClassName)}>
          {children}
        </main>
      </div>
    </div>
  )
}
