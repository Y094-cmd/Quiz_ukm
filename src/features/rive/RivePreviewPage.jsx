import { useState } from 'react'

import QuizCharacter, { MOOD, RIVE_SRC_BAWAAN } from '../../components/game/QuizCharacter.jsx'

/**
 * Halaman uji integrasi Rive (route tersembunyi #/rive).
 *
 * Dipakai untuk memastikan berkas .riv yang diekspor dari editor Rive sudah
 * benar: artboard terbaca, State Machine berjalan, dan input "mood" 0..3
 * mengubah ekspresi karakter secara langsung.
 */

const PILIHAN_MOOD = [
  { nilai: MOOD.IDLE, label: 'Idle', emoji: '🙂' },
  { nilai: MOOD.SKOR_NAIK, label: 'Skor naik', emoji: '🎉' },
  { nilai: MOOD.SALAH, label: 'Salah', emoji: '😢' },
  { nilai: MOOD.MENANG, label: 'Menang', emoji: '🏆' },
]

const CONTOH_RIV = '/assets/rive/contoh-rive.riv'

export default function RivePreviewPage() {
  const [src, setSrc] = useState(RIVE_SRC_BAWAAN)
  const [artboard, setArtboard] = useState('KarakterUtama')
  const [mood, setMood] = useState(MOOD.IDLE)

  return (
    <div className="cyber-grid relative min-h-screen px-gutter py-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

      <div className="relative mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header className="flex flex-col gap-1">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-accent-cyan">
            Integrasi Rive
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-chalk">
            Pratinjau Karakter Rive
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-chalk-mute">
            Halaman uji untuk berkas <code className="text-chalk-soft">.riv</code>. Letakkan hasil
            ekspor editor Rive di <code className="text-chalk-soft">public/assets/rive/</code>{' '}
            (mis. <code className="text-chalk-soft">characters.riv</code>), lalu sesuaikan nama
            artboard dan tekan tombol mood.
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-bold text-chalk-soft">
            Berkas .riv
            <input
              type="text"
              value={src}
              onChange={(event) => setSrc(event.target.value)}
              className="h-10 rounded-panel border border-hairline bg-surface-soft px-3 font-mono text-xs font-normal text-chalk focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/45"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold text-chalk-soft">
            Nama artboard
            <input
              type="text"
              value={artboard}
              onChange={(event) => setArtboard(event.target.value)}
              placeholder="KarakterUtama"
              className="h-10 rounded-panel border border-hairline bg-surface-soft px-3 font-mono text-xs font-normal text-chalk placeholder:text-chalk-faint focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/45"
            />
          </label>
        </section>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-chalk-soft">Coba contoh:</span>
          <button
            type="button"
            onClick={() => {
              setSrc(CONTOH_RIV)
              setArtboard('')
            }}
            className="rounded-panel border border-hairline px-3 py-1.5 text-xs font-bold text-chalk-soft transition-colors hover:bg-white/5"
          >
            contoh-rive.riv (segitiga RML)
          </button>
          <button
            type="button"
            onClick={() => setSrc(RIVE_SRC_BAWAAN)}
            className="rounded-panel border border-hairline px-3 py-1.5 text-xs font-bold text-chalk-soft transition-colors hover:bg-white/5"
          >
            characters.riv
          </button>
        </div>

        <section className="flex flex-col items-center gap-4 rounded-panel border border-hairline bg-surface/70 p-6">
          <QuizCharacter
            src={src}
            artboardName={artboard}
            mood={mood}
            debug
            className="items-center"
          />

          <div className="flex flex-wrap items-center justify-center gap-2">
            {PILIHAN_MOOD.map((pilihan) => {
              const dipilih = mood === pilihan.nilai
              return (
                <button
                  key={pilihan.nilai}
                  type="button"
                  onClick={() => setMood(pilihan.nilai)}
                  aria-pressed={dipilih}
                  className={
                    'flex items-center gap-1.5 rounded-panel border px-3 py-2 text-xs font-bold transition-colors ' +
                    (dipilih
                      ? 'border-accent-cyan/70 bg-accent-cyan/10 text-accent-cyan'
                      : 'border-hairline text-chalk-soft hover:bg-white/5')
                  }
                >
                  <span aria-hidden="true">{pilihan.emoji}</span>
                  {pilihan.label}
                  <span className="font-mono text-[10px] opacity-70">({pilihan.nilai})</span>
                </button>
              )
            })}
          </div>

          <p className="text-center text-[11px] leading-relaxed text-chalk-faint">
            Komponen menulis <code>mood</code> ke input Number pada State Machine rive secara
            real-time. Jika nilai input di editor memakai nama lain, kirim prop{' '}
            <code>inputName</code>.
          </p>
        </section>

        <section className="rounded-panel border border-hairline bg-surface/50 p-5 text-sm leading-relaxed text-chalk-mute">
          <h2 className="mb-2 font-display text-sm font-bold text-chalk">Pemetaan mood</h2>
          <ul className="list-inside list-disc space-y-1 text-xs">
            <li>
              <strong className="text-chalk-soft">0 — Idle</strong>: menunggu di lobi / jeda antar
              soal.
            </li>
            <li>
              <strong className="text-chalk-soft">1 — ScoreUp</strong>: jawaban benar, skor
              bertambah.
            </li>
            <li>
              <strong className="text-chalk-soft">2 — Wrong/Sad</strong>: jawaban salah / waktu
              habis.
            </li>
            <li>
              <strong className="text-chalk-soft">3 — Victory</strong>: akhir kuis, naik podium.
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}