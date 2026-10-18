import { Component, useEffect, useMemo, useRef, useState } from 'react'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import { cn } from '../../lib/cn.js'
import useWebGLSupport from '../three/useWebGLSupport.js'

/**
 * ============================================================================
 * CEREMONIA PODIUM 3D
 * ============================================================================
 * Panggung akhir sesi dalam 3D (three.js + @react-three/fiber, TANPA drei):
 *
 *   1. Panggung gelap — sorot menyapu lantai mencari pemenang,
 *   2. Umumkan TEMPAT KETIGA — sorot berhenti di tiang kanan, sosok muncul,
 *   3. Umumkan TEMPAT KEDUA — dipindah ke tiang kiri,
 *   4. Umumkan JUARA — sorot emas di tiang tertinggi, sosok melompat-lompat,
 *   5. Kamera mundur — semua peserta muncul dalam barisan menghadap kamera.
 *
 * ATURAN BUNDLING (pelajari dulu `three/index.js`): berkas ini tambahan
 * SATU-SATUNYA selain SceneCanvas/LogoModel yang boleh mengimpor
 * three/fiber, DAN halaman punya komponen ini HANYA lewat import() dinamis
 * (React.lazy) supaya seluruh pustaka 3D tetap di chunk terpisah.
 *
 * Bila WebGL tidak tersedia atau scene gagal dimuat, `fallback` yang
 * dikirim halaman (biasanya <PodiumStage> 2D) ditampilkan — podium tidak
 * pernah hilang hanya karena perangkat tidak mendukung 3D.
 * ============================================================================
 */

/** Waktu tiap langkah ceremonia (ms sejak mount). Langkah terakhir = kamera mundur. */
const WAKTU_LANGKAH = [2600, 5200, 7800, 10400]

const TINGGI_TIANG = { 1: 1.7, 2: 1.05, 3: 0.6 }
const POSI_TIANG = { 1: 0, 2: -1.9, 3: 1.9 }
const WARNA_TRIM = {
  1: '#fbbf24', // emas
  2: '#e2e8f0', // perak
  3: '#d97706', // perunggu
}

/* ------------------------------ Util warna ------------------------------ */
/** Normalisasi warna hex kabur-bentuk supaya selalu valid. */
const pasWarna = (hex) => '#' + new THREE.Color(hex || '#94A3B8').getHexString(THREE.SRGBColorSpace)
/** Versi lebih gelap untuk badan/kaki, tetap satu keluarga warna. */
const pasGelap = (hex, faktor = 0.72) =>
  '#' +
  new THREE.Color(hex || '#94A3B8')
    .multiplyScalar(faktor)
    .getHexString(THREE.SRGBColorSpace)

/** Pop-in dengan sedikit overshoot lalu tenang (easeOutBack). */
function rampeKotak(k) {
  if (k >= 1) return 1
  const c1 = 1.9
  const c3 = c1 + 1
  const x = Math.max(0, k)
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2
}

/* ============================== SOSOK PESERTA ============================== */

/**
 * Sosok peserta dari primitif: badan + kepala + sepasang telinga + dua mata
 * di sisi +z (menghadap kamera) + dua lengan. Menafas pelan (bernapas); juara
 * melompat-lompat dan mengangkat kedua lengan saat fase mundur-kamera.
 *
 * `munculPada` = detik (waktu clock) kapan sosok boleh tampil; sebelum itu
 * skala nol. Kecilkan puncaknya bila latar ganda.
 */
