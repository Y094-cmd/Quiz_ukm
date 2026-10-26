import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'

import StageLayout from '../../layouts/StageLayout.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import Switch from '../../components/ui/Switch.jsx'
import ErrorState from '../../components/ui/ErrorState.jsx'
import AnswerTile from '../../components/game/AnswerTile.jsx'
import AnswerChart from '../../components/game/AnswerChart.jsx'
import ConfettiBurst from '../../components/game/ConfettiBurst.jsx'
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import PodiumCadangan2D from '../../components/game/PodiumCadangan2D.jsx'
import ReactionLayer from '../../components/game/ReactionLayer.jsx'
import panaskanPodium3D from '../../lib/panaskanPodium3D.js'
import { mainkanEfek } from '../../lib/efekSuara.js'
import { bacaEfekSuara, simpanEfekSuara } from '../../lib/preferensiSuara.js'
import useReaksi from '../../lib/useReaksi.js'
import { findCharacter } from '../../data/karakterPeserta.js'
import TimerRing from '../../components/game/TimerRing.jsx'
import BrandLogo from '../../components/brand/BrandLogo.jsx'
import QuizPicker from '../../components/library/QuizPicker.jsx'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  FullscreenIcon,
  GroupsIcon,
  LockIcon,
  PlayIcon,
  ScreenIcon,
  SlidersIcon,
  SpeakerIcon,
  TrophyIcon,
} from '../../components/common/Icons.jsx'
import { mulaiMusikLobi, hentikanMusikLobi } from '../../lib/musikLobi.js'
import CharacterAvatar from '../../components/game/CharacterAvatar.jsx'
import useAsync from '../../lib/useAsync.js'
import useGameChannel from '../../lib/useGameChannel.js'

/*
 * Ceremonia podium 3D dimuat MALAS: tambahan three.js + fiber berada di
 * chunk terpisah dan hanya diunduh saat sesi benar-benar sampai di podium.
 * (Berkas ini jangan pernah diekspor dari components/three/index.js —
 * lihat catatan di berkas itu.).
 */
const PodiumCeremony3D = lazy(() => import('../../components/game/PodiumCeremony3D.jsx'))
import { listMyQuizzes, getQuizWithQuestions } from '../../data/api/quizzes.js'
import {
  createGameSession,
  advanceSession,
  getLeaderboard,
  getAnswerDistribution,
  listPlayers,
  simpanPrefsSesi,
} from '../../data/api/game.js'
import toast from '../../components/ui/toast.js'

/**
 * Host View — layar utama yang ditampilkan di depan kelas.
 *
 * Semua data berasal dari server:
 *   - PIN dibuat server dan dijamin unik
 *   - Peserta adalah orang yang benar-benar bergabung
 *   - Jumlah jawaban masuk berasal dari langganan Realtime
 *   - Waktu jawaban dicatat server, bukan oleh peramban
 *
 * Kuis mana yang dijalankan ditentukan ALAMAT:
 *   #/host            host memilih kuis lebih dulu; sesi BELUM dibuat
 *   #/host?quiz=<id>  langsung menjalankan kuis itu (dipakai tombol "Mainkan")
 *
 * Tahapan: pilih kuis -> lobi -> soal -> hasil -> peringkat -> podium
 */

const STAGES = [
  { id: 'lobby', label: 'Lobi' },
  { id: 'question', label: 'Pertanyaan' },
  { id: 'result', label: 'Hasil' },
  { id: 'leaderboard', label: 'Peringkat' },
  { id: 'podium', label: 'Podium' },
]

/** Jeda bersiap sebelum server mencatat waktu mulai soal. */
const READY_SECONDS = 5

const KUNCI_PENGATURAN = 'codelabz-quiz-host-pengaturan'

/** Baca pengaturan host yang menetap di peramban ("tersimpan untuk nanti"). */
function bacaPengaturanHost() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_PENGATURAN) || '{}')
  } catch {
    return {}
  }
}

function simpanPengaturanHost(nilai) {
  try {
    localStorage.setItem(KUNCI_PENGATURAN, JSON.stringify(nilai))
  } catch {
    /* penyimpanan penuh atau mode privat — diabaikan */
  }
}

/*
 * Kartu pengalaman pada gambar sasaran "Choose game mode". Hanya Klasik yang
 * benar-benar dijalankan; lainnya tampil sebagai janji fitur gratis (bukan
 * premium) — semuanya masih menunggu dukungan server per pengalaman.
 */
const PENGALAMAN = [
  { id: 'klasik', label: 'Klasik', siap: true },
  { id: 'tanpa-gawai', label: 'Klasik: Tanpa Gawai', siap: false },
  { id: 'piringan-tim', label: 'Piringan Tim', siap: false },
  { id: 'kuliah', label: 'Kuliah', siap: false },
  { id: 'kelompok', label: 'Kelompok', siap: false },
  { id: 'lomba-robot', label: 'Lomba Robot', siap: false },
  { id: 'ras-kelereng', label: 'Ras Kelereng', siap: false },
  { id: 'piramida-hilang', label: 'Piramida Hilang', siap: false },
  { id: 'skuad-kapal', label: 'Skuad Kapal Selam', siap: false },
  { id: 'penaklukan-angkasa', label: 'Penaklukan Luar Angkasa', siap: false },
  { id: 'kerajaan-warna', label: 'Kerajaan Aneka Warna', siap: false },
  { id: 'gudang-harta', label: 'Gudang Harta', siap: false },
]

