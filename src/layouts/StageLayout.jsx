import { cn } from '../lib/cn.js'

/**
 * Layout panggung: layar penuh, untuk Host View dan Player View.
 *
 * Tinggi memakai satuan dvh (dynamic viewport height), bukan vh/h-screen.
 * Di peramban ponsel, 100vh mengukur tinggi LAYAR termasuk bilah alamat yang
 * bisa muncul-hilang, sehingga bagian bawah konten terpotong. dvh mengikuti
 * tinggi area pandang yang benar-benar terlihat.
 *
 * Area panggung dapat digulir. Ini penting: di ponsel, soal dan empat pilihan
 * jawaban tidak muat dalam satu layar, dan sebelumnya konten terpotong tanpa
 * cara apa pun untuk melihatnya.
 */
export default function StageLayout({ topbar = null, controls = null, children, className = '' }) {
  return (
    <div className={cn('flex h-dvh flex-col overflow-hidden bg-canvas text-chalk', className)}>
      {topbar}

      <div className="dark-scroll relative min-h-0 flex-1 overflow-y-auto">{children}</div>

      {controls}
    </div>
  )
}
