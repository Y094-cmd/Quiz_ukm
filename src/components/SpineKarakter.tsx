/**
 * ============================================================================
 * FILE — SpineKarakter: mascot yang dianimasikan Spine 2D (tulang & keyframe).
 * ============================================================================
 * Antarmuka identik dengan KahootCharacter ({ state, kepalaId, badanId, debug
 * }) sehingga keduanya bisa saling menggantikan tanpa menyentuh kontrak JSON
 * GLM (types/character.ts).
 *
 * Pemetaan KarakterState → Spine:
 *   action idle|jump|wave → klip Spine 'idle'/'jump'/'wave' (skeleton.json);
 *   action bounce|shake   → klip 'idle' + transform CSS di bungkus
 *                           (animate-karakter-bounce / -shake, tailwind) —
 *                           klip Spine untuk itu tak dibuat;
 *   expression            → varian mata (MATA_EKSPRESI) via setAttachment,
 *                           wajah asli kepala tetap dipakai (tanpa regenerasi);
 *   accessory             → slot aksesoris-1..5 (id dari AKSESORI_OPSI);
 *   kepalaId              → varian kepala-1..3 pada tulang 'head';
 *   badanId               → dijaga agar kontrak prop sama; varian torso hanya
 *                           satu (badan-1) sehingga nilainya tak memengaruhi.
 *
 * Aset runtime: public/assets/spine/skeleton.json ("spine": "4.2.0") +
 * skeleton.atlas + skeleton.png (disajikan apa adanya oleh Vite; atlas
 * memanggil "skeleton.png" relatif terhadap berkasnya sendiri). Dirender
 * spine Web Player resmi yang dibundel lokal (public/vendor/spine-player,
 * versi 4.2.11 — sama dengan versi JSON pabrik skill). Bila runtime/berkas
 * gagal, komponen jatuh aman ke <KahootCharacter> (lapisan PNG klasik)
 * tanpa mematahkan halaman.
 * ============================================================================
 */
import { useEffect, useRef, useState } from 'react'

import type { KarakterState } from '../types/character'
import {
  AKSESORI_BERKAS,
  KEPALA_OPSI,
  MATA_EKSPRESI,
  RASIO_PANGGUNG,
  opsiBagianFor,
} from '../utils/characterRegistry'
import { cn } from '../lib/cn.js'
import KahootCharacter from './KahootCharacter'

/* Berkas statis di public/ — tidak di-hash Vite supaya halaman atlas
 * ("skeleton.png") tetap dapat ditemukan relatif terhadap skeleton.atlas. */
const URL_SKELETON = `${import.meta.env.BASE_URL}assets/spine/skeleton.json`
const URL_ATLAS = `${import.meta.env.BASE_URL}assets/spine/skeleton.atlas`

/* ---------------------------------------------------------------------------
 * PEMUAT SPINE PLAYER 4.2 — runtime dibundel LOKAL di public/vendor/.
 * Tidak lagi memakai CDN: jaringan sekolah/proxy sering memblokir unpkg
 * (ERR_TUNNEL_CONNECTION_FAILED) sehingga karakter gagal tampil. Berkas
 * berasal dari paket resmi @esotericsoftware/spine-player@4.2.11
 * (dist/iife/spine-player.min.js + spine-player.css); lisensi disertakan.
 * --------------------------------------------------------------------------- */
const URL_SPINE_JS = `${import.meta.env.BASE_URL}vendor/spine-player/spine-player.min.js`
const URL_SPINE_CSS = `${import.meta.env.BASE_URL}vendor/spine-player/spine-player.css`

type PlayerSpine = {
  skeleton: {
    data: { defaultSkin?: unknown; skins?: Array<{ name: string; getAttachment: (i: number, n: string) => unknown }> }
    findSlot: (nama: string) => { data: { index: number; name: string }; setAttachment: (a: unknown) => void } | null
  }
  animationState?: { setAnimation?: (jalur: number, anim: string, ulang: boolean) => void }
  setViewport?: (anim: string) => void
  play?: () => void
  dispose?: () => void
}

