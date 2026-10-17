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
import LeaderboardList from '../../components/game/LeaderboardList.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import { findCharacter } from '../../data/mock/charactersMock.js'
import TimerRing from '../../components/game/TimerRing.jsx'
import BrandLogo from '../../components/brand/BrandLogo.jsx'
import QuizPicker from '../../components/library/QuizPicker.jsx'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  GroupsIcon,
  PlayIcon,
  SlidersIcon,
  TrophyIcon,
} from '../../components/common/Icons.jsx'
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
} from '../../data/api/game.js'
import toast from '../../components/ui/toast.js'

/**
 * Host View — layar utama yang ditampilkan di depan kelas.
 *
 * SELURUHNYA DATA SUNGGUHAN. Tidak ada lagi simulasi:
 *   - PIN dibuat server dan dijamin unik
 *   - Peserta yang muncul adalah orang yang benar-benar bergabung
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

/** Jeda sebelum pilihan jawaban muncul di layar host. */
const READY_SECONDS = 5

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
  const [optionsVisible, setOptionsVisible] = useState(false)
  const [readyLeft, setReadyLeft] = useState(READY_SECONDS)
  const [remaining, setRemaining] = useState(0)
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
  /* Kuis terpilih yang belum punya pertanyaan, jadi belum bisa dijalankan. */
  const [tanpaSoal, setTanpaSoal] = useState(null)

  /* -------------------------- Pengaturan permainan -------------------------- */
  /*
   * Hanya pengaturan yang BENAR-BENAR berpengaruh pada alur permainan yang
   * ditawarkan di sini. Yang membutuhkan dukungan dari layar peserta (mis.
   * mengacak urutan pilihan jawaban agar sama dengan layar peserta) sengaja
   * tidak ditampilkan, supaya tidak ada tombol yang tidak melakukan apa pun.
   */
  const [hostSettingsOpen, setHostSettingsOpen] = useState(false)
  const [acakSoal, setAcakSoal] = useState(false)
  const [waktuTanpaBatas, setWaktuTanpaBatas] = useState(false)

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

    if (dimintaId && !diminta) {
      toast.info(
        'Kuis tidak ditemukan',
        'Kuis pada tautan itu mungkin sudah dihapus. Silakan pilih kuis lain.'
      )
    }

    if (!diminta) {
      setPerluPilih(true)
      setTanpaSoal(null)
      return { tahap: 'pilih' }
    }

    const lengkap = await getQuizWithQuestions(diminta.id)

    if (lengkap.questions.length === 0) {
      setPerluPilih(true)
      setTanpaSoal(diminta)
      return { tahap: 'pilih' }
    }

    const sesi = await createGameSession(diminta.id)

    setQuestions(lengkap.questions)
    setQuizTitle(lengkap.title)
    setSessionId(sesi.sessionId)
    setPin(sesi.pin)
    setPerluPilih(false)
    setTanpaSoal(null)

    return { tahap: 'sesi' }
  }, [dimintaId])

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
    },
    onAnswer: () => {
      segarkanJawaban()
    },
  })

  /* ------------- Jeda 5 detik sebelum pilihan jawaban ditampilkan ------------- */
  useEffect(() => {
    setOptionsVisible(false)
    if (stage !== 'question') return undefined

    setReadyLeft(READY_SECONDS)
    const timer = setInterval(() => {
      setReadyLeft((value) => {
        if (value <= 1) {
          clearInterval(timer)
          setOptionsVisible(true)
          return 0
        }
        return value - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [stage, questionIndex])

  /* --------------------------- Hitung mundur soal --------------------------- */
  useEffect(() => {
    if (stage !== 'question' || !optionsVisible || !question) return undefined

    setRemaining(question.time)
    setRevealed(false)
    kunciHasil.current = false

    /*
     * answersIn TIDAK dinolkan di sini. Nilainya dimiliki oleh
     * segarkanJawaban() (angka mutlak dari server); menolaknya ke 0 akan
     * menghapus jawaban yang sudah masuk sejak soal dimulai.
     */
    /*
     * Waktu tidak terbatas: angka tetap terlihat tetapi tidak pernah menyusut,
     * dan pengungkapan jawaban menunggu host menekan "Lewati soal".
     */
    if (waktuTanpaBatas) return undefined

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
  }, [stage, question, optionsVisible, waktuTanpaBatas])

  /* ------------------------------ Pindah tahap ------------------------------ */

  const pindahTahap = useCallback(
    async (status, index = null) => {
      const target = STAGES.findIndex((item) => item.id === status)
      if (target < 0) return

      try {
        await advanceSession(sessionId, status, index)
      } catch (issue) {
        toast.error('Gagal memindahkan tahap', issue.message)
        return
      }

      setStageIndex(target)
    },
    [sessionId]
  )

  const mulaiPermainan = async () => {
    /*
     * Urutan soal hanya benar-benar ditukar bila host memintanya. Urutan yang
     * sudah ditukar berlaku untuk semua peserta karena pindah soal dikendalikan
     * sesi di server, bukan peramban.
     */
    if (acakSoal) {
      setQuestions((current) => [...current].sort(() => Math.random() - 0.5))
    }
    /* Sesi baru: perbandingan peringkat dimulai dari kosong (soal pertama). */
    setPeringkatSebelumnya([])
    await pindahTahap('question', 0)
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

    setQuestionIndex(next)
    setRevealed(false)
    setDistribution([])
    await pindahTahap('question', next)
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
  if (perluPilih || !sessionId) {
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
                  <p className="text-pin mt-2 text-5xl leading-none text-accent-cyan sm:text-7xl">
                    {pin?.slice(0, 3)} {pin?.slice(3)}
                  </p>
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
                <span className="text-xs font-semibold text-chalk-faint">
                  {presenceCount} terhubung
                </span>

                <IconButton
                  icon={SlidersIcon}
                  label="Pengaturan permainan"
                  size="sm"
                  className="ml-auto"
                  onClick={() => setHostSettingsOpen(true)}
                />
              </div>

              {players.length === 0 ? (
                <p className="py-6 text-center text-sm text-chalk-faint">
                  Nama peserta akan muncul di sini begitu mereka bergabung dengan PIN di atas.
                </p>
              ) : (
                <div className="dark-scroll grid max-h-56 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
                  {players.map((player) => (
                    <span
                      key={player.id}
                      className="truncate rounded-panel border border-hairline bg-surface px-3 py-2 text-sm font-bold text-chalk"
                    >
                      {player.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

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

            {optionsVisible ? (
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
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-6 rounded-card border border-hairline bg-surface px-6 py-12">
                <p className="font-mono text-6xl font-bold leading-none text-accent-cyan sm:text-7xl">
                  {readyLeft}
                </p>
                <div className="h-1.5 w-full max-w-md overflow-hidden rounded-pill bg-surface-soft">
                  <div
                    className="h-full rounded-pill bg-brand-sweep transition-[width] duration-1000 ease-linear"
                    style={{ width: (readyLeft / READY_SECONDS) * 100 + '%' }}
                  />
                </div>
                <p className="text-sm font-semibold text-chalk-mute">
                  Pilihan jawaban muncul sebentar lagi
                </p>
              </div>
            )}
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
          <div className="flex flex-1 flex-col items-center justify-center gap-6">
            <div className="flex flex-col items-center gap-2">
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
                  <PodiumStage players={podiumTopThree} className="w-full max-w-3xl" />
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
          </div>
        ) : null}
      </div>

      {/* ------------------------ Modal pengaturan permainan ------------------------ */}
      <Modal
        open={hostSettingsOpen}
        onClose={() => setHostSettingsOpen(false)}
        title="Pengaturan permainan"
        description="Berlaku untuk sesi ini, dimulai saat permainan dilanjutkan."
        size="sm"
        footer={
          <Button variant="brand" onClick={() => setHostSettingsOpen(false)}>
            Selesai
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Switch
            id="host-acak-soal"
            checked={acakSoal}
            onChange={setAcakSoal}
            label="Acak urutan soal"
            description="Soal disusun ulang secara acak saat permainan dimulai. Urutan baru berlaku untuk seluruh peserta."
          />
          <Switch
            id="host-waktu"
            checked={waktuTanpaBatas}
            onChange={setWaktuTanpaBatas}
            label="Waktu tidak terbatas"
            description="Hitung mundur dimatikan. Jawaban benar diungkap saat Anda menekan “Lewati soal”."
          />
        </div>
      </Modal>
    </StageLayout>
  )
}
