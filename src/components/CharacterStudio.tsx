/**
 * ============================================================================
 * FILE 5 — Karakter Studio: panggung karakter + balon dialog + kontrol NLU.
 * ============================================================================
 * Halaman demo/integrasi (rute #/karakter). Tiga zona:
 *   1. PANGGUNG   — KahootCharacter di atas motif cyber-grid + balon ucapan.
 *   2. KONTROL    — textarea prompt (Enter kirim), contoh perintah, aksi cepat
 *                   tanpa LLM, pilihan varian kepala/baju, daftar aksesori.
 *   3. TELEMETRI  — state JSON aktif (kontrak), riwayat perintah, sumber
 *                   jawaban (GLM API / simulasi), tombol debug bbox lapisan.
 * ============================================================================
 */
import { useState } from 'react'
import type { KarakterState } from '../types/character'
import {
  AKSESORI_OPSI,
  BADAN_OPSI,
  KARAKTER_AWAL,
  KEPALA_OPSI,
  labelAksesori,
} from '../utils/characterRegistry'
import { GLM_SIAP, kirimPerintahKarakter } from '../services/glmService'
import KahootCharacter from './KahootCharacter'
import SpineKarakter from './SpineKarakter'
import {
  BoltIcon,
  DiceIcon,
  HandIcon,
  RocketIcon,
  SmileIcon,
  SparklesIcon,
  TrashIcon,
  WandIcon,
} from './common/Icons.jsx'
import { cn } from '../lib/cn.js'

const CONTOH_PERINTAH = [
  'Lompat tinggi sambil senang!',
  'Aduh, aku kalah... sedih sebentar ya',
  'Astaga! Kaget banget',
  'Lambai tangan pakai aksesoris 1',
]

/** Tombol aksi cepat — mengabaikan LLM, langsung menyuntik state (uji visual). */
const PRESET_AKSI: Array<{ id: KarakterState['action']; label: string; state: KarakterState }> = [
  {
    id: 'jump',
    label: 'Lompat',
    state: { action: 'jump', expression: 'happy', accessory: null, message: 'Hup! Melayang!' },
  },
  {
    id: 'bounce',
    label: 'Memantul',
    state: { action: 'bounce', expression: 'happy', accessory: null, message: 'Boing-boing!' },
  },
  {
    id: 'wave',
    label: 'Melambai',
    state: { action: 'wave', expression: 'happy', accessory: 'aksesoris-1', message: 'Hai-i!' },
  },
  {
    id: 'shake',
    label: 'Guncang',
    state: { action: 'shake', expression: 'surprised', accessory: null, message: 'Krk-krk!?' },
  },
  {
    id: 'idle',
    label: 'Diam',
    state: { ...KARAKTER_AWAL, accessory: null },
  },
]

interface RiwayatItem {
  prompt: string
  sumber: 'glm' | 'simulasi'
  ok: boolean
  state: KarakterState
}