function Sosok({ warna, munculPada = 0, loncat = false, duaTanganAtas = false }) {
  const grup = useRef(null)
  const offset = useMemo(() => Math.random() * Math.PI * 2, [])

  useFrame((state) => {
    const objek = grup.current
    if (!objek) return
    const t = state.clock.elapsedTime
    const usia = Math.max(0, t - munculPada)
    const pop = rampeKotak(usia / 0.5)

    let lonjai = 0
    if (loncat && usia > 0.5 && usia < 2.4) {
      lonjai = Math.abs(Math.sin(usia * 6)) * 0.06 * (2.4 - usia)
    }

    const napas = 1 + Math.sin(t * 2.1 + offset) * 0.025
    objek.scale.set(pop, pop * napas, pop)
    objek.position.y = lonjai
  })

  return (
    <group ref={grup} scale={0}>
      {/* Badan */}
      <mesh position={[0, 0.32, 0]}>
        <capsuleGeometry args={[0.2, 0.34, 6, 14]} />
        <meshStandardMaterial color={pasGelap(warna, 0.8)} roughness={0.65} />
      </mesh>

      {/* Kepala */}
      <mesh position={[0, 0.78, 0]}>
        <sphereGeometry args={[0.24, 26, 26]} />
        <meshStandardMaterial color={pasWarna(warna)} roughness={0.55} />
      </mesh>

      {/* Antena — menyusul gaya karakter kode 2D (bukan siluet hewan) */}
      <mesh position={[0, 1.06, 0]}>
        <cylinderGeometry args={[0.016, 0.016, 0.16, 6]} />
        <meshStandardMaterial color={pasGelap(warna, 0.8)} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.16, 0]}>
        <sphereGeometry args={[0.045, 14, 14]} />
        <meshStandardMaterial color={pasWarna(warna)} roughness={0.45} emissive={pasWarna(warna)} emissiveIntensity={0.25} />
      </mesh>

      {/* Sepasang mata di sisi depan (+z) — menghadap kamera */}
      <mesh position={[-0.09, 0.8, 0.2]}>
        <sphereGeometry args={[0.034, 10, 10]} />
        <meshStandardMaterial color="#0b0f19" roughness={0.4} />
      </mesh>
      <mesh position={[0.09, 0.8, 0.2]}>
        <sphereGeometry args={[0.034, 10, 10]} />
        <meshStandardMaterial color="#0b0f19" roughness={0.4} />
      </mesh>

      {/* Lengan kiri-kanan; dengan tangan atas saat juara diumumkan */}
      <mesh position={[-0.27, 0.44, 0]} rotation={[0, 0, duaTanganAtas ? 2.6 : 0.55]}>
        <capsuleGeometry args={[0.06, 0.26, 4, 10]} />
        <meshStandardMaterial color={pasGelap(warna, 0.8)} roughness={0.65} />
      </mesh>
      <mesh position={[0.27, 0.44, 0]} rotation={[0, 0, duaTanganAtas ? -2.6 : -0.55]}>
        <capsuleGeometry args={[0.06, 0.26, 4, 10]} />
        <meshStandardMaterial color={pasGelap(warna, 0.8)} roughness={0.65} />
      </mesh>
    </group>
  )
}

/* ================================ TIANG PODIUM ================================ */

function Tiang({ place }) {
  const trim = useRef(null)

  useFrame((state) => {
    const objek = trim.current
    if (objek) {
      objek.material.emissiveIntensity = 0.3 + Math.sin(state.clock.elapsedTime * 2.4 + place) * 0.12
    }
  })

  const h = TINGGI_TIANG[place]
  return (
    <group position={[POSI_TIANG[place], 0, 0]}>
      {/* Silinder 4 sisi: siluet hitung podium */}
      <mesh position={[0, h / 2, 0]} rotation={[0, Math.PI / 4, 0]}>
        <cylinderGeometry args={[0.52, 0.66, h, 4, 1]} />
        <meshStandardMaterial color="#1b2436" roughness={0.8} metalness={0.1} />
      </mesh>
      {/* Garis pinggir berwarna di puncak (emas/perak/perunggu) */}
      <mesh ref={trim} position={[0, h - 0.04, 0]} rotation={[0, Math.PI / 4, 0]}>
        <cylinderGeometry args={[0.54, 0.54, 0.07, 4, 1]} />
        <meshStandardMaterial
          color={WARNA_TRIM[place]}
          emissive={WARNA_TRIM[place]}
          emissiveIntensity={0.3}
          roughness={0.4}
        />
      </mesh>
    </group>
  )
}

