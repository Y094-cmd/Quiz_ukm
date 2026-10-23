import { useEffect, useMemo, useState } from 'react'

import { RuntimeLoader, useRive, useStateMachineInput } from '@rive-app/react-canvas'

import { cn } from '../../lib/cn.js'

/* Runtime WASM Rive dibundel lokal (public/vendor/rive) supaya halaman tidak
 * bergantung pada unpkg/jsdelivr — CDN eksternal sering diblokir di jaringan
 * sekolah. Wajib dipanggil sebelum instance Rive pertama dibuat. */
const RIVE_WASM = `${import.meta.env.BASE_URL}vendor/rive/rive.wasm`
const RIVE_WASM_FALLBACK = `${import.meta.env.BASE_URL}vendor/rive/rive_fallback.wasm`
RuntimeLoader.setWasmUrl(RIVE_WASM)
RuntimeLoader.setWasmFallbackUrl(RIVE_WASM_FALLBACK)

/**
 * ============================================================================
 * QuizCharacter — pembungkus Rive (@rive-app/react-canvas) untuk karakter kuis
 * ============================================================================
 * Menampilkan satu artboard dari berkas `.riv` dan menyetel input Number
 * "mood" pada State Machine secara real-time setiap kali prop `mood` berubah:
 *
 *   mood 0 = Idle          (menunggu / di lobi)
 *   mood 1 = ScoreUp       (jawaban benar, skor naik)
 *   mood 2 = Wrong / Sad   (jawaban salah)
 *   mood 3 = Victory       (menang / naik podium)
 *
 * Berkas `.riv` diletakkan di `public/assets/rive/` sehingga dapat diakses
 * lewat URL `/assets/rive/<nama>.riv` (Vite menyajikan isi `public/` di akar).
 *
 * Prop:
 *   artboardName     — nama artboard di editor Rive ("KarakterUtama", dst.)
 *   mood             — nilai mood 0..3 (lihat konstanta MOOD)
 *   src              — URL berkas .riv (bawaan /assets/rive/characters.riv)
 *   stateMachineName — nama State Machine; kosong = deteksi otomatis yang
 *                      pertama di artboard tersebut
 *   inputName        — nama input Number di State Machine (bawaan "mood")
 *   debug            — tampilkan label artboard/SM/mood untuk diagnosis
 *
 * Catatan penting (v4 @rive-app/react-canvas):
 *   - Prop state machine bernama `stateMachine` (tunggal). `stateMachines`
 *     masih ada tetapi usang.
 *   - Input State Machine kini berstatus deprecated oleh Rive (disarankan
 *     memakai Data Binding/ViewModel). Komponen ini tetap memakai input
 *     "mood" sesuai spesifikasi awal; migrasi ke ViewModel dapat dilakukan
 *     tanpa mengubah prop publik komponen.
 */

/** Sumber .riv bawaan — timpa lewat prop `src` bila memakai berkas lain. */
export const RIVE_SRC_BAWAAN = '/assets/rive/characters.riv'

/** Nama input Number pada State Machine Rive. */
export const INPUT_MOOD = 'mood'

/** Nilai mood yang dikenali State Machine. */
export const MOOD = Object.freeze({
  IDLE: 0,
  SKOR_NAIK: 1,
  SALAH: 2,
  MENANG: 3,
})

/** Helper integrasi kuis: jawaban benar/salah → mood. */
export function moodDariJawaban(benar) {
  return benar ? MOOD.SKOR_NAIK : MOOD.SALAH
}

const INFO_MOOD = {
  0: { emoji: '🙂', label: 'Idle' },
  1: { emoji: '🎉', label: 'Skor naik' },
  2: { emoji: '😢', label: 'Jawaban salah' },
  3: { emoji: '🏆', label: 'Menang / podium' },
}

/** Batasi mood ke bilangan bulat 0..3 (nilai lain dianggap Idle). */
function moodValid(nilai) {
  const angka = Number.isFinite(Number(nilai)) ? Math.round(Number(nilai)) : 0
  return Math.min(3, Math.max(0, angka))
}

/**
 * Lapisan dalam yang benar-benar memegang hook Rive.
 * Dipasang ulang (`key`) ketika src/artboard berubah supaya siklus hidup
 * instance Rive selalu bersih — hook v4 membuat instance sekali per mount.
 */