export default function CharacterStudio() {
  const [state, setState] = useState<KarakterState>({ ...KARAKTER_AWAL, accessory: null })
  const [prompt, setPrompt] = useState('')
  const [memuat, setMemuat] = useState(false)
  const [riwayat, setRiwayat] = useState<RiwayatItem[]>([])
  const [kepalaId, setKepalaId] = useState<string>(KEPALA_OPSI[0].id)
  const [badanId, setBadanId] = useState<string>(BADAN_OPSI[0].id)
  const [debug, setDebug] = useState(false)
  /* Renderer panggung: lapisan PNG klasik atau rig Spine 2D (tulang). */
  const [modeSpine, setModeSpine] = useState(false)

  /** Kirim prompt ke GLM/simulasi; state hanya berubah bila jawaban sah. */
  const jalankan = async (teks = prompt) => {
    const bersih = teks.trim()
    if (!bersih || memuat) return
    setMemuat(true)
    try {
      const hasil = await kirimPerintahKarakter({ prompt: bersih })
      if (hasil.ok) setState(hasil.state)
      setRiwayat((sebelumnya) =>
        [
          { prompt: bersih, ok: hasil.ok, sumber: hasil.sumber, state: hasil.state },
          ...sebelumnya,
        ].slice(0, 6),
      )
    } finally {
      setMemuat(false)
    }
  }

  /* Enter kirim, Shift+Enter tetap baris baru — standar kotak chat modern. */
  const seleksiKunci = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void jalankan()
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-chalk">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-gutter py-10 lg:px-gutter-lg">
        {/* ------------------------------- Header ------------------------------- */}
        <header className="flex flex-wrap items-center gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-bold tracking-tight">Karakter Studio</h1>
            <p className="text-sm text-chalk-mute">
              Mascot 2D — lapisan PNG beranimasi atau rig Spine (toggle di panggung).
            </p>
          </div>
          <span
            className={cn(
              'ml-auto inline-flex items-center gap-2 rounded-pill border px-3.5 py-1.5 text-xs font-bold',
              GLM_SIAP
                ? 'border-success/30 bg-success/15 text-success'
                : 'border-warning/30 bg-warning/10 text-warning',
            )}
          >
            <SparklesIcon className="h-4 w-4" />
            {GLM_SIAP ? 'GLM-5.3 Flash · terhubung' : 'Simulasi lokal · kunci API belum diisi'}
          </span>
        </header>

        <div className="grid items-start gap-8 lg:grid-cols-[1.05fr_1fr]">
          {/* ============================== Panggung ============================== */}
          <figure className="relative overflow-hidden rounded-4xl border border-hairline bg-surface shadow-panel">
            <div className="cyber-grid absolute inset-0" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-glow-violet" />

            {/* Balon ucapan: kunci = pesan, supaya tiap ganti pesan animasi pop diputar ulang. */}
            {state.message ? (
              <div
                key={state.message}
                className="animate-gelembung-muncul absolute left-1/2 top-6 z-[60] mr-auto ml-auto w-max max-w-[80%] -translate-x-1/2 rounded-2xl bg-chalk px-4 py-2.5 text-center text-sm font-bold text-slate-900 shadow-lift"
              >
                {state.message}
                <span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 rounded-[2px] bg-chalk" />
              </div>
            ) : null}

            <div className="relative grid place-items-center px-gutter pb-8 pt-24">
              {modeSpine ? (
                <SpineKarakter state={state} kepalaId={kepalaId} badanId={badanId} debug={debug} />
              ) : (
                <KahootCharacter state={state} kepalaId={kepalaId} badanId={badanId} debug={debug} />
              )}
            </div>

            <figcaption className="relative flex flex-wrap items-center gap-2 border-t border-hairline px-gutter py-4">
              <span className="rounded-pill bg-accent-blue/15 px-3 py-1 font-mono text-[11px] font-bold text-accent-blue">
                {state.action}
              </span>
              <span className="rounded-pill bg-accent-violet/15 px-3 py-1 font-mono text-[11px] font-bold text-accent-violet">
                {state.expression}
              </span>
              <span className="rounded-pill bg-accent-cyan/15 px-3 py-1 font-mono text-[11px] font-bold text-accent-cyan">
                {labelAksesori(state.accessory)}
              </span>
              <button
                type="button"
                onClick={() => setModeSpine((nilai) => !nilai)}
                className={cn(
                  'ml-auto rounded-pill border px-3 py-1 font-mono text-[11px] font-bold transition-colors',
                  modeSpine
                    ? 'border-accent-violet/50 bg-accent-violet/15 text-accent-violet'
                    : 'border-hairline text-chalk-faint hover:text-chalk',
                )}
              >
                mode spine
              </button>
              <button
                type="button"
                onClick={() => setDebug((nilai) => !nilai)}
                className={cn(
                  'rounded-pill border px-3 py-1 font-mono text-[11px] font-bold transition-colors',
                  debug
                    ? 'border-success/40 bg-success/15 text-success'
                    : 'border-hairline text-chalk-faint hover:text-chalk',
                )}
              >
                debug bbox
              </button>
            </figcaption>
          </figure>

          {/* ============================== Kontrol ============================== */}
          <div className="flex flex-col gap-5">
            {/* Prompt bahasa natural */}
            <section className="rounded-card border border-hairline bg-surface p-5 shadow-panel">
              <label
                id="label-prompt-karakter"
                htmlFor="prompt-karakter"
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint"
              >
                Perintah bahasa natural
              </label>
              <textarea
                id="prompt-karakter"
                rows={3}
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={seleksiKunci}
                placeholder={
                  GLM_SIAP
                    ? 'Contoh: lompat tinggi lalu lambaikan tangan'
                    : 'Contoh: lompat sambil senang (diproses lokal)'
                }
                className="mt-3 w-full resize-none rounded-panel border border-hairline bg-surface-soft px-4 py-3 text-sm font-semibold text-chalk placeholder:text-chalk-faint focus:border-accent-violet focus:outline-none focus:ring-2 focus:ring-accent-violet/40"
              />
              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void jalankan()}
                  disabled={memuat || prompt.trim() === ''}
                  className="inline-flex h-11 items-center gap-2 rounded-panel bg-brand-sweep px-5 font-bold text-white shadow-glow-violet transition-all hover:-translate-y-px hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <WandIcon className="h-4 w-4" />
                  {memuat ? 'Memikirkan...' : 'Kirim ke karakter'}
                </button>
                {riwayat.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setRiwayat([])}
                    className="inline-flex h-11 items-center gap-1.5 rounded-panel border border-hairline px-3 text-sm font-bold text-chalk-faint transition-colors hover:text-chalk"
                  >
                    <TrashIcon className="h-4 w-4" />
                    Bersihkan
                  </button>
                ) : null}
              </div>

              {/* Contoh perintah (chip) — sekali tekan langsung dijalankan. */}
              <div className="mt-4 flex flex-wrap gap-2">
                {CONTOH_PERINTAH.map((contoh) => (
                  <button
                    key={contoh}
                    type="button"
                    onClick={() => {
                      setPrompt(contoh)
                      void jalankan(contoh)
                    }}
                    className="rounded-pill border border-hairline px-3 py-1.5 text-xs font-bold text-chalk-mute transition-colors hover:border-accent-cyan/50 hover:text-accent-cyan"
                  >
                    {contoh}
                  </button>
                ))}
              </div>
            </section>

            {/* Aksi cepat & varian bagian */}
            <section className="flex flex-col gap-4 rounded-card border border-hairline bg-surface p-5 shadow-panel">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                  Aksi cepat (tanpa LLM)
                </p>
                <div className="mt-2.5 grid grid-cols-5 gap-2">
                  {PRESET_AKSI.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setState(preset.state)}
                      className="flex flex-col items-center gap-1 rounded-panel border border-hairline bg-surface-soft px-1 py-2.5 text-[11px] font-bold text-chalk-soft transition-all hover:-translate-y-px hover:border-accent-blue/50 hover:text-chalk"
                    >
                      {preset.id === 'jump' ? (
                        <RocketIcon className="h-4 w-4" />
                      ) : preset.id === 'wave' ? (
                        <HandIcon className="h-4 w-4" />
                      ) : preset.id === 'bounce' ? (
                        <BoltIcon className="h-4 w-4" />
                      ) : preset.id === 'shake' ? (
                        <DiceIcon className="h-4 w-4" />
                      ) : (
                        <SmileIcon className="h-4 w-4" />
                      )}
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                    Kepala
                  </p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {KEPALA_OPSI.map((opsi) => (
                      <button
                        key={opsi.id}
                        type="button"
                        onClick={() => setKepalaId(opsi.id)}
                        className={cn(
                          'rounded-panel border px-3 py-1.5 text-xs font-bold transition-colors',
                          kepalaId === opsi.id
                            ? 'border-accent-blue bg-accent-blue/15 text-accent-blue'
                            : 'border-hairline text-chalk-mute hover:text-chalk',
                        )}
                      >
                        {opsi.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                    Badan
                  </p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {BADAN_OPSI.map((opsi) => (
                      <button
                        key={opsi.id}
                        type="button"
                        onClick={() => setBadanId(opsi.id)}
                        className={cn(
                          'rounded-panel border px-3 py-1.5 text-xs font-bold transition-colors',
                          badanId === opsi.id
                            ? 'border-accent-blue bg-accent-blue/15 text-accent-blue'
                            : 'border-hairline text-chalk-mute hover:text-chalk',
                        )}
                      >
                        {opsi.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Telemetri: state JSON + riwayat */}
            <section className="flex flex-col gap-4 rounded-card border border-hairline bg-surface p-5 shadow-panel">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                  State aktif (kontrak JSON)
                </p>
                <pre className="mt-2 overflow-x-auto rounded-panel bg-canvas p-3.5 font-mono text-[11px] leading-relaxed text-accent-cyan">
                  {JSON.stringify(
                    {
                      action: state.action,
                      expression: state.expression,
                      accessory: state.accessory,
                      message: state.message,
                    },
                    null,
                    2,
                  )}
                </pre>
              </div>

              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                  Riwayat perintah
                </p>
                {riwayat.length === 0 ? (
                  <p className="mt-2 text-xs text-chalk-faint">Belum ada perintah dikirim.</p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {riwayat.map((item, indeks) => (
                      <li
                        key={`${item.prompt}-${indeks}`}
                        className="flex items-center gap-2 rounded-panel border border-hairline px-3 py-1.5 text-xs"
                      >
                        <span
                          className={cn(
                            'rounded-pill px-2 py-0.5 font-mono text-[10px] font-bold',
                            item.ok
                              ? item.sumber === 'glm'
                                ? 'bg-success/15 text-success'
                                : 'bg-accent-cyan/15 text-accent-cyan'
                              : 'bg-danger/15 text-danger',
                          )}
                        >
                          {item.ok ? (item.sumber === 'glm' ? 'GLM' : 'sim') : 'gagal'}
                        </span>
                        <span className="truncate text-chalk-soft">{item.prompt}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Aksesori yang sah menurut kontrak GLM (klik = terpasang / lepas). */}
            <section className="rounded-card border border-hairline bg-surface p-5 shadow-panel">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-chalk-faint">
                Aksesori yang dikenali GLM
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {AKSESORI_OPSI.map((opsi) => (
                  <button
                    key={opsi.id}
                    type="button"
                    onClick={() =>
                      setState({ ...state, accessory: state.accessory === opsi.id ? null : opsi.id })
                    }
                    className={cn(
                      'rounded-pill border px-2.5 py-1 text-[11px] font-bold transition-colors',
                      state.accessory === opsi.id
                        ? 'border-accent-coral bg-accent-coral/15 text-accent-coral'
                        : 'border-hairline text-chalk-mute hover:text-chalk',
                    )}
                  >
                    {opsi.label}
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