/* ================================= SOROT ================================= */
/**
 * Lampu sorot bergerak: kerucut cahaya tembus pandang + kolam terang di
 * lantai + SpotLight sungguhan. Fase 0 = menyapu bolak-balik; fase 1..S =
 * menetap di tiang yang diumumkan; fase mundur = dimatikan (cahaya rata).
 */
function Sorot({ beat, jumlahLangkah }) {
  const sikt = useRef(null)
  const target = useMemo(() => new THREE.Object3D(), [])

  useFrame((state, dt) => {
    const objek = sikt.current
    const du = Math.min(dt, 0.05)
    const t = state.clock.elapsedTime

    let x = 0
    if (beat === 0) {
      x = Math.sin(t * 1.3) * 1.9
    } else if (beat <= jumlahLangkah) {
      x = POSI_TIANG[jumlahLangkah - beat + 1] ?? 0
    }

    if (objek) {
      objek.position.x = THREE.MathUtils.damp(objek.position.x, x, 4.5, du)
      objek.visible = beat <= jumlahLangkah
      target.position.x = objek.position.x
      target.position.z = 0.3
    }
  })

  return (
    <>
      <primitive object={target} />
      <group ref={sikt} position={[0, 0, 0]}>
        <spotLight
          color="#fff4cc"
          intensity={beat <= jumlahLangkah ? 100 : 0}
          distance={20}
          angle={0.3}
          penumbra={0.5}
          position={[0, 7, 2.2]}
          target={target}
        />
        {/* Kerucut cahaya: puncak di atas, dasar di lantai */}
        <mesh position={[0, 3.5, 1.1]}>
          <coneGeometry args={[1.15, 7, 26, 1, true]} />
          <meshBasicMaterial
            color="#ffe9a8"
            transparent
            opacity={0.1}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Kolam terang di lantai di bawah kerucut */}
        <mesh position={[0, 0.02, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.25, 32]} />
          <meshBasicMaterial
            color="#ffd77a"
            transparent
            opacity={0.26}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  )
}

/* =============================== KERUMUNAN =============================== */
/**
 * Posisi barisan peserta di belakang podium: 5 orang per baris, baris lebih
 * jauh bergeser ke belakang. Semuanya menghadap kamera (mata di sisi +z).
 */
function posisiKerumunan(jumlah) {
  const PERBARIS = 5
  const hasil = []
  for (let i = 0; i < jumlah; i += 1) {
    const baris = Math.floor(i / PERBARIS)
    const kolom = i % PERBARIS
    const dalamBaris = Math.min(PERBARIS, jumlah - baris * PERBARIS)
    const simpangan = kolom - (dalamBaris - 1) / 2
    hasil.push([simpangan * 1.2, 0, -2.3 - baris * 1.25])
  }
  return hasil
}

/* ================================ KAMERA ================================ */

const POSISI_KAMERA_AWAL = new THREE.Vector3(0, 2.0, 6.1)
const TARGET_KAMERA_AWAL = new THREE.Vector3(0, 1.5, 0)

function Kamera({ beat, jumlahLangkah }) {
  const { camera } = useThree()
  const lihat = useRef(new THREE.Vector3(...TARGET_KAMERA_AWAL.toArray()))

  useEffect(() => {
    camera.position.copy(POSISI_KAMERA_AWAL)
    camera.lookAt(lihat.current)
    return () => camera.position.set(0, 0, 8) // bersih saat unmount — hindari posisi menggantung
  }, [camera])

  useFrame((_, dt) => {
    const du = Math.min(dt, 0.05)
    let pos = POSISI_KAMERA_AWAL
    let fokus = TARGET_KAMERA_AWAL

    if (beat >= 1 && beat <= jumlahLangkah) {
      // kamera bergeser pelan mengikuti tiang yang diumumkan
      pos = new THREE.Vector3(POSI_TIANG[jumlahLangkah - beat + 1] * 0.3, 2.0, 6.1)
    } else if (beat > jumlahLangkah) {
      // kamera MUNDUR: podium + semua peserta terlihat sekaligus
      pos = new THREE.Vector3(0, 3.6, 11.6)
      fokus = new THREE.Vector3(0, 1.0, -1.4)
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, pos.x, 2.2, du)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pos.y, 2.2, du)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, pos.z, 2.2, du)
    lihat.current.lerp(fokus, 1 - Math.exp(-2.4 * du))
    camera.lookAt(lihat.current)
  })

  return null
}

