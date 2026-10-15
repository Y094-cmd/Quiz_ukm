import BrandLogo from '../../../components/brand/BrandLogo.jsx'

/**
 * Footer landing page.
 *
 * Sengaja HANYA memuat tautan publik. Tautan ke area kerja (Dasbor,
 * Perpustakaan, Studio) sudah dihapus: area itu butuh masuk terlebih dahulu
 * dan bukan urusan halaman pemasaran.
 *
 * Tautan bagian memakai gulir dalam halaman, BUKAN tautan #id, karena router
 * aplikasi ini berbasis hash.
 */
const SECTIONS = [
  { id: 'fitur', label: 'Fitur' },
  { id: 'pengalaman', label: 'Pengalaman' },
  { id: 'cara-kerja', label: 'Cara kerja' },
]

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function FooterSection() {
  return (
    <footer className="border-t border-hairline bg-elevated/60">
      <div className="mx-auto max-w-6xl px-gutter py-12 lg:px-gutter-lg">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          {/* Identitas */}
          <div className="flex flex-col gap-4">
            <BrandLogo height={34} />
            <p className="max-w-sm text-sm leading-relaxed text-chalk-mute">
              Platform kuis real-time untuk kelas, komunitas, dan acara. Peserta bergabung lewat
              Game PIN tanpa perlu memasang aplikasi.
            </p>
          </div>

          {/* Bagian pada halaman ini */}
          <nav className="flex flex-col gap-3" aria-label="Bagian halaman">
            <p className="text-xs font-bold uppercase tracking-wider text-chalk-faint">
              Halaman ini
            </p>
            <ul className="flex flex-col gap-2">
              {SECTIONS.map((section) => (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    className="text-sm font-semibold text-chalk-mute transition-colors hover:text-chalk"
                  >
                    {section.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Keterangan */}
          <div className="flex flex-col gap-3">
            <p className="text-xs font-bold uppercase tracking-wider text-chalk-faint">Status</p>
            <p className="text-sm leading-relaxed text-chalk-mute">
              Versi pengembangan. Akun, penyimpanan kuis, dan permainan langsung sedang dalam
              pengerjaan.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-semibold text-chalk-faint">
            CodeLabz Quiz. Seluruh hak cipta dilindungi.
          </p>
          <p className="text-xs font-semibold text-chalk-faint">
            Dibuat untuk kelas dan komunitas di Indonesia.
          </p>
        </div>
      </div>
    </footer>
  )
}
