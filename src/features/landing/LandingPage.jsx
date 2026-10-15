import PublicLayout from '../../layouts/PublicLayout.jsx'
import Button from '../../components/ui/Button.jsx'
import HeroSection from './sections/HeroSection.jsx'
import FeatureSection from './sections/FeatureSection.jsx'
import ExperienceSection from './sections/ExperienceSection.jsx'
import StepsSection from './sections/StepsSection.jsx'
import CtaSection from './sections/CtaSection.jsx'
import FooterSection from './sections/FooterSection.jsx'

/**
 * Landing page publik CodeLabz Quiz.
 *
 * Memakai PublicLayout (header + footer) dari fondasi Phase 1.
 * Urutan bagian: hero -> fitur -> pengalaman host & player -> cara kerja
 * -> ajakan bertindak -> footer.
 */

const NAV_LINKS = [
  { id: 'fitur', label: 'Fitur' },
  { id: 'pengalaman', label: 'Pengalaman' },
  { id: 'cara-kerja', label: 'Cara kerja' },
]

/**
 * Gulir ke bagian halaman.
 * Sengaja memakai scrollIntoView, BUKAN tautan #id, karena router aplikasi
 * ini berbasis hash dan akan salah membaca tautan jangkar biasa.
 */
function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function LandingNav() {
  return (
    <>
      {NAV_LINKS.map((link) => (
        <button
          key={link.id}
          type="button"
          onClick={() => scrollToSection(link.id)}
          className="rounded-panel px-3 py-2 text-sm font-bold text-chalk-mute transition-colors hover:bg-white/5 hover:text-chalk"
        >
          {link.label}
        </button>
      ))}
    </>
  )
}

export default function LandingPage({ navigate }) {
  return (
    <PublicLayout
      wide
      nav={<LandingNav />}
      actions={
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              window.location.hash = '/login'
            }}
          >
            Masuk
          </Button>
          <Button
            variant="brand"
            size="sm"
            onClick={() => {
              window.location.hash = '/register'
            }}
          >
            Daftar gratis
          </Button>
        </>
      }
      footer={<FooterSection />}
    >
      <HeroSection navigate={navigate} />
      <FeatureSection />
      <ExperienceSection />
      <StepsSection />
      <CtaSection />
    </PublicLayout>
  )
}