/* ================================= PANGGUNG ================================= */

function sceneMuncul(jumlahLangkah, place) {
  // Sosok tempat "place" tampil saat beat = S - place + 1 → WAKTU_LANGKAH[S - place]
  const langkah = jumlahLangkah - place
  return langkah >= 0 && langkah < WAKTU_LANGKAH.length ? WAKTU_LANGKAH[langkah] / 1000 : 0
}

function Panggung({ topThree, kerumunan, beat, jumlahLangkah }) {
  return (
    <>
      <color attach="background" args={['#0b0f19']} />
      <fog attach="fog" args={['#0b0f19', 13, 32]} />

      {/* Cahaya dasar statis beraksen Cyber-Arcade */}
      <ambientLight intensity={0.55} color="#94a8d0" />
      <directionalLight position={[4, 6, 6]} intensity={1.1} color="#22d3ee" />
      <directionalLight position={[-5, 3, 4]} intensity={0.9} color="#8b5cf6" />

      {/* Lantai panggung gelap + dua lingkar aksen */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[9, 48]} />
        <meshStandardMaterial color="#101728" roughness={0.9} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[4.5, 4.62, 64]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.22} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[6.3, 6.4, 64]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.16} side={THREE.DoubleSide} />
      </mesh>

      <Kamera beat={beat} jumlahLangkah={jumlahLangkah} />
      <Sorot beat={beat} jumlahLangkah={jumlahLangkah} />

      {/* Tiang-tiang podium yang diisi peserta */}
      {[1, 2, 3].map((place) =>
        topThree[place - 1] ? <Tiang key={`tiang-${place}`} place={place} /> : null
      )}

      {/* Sosok di puncak tiang */}
      {[1, 2, 3].map((place) => {
        const data = topThree[place - 1]
        if (!data) return null
        return (
          <group key={`sosok-${place}`} position={[POSI_TIANG[place], TINGGI_TIANG[place], 0.4]}>
            <Sosok
              warna={data.color}
              loncat={place === 1}
              duaTanganAtas={place === 1 ? beat >= jumlahLangkah : beat > jumlahLangkah}
              munculPada={sceneMuncul(jumlahLangkah, place)}
            />
          </group>
        )
      })}

      {/* Semua peserta lain — tampil saat kamera mundur, memohon sorot */}
      {posisiKerumunan(Math.min(kerumunan.length, 24)).map((pos, i) => (
        <group key={kerumunan[i]?.id ?? i} position={[pos[0], 0, pos[2]]}>
          <Sosok
            warna={kerumunan[i].color}
            munculPada={WAKTU_LANGKAH[WAKTU_LANGKAH.length - 1] / 1000 - 0.55 + i * 0.08}
          />
        </group>
      ))}
    </>
  )
}

/* =========================== PELINDUNG GALAT =========================== */

class CeremoniaErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('[PodiumCeremony3D] gagal menampilkan ceremoni 3D:', error)
    this.props.onError?.(error)
  }

  render() {
    if (this.state.failed) return this.props.fallback || null
    return this.props.children
  }
}

/* ============================== KOMPONEN UTAMA ============================== */

/**
 * Panggung cermonia 3D. Halaman MEMUAT berkas ini lewat React.lazy:
 *
 *   const PodiumCeremony3D = lazy(() => import('.../components/game/PodiumCeremony3D.jsx'))
 *   <Suspense fallback={<PodiumStage ... />}>
 *     <PodiumCeremony3D topThree={...} crowd={...} className="h-… w-full" />
 *   </Suspense>
 *
 * Props:
 *   - topThree: [{ name, score, color }] TERURUT juara → tempat ketiga.
 *   - crowd:    [{ id, name, color }] peserta di luar tiga besar (barisan).
 *   - className: ukuran wadah, mis. "h-[380px] w-full".
 *   - fallback:  tampilan cadangan (<PodiumStage>) bila WebGL absen/gagal.
 */