type SpineModul = {
  SpinePlayer: new (wadah: HTMLElement, opsi: Record<string, unknown>) => PlayerSpine
}

let janjiMuat: Promise<SpineModul> | null = null
function muatSpinePlayer(): Promise<SpineModul> {
  if (janjiMuat) return janjiMuat
  janjiMuat = new Promise((baik, batal) => {
    const modul = window as unknown as { spine?: SpineModul }
    if (modul.spine?.SpinePlayer) {
      baik(modul.spine)
      return
    }
    const css = document.createElement('link')
    css.rel = 'stylesheet'
    css.href = URL_SPINE_CSS
    document.head.appendChild(css)

    const skrip = document.createElement('script')
    skrip.src = URL_SPINE_JS
    skrip.async = true
    skrip.onload = () => {
      if (modul.spine?.SpinePlayer) baik(modul.spine)
      else batal(new Error('spine-player lokal tidak lengkap'))
    }
    skrip.onerror = () => batal(new Error('berkas spine-player lokal gagal dimuat'))
    document.head.appendChild(skrip)
    window.setTimeout(() => {
      const modul = (window as unknown as { spine?: { SpinePlayer?: unknown } }).spine
      if (modul?.SpinePlayer) baik(modul as never)
      else batal(new Error('spine-player lokal melebihi 12 detik'))
    }, 12000)
  })
  return janjiMuat
}

/* ---------------------------------------------------------------------------
 * Nama slot Spine per grup varian — stem berkas (tanpa .png), sama seperti
 * region atlas hasil make_atlas.py.
 * --------------------------------------------------------------------------- */
const SLOT_KEPALA = ['kepala-1', 'kepala-2', 'kepala-3']
const SLOT_MATA = ['mata-1', 'mata-2', 'mata-3']
const SLOT_AKSESORI = ['aksesoris-1', 'aksesoris-2', 'aksesoris-3', 'aksesoris-4', 'aksesoris-5']

/** Aksi kontrak → nama klip Spine; null berarti pakai 'idle' + CSS bungkus. */
const ANIM_AKSI: Record<string, string | null> = {
  idle: 'idle',
  jump: 'jump',
  wave: 'wave',
  bounce: null,
  shake: null,
}

function sahkanAksi(nilai: string): string {
  return typeof nilai === 'string' && nilai in ANIM_AKSI ? nilai : 'idle'
}

/** Nama slot dari berkas lapisan ("kepala-2.png" → "kepala-2"). */
function namaLapis(berkas: string | null): string | null {
  return berkas ? berkas.replace(/\.png$/, '') : null
}

interface KondisiLapis {
  kepala: string | null
  mata: string | null
  aksesori: string | null
  anim: string
}

/**
 * Pilih attachment tiap slot varian: hanya satu yang tampil per grup.
 * API yang dipakai = spine-ts runtime slot.setAttachment — terverifikasi di
 * preview.html (panel uji memakai kode pola yang sama persis).
 */
function tukarLapisan(pemain: PlayerSpine, kondisi: KondisiLapis) {
  const skeleton = pemain.skeleton
  if (!skeleton) return
  const kulit = (skeleton.data.defaultSkin ?? skeleton.data.skins?.[0]) as
    | { getAttachment: (i: number, n: string) => unknown }
    | undefined
  if (!kulit) return
  const pasang = (namaSlot: string, nama: string | null) => {
    const slot = skeleton.findSlot(namaSlot)
    if (!slot) return
    const attachment = nama ? kulit.getAttachment(slot.data.index, nama) : null
    slot.setAttachment(attachment ?? null)
  }
  SLOT_KEPALA.forEach((n) => pasang(n, kondisi.kepala === n ? kondisi.kepala : null))
  SLOT_MATA.forEach((n) => pasang(n, kondisi.mata === n ? kondisi.mata : null))
  SLOT_AKSESORI.forEach((n) => pasang(n, kondisi.aksesori === n ? kondisi.aksesori : null))
}

