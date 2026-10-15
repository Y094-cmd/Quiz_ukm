import { useState } from 'react'

import Badge from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import PinInput from '../../../components/game/PinInput.jsx'
import Reveal from '../../../components/common/Reveal.jsx'
import { Scene3D } from '../../../components/three'
import { BoltIcon, RocketIcon, TrophyIcon } from '../../../components/common/Icons.jsx'

/**
 * Bagian hero landing page.
 *
 * Pusat perhatian adalah logo 3D CodeLabz (logo.glb) yang berputar, mengambang,
 * dan mengikuti gerakan kursor serta gulir halaman. Tepat di bawah logo
 * terdapat wordmark "Quiz" sehingga keduanya terbaca sebagai satu kesatuan
 * identitas.
 *
 * Bila perangkat tidak mendukung WebGL, Scene3D otomatis menampilkan logo PNG
 * sebagai pengganti tanpa mematahkan tata letak.
 */
export default function HeroSection({ navigate }) {
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')

  const goToPlayer = () => {
    if (pin.length < 6) {
      setPinError('Masukkan 6 angka Game PIN terlebih dahulu.')
      return
    }
    setPinError('')
    if (typeof navigate === 'function') navigate(`join?pin=${pin}`)
    else window.location.hash = `/join?pin=${pin}`
  }

  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 cyber-grid opacity-60" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-glow-violet" />
      <div className="pointer-events-none absolute -right-32 top-24 h-[460px] w-[460px] rounded-full bg-glow-cyan" />
      <div className="pointer-events-none absolute -left-40 bottom-0 h-[380px] w-[380px] rounded-full bg-glow-blue" />

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-gutter py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8 lg:px-gutter-lg lg:py-20">
        {/* ------------------------------- Teks ------------------------------- */}
        <div className="flex min-w-0 flex-col items-start gap-6">
          <Reveal>
            <Badge tone="cyan" dot>
              Kuis real-time untuk kelas dan acara
            </Badge>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-chalk sm:text-5xl lg:text-6xl">
              Belajar jadi seru,
              <br />
              <span className="text-brand-gradient">dalam hitungan detik.</span>
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="max-w-xl text-base leading-relaxed text-chalk-mute sm:text-lg">
              Buat kuis, bagikan Game PIN, lalu mainkan bersama. Peserta menjawab dari ponsel
              masing-masing sementara layar utama menampilkan pertanyaan, waktu, dan peringkat
              secara langsung.
            </p>
          </Reveal>

          <Reveal delay={240}>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="brand"
                size="lg"
                leadingIcon={RocketIcon}
                onClick={() => {
                  window.location.hash = '/register'
                }}
              >
                Mulai gratis
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => {
                  document
                    .getElementById('join-card')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }}
              >
                Gabung dengan PIN
              </Button>
            </div>
          </Reveal>

          <Reveal delay={300}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold text-chalk-faint">
              <span className="inline-flex items-center gap-2">
                <BoltIcon className="h-4 w-4 text-accent-cyan" />
                Tanpa pemasangan aplikasi
              </span>
              <span className="inline-flex items-center gap-2">
                <TrophyIcon className="h-4 w-4 text-warning" />
                Peringkat otomatis
              </span>
            </div>
          </Reveal>

          {/* Kartu gabung cepat */}
          <Reveal delay={360} className="w-full max-w-md">
            <Card id="join-card" padding="md" variant="glass">
              <p className="mb-1 text-sm font-bold text-chalk">Punya Game PIN?</p>
              <p className="mb-4 text-xs text-chalk-mute">
                Masukkan PIN dari layar host untuk ikut bermain.
              </p>

              <PinInput
                value={pin}
                onChange={(next) => {
                  setPin(next)
                  if (pinError) setPinError('')
                }}
                onComplete={() => setPinError('')}
                className="mb-3"
              />

              {pinError ? (
                <p role="alert" className="mb-2 text-center text-xs font-bold text-danger">
                  {pinError}
                </p>
              ) : null}

              <Button variant="primary" full onClick={goToPlayer}>
                Gabung sekarang
              </Button>
            </Card>
          </Reveal>
        </div>

        {/* --------------------------- Logo 3D + "Quiz" --------------------------- */}
        <div className="relative min-w-0">
          {/* Lingkaran cahaya di belakang logo */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-[58%] rounded-full sm:h-[440px] sm:w-[440px]"
            style={{
              background:
                'radial-gradient(circle, rgba(59,130,246,0.28) 0%, rgba(139,92,246,0.16) 42%, rgba(11,15,25,0) 72%)',
            }}
            aria-hidden="true"
          />

          <div className="relative flex flex-col items-center">
            <Scene3D
              className="h-[320px] w-full sm:h-[420px] lg:h-[460px]"
              targetSize={2.9}
              spin
              spinSpeed={0.34}
              float
              mouseFollow
              mouseStrength={0.34}
              scrollDriven
              loadingLabel="Menyiapkan logo 3D"
            />

            {/* Wordmark Quiz tepat di bawah logo */}
            <div className="relative -mt-6 flex flex-col items-center sm:-mt-10">
              <p
                className="font-display text-5xl font-bold leading-none tracking-tight text-chalk sm:text-6xl"
                style={{ textShadow: '0 0 42px rgba(59,130,246,0.45)' }}
              >
                Quiz
              </p>

              <span
                className="mt-3 h-px w-24 bg-gradient-to-r from-transparent via-accent-cyan to-transparent sm:w-32"
                aria-hidden="true"
              />

              <p className="mt-3 text-xs font-bold uppercase tracking-[0.32em] text-chalk-faint">
                CodeLabz
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