export default function PodiumCeremony3D({
  topThree = [],
  crowd = [],
  className = '',
  fallback = null,
}) {
  const webglSupported = useWebGLSupport()
  const [failed, setFailed] = useState(false)
  const [beat, setBeat] = useState(0)

  const jumlahLangkah = Math.min(topThree.length, 3)

  /* Satu alur waktu untuk overlay DOM dan scene 3D. */
  useEffect(() => {
    if (jumlahLangkah === 0) return undefined
    const timer = []
    for (let b = 1; b <= jumlahLangkah; b += 1) {
      timer.push(window.setTimeout(() => setBeat(b), WAKTU_LANGKAH[b - 1]))
    }
    timer.push(window.setTimeout(() => setBeat(jumlahLangkah + 1), WAKTU_LANGKAH[jumlahLangkah]))
    return () => timer.forEach((t) => window.clearTimeout(t))
  }, [jumlahLangkah])

  const atas3 = useMemo(
    () => topThree.map((p) => ({ ...p, color: pasWarna(p.color) })),
    [topThree]
  )
  const kerumunan = useMemo(() => crowd.map((p) => ({ ...p, color: pasWarna(p.color) })), [crowd])

  /* Tanpa juara → langsung tampilan cadangan. */
  if (jumlahLangkah === 0) return fallback

  const gagalTampil = failed || !webglSupported

  /* Data pengumuman untuk overlay DOM. */
  const sedangUmumkan = beat >= 1 && beat <= jumlahLangkah
  const idx = sedangUmumkan ? jumlahLangkah - beat : -1 // idx 0 = juara
  const pemain = idx >= 0 ? atas3[idx] : null
  const place = idx >= 0 ? idx + 1 : 0 // idx 2 = tempat ketiga … idx 0 = juara
  const labelPlace = place === 3 ? 'Tempat ketiga' : place === 2 ? 'Tempat kedua' : 'Juara'
  const sudahMundur = beat > jumlahLangkah

  return (
    <div className={cn('relative w-full', className)}>
      <div className="relative h-full w-full overflow-hidden rounded-panel border border-hairline bg-canvas/60">
        {!gagalTampil ? (
          <CeremoniaErrorBoundary onError={() => setFailed(true)} fallback={fallback}>
            <Canvas
              className="absolute inset-0"
              dpr={[1, 1.75]}
              camera={{ position: [0, 2.0, 6.1], fov: 42 }}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
              frameloop="always"
            >
              <Panggung
                topThree={atas3}
                kerumunan={kerumunan}
                beat={beat}
                jumlahLangkah={jumlahLangkah}
              />
            </Canvas>
          </CeremoniaErrorBoundary>
        ) : (
          fallback
        )}

        {/* Lapisan teks pengumuman (DOM) di atas kanvas */}
        <div className="pointer-events-none absolute inset-x-0 top-5 flex justify-center px-4">
          <div
            className={cn(
              'flex flex-col items-center gap-1 text-center transition-opacity duration-500',
              pemain ? 'opacity-100' : 'opacity-0'
            )}
          >
            {pemain ? (
              <>
                <span
                  className={cn(
                    'rounded-pill px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wide',
                    place === 1 ? 'bg-warning/15 text-warning' : 'bg-surface-soft text-chalk-soft'
                  )}
                >
                  {labelPlace}
                </span>
                <span className="font-display text-2xl font-bold text-chalk drop-shadow sm:text-3xl">
                  {pemain.name}
                </span>
                <span className="font-mono text-sm font-bold text-chalk-soft">
                  {pemain.score.toLocaleString('id-ID')} poin
                </span>
              </>
            ) : null}
          </div>
        </div>

        {/* Penahun mundur-kamera */}
        <div
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs font-semibold text-chalk-faint transition-opacity duration-700',
            sudahMundur ? 'opacity-100' : 'opacity-0'
          )}
        >
          Semua peserta menghadap kamera
        </div>
      </div>
    </div>
  )
}