function KanvasRive({
  artboardName,
  mood,
  src,
  stateMachineName,
  inputName,
  debug,
  className,
}) {
  const [namaSM, setNamaSM] = useState(stateMachineName)
  const [siap, setSiap] = useState(false)
  const [galat, setGalat] = useState('')

  const parameter = useMemo(
    () => ({
      src,
      artboard: artboardName || undefined,
      stateMachine: stateMachineName || undefined,
      autoplay: true,
      onLoadError: () => setGalat('Berkas .riv tidak dapat dimuat.'),
      onRiveReady: (rive) => {
        setSiap(true)
        setGalat('')
        /* Tanpa nama dari prop: pakai State Machine pertama di artboard,
         * lalu mulai eksplisit agar input-nya pasti ter-instance. */
        const nama = stateMachineName || rive.stateMachineNames?.[0] || ''
        if (nama) {
          try {
            rive.play(nama)
          } catch {
            /* Runtime tanpa state machine — biarkan kanvas tetap tampil. */
          }
          setNamaSM(nama)
        }
      },
    }),
    [src, artboardName, stateMachineName]
  )

  const { rive, RiveComponent } = useRive(parameter, { useDevicePixelRatio: true })

  /* Hook v4: null sampai rive & nama SM siap. */
  const inputMood = useStateMachineInput(rive, namaSM || undefined, inputName)

  /* Sinkronisasi real-time: setiap perubahan prop `mood` → input Rive. */
  useEffect(() => {
    if (!inputMood) return
    const nilai = moodValid(mood)
    if (inputMood.value !== nilai) inputMood.value = nilai
  }, [inputMood, mood])

  const nilai = moodValid(mood)
  const info = INFO_MOOD[nilai]
  const tampilFallback = !siap || Boolean(galat)

  return (
    <div className={cn('flex w-full flex-col items-center gap-2', className)}>
      <div className="relative aspect-square w-full max-w-[240px] overflow-hidden rounded-panel">
        <RiveComponent
          className="h-full w-full transition-opacity duration-300"
          style={{ opacity: tampilFallback ? 0 : 1 }}
          aria-label={`Karakter Rive ${artboardName || 'bawaan'} — ${info.label}`}
        />

        {tampilFallback ? (
          <div
            className="absolute inset-0 grid place-items-center border border-dashed border-hairline bg-surface-soft/70"
            role="status"
            aria-live="polite"
          >
            <div className="flex flex-col items-center gap-1 px-3 text-center">
              <span className="text-3xl" aria-hidden="true">
                {info.emoji}
              </span>
              <span className="text-[11px] font-bold text-chalk-soft">
                {galat ? 'Animasi belum tersedia' : 'Memuat animasi…'}
              </span>
              <span className="max-w-[190px] text-[10px] leading-snug text-chalk-faint">
                {galat
                  ? `Letakkan berkas .riv di ${src} atau ubah prop src.`
                  : 'Menyiapkan kanvas Rive'}
              </span>
            </div>
          </div>
        ) : null}

        {debug ? (
          <span className="pointer-events-none absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] leading-tight text-accent-cyan">
            {artboardName || 'bawaan'} · {namaSM || 'SM?'} · mood {nilai}
          </span>
        ) : null}
      </div>

      {debug ? (
        <p className="font-mono text-[10px] text-chalk-faint">
          {info.label} · input {inputName} {inputMood ? '✓' : '—'}
        </p>
      ) : null}
    </div>
  )
}

export default function QuizCharacter({
  artboardName = 'KarakterUtama',
  mood = MOOD.IDLE,
  src = RIVE_SRC_BAWAAN,
  stateMachineName = '',
  inputName = INPUT_MOOD,
  debug = false,
  className = '',
}) {
  /* Ganti artboard/berkas = pasang ulang lapisan dalam (hook Rive bersih). */
  return (
    <KanvasRive
      key={`${src}::${artboardName}`}
      artboardName={artboardName}
      mood={mood}
      src={src}
      stateMachineName={stateMachineName}
      inputName={inputName}
      debug={debug}
      className={className}
    />
  )
}