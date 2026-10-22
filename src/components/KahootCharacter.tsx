/**
 * ============================================================================
 * FILE 3 — Karakter 2D bergaya Kahoot: tumpukan layer PNG + animasi CSS.
 * ============================================================================
 * Tumpukan lapisan (bawah → atas): kaki → badan → tangan → kepala → mata →
 * aksesori. Setiap lapisan = <img> transparan diposisikan ABSOLUT presisi dari
 * gayaLapisan() (bbox isinya dipetakan ke slot). Aksi & animasi:
 *
 *   idle   → naik turun pelan seluruh sosok
 *   jump   → jongkok, melayang, mendarat (squash & stretch)
 *   bounce → memantul kecil berulang
 *   wave   → badan tenang, TANGAN melambaikan (rotasi di pergelangan)
 *   shake  → guncangan horizontal penuh energi
 *
 * Keyframes animasi hidup di tailwind.config.js (karakter-*, gelembung-*)
 * sehingga bisa dipakai ulang komponen lain.
 * ============================================================================
 */
import type { CSSProperties } from 'react'

import type { KarakterAksi, KarakterEkspresi, KarakterState } from '../types/character'
import {
  AKSESORI_BERKAS,
  BAJU_OPSI,
  KAKI_BERKAS,
  KEPALA_OPSI,
  MATA_EKSPRESI,
  RASIO_PANGGUNG,
  SLOT_BAGIAN,
  TANGAN_BERKAS,
  gayaLapisan,
  opsiBagianFor,
  urlBagian,
} from '../utils/characterRegistry'
import { cn } from '../lib/cn.js'

/** Kelas animasi per aksi; aksi tak dikenal otomatis jatuh ke 'idle'. */
const KELAS_AKSI: Record<KarakterAksi, string> = {
  idle: 'animate-karakter-idle',
  jump: 'animate-karakter-jump',
  bounce: 'animate-karakter-bounce',
  /* wave: badan tetap tenang — yang melambaikan hanya lapisan tangan. */
  wave: 'animate-karakter-idle',
  shake: 'animate-karakter-shake',
}

/** Normalisasi nilai aksi bentuk bebas menjadi enum yang sah. */
function sahkanAksi(nilai: string): KarakterAksi {
  return typeof nilai === 'string' && nilai in KELAS_AKSI ? (nilai as KarakterAksi) : 'idle'
}

interface PropKahootCharacter {
  state: KarakterState
  /** id varian kepala/baju — lihat KEPALA_OPSI / BAJU_OPSI di registry. */
  kepalaId?: string
  badanId?: string
  /** Tampilkan kotak slot tiap lapisan (tuning manual di SLOT_BAGIAN). */
  debug?: boolean
}

export default function KahootCharacter({ state, kepalaId, badanId, debug = false }: PropKahootCharacter) {
  const aksi = sahkanAksi(state?.action ?? 'idle')

  /* --- Resolusi aset: id/berkas tak dikenal selalu punya jalur fallback. --- */
  const kepala = opsiBagianFor(KEPALA_OPSI, kepalaId)
  const badan = opsiBagianFor(BAJU_OPSI, badanId)

  /* Ekspresi tak dikenal → mata lapisan dimatikan (wajah bawaan kepala). */
  const kunciEkspresi: KarakterEkspresi = state?.expression ?? 'neutral'
  const mataBerkas = (MATA_EKSPRESI as Record<string, string | null>)[kunciEkspresi] ?? null

  const aksesoriBerkas =
    typeof state?.accessory === 'string' ? (AKSESORI_BERKAS[state.accessory] ?? null) : null

  /**
   * Susun daftar lapisan aktif. Pemetaan url/gaya bisa gagal (aset hilang,
   * bbox tak terdaftar) — yakni gayaLapisan/urlBagian kembalikan null dan
   * lapisan ditiadakan, tanpa mematahkan halaman.
   */
  const daftarLayer = [
    { kunci: 'kaki', berkas: KAKI_BERKAS, slot: SLOT_BAGIAN.kaki },
    { kunci: 'badan', berkas: badan.berkas, slot: SLOT_BAGIAN.badan },
    { kunci: 'tangan', berkas: TANGAN_BERKAS, slot: SLOT_BAGIAN.tangan },
    { kunci: 'kepala', berkas: kepala.berkas, slot: SLOT_BAGIAN.kepala },
    ...(mataBerkas ? [{ kunci: 'mata', berkas: mataBerkas, slot: SLOT_BAGIAN.mata }] : []),
    ...(aksesoriBerkas
      ? [{ kunci: 'aksesori', berkas: aksesoriBerkas as string, slot: SLOT_BAGIAN.aksesori }]
      : []),
  ]

  return (
    <div className="relative mx-auto w-full max-w-[240px]">
      {/* Bayangan lantai di luar animasi — tanah tetap tenang saat melompat. */}
      <span
        aria-hidden="true"
        className="absolute bottom-[4%] left-1/2 h-[4%] w-[46%] -translate-x-1/2 rounded-[100%] bg-slate-950/70 blur-[6px]"
      />

      {/* Bungkus animasi aksi: transformasi diterapkan ke seluruh sosok. */}
      <div className={cn('relative aspect-[9/11] w-full', KELAS_AKSI[aksi])}>
        {daftarLayer.map(({ kunci, berkas, slot }) => {
          const url = urlBagian(berkas)
          const gaya = gayaLapisan(slot, berkas)
          if (!url || !gaya) return null /* lapisan yang gagal dilewati dengan aman */

          const gayaTambahan: CSSProperties = {}
          let kelasTambahan = ''

          if (kunci === 'tangan' && aksi === 'wave') {
            /* Origin rotasi di pergelangan (bagian bawah gambar tangan). */
            gayaTambahan.transformOrigin = '50% 88%'
            kelasTambahan = 'animate-karakter-wave'
          }

          return (
            <img
              key={`${kunci}-${berkas}`}
              src={url}
              alt=""
              draggable={false}
              aria-hidden="true"
              className={cn('absolute select-none', kelasTambahan)}
              style={Object.assign({}, gaya, gayaTambahan)}
            />
          )
        })}

        {/* Overlay debug: kotak putus-putus slot + label — mempermudah tuning. */}
        {debug
          ? daftarLayer.map(({ kunci, slot }) => (
              <span
                key={`debug-${kunci}`}
                className="absolute z-[99] -translate-y-1/2 border border-dashed border-emerald-400/80"
                style={{
                  left: `${slot.left}%`,
                  top: `${slot.top}%`,
                  width: `${slot.width}%`,
                  height: `${slot.width / RASIO_PANGGUNG}%`,
                }}
              >
                <span className="absolute -top-4 left-0 bg-emerald-500/85 px-1 font-mono text-[9px] font-bold text-slate-950">
                  {kunci}
                </span>
              </span>
            ))
          : null}
      </div>
    </div>
  )
}