/* --------------------------------------------------------------------------- */

interface PropSpineKarakter {
  state: KarakterState
  kepalaId?: string
  badanId?: string
  /** Tampilkan label "spine" kecil di pojok panggung (mode inspeksi). */
  debug?: boolean
}

export default function SpineKarakter({ state, kepalaId, badanId, debug = false }: PropSpineKarakter) {
  const [siap, setSiap] = useState(false)
  const [gagal, setGagal] = useState(false)
  const wadah = useRef<HTMLDivElement | null>(null)
  const pemain = useRef<PlayerSpine | null>(null)
  const animTerpasang = useRef<string>('')

  const aksi = sahkanAksi(state?.action ?? 'idle')
  const anim = ANIM_AKSI[aksi] ?? 'idle'
  const kelasCss = aksi === 'bounce' ? 'animate-karakter-bounce' : aksi === 'shake' ? 'animate-karakter-shake' : ''

  const kepala = opsiBagianFor(KEPALA_OPSI, kepalaId)
  const ekspresi = state?.expression ?? 'neutral'
  const mataBerkas = (MATA_EKSPRESI as Record<string, string | null>)[ekspresi] ?? null
  const aksesoriBerkas = typeof state?.accessory === 'string' ? (AKSESORI_BERKAS[state.accessory] ?? null) : null

  /* badanId dijaga agar prop identik dgn KahootCharacter; varian torso satu. */
  void badanId

  /* Nilai lapisan TERAKHIR disimpan di ref supaya callback pembuatan player
   * (dan ulang-tapaknya) memakai state terkini, bukan closure tua. */
  const kondisiRef = useRef<KondisiLapis>({
    kepala: namaLapis(kepala.berkas),
    mata: namaLapis(mataBerkas),
    aksesori: namaLapis(aksesoriBerkas),
    anim,
  })
  kondisiRef.current = {
    kepala: namaLapis(kepala.berkas),
    mata: namaLapis(mataBerkas),
    aksesori: namaLapis(aksesoriBerkas),
    anim,
  }

  /* Terapkan lapisan + animasi ke player (aman dipanggil ulang). */
  const terapkan = () => {
    const pemainAktif = pemain.current
    if (!pemainAktif) return
    tukarLapisan(pemainAktif, kondisiRef.current)
    /* Hanya ganti klip saat aksinya berubah — mengganti lapisan (kepala/
       ekspresi/aksesori) tidak boleh me-restart animasi yang sedang jalan. */
    if (kondisiRef.current.anim !== animTerpasang.current) {
      pemainAktif.animationState?.setAnimation?.(0, kondisiRef.current.anim, true)
      animTerpasang.current = kondisiRef.current.anim
    }
  }

  /* ------ Muat spine-player + bangun player SEKALI saat komponen jadi ------ */
  useEffect(() => {
    let hidup = true
    const waktu: number[] = []
    const batas = window.setTimeout(() => {
      /* Pengaman: bila runtime/atlas menggantung, jangan biarkan "memuat spine…"
         selamanya — jatuh ke renderer PNG klasik. */
      if (hidup && !pemain.current) setGagal(true)
    }, 15000)

    muatSpinePlayer()
      .then((spine) => {
        if (!hidup || !wadah.current) return
        new spine.SpinePlayer(wadah.current, {
          jsonUrl: URL_SKELETON,
          atlasUrl: URL_ATLAS,
          premultipliedAlpha: false,
          showControls: false,
          animation: kondisiRef.current.anim,
          /* Kanvas penuh 409x610 (bukan auto-fit ke bounding box karakter):
             tanpa ini spine-player memperbesar karakter ~1,5x dibanding
             renderer PNG, sehingga kepala tampak melayang/terlalu besar. */
          viewport: {
            x: -409 / 2,
            y: 0,
            width: 409,
            height: 610,
            padLeft: 0,
            padRight: 0,
            padTop: 0,
            padBottom: 0,
          },
          /* Panggung transparan agar menyatu dengan cyber-grid Studio.
             spine-player WAJIB diberi alpha:true + hex RRGGBBAA; tanpanya
             kanvas selalu opak (dulu tampil hijau karena format rgba()). */
          alpha: true,
          backgroundColor: '#00000000',
          success: (pemainBaru: PlayerSpine) => {
            if (!hidup) return
            window.clearTimeout(batas)
            /* PENTING: jangan menamai parameter `pemain` — nama itu menutupi
               ref `pemain` di luar, sehingga `pemain.current = pemain` menulis
               properti ke objek player dan ref tetap null (lapisan tak pernah
               diterapkan). */
            pemain.current = pemainBaru
            setSiap(true)
            terapkan()
            /* `success` dipanggil SEBELUM player menyetel animasi awalnya.
               Karena terapkan() sudah membuat track animasi, player melewati
               cabang `if (!entry)` yang biasanya memanggil setViewport() dan
               play(). Akibatnya camera viewport tetap kosong (kanvas blank).
               Panggil keduanya sendiri, memakai viewport global 409×610. */
            pemainBaru.setViewport?.(kondisiRef.current.anim)
            pemainBaru.play?.()
            /* Widget kadang menyetel ulang pose skin beberapa frame pertama —
               pegang ulang (idempoten) agar varian/lapisan tetap. */
            waktu.push(window.setTimeout(terapkan, 220))
            waktu.push(window.setTimeout(terapkan, 700))
            waktu.push(window.setTimeout(terapkan, 1400))
          },
          error: (_pemain: unknown, alasan: string) => {
            console.warn('[SpineKarakter] player error:', alasan)
            setGagal(true)
          },
        })
      })
      .catch((alasan) => {
        if (!hidup) return
        console.warn('[SpineKarakter] tidak jalan → jatuh ke KahootCharacter:', alasan)
        setGagal(true)
      })
    return () => {
      hidup = false
      window.clearTimeout(batas)
      waktu.forEach((id) => window.clearTimeout(id))
      try {
        pemain.current?.dispose?.()
      } catch {
        /* dispose gagal diam-diam — halaman tetap aman */
      }
      pemain.current = null
      animTerpasang.current = ''
      setSiap(false)
    }
    /* eslint-disable react-hooks/exhaustive-deps */
  }, [])

  /* --- Tiap perubahan state/konfigurasi langsung diseleraskan ke spine --- */
  useEffect(() => {
    if (!siap) return
    terapkan()
  }, [siap, kepalaId, mataBerkas, aksesoriBerkas, anim, state])
  void kepala

  /* --- Gagal memuat → jatuh murni ke renderer lapisan PNG klasik --- */
  if (gagal) {
    return <KahootCharacter state={state} kepalaId={kepalaId} badanId={badanId} debug={debug} />
  }

  return (
    <div className="relative mx-auto w-full max-w-[240px]">
      {/* Bayangan lantai di luar panggung — paritas visual dgn KahootCharacter. */}
      <span
        aria-hidden="true"
        className="absolute bottom-[4%] left-1/2 h-[4%] w-[46%] -translate-x-1/2 rounded-[100%] bg-slate-950/70 blur-[6px]"
      />

      {/* Bungkus transform CSS (bounce/shake); rasio panggung = kanvas aset. */}
      <div className={cn('relative w-full origin-bottom', kelasCss)} style={{ aspectRatio: RASIO_PANGGUNG }}>
        {/* Inang canvas spine-player: mengisi penuh panggung → responsif di
            ponsel maupun desktop (lebar mengikuti inang). */}
        <div ref={wadah} className="absolute inset-0" />
        {!siap ? (
          <span className="absolute inset-0 grid place-items-center font-mono text-[10px] text-chalk-faint">
            memuat spine…
          </span>
        ) : null}
        {debug ? (
          <span className="absolute right-1 top-1 z-[70] rounded-pill bg-accent-cyan/20 px-2 py-0.5 font-mono text-[9px] font-bold text-accent-cyan">
            spine
          </span>
        ) : null}
      </div>
    </div>
  )
}