export default function HostView({ params = {} }) {
  const dimintaId = params.quiz || ''

  const [sessionId, setSessionId] = useState(null)
  const [pin, setPin] = useState(null)
  const [quizTitle, setQuizTitle] = useState('')
  const [questions, setQuestions] = useState([])
  const [stageIndex, setStageIndex] = useState(0)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [players, setPlayers] = useState([])
  const [answersIn, setAnswersIn] = useState(0)
  const [distribution, setDistribution] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [remaining, setRemaining] = useState(0)
  /* Hitung mundur sebelum advanceSession('question') — null saat tidak aktif. */
  const [menyiapkan, setMenyiapkan] = useState(null)
  const [revealed, setRevealed] = useState(false)
  /* Snapshot peringkat soal SEBELUMNYA — sumber indikator naik/turun. */
  const [peringkatSebelumnya, setPeringkatSebelumnya] = useState([])
  /* Kunci ganda: bila layar Hasil sudah terpicu (waktu habis ATAU tombol
   * Lewati), panggilan berikutnya diabaikan supaya advanceSession tidak
   * dipanggil dua kali. */
  const kunciHasil = useRef(false)

  /* Daftar kuis milik host, untuk layar pemilihan. */
  const [daftar, setDaftar] = useState([])
  /* Benar bila host belum memilih kuis — sesi belum dibuat. */
  const [perluPilih, setPerluPilih] = useState(false)
  /* Kuis yang sudah dipilih, menunggu host menekan Mulai di layar mode. */
  const [kuisTerpilih, setKuisTerpilih] = useState(null)
  /* Kuis terpilih yang belum punya pertanyaan, jadi belum bisa dijalankan. */
  const [tanpaSoal, setTanpaSoal] = useState(null)

  /* -------------------------- Pengaturan permainan -------------------------- */
  const [hostSettingsOpen, setHostSettingsOpen] = useState(false)

  /*
   * DUA LAPIS PENGATURAN, mengikuti bunyi referensi:
   * "Your settings will be saved for next time".
   *
   * LAPIS 1 — menetap di peramban host (localStorage), berlaku setiap sesi
   * berikutnya: musik lobi.
   *
   * LAPIS 2 — prefs sesi (kolom game_sessions.prefs): tampilkanSoal,
   * karakter, kunciLobi. Ketiganya dikonsumsi halaman peserta saat bergabung
   * dan saat memainkan soal.
   */
  const [tampilkanSoal, setTampilkanSoal] = useState(true)
  const [biarkanKarakter, setBiarkanKarakter] = useState(true)
  const [kunciLobi, setKunciLobi] = useState(false)
  /* Pesan bila kolom prefs belum ada (SQL migrasi belum dijalankan di Supabase). */
  const [peringatanPrefs, setPeringatanPrefs] = useState('')

  /*
   * Musik lobi — pilihan menetap di peramban host; lagu sendiri dihidupkan
   * saat lobi terbuka (lihat efek di bawah) dan mau-maunya melirik bila
   * peramban mengizinkan pemutaran.
   */
  const [musikAktif, setMusikAktif] = useState(() => bacaPengaturanHost().musikLobi || false)

  /* Efek suara sintesis (benar/salah, peserta bergabung, podium). */
  const [efekAktif, setEfekAktif] = useState(() => bacaEfekSuara())
  const efekAktifRef = useRef(efekAktif)
  efekAktifRef.current = efekAktif

  /* Reaksi emoji dari perangkat peserta (Broadcast, tanpa tabel baru). */
  const { daftar: reaksi, tambah: tambahReaksi } = useReaksi()

  /* Mode kartu besar (gaya gambar 9): QR + PIN raksasa untuk proyektor. */
  const [posterAktif, setPosterAktif] = useState(false)

  /* Laporkan bila lobi terkunci lewat topbar. */

  const stage = STAGES[stageIndex].id
  const question = questions[questionIndex]

  /* Benar bila SEMUA peserta yang diketahui sudah mengirim jawaban soal ini. */
  const semuaMenjawab = players.length > 0 && answersIn >= players.length

  /* ---------- Data ceremonia podium 3D (skal warna dari karakter) ---------- */
  const podiumTopThree = useMemo(
    () => leaderboard.slice(0, 3).map((p) => ({ ...p, color: findCharacter(p.characterId).color })),
    [leaderboard]
  )
  const podiumKerumunan = useMemo(() => {
    const diTiang = new Set(leaderboard.slice(0, 3).map((p) => p.id))
    return players
      .filter((p) => !diTiang.has(p.id))
      .map((p) => ({ id: p.id, name: p.name, color: findCharacter(p.characterId).color }))
  }, [leaderboard, players])
  const podiumCeremony = podiumTopThree.length > 0

  /* ---------------------- Menyiapkan kuis dan sesi host ---------------------- */
  const { loading, error, reload } = useAsync(async () => {
    const semua = await listMyQuizzes()
    setDaftar(semua)

    /*
     * Kuis mana yang dijalankan ditentukan ALAMAT:
     *   #/host?quiz=<id>  langsung menjalankan kuis itu
     *   #/host            host memilih lebih dulu
     *
     * Sesi SENGAJA tidak dibuat sebelum pilihan ada. Sebelumnya halaman ini
     * selalu membuat sesi untuk kuis pertama begitu dibuka, sehingga setiap
     * kunjungan meninggalkan satu sesi kosong di database.
     */
    const diminta = dimintaId ? semua.find((item) => item.id === dimintaId) : null
    let lengkap = null
    let kuisDiminta = diminta

    if (dimintaId && !kuisDiminta) {
      /*
       * Kuis milik guru lain tidak ada di daftar "kuis saya". Admin tetap
       * boleh membukanya lewat tombol Mainkan di Perpustakaan atau Admin;
       * otorisasi hosting yang sebenarnya tetap diperiksa server saat sesi
       * dibuat (create_game_session).
       */
      try {
        lengkap = await getQuizWithQuestions(dimintaId)
        kuisDiminta = { id: lengkap.id, title: lengkap.title }
      } catch {
        toast.info(
          'Kuis tidak ditemukan',
          'Kuis pada tautan itu tidak tersedia atau bukan milik Anda. Silakan pilih kuis lain.'
        )
      }
    }

    if (!kuisDiminta) {
      setPerluPilih(true)
      setTanpaSoal(null)
      return { tahap: 'pilih' }
    }

    if (!lengkap) {
      lengkap = await getQuizWithQuestions(kuisDiminta.id)
    }

    if (lengkap.questions.length === 0) {
      setPerluPilih(true)
      setTanpaSoal(kuisDiminta)
      return { tahap: 'pilih' }
    }

    /*
     * Sesi DAN PIN sengaja BELUM dibuat di sini. Sesuai gambar sasaran
     * (halaman "Pilih mode permainan"), host dulu melihat kartu mode Klasik
     * dan menekan Mulai — barulah sesi + PIN dibuat dan lobi terbuka.
     * Kuis yang sudah dipilih disimpan dalam state.
     */
    setKuisTerpilih(kuisDiminta)
    setQuestions(lengkap.questions)
    setQuizTitle(lengkap.title)
    setSessionId(null)
    setPin(null)
    setPerluPilih(false)
    setTanpaSoal(null)

    return { tahap: 'mode' }
  }, [dimintaId])

  /* Pengaturan lapis 1: tersimpan bagi sesi berikutnya. */
  useEffect(() => {
    simpanPengaturanHost({ musikLobi: musikAktif })
  }, [musikAktif])

  useEffect(() => {
    simpanEfekSuara(efekAktif)
  }, [efekAktif])

  /* Bunyi pembuka soal dan fanfar podium — hanya bila efek suara aktif. */
  useEffect(() => {
    if (!efekAktifRef.current) return
    if (stage === 'question') mainkanEfek('mulai')
    else if (stage === 'podium') mainkanEfek('podium')
  }, [stage, questionIndex])

  /*
   * Musik mengikuti pilihan + tampilan: hanya bunyi saat LOBI BENAR-BENAR
   * tampil. Penting: stage 'lobby' juga aktif di layar pemilihan mode
   * (sebelum sesi dibuat), jadi kondisi harus memeriksa kuisTerpilih.
   */
  useEffect(() => {
    if (kuisTerpilih && stage === 'lobby' && musikAktif) mulaiMusikLobi()
    else hentikanMusikLobi()
    return undefined
  }, [kuisTerpilih, stage, musikAktif])

  /* Kartu besar hanya untuk lobi — tutup sendiri saat sesi berjalan. */
  useEffect(() => {
    if (stage !== 'lobby') setPosterAktif(false)
  }, [stage])

  /*
   * Pemanasan panggung 3D: mulai unduh chunk three.js SEJAK SESI DIBUAT —
   * saat layar podium tampil, unduhan sudah beres sehingga perangkat dengan
   * jaringan lambat tidak berakhir lama di podium 2D.
   */
  useEffect(() => {
    if (!pin) return undefined
    panaskanPodium3D()
    return undefined
  }, [pin])

  /* Pengaturan lapis 2: prefs dikirim ke sesi (konsumsi halaman peserta). */
  useEffect(() => {
    if (!sessionId) return undefined
    simpanPrefsSesi(sessionId, {
      tampilkanSoal,
      karakter: biarkanKarakter,
      kunciLobi,
    }).then((ok) => {
      setPeringatanPrefs(
        ok
          ? ''
          : 'Pengaturan perangkat memerlukan kolom prefs — jalankan SQL migrasi di laporan tahap.'
      )
    })
    return undefined
  }, [sessionId, tampilkanSoal, biarkanKarakter, kunciLobi])

  /*----------------- Host menekan Mulai pada pilihan mode -----------------*/
  const [membuatSesi, setMembuatSesi] = useState(false)

  const mulaiSesi = async () => {
    if (!kuisTerpilih || membuatSesi) return
    setMembuatSesi(true)
    try {
      const sesi = await createGameSession(kuisTerpilih.id)
      setSessionId(sesi.sessionId)
      setPin(sesi.pin)
    } catch (issue) {
      toast.error('Gagal menyiapkan sesi', issue.message)
    } finally {
      setMembuatSesi(false)
    }
  }

  /* --------------------- Peserta & jawaban: realtime + polling --------------------- */

  /*
   * Daftar peserta.
   *
   * Realtime (onPlayerJoined) dipakai agar nama peserta muncul seketika.
   * Penghitungan berulang saat lobi adalah jaring pengaman: pengujian nyata
   * menunjukkan langganan Realtime tidak selalu bertahan, dan lobi tanpa
   * nama peserta membuat host mengira belum ada yang bergabung.
   */
  useEffect(() => {
    if (!sessionId) return undefined

    let aktif = true

    const periksa = () => {
      listPlayers(sessionId)
        .then((rows) => {
          if (aktif) setPlayers(rows)
        })
        .catch(() => {})
    }

    periksa()

    /*
     * Daftar diperbarui berkala di SEMUA tahap, bukan hanya lobi. Hitungan
     * "semua sudah menjawab" membandingkan jawaban masuk dengan jumlah
     * peserta — daftar yang basi membuat deteksi itu keliru.
     */
    const timer = window.setInterval(periksa, 3000)
    return () => {
      aktif = false
      window.clearInterval(timer)
    }
  }, [sessionId])

  /* Jumlah jawaban masuk: diambil sebagai angka MUTLAK, bukan +1 per event,
   * supaya penghitungan berulang dan event Realtime tidak pernah menghitung
   * ganda. */
  const segarkanJawaban = useCallback(() => {
    if (!sessionId || !question) return
    getAnswerDistribution(sessionId, question.id)
      .then((rows) => {
        const total = (rows || []).reduce((sum, row) => sum + (row.count ?? 0), 0)
        setAnswersIn(total)
      })
      .catch(() => {})
  }, [sessionId, question])

  useEffect(() => {
    if (stage !== 'question' || !question) return undefined
    segarkanJawaban()
    const timer = window.setInterval(segarkanJawaban, 2000)
    return () => window.clearInterval(timer)
  }, [stage, question, segarkanJawaban])

  const { connected, presenceCount } = useGameChannel(sessionId, {
    onPlayerJoined: () => {
      listPlayers(sessionId).then(setPlayers).catch(() => {})
      if (stage === 'lobby' && efekAktifRef.current) mainkanEfek('gabung')
    },
    onAnswer: () => {
      segarkanJawaban()
    },
    onReaction: tambahReaksi,
  })

  /* --------------------------- Hitung mundur soal --------------------------- */
  useEffect(() => {
    if (stage !== 'question' || !question) return undefined

    setRemaining(question.time)
    setRevealed(false)
    kunciHasil.current = false

    /*
     * answersIn TIDAK dinolkan di sini. Nilainya dimiliki oleh
     * segarkanJawaban() (angka mutlak dari server); menolaknya ke 0 akan
     * menghapus jawaban yang sudah masuk sejak soal dimulai.
     */
    const timer = setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          clearInterval(timer)
          setRevealed(true)
          return 0
        }
        return value - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [stage, question])

  /* ------------------------------ Pindah tahap ------------------------------ */

  const pindahTahap = useCallback(
    async (status, index = null) => {
      const target = STAGES.findIndex((item) => item.id === status)
      if (target < 0) return false

      try {
        await advanceSession(sessionId, status, index)
      } catch (issue) {
        toast.error('Gagal memindahkan tahap', issue.message)
        return false
      }

      setStageIndex(target)
      return true
    },
    [sessionId]
  )

  /*
   * Jeda bersiap BERJALAN SEBELUM advanceSession, bukan sesudahnya. Server
   * mencatat question_started_at saat advance dipanggil; kalau jeda dilakukan
   * setelahnya, peserta kehilangan 5 detik pertama dari waktu soal.
   */
  const majuRef = useRef(false)

  const siapkanSoal = useCallback(
    (index) => {
      if (!sessionId || menyiapkan) return
      setMenyiapkan({ index, left: READY_SECONDS })
    },
    [sessionId, menyiapkan]
  )

  const batalSiapkan = () => {
    if (menyiapkan && menyiapkan.left > 0) setMenyiapkan(null)
  }

  useEffect(() => {
    if (!menyiapkan) return undefined

    if (menyiapkan.left > 0) {
      const timer = setTimeout(() => {
        setMenyiapkan((current) =>
          current ? { ...current, left: current.left - 1 } : null
        )
      }, 1000)
      return () => clearTimeout(timer)
    }

    if (majuRef.current) return undefined
    majuRef.current = true
    let aktif = true

    const mulaiSoal = async () => {
      try {
        await advanceSession(sessionId, 'question', menyiapkan.index)
        if (!aktif) return
        setQuestionIndex(menyiapkan.index)
        setStageIndex(STAGES.findIndex((item) => item.id === 'question'))
        setDistribution([])
        setRevealed(false)
        kunciHasil.current = false
        setMenyiapkan(null)
      } catch (issue) {
        if (!aktif) return
        toast.error('Gagal memulai soal', issue.message)
        setMenyiapkan(null)
      } finally {
        majuRef.current = false
      }
    }

    mulaiSoal()

    return () => {
      aktif = false
    }
  }, [menyiapkan, sessionId])

  const mulaiPermainan = () => {
    /* Sesi baru: perbandingan peringkat dimulai dari kosong (soal pertama). */
    setPeringkatSebelumnya([])
    setPosterAktif(false)
    siapkanSoal(0)
  }

  const tampilkanHasil = useCallback(async () => {
    /* Kunci ganda: satu soal hanya sekali memicu layar Hasil. */
    if (kunciHasil.current) return
    kunciHasil.current = true

    /*
     * PINDAH TAHAP DULU, data sebaran menyusul — tombol Lewati harus terasa
     * seketika. Efek polling layar Hasil mengambil sebaran otomatis begitu
     * stage aktif, jadi grafik tetap terisi meski di sini tidak menunggu.
     */
    await pindahTahap('result', questionIndex)

    if (question) {
      try {
        setDistribution(await getAnswerDistribution(sessionId, question.id))
      } catch {
        setDistribution([])
      }
    }
  }, [sessionId, question, questionIndex, pindahTahap])

  const tampilkanPeringkat = async () => {
    /*
     * Snapshot: peringkat SAAT INI (hasil soal sebelumnya) disimpan lebih
     * dulu, baru peringkat baru diambil — dasar indikator ▲/▼ di daftar.
     */
    setPeringkatSebelumnya(leaderboard)
    try {
      setLeaderboard(await getLeaderboard(sessionId))
    } catch {
      setLeaderboard([])
    }
    await pindahTahap('leaderboard', questionIndex)
  }

  const soalBerikutnya = async () => {
    const next = questionIndex + 1

    if (next >= questions.length) {
      setPeringkatSebelumnya(leaderboard)
      try {
        setLeaderboard(await getLeaderboard(sessionId))
      } catch {
        setLeaderboard([])
      }
      await pindahTahap('podium', questionIndex)
      return
    }

    setDistribution([])
    siapkanSoal(next)
  }

  /* Layar Hasil tetap segar: sebaran diperbarui berkala supaya jawaban yang
   * diterima server setelah tombol Lewati tetap ikut tergambar. */
  useEffect(() => {
    if (stage !== 'result' || !sessionId || !question) return undefined

    const ambil = () => {
      getAnswerDistribution(sessionId, question.id)
        .then((rows) => setDistribution(rows || []))
        .catch(() => {})
    }
    ambil()
    const timer = window.setInterval(ambil, 2500)
    return () => window.clearInterval(timer)
  }, [stage, sessionId, question])

  /*
   * Papan peringkat juga tetap segar selama tahapnya terbuka. Bila server
   * masih menerima jawaban telat, baris yang berubah langsung meluncur ke
   * posisi baru (animasi FLIP di LeaderboardList), bukan menunggu host
   * memuat ulang halaman.
   */
  useEffect(() => {
    if (stage !== 'leaderboard' || !sessionId) return undefined

    let aktif = true
    const ambil = () => {
      getLeaderboard(sessionId)
        .then((rows) => {
          if (aktif) setLeaderboard(rows || [])
        })
        .catch(() => {})
    }
    ambil()
    const timer = window.setInterval(ambil, 2000)
    return () => {
      aktif = false
      window.clearInterval(timer)
    }
  }, [stage, sessionId])

  /* ------------- Waktu habis → layar Hasil tampil OTOMATIS ------------- */
  /*
   * Dulu: waktu habis hanya "mengungkap" jawaban di layar soal, host harus
   * menekan tombol sendiri untuk melihat grafik. Sekarang: setelah jeda
   * 0,8 detik (supaya peserta sempat melihat layar soal berhenti), host
   * OTOMATIS pindah ke layar Hasil — grafik naik + tanda jawaban benar.
   * Bila host lebih dulu menekan Lewati, stage berubah dan efek ini
   * terbereskan (timeout dibatalkan) — tidak ada pindah ganda.
   */
  useEffect(() => {
    if (stage !== 'question' || !revealed) return undefined

    const timer = setTimeout(() => {
      tampilkanHasil()
    }, 800)
    return () => clearTimeout(timer)
  }, [stage, revealed, tampilkanHasil])

  const totalResponses = useMemo(
    () => distribution.reduce((sum, item) => sum + item.count, 0),
    [distribution]
  )

  /* --------------------------------- Tampilan --------------------------------- */

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <Spinner size="lg" label="Menyiapkan sesi" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-gutter">
        <ErrorState
          title="Gagal menyiapkan sesi"
          description={error.message}
          onRetry={reload}
          className="max-w-lg"
        />
      </div>
    )
  }

  /*
   * Layar pemilihan kuis. Ditampilkan bila alamat tidak menyebut kuis tertentu,
   * atau bila kuis yang diminta belum punya pertanyaan. Sesi dan PIN BELUM
   * dibuat di tahap ini.
   */
  if (perluPilih) {
    return (
      <div className="flex min-h-dvh flex-col items-center bg-canvas px-gutter py-8 lg:px-gutter-lg">
        <div className="w-full max-w-2xl">
          <div className="mb-6 flex items-start gap-3">
            <IconButton
              icon={ArrowLeftIcon}
              label="Kembali ke dasbor"
              onClick={() => {
                window.location.hash = '/dashboard'
              }}
            />

            <div className="min-w-0 flex-1">
              <h1 className="font-display text-xl font-bold tracking-tight text-chalk sm:text-2xl">
                Pilih kuis untuk dijalankan
              </h1>
              <p className="mt-1 text-sm text-chalk-mute">
                PIN dan sesi baru dibuat setelah kuis dipilih.
              </p>
            </div>
          </div>

          {tanpaSoal ? (
            <Card padding="md" className="mb-4 flex flex-wrap items-center gap-3">
              <Badge tone="warning" dot>
                Kuis “{tanpaSoal.title}” belum punya pertanyaan
              </Badge>
              <Button
                size="sm"
                variant="secondary"
                className="ml-auto"
                onClick={() => {
                  window.location.hash = `/studio?quiz=${tanpaSoal.id}`
                }}
              >
                Buka di Studio
              </Button>
            </Card>
          ) : null}

          <QuizPicker
            items={daftar}
            onPick={(kuis) => {
              window.location.hash = `/host?quiz=${kuis.id}`
            }}
            actionLabel="Jalankan"
            emptyTitle="Belum ada kuis yang bisa dimainkan"
            emptyDescription="Buat kuis dan tambahkan minimal satu pertanyaan di Studio Kuis, lalu kembali ke sini."
            onCreate={() => {
              window.location.hash = '/studio'
            }}
            createLabel="Buka Studio Kuis"
          />
        </div>
      </div>
    )
  }

  /*
   * Modal pengaturan dibagi pakai: tersedia baik dari layar pilihan mode
   * (sebelum sesi ada) maupun dari lobi saat sesi berjalan.
   */
  const modalPengaturan = (
    <Modal
      open={hostSettingsOpen}
      onClose={() => setHostSettingsOpen(false)}
      title="Pengaturan permainan"
      description="Tersimpan untuk sesi berikutnya. Aturan peserta dibaca saat mereka bergabung."
      size="md"
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setTampilkanSoal(true)
              setBiarkanKarakter(true)
              setKunciLobi(false)
              setEfekAktif(true)
              toast.info('Pengaturan diatur ulang', 'Semua setelan kembali ke bawaan.')
            }}
          >
            Atur ulang ke bawaan
          </Button>
          <Button variant="brand" className="ml-auto" onClick={() => setHostSettingsOpen(false)}>
            Selesai
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-2">
        {peringatanPrefs ? (
          <p
            role="alert"
            className="rounded-panel border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-bold text-warning"
          >
            {peringatanPrefs}
          </p>
        ) : null}

        <p className="mt-1 text-[11px] font-black uppercase tracking-widest text-chalk-faint">
          Umum
        </p>

        <Switch
          id="host-musik"
          checked={musikAktif}
          onChange={setMusikAktif}
          label="Musik lobi"
          description="Lagu latar lembut selama ruang tunggu — dihidupkan di perangkat host."
        />

        <Switch
          id="host-efek-suara"
          checked={efekAktif}
          onChange={setEfekAktif}
          label="Efek suara"
          description="Bunyi saat peserta bergabung, soal dimulai, jawaban dinilai, dan podium. Disintesis di peramban — tanpa berkas audio."
        />

        <p className="mt-1 text-[11px] font-black uppercase tracking-widest text-chalk-faint">
          Perangkat peserta
        </p>

        <Switch
          id="host-tampilkan-soal"
          checked={tampilkanSoal}
          onChange={setTampilkanSoal}
          label="Tampilkan soal di perangkat"
          description="Pertanyaan dan pilihan jawaban ikut tampil di ponsel peserta. Bila mati, perkakas warna saja — peserta membaca soal dari layar host."
        />
        <Switch
          id="host-karakter"
          checked={biarkanKarakter}
          onChange={setBiarkanKarakter}
          label="Karakter"
          description="Simpan nama saja tanpa karakter bila mati. Berlaku untuk peserta yang bergabung setelahnya."
        />

        <p className="mt-3 text-[11px] font-black uppercase tracking-widest text-chalk-faint">
          Penyiaran
        </p>

        <Switch
          id="host-kunci"
          checked={kunciLobi}
          onChange={setKunciLobi}
          label="Kunci lobi"
          description="Peserta baru tidak bisa bergabung. Buka kunci kembali untuk menerima mereka."
        />

        <p className="mt-3 text-[11px] font-black uppercase tracking-widest text-chalk-faint">
          Menyusul — tetap gratis
        </p>

        {[
          ['Acak urutan soal', 'Soal ditukar untuk semua peserta; menunggu urutan soal disimpan di server.'],
          ['Waktu tidak terbatas', 'Soal menunggu host tanpa hitung mundur; menunggu dukungan skor di server.'],
          ['Acak urutan jawaban', 'Pilihan jawaban ditukar pada semua perangkat.'],
          ['Atur waktu otomatis', 'Layar soal berpindah sendiri saat semua jawab.'],
          ['Tanya-jawab', 'Kirim pertanyaan ke layar host.'],
          ['Generator nama', 'Nama acak bila pengisian nama dilewati.'],
          ['Gabung 2 langkah', 'PIN tambahan sebelum bergabung.'],
        ].map(([label, desc]) => (
          <div
            key={label}
            className="rounded-panel border border-hairline bg-canvas/50 px-4 py-3 opacity-55"
          >
            <p className="text-sm font-bold text-chalk-soft">{label}</p>
            <p className="mt-0.5 text-xs text-chalk-mute">{desc}</p>
            <p className="mt-1 text-[10px] font-black uppercase tracking-wider text-chalk-faint">
              Segera hadir
            </p>
          </div>
        ))}
      </div>
    </Modal>
  )

  /*
   * LAYAR PILIH MODE PERMAINAN (gambar sasaran "Choose game mode").
   * Host sudah memilih kuis; sesi dan PIN baru dibuat ketika Mulai ditekan.
   */
  if (!sessionId) {
    return (
      <div className="relative flex min-h-dvh flex-col bg-canvas text-chalk">
        <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

        <header className="relative z-10 flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-canvas/85 px-gutter backdrop-blur-md">
          <IconButton
            icon={ArrowLeftIcon}
            label="Ganti kuis"
            size="sm"
            onClick={() => {
              window.location.hash = '/host'
            }}
          />
          <span className="hidden truncate text-sm font-bold text-chalk-soft sm:block">
            {quizTitle || 'Host sesi'}
          </span>

          <span className="ml-auto flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => setHostSettingsOpen(true)}>
              Pengaturan
            </Button>
          </span>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-gutter py-7">
          {/* ------------------------ Kartu mode utama ------------------------ */}
          <section className="grid gap-5 rounded-card border border-hairline bg-surface p-5 sm:p-7 lg:grid-cols-[220px_minmax(0,1fr)]">
            {/* Mini wajah layar lobi, sebagai pratinjau statis mode Klasik. */}
            <div className="mx-auto flex aspect-[3/4] w-full max-w-[220px] flex-col overflow-hidden rounded-panel border border-hairline bg-canvas p-3">
              <div className="rounded-panel bg-accent-violet/90 px-2 py-1.5 text-center">
                <span className="text-[9px] font-black uppercase tracking-widest text-white">
                  CodeLabz Quiz
                </span>
              </div>
              <div className="mt-2 flex flex-1 flex-col justify-center gap-1.5">
                {[0, 1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className={
                      'flex h-7 items-center rounded-md px-2 text-[9px] font-black text-white/90 ' +
                      ['bg-danger/85', 'bg-brand/85', 'bg-warning/80', 'bg-success/85'][slot]
                    }
                  >
                    {'△◇○□'[slot]}
                  </div>
                ))}
              </div>
              <div className="mt-2 text-center font-mono text-sm font-bold tracking-widest text-chalk-faint">
                ••• •••
              </div>
            </div>

            <div className="flex min-w-0 flex-col">
              <Badge tone="blue" size="sm" className="self-start">
                Mode utama
              </Badge>

              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-chalk sm:text-4xl">
                Klasik
              </h1>

              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone="neutral" size="sm">
                  Hingga 40 peserta
                </Badge>
                <Badge tone="neutral" size="sm">
                  Kompetisi
                </Badge>
                <Badge tone="neutral" size="sm">
                  Latihan
                </Badge>
              </div>

              <p className="mt-3 max-w-xl text-sm text-chalk-mute">
                Setiap peserta menjawab di perangkat sendiri dengan kecepatan masing-masing; poin
                naik untuk jawaban benar yang cepat. Kuis ditampilkan di layar besar, sesi dibuka
                dengan PIN dan kode QR.
              </p>

              <div className="mt-4 flex min-w-0 items-center gap-2 rounded-panel border border-hairline bg-canvas px-3 py-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand/15 font-display text-base font-black text-brand">
                  KQ
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-chalk">
                  {quizTitle}
                </span>
                <span className="hidden shrink-0 text-xs font-semibold text-chalk-faint sm:block">
                  {questions.length} soal
                </span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button
                  variant="brand"
                  size="lg"
                  leadingIcon={PlayIcon}
                  loading={membuatSesi}
                  onClick={mulaiSesi}
                >
                  {membuatSesi ? 'Menyiapkan sesi…' : 'Mulai'}
                </Button>
                <span className="text-xs font-semibold text-chalk-faint">
                  Lobi dengan PIN & QR dibuka setelah ini.
                </span>
              </div>
            </div>
          </section>

          {/* ----------------------- Pilih pengalaman ------------------------ */}
          <section className="rounded-card border border-hairline bg-surface p-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-chalk">Pilih pengalaman</h2>
                <p className="mt-0.5 text-xs text-chalk-mute">
                  Semua pengalaman gratis. Klasik tersedia sekarang; lainnya menyusul.
                </p>
              </div>
            </div>

            <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {PENGALAMAN.map((item, urut) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={item.siap}
                    onClick={() => {
                      if (item.siap) return
                      toast.info(
                        'Segera hadir',
                        `${item.label} belum tersedia—tetap gratis saat rilis.`
                      )
                    }}
                    className={
                      'group flex w-full items-center gap-2 rounded-panel border px-3 py-2.5 text-left transition ' +
                      (item.siap
                        ? 'border-brand/60 bg-brand/12 ring-1 ring-brand/30'
                        : 'border-hairline bg-canvas hover:border-chalk-faint/40')
                    }
                  >
                    <span
                      className={
                        'grid h-8 w-8 shrink-0 place-items-center rounded-md text-sm font-black text-white ' +
                        [
                          'bg-danger/85',
                          'bg-brand/85',
                          'bg-warning/80',
                          'bg-success/85',
                          'bg-accent-violet/90',
                          'bg-accent-plum/90',
                        ][urut % 6]
                      }
                    >
                      {'△◇○□✚⬢'[urut % 6]}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-chalk">
                        {item.label}
                      </span>
                      <span
                        className={
                          'block text-[10px] font-bold uppercase tracking-wider ' +
                          (item.siap ? 'text-brand' : 'text-chalk-faint')
                        }
                      >
                        {item.siap ? 'Siap dimainkan' : 'Segera hadir'}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </main>

        {modalPengaturan}
      </div>
    )
  }

  const topbar = (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-elevated px-4">
      <BrandLogo height={24} />

      <span className="hidden text-xs font-bold text-chalk-faint sm:block">{quizTitle}</span>

      <span className="ml-auto flex items-center gap-3">
        <Badge tone={connected ? 'success' : 'warning'} size="sm" dot>
          {connected ? 'Tersambung' : 'Menyambung'}
        </Badge>

        <span className="text-pin text-sm text-accent-cyan">{pin}</span>

        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-chalk-mute">
          <GroupsIcon className="h-4 w-4" />
          {players.length}
        </span>

        <IconButton
          icon={FullscreenIcon}
          label="Layar penuh — cocok untuk proyektor"
          size="sm"
          onClick={() => {
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
            else document.documentElement.requestFullscreen().catch(() => {})
          }}
        />

        <IconButton
          icon={CloseIcon}
          label="Keluar dari sesi"
          size="sm"
          onClick={async () => {
            try {
              await advanceSession(sessionId, 'ended', questionIndex)
            } catch {
              /* sesi tetap ditinggalkan walau gagal menutup */
            }
            window.location.hash = '/dashboard'
          }}
        />
      </span>
    </header>
  )

  const controls = (
    <nav className="flex h-14 shrink-0 items-center gap-2 border-t border-hairline bg-elevated px-4">
      <Badge tone="neutral" size="sm">
        {STAGES[stageIndex].label}
      </Badge>

      <span className="ml-auto flex items-center gap-2">
        {stage === 'question' ? (
          <>
            <Badge
              tone={
                semuaMenjawab
                  ? 'success'
                  : revealed || remaining <= 5
                    ? 'danger'
                    : 'cyan'
              }
              size="sm"
            >
              {semuaMenjawab
                ? 'Semua peserta sudah menjawab'
                : revealed
                  ? 'Waktu habis'
                  : `${answersIn} jawaban masuk`}
            </Badge>
            <Button
              size="sm"
              variant={semuaMenjawab ? 'primary' : 'secondary'}
              onClick={tampilkanHasil}
            >
              {semuaMenjawab ? 'Lewati — tampilkan hasil' : 'Lewati soal'}
            </Button>
          </>
        ) : null}

        {stage === 'result' ? (
          <Button
            size="sm"
            variant="primary"
            trailingIcon={ArrowRightIcon}
            onClick={tampilkanPeringkat}
          >
            Lanjut
          </Button>
        ) : null}

        {stage === 'leaderboard' ? (
          <Button
            size="sm"
            variant="primary"
            trailingIcon={ArrowRightIcon}
            onClick={soalBerikutnya}
          >
            {questionIndex + 1 >= questions.length ? 'Podium' : 'Soal berikutnya'}
          </Button>
        ) : null}

        {stage === 'podium' ? (
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              window.location.hash = '/dashboard'
            }}
          >
            Selesai
          </Button>
        ) : null}
      </span>
    </nav>
  )

  return (
    <StageLayout topbar={topbar} controls={controls}>
      <div className="absolute inset-0 cyber-grid opacity-50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

      <ReactionLayer reaksi={reaksi} />

      <div className="relative flex min-h-full flex-col px-gutter py-6 lg:px-gutter-lg">
        {/* ---------------------------------- Lobi ---------------------------------- */}
        {stage === 'lobby' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-8">
            {/* -------------------- Kertas "siap bergabung": PIN + QR -------------------- */}
            <div className="flex w-full max-w-3xl flex-col items-center gap-2">
              <h2 className="font-display text-3xl font-bold tracking-tight text-chalk sm:text-5xl">
                Siap bergabung
              </h2>
              <p className="text-sm font-semibold text-chalk-mute">
                Bagikan PIN atau kode QR di bawah kepada kelas Anda.
              </p>
            </div>

            <Card padding="none" className="w-full max-w-3xl overflow-hidden">
              <div className="flex flex-col items-center gap-6 px-6 py-8 sm:flex-row sm:items-center sm:px-10">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-chalk-mute">
                    Buka{' '}
                    <span className="text-chalk">{window.location.host}/#/join</span> lalu
                    masukkan PIN
                  </p>
                  <div className="relative mt-2 w-fit">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-3 rounded-full bg-accent-cyan/20 blur-2xl animate-pulse-glow"
                    />
                    <p className="text-pin relative text-5xl leading-none text-accent-cyan sm:text-7xl">
                      {pin?.slice(0, 3)} {pin?.slice(3)}
                    </p>
                  </div>
                  <p className="mt-3 text-xs text-chalk-faint">
                    Tidak perlu memasang aplikasi — cukup peramban.
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-center gap-2">
                  <div className="rounded-panel bg-white p-3 shadow-lift">
                    <QRCodeCanvas
                      value={`${window.location.origin}/#/join`}
                      size={132}
                      level="M"
                      bgColor="#ffffff"
                      fgColor="#0B0F19"
                      aria-label="Kode QR untuk bergabung"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-chalk-faint">
                    Pindai untuk bergabung
                  </span>
                </div>
              </div>
            </Card>

            {/* --------------------------- Status menunggu --------------------------- */}
            <div className="flex w-full max-w-3xl flex-col gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone={players.length > 0 ? 'success' : 'warning'} dot>
                  {players.length > 0
                    ? `${players.length} peserta siap`
                    : 'Menunggu peserta…'}
                </Badge>
                {kunciLobi ? <Badge tone="danger" size="sm">Lobi terkunci</Badge> : null}
                <span className="text-xs font-semibold text-chalk-faint">
                  {presenceCount} terhubung
                </span>

                <div className="ml-auto flex items-center gap-1.5">
                  <IconButton
                    icon={(props) => <SpeakerIcon {...props} dentang={musikAktif} />}
                    label={musikAktif ? 'Matikan musik lobi' : 'Nyalakan musik lobi'}
                    size="sm"
                    onClick={() => setMusikAktif((nilai) => !nilai)}
                  />

                  <IconButton
                    icon={ScreenIcon}
                    label="Tampilkan kartu besar untuk proyektor"
                    size="sm"
                    onClick={() => setPosterAktif(true)}
                  />

                  <IconButton
                    icon={SlidersIcon}
                    label="Pengaturan permainan"
                    size="sm"
                    onClick={() => setHostSettingsOpen(true)}
                  />
                </div>
              </div>

              {players.length === 0 ? (
                <p className="py-6 text-center text-sm text-chalk-faint">
                  Nama peserta akan muncul di sini begitu mereka bergabung dengan PIN di atas.
                </p>
              ) : (
                /*
                 * Kartu peserta lobi — dua petak sejajar ala Kahoot: petak
                 * avatar di kiri, NAMA BESAR di kanan. Nama itulah yang paling
                 * perlu terbaca host dari jarak jauh, bukan lambangnya.
                 */
                <div className="dark-scroll grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
                  {players.map((player) => (
                    <span
                      key={player.id}
                      className="animate-rise flex min-w-0 items-stretch overflow-hidden rounded-xl border border-hairline bg-surface"
                    >
                      <span className="grid w-12 shrink-0 place-items-center border-r border-hairline bg-canvas/70 py-1.5">
                        {player.characterId ? (
                          <CharacterAvatar
                            character={findCharacter(player.characterId)}
                            size="xs"
                            className="h-9 w-9"
                          />
                        ) : (
                          <span className="grid h-9 w-9 place-items-center rounded-full bg-accent-violet font-display text-xs font-black text-white">
                            {player.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </span>
                      <span className="grid min-w-0 flex-1 place-items-center bg-accent-violet/25 px-2.5 py-2">
                        <span className="w-full truncate font-display text-base font-black leading-tight text-chalk">
                          {player.name}
                        </span>
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="brand"
                size="lg"
                leadingIcon={PlayIcon}
                disabled={players.length === 0}
                onClick={mulaiPermainan}
              >
                Mulai permainan
              </Button>

              <IconButton
                icon={(props) => <LockIcon {...props} open={!kunciLobi} />}
                label={kunciLobi ? 'Buka kunci lobi' : 'Kunci lobi — tolak peserta baru'}
                size="lg"
                variant={kunciLobi ? 'danger' : 'ghost'}
                onClick={() => setKunciLobi((value) => !value)}
              />
            </div>
          </div>
        ) : null}

        {/* ------------------------------- Pertanyaan ------------------------------- */}
        {stage === 'question' && question ? (
          <div className="flex flex-1 flex-col gap-5">
            <div className="flex items-start gap-5">
              <div className="min-w-0 flex-1 rounded-card border border-hairline bg-surface px-6 py-5">
                <Badge tone="blue" size="sm" className="mb-3">
                  Soal {questionIndex + 1} dari {questions.length}
                </Badge>
                <p className="font-display text-2xl font-bold leading-snug text-chalk sm:text-4xl">
                  {question.text}
                </p>
                {question.media ? (
                  <img
                    src={question.media}
                    alt=""
                    className="mt-4 max-h-56 rounded-panel object-contain"
                  />
                ) : null}
              </div>

              <div className="flex shrink-0 flex-col items-center gap-3">
                <TimerRing
                  remaining={revealed ? 0 : remaining}
                  total={question.time}
                  size={116}
                  className="hidden shrink-0 sm:inline-flex"
                />

                <div className="rounded-panel border border-accent-cyan/35 bg-accent-cyan/10 px-5 py-2 text-center">
                  <p className="font-mono text-2xl font-bold leading-none text-accent-cyan">
                    {answersIn}
                  </p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-chalk-mute">
                    Jawaban masuk
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {question.answers.map((answer, index) => (
                <AnswerTile
                  key={index}
                  slot={index}
                  label={answer.text}
                  variant="display"
                  showCorrect={revealed}
                  correct={answer.correct}
                  state={revealed && !answer.correct ? 'dimmed' : 'idle'}
                  className="items-center"
                />
              ))}
            </div>
          </div>
        ) : null}

        {/* ---------------------------------- Hasil ---------------------------------- */}
        {stage === 'result' && question ? (
          <div className="flex flex-1 flex-col gap-5">
            <div className="rounded-card border border-hairline bg-surface px-6 py-4">
              <p className="font-display text-lg font-bold text-chalk sm:text-2xl">
                {question.text}
              </p>
              <p className="mt-1 text-xs font-semibold text-chalk-mute">
                {totalResponses} jawaban masuk
              </p>
            </div>

            {distribution.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-card border border-hairline bg-elevated p-5">
                <p className="text-sm text-chalk-faint">Belum ada jawaban yang tercatat.</p>
              </div>
            ) : (
              <div className="min-h-0 flex-1 rounded-card border border-hairline bg-elevated p-5">
                <AnswerChart items={distribution} />
              </div>
            )}
          </div>
        ) : null}

        {/* -------------------------------- Peringkat -------------------------------- */}
        {stage === 'leaderboard' ? (
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4">
            <div className="flex items-center gap-3">
              <TrophyIcon className="h-5 w-5 text-warning" />
              <h2 className="font-display text-xl font-bold text-chalk">Peringkat sementara</h2>
              <Badge tone="cyan" size="sm" dot className="ml-auto">
                Langsung
              </Badge>
            </div>

            <div className="dark-scroll min-h-0 flex-1 overflow-y-auto pr-1">
              {leaderboard.length === 0 ? (
                <p className="py-8 text-center text-sm text-chalk-faint">Belum ada skor.</p>
              ) : (
                <LeaderboardList players={leaderboard} prev={peringkatSebelumnya} />
              )}
            </div>
          </div>
        ) : null}

        {/* ---------------------------------- Podium ---------------------------------- */}
        {stage === 'podium' ? (
          <div className="relative flex flex-1 flex-col items-center justify-center gap-6">
            <div className="relative flex flex-col items-center gap-2">
              <Badge tone="warning" icon={TrophyIcon}>
                Sesi selesai
              </Badge>
              <h2 className="font-display text-3xl font-bold tracking-tight text-chalk sm:text-4xl">
                Juara CodeLabz Quiz
              </h2>
            </div>

            {podiumCeremony ? (
              <Suspense
                fallback={
                  <PodiumCadangan2D players={podiumTopThree} className="w-full max-w-3xl" />
                }
              >
                <PodiumCeremony3D
                  className="h-[360px] w-full max-w-3xl sm:h-[460px]"
                  topThree={podiumTopThree}
                  crowd={podiumKerumunan}
                  fallback={<PodiumStage players={podiumTopThree} />}
                />
              </Suspense>
            ) : (
              <PodiumStage players={podiumTopThree} />
            )}

            <ConfettiBurst className="z-20" />
          </div>
        ) : null}
      </div>

        {/* ----------------- Mode poster: kartu QR & PIN raksasa ----------------- */}
        {stage === 'lobby' && posterAktif ? (
          <div
            role="dialog"
            aria-label="Kartu besar untuk proyektor"
            className="fixed inset-0 z-modal overflow-y-auto bg-canvas"
          >
            <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />

            <div className="relative mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center gap-5 px-gutter py-8 text-center">
              <IconButton
                icon={CloseIcon}
                label="Tutup kartu besar"
                variant="solid"
                size="sm"
                className="absolute left-3 top-3"
                onClick={() => setPosterAktif(false)}
              />

              <h2 className="font-display text-3xl font-bold tracking-tight text-chalk sm:text-5xl">
                Scan untuk bergabung
              </h2>

              <div className="w-[min(78vw,380px)] rounded-panel bg-white p-4 shadow-lift sm:p-6">
                <QRCodeCanvas
                  value={`${window.location.origin}/#/join`}
                  size={512}
                  /* style menimpa lebar bawaan (inline) — kanvas menyusut ke kartu */
                  style={{ width: '100%', height: 'auto' }}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#0B0F19"
                  aria-label="Kode QR besar untuk bergabung"
                />
              </div>

              <p className="text-sm font-bold text-chalk-soft sm:text-lg">
                Buka{' '}
                <span className="font-mono text-chalk">{window.location.host}/#/join</span>
              </p>

              <p className="text-pin font-mono font-black leading-none text-accent-cyan text-[clamp(2.75rem,13vw,6.5rem)]">
                {pin?.slice(0, 3)} {pin?.slice(3)}
              </p>

              <Badge tone={players.length > 0 ? 'success' : 'warning'} dot>
                {players.length > 0
                  ? `${players.length} peserta sudah masuk`
                  : 'Menunggu peserta…'}
              </Badge>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  variant="brand"
                  size="lg"
                  leadingIcon={PlayIcon}
                  disabled={players.length === 0}
                  onClick={mulaiPermainan}
                >
                  Mulai permainan
                </Button>
              </div>
            </div>
          </div>
        ) : null}

      {/* ------------------- Jeda bersiap sebelum server memulai soal ------------------- */}
      {menyiapkan ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Bersiap untuk soal ${menyiapkan.index + 1}`}
          className="fixed inset-0 z-modal flex flex-col items-center justify-center gap-6 overflow-y-auto bg-canvas/95 px-gutter py-8 text-center backdrop-blur-md"
        >
          <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-cyan" />

          <div className="relative flex flex-col items-center gap-5">
            <Badge tone="cyan" size="sm">
              Soal {menyiapkan.index + 1} dari {questions.length}
            </Badge>

            <p className="text-sm font-semibold text-chalk-mute">
              Bersiap — soal dimulai bersamaan di semua perangkat.
            </p>

            <p className="font-mono text-7xl font-bold leading-none text-accent-cyan sm:text-8xl">
              {menyiapkan.left > 0 ? menyiapkan.left : '…'}
            </p>

            <div className="h-1.5 w-64 overflow-hidden rounded-pill bg-surface-soft">
              <div
                className="h-full rounded-pill bg-brand-sweep transition-[width] duration-1000 ease-linear"
                style={{
                  width: `${((READY_SECONDS - menyiapkan.left) / READY_SECONDS) * 100}%`,
                }}
              />
            </div>

            {questions[menyiapkan.index] ? (
              <p className="max-w-xl font-display text-lg font-bold leading-snug text-chalk sm:text-2xl">
                {questions[menyiapkan.index].text}
              </p>
            ) : null}

            <Button
              variant="ghost"
              size="sm"
              disabled={menyiapkan.left <= 0}
              onClick={batalSiapkan}
            >
              Batalkan
            </Button>
          </div>
        </div>
      ) : null}

      {/* ------------------------ Modal pengaturan permainan ------------------------ */}
      {modalPengaturan}
    </StageLayout>
  )
}
