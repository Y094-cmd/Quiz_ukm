import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import Input from '../../components/ui/Input.jsx'
import BrandLoader from '../../components/common/BrandLoader.jsx'
import AnswerTile from '../../components/game/AnswerTile.jsx'
import AnswerChart from '../../components/game/AnswerChart.jsx'
import ConfettiBurst from '../../components/game/ConfettiBurst.jsx'
import ReactionBar from '../../components/game/ReactionBar.jsx'
import ReactionLayer from '../../components/game/ReactionLayer.jsx'
import TimerRing from '../../components/game/TimerRing.jsx'
import { EyeOffIcon, SpeakerIcon, TrophyIcon } from '../../components/common/Icons.jsx'
import { findCharacter } from '../../data/karakterPeserta.js'
import CharacterAvatar from '../../components/game/CharacterAvatar.jsx'
import AnimatedScore from '../../components/game/AnimatedScore.jsx'
import PodiumStage from '../../components/game/PodiumStage.jsx'
import useGameChannel from '../../lib/useGameChannel.js'
import useFlipReorder from '../../lib/useFlipReorder.js'
import { mainkanEfek } from '../../lib/efekSuara.js'
import { bacaEfekSuara, simpanEfekSuara } from '../../lib/preferensiSuara.js'
import useReaksi from '../../lib/useReaksi.js'
import { bacaSesiPeserta, hapusSesiPeserta } from '../../lib/pesertaSesi.js'
import {
  submitAnswer,
  getCurrentQuestion,
  getMyPlayer,
  getMyAnswers,
  getSessionLeaderboard,
  getAnswerDistribution,
  getSession,
} from '../../data/api/game.js'
import toast from '../../components/ui/toast.js'
import PodiumCadangan2D from '../../components/game/PodiumCadangan2D.jsx'
import panaskanPodium3D from '../../lib/panaskanPodium3D.js'

/*
 * Podium 3D jatuh-malas: seluruh pustaka 3D (three.js) hanya diunduh saat
 * peserta mencapai layar akhir. Cadangan bila WebGL tak tersedia: podium 2D.
 */
const PodiumCeremony3D = lazy(() => import('../../components/game/PodiumCeremony3D.jsx'))

/**
 * Halaman menjawab soal untuk peserta — PUBLIK, tanpa sidebar.
 *
 * Halaman ini TIDAK lagi menangani PIN, nama, atau ruang tunggu. Ketiganya
 * sudah dipindahkan ke halaman sendiri (#/join dan #/waiting) supaya peserta
 * tidak perlu berpindah-pindah tampilan dalam satu halaman.
 *
 * SELURUHNYA DATA SUNGGUHAN:
 *   - Soal diambil lewat get_current_question() — TANPA jawaban benar
 *   - Jawaban dikirim lewat submit_answer(); SKOR DITENTUKAN SERVER
 *   - Perpindahan tahap diikuti lewat langganan Realtime, bukan pewaktu lokal
 */

const STAGE = {
  menunggu: 'menunggu',
  question: 'question',
  feedback: 'feedback',  /* Layar sebaran: host menampilkan hasil satu soal (jumlah pemilih tiap
   * jawaban + mana yang benar). Peserta hanya MELIHAT — host yang lanjut. */
  sebaran: 'sebaran',
  /* Layar peringkat sementara di perangkat peserta (tujuan: main tanpa
   * proyektor). Tidak ada tombol apa pun — perpindahan tetap milik host. */
  peringkat: 'peringkat',
  finished: 'finished',
}

/* Batas tunggu jawaban. Tanpa ini, permintaan yang menggantung membuat
 * tombol terkunci selamanya sampai peramban dimuat ulang. */
const BATAS_KIRIM_MS = 10000

function denganBatas(janji, ms, pesan) {
  let timer
  const batas = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(pesan)), ms)
  })
  return Promise.race([janji, batas]).finally(() => clearTimeout(timer))
}

/* Server menolak jawaban kedua lewat unique(player_id, question_id). */
function galatDuplikat(issue) {
  return issue?.code === '23505' || /duplicate key|sudah menjawab/i.test(issue?.message || '')
}

export default function PlayerView({ navigate }) {
  const [sesi] = useState(() => bacaSesiPeserta())

  /*
   * Pemanasan panggung 3D: mulai unduh chunk three.js SEJAK peserta masuk
   * sesi, bukan saat layar podium muncul — diperangkat lambat, unduhan di
   * akhir membuat podium 2D "menginap" lama tanpa penjelasan.
   */
  useEffect(() => {
    if (!sesi) return undefined
    panaskanPodium3D()
    return undefined
  }, [sesi])

  /*
   * Pengaturan host dari sesi (kolom prefs) yang dibaca saat bergabung:
   *   tampilkanSoal === false -> pertanyaan HANYA tampil di layar host.
   *   Perangkat peserta memperlihatkan petak warna polos — peserta membaca
   *   soal di proyektor lalu menekan petak yang cocok (ala Kahoot).
   */
  const tampilDiPerangkat = sesi?.pengaturan?.tampilkanSoal !== false

  const [stage, setStage] = useState(STAGE.menunggu)
  /*
   * null = status BELUM DIBACA. Bukan 'lobby'.
   *
   * Bila dimulai dari 'lobby', efek di bawah langsung memantulkan peserta
   * kembali ke ruang tunggu sebelum polling pertama sempat membaca status
   * sungguhan — itulah yang menyebabkan peserta terpantul bolak-balik.
   */
  const [sessionStatus, setSessionStatus] = useState(null)

  const [question, setQuestion] = useState(null)
  const [selected, setSelected] = useState(null)
  /*
   * CERMIN SINKRON dari `selected` untuk pembanding WAKTU.
   *
   * Interval hitung mundur lahir dari efek yang tidak bergantung pada
   * `selected` (sengaja, supaya interval tidak berulang tiap klik), sehingga
   * ia memegang nilai `selected` BASI — selalu null dari render awal. Akibatnya
   * tick waktu-habis selalu mengira peserta belum menjawab dan MENIMPA hasil
   * dengan "Waktu habis" walau jawaban benar sudah tercatat server. Ref di
   * sini diperbarui segera oleh jawab()/jawabIsian() dan dibaca oleh tick,
   * tanpa menunggu siklus render.
   */
  const selectedRef = useRef(null)
  const [textAnswer, setTextAnswer] = useState('')
  const [lastResult, setLastResult] = useState(null)
  const [score, setScore] = useState(0)
  const [answers, setAnswers] = useState([])
  const [sebaran, setSebaran] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [remaining, setRemaining] = useState(0)
  const [online, setOnline] = useState(true)
  const [mengirim, setMengirim] = useState(false)
  /* Penjaga agar layar "waktu habis" hanya diputuskan sekali per soal. */
  const waktuHabisRef = useRef(false)
  /* Benar bila kiriman jawaban gagal — server mungkin sudah menerimanya. */
  const raguRef = useRef(false)

  const [suaraAktif, setSuaraAktif] = useState(() => bacaEfekSuara())
  const suaraAktifRef = useRef(suaraAktif)
  suaraAktifRef.current = suaraAktif

  const { daftar: reaksi, tambah: tambahReaksi } = useReaksi()

  const character = findCharacter(sesi?.characterId)
  /* Posisi peserta sendiri pada papan peringkat sementara (0 = belum ada). */
  const posisiKu = leaderboard.findIndex((row) => row.id === sesi?.playerId) + 1
  const dalamDelapan = leaderboard.slice(0, 8).some((row) => row.id === sesi?.playerId)

  /*
   * Animasi peringkat peserta: daftar lama sudah tampil saat data baru tiba,
   * jadi barisnya tinggal diluncurkan ke posisi barunya.
   */
  const kunciPapan = leaderboard
    .slice(0, 8)
    .map((row) => `${row.id}:${row.score}`)
    .join('|')
  const papanRef = useFlipReorder(kunciPapan, stage === STAGE.peringkat)

  /* Tiga besar untuk panggung podium pada layar akhir (juara → tempat ketiga),
   * sisanya jadi barisan kerumunan di belakang. Warna dari karakter tiap
   * peserta supaya tampilan 3D dan 2D cocok dengan lobi. */
  const topTiga = useMemo(
    () =>
      leaderboard
        .slice(0, 3)
        .map((row) => ({
          name: row.name,
          score: row.score,
          color: findCharacter(row.characterId).color,
        })),
    [leaderboard]
  )
  const kerumunan = useMemo(
    () =>
      leaderboard.slice(3).map((row) => ({
        id: row.id,
        name: row.name,
        color: findCharacter(row.characterId).color,
      })),
    [leaderboard]
  )

  const pindah = useCallback(
    (tujuan) => {
      if (typeof navigate === 'function') navigate(tujuan)
      else window.location.hash = `/${tujuan}`
    },
    [navigate]
  )

  /* Tanpa sesi peserta, kembali ke halaman masuk peserta. */
  useEffect(() => {
    if (!sesi) pindah('join')
  }, [sesi, pindah])

  useEffect(() => {
    setOnline(navigator.onLine)
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])

  useEffect(() => {
    simpanEfekSuara(suaraAktif)
  }, [suaraAktif])

  useEffect(() => {
    if (stage === STAGE.finished && suaraAktifRef.current) mainkanEfek('podium')
  }, [stage])

  /* --------------------------- Langganan Realtime --------------------------- */
  const { send } = useGameChannel(sesi?.sessionId || null, {
    presenceKey: sesi?.playerId || undefined,
    onSessionChange: (row) => setSessionStatus(row.status),
    onReaction: tambahReaksi,
  })

  /*
   * Status sesi juga diperiksa BERULANG.
   *
   * Sebelumnya status hanya datang dari Realtime. Pengujian nyata menunjukkan
   * langganan Realtime tidak selalu bertahan di peramban peserta: ketika event
   * tidak pernah datang, status tersangkut di 'lobby' dan halaman ini
   * MEMANTAULKAN peserta kembali ke ruang tunggu — sementara ruang tunggu
   * memantulkan balik ke sini begitu polling di sana melihat status 'question'.
   * Hasilnya Peserta terjebak di antara dua halaman selamanya.
   *
   * Penghitungan berulang dua detik sekali memutus lingkaran itu: status yang
   * benar akhirnya terbaca walau Realtime gagal.
   */
  useEffect(() => {
    if (!sesi) return undefined

    let aktif = true

    const periksa = () => {
      getSession(sesi.sessionId)
        .then((row) => {
          if (aktif && row?.status) setSessionStatus(row.status)
        })
        .catch(() => {
          /* kegagalan sesaat diabaikan; dicoba lagi nanti */
        })
    }

    periksa()
    const timer = window.setInterval(periksa, 2000)

    return () => {
      aktif = false
      window.clearInterval(timer)
    }
  }, [sesi])

  /* ------------------ Bereaksi saat host memindahkan tahap ------------------ */
  useEffect(() => {
    if (!sesi) return undefined

    /* Status belum pernah dibaca — tunggu pembacaan pertama. */
    if (sessionStatus === null) return undefined

    if (sessionStatus === 'question') {
      setSelected(null)
      selectedRef.current = null
      setTextAnswer('')
      setLastResult(null)
      setMengirim(false)
      setAnswers([])
      waktuHabisRef.current = false
      raguRef.current = false

      getCurrentQuestion(sesi.sessionId)
        .then((soal) => {
          if (!soal) return
          setQuestion(soal)
          setRemaining(soal.time)
          setStage(STAGE.question)
        })
        .catch((issue) => toast.error('Gagal memuat soal', issue.message))

      return undefined
    }

    if (sessionStatus === 'result') {
      /*
       * TAHAP "HASIL" HOST — peserta melihat yang sama: berapa banyak yang
       * memilih tiap jawaban + mana yang benar. Data sebaran dibaca lewat RPC
       * get_answer_distribution yang kebijakannya melayani semua peserta sesi.
       */
      if (sesi) {
        /*
         * Bila peserta MEMUAT ULANG halaman tepat saat tahap hasil, `question`
         * masih kosong dan layar utama kosong melompong. Maka: muat soal
         * berjalan lewat RPC get_current_question (tanpa kunci jawaban),
         * lalu isi sebaran + hasil jawaban terakhir untuk soal itu.
         */
        const segarMuat = !question
        const isiKonteks = async () => {
          let soal = question
          if (!soal) {
            try {
              soal = await getCurrentQuestion(sesi.sessionId)
              if (soal) setQuestion(soal)
            } catch {
              /* gagal sesaat: sebaran tetap coba diambil pada giliran berikutnya */
              return
            }
          }
          if (!soal) return

          getAnswerDistribution(sesi.sessionId, soal.id).then(setSebaran).catch(() => {})

          /*
           * Skor ikut disegarkan. Tanpa ini, peserta yang memuat ulang halaman
           * tepat pada tahap hasil menjumpai HUD 0 selama sesi berlangsung,
           * meski kartu "Jawabanmu benar" tetap memperlihatkan poin lama.
           */
          getMyPlayer(sesi.sessionId)
            .then((saya) => {
              if (saya) setScore(saya.score)
            })
            .catch(() => {})

          if (segarMuat) {
            try {
              const daftar = await getMyAnswers(sesi.sessionId)
              setAnswers(daftar)
              const jawabanSoalIni = daftar.find((item) => item.questionId === soal.id)
              if (jawabanSoalIni) {
                setLastResult({ correct: jawabanSoalIni.correct, points: jawabanSoalIni.points })
              }
            } catch {
              /* abaikan — kartu hasil pribadi boleh kosong */
            }
          } else {
            getMyAnswers(sesi.sessionId).then(setAnswers).catch(() => {})
          }
        }
        isiKonteks()
      }
      setStage(STAGE.sebaran)
      return undefined
    }

    if (sessionStatus === 'leaderboard') {
      /*
       * TAHAP "PERINGKAT SEMENTARA" HOST — pemapan untuk perangkat peserta,
       * terutama bila bermain tanpa proyektor. Peserta melihat posisinya
       * sendiri; tidak ada tombol lanjut apa pun di sini.
       *
       * Papan ronde sebelumnya tampil LEBIH DULU (stage dibuka sebelum data
       * baru diambil), sehingga saat skor baru tiba barisnya bisa meluncur
       * ke posisi baru — bukan berkedip langsung ke urutan akhir.
       */
      setStage(STAGE.peringkat)
      getMyPlayer(sesi.sessionId)
        .then((me) => {
          if (me) setScore(me.score)
        })
        .catch(() => {})
      return undefined
    }

    if (sessionStatus === 'podium' || sessionStatus === 'ended') {
      getSessionLeaderboard(sesi.sessionId).then(setLeaderboard).catch(() => {})
      getMyPlayer(sesi.sessionId)
        .then((me) => {
          if (me) setScore(me.score)
        })
        .catch(() => {})
      setStage(STAGE.finished)
      return undefined
    }

    if (sessionStatus === 'lobby') {
      // Host mengembalikan sesi ke lobi — peserta menunggu lagi.
      pindah('waiting')
    }

    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionStatus, sesi])

  /*
   * Selama papan peringkat terbuka, skor dibaca ulang berkala. Bila server
   * masih menerima jawaban telat, baris yang berubah meluncur ke posisi baru
   * lewat animasi FLIP — sama seperti yang dilihat host.
   */
  useEffect(() => {
    if (stage !== STAGE.peringkat || !sesi) return undefined

    let aktif = true
    const ambil = () => {
      getSessionLeaderboard(sesi.sessionId)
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
  }, [stage, sesi])

  /*
   * Pemulihan jawaban: bila kiriman gagal karena respons hilang (padahal
   * server mungkin sudah mencatatnya), baca kembali jawaban milik peserta.
   * Ini aman karena server hanya menerima satu jawaban per soal.
   */
  const pulihkanJawaban = useCallback(
    async (soal) => {
      if (!sesi || !soal) return false
      try {
        const daftar = await denganBatas(
          getMyAnswers(sesi.sessionId),
          5000,
          'Server tidak merespons saat memeriksa jawaban.'
        )
        setAnswers(daftar)
        const punyaku = daftar.find((item) => item.questionId === soal.id)
        if (!punyaku) return false

        setLastResult({ correct: punyaku.correct, points: punyaku.points, timeout: false })
        getMyPlayer(sesi.sessionId)
          .then((saya) => {
            if (saya) setScore(saya.score)
          })
          .catch(() => {})
        return true
      } catch {
        return false
      }
    },
    [sesi]
  )

  const tandaiWaktuHabis = useCallback(async () => {
    if (raguRef.current) {
      const pulih = await pulihkanJawaban(question)
      if (pulih) {
        setStage(STAGE.feedback)
        return
      }
    }
    setLastResult({ correct: false, points: 0, timeout: true })
    setStage(STAGE.feedback)
    if (suaraAktifRef.current) mainkanEfek('salah')
  }, [question, pulihkanJawaban])

  /* ------------------------- Hitung mundur dari server ------------------------- */
  useEffect(() => {
    if (stage !== STAGE.question || !question) return undefined

    /*
     * Waktu dihitung dari question_started_at yang DICATAT SERVER, bukan dari
     * saat soal diterima peramban. Peserta yang menyambung terlambat tidak
     * mendapat waktu lebih banyak.
     */
    const mulai = question.startedAt ? new Date(question.startedAt).getTime() : Date.now()

    const tick = () => {
      const lewat = Math.floor((Date.now() - mulai) / 1000)
      const sisa = Math.max(0, question.time - lewat)
      setRemaining(sisa)

      if (sisa <= 0 && selectedRef.current === null && !waktuHabisRef.current) {
        waktuHabisRef.current = true
        tandaiWaktuHabis()
      }
    }

    tick()
    const timer = setInterval(tick, 500)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, question])

  /* --------------------------------- Aksi --------------------------------- */

  const jawab = useCallback(
    async (index) => {
      if (stage !== STAGE.question || selected !== null || mengirim || !question || !sesi) return

      const soal = question
      const opsi = soal.options[index]
      setSelected(index)
      selectedRef.current = index // cermin sinkron untuk tick waktu-habis
      setMengirim(true)

      try {
        // Skor ditentukan server; hasil di bawah ini berasal dari database.
        const hasil = await denganBatas(
          submitAnswer({
            sessionId: sesi.sessionId,
            questionId: soal.id,
            optionId: opsi?.id || null,
          }),
          BATAS_KIRIM_MS,
          'Server tidak merespons. Periksa koneksi lalu coba lagi.'
        )

        setLastResult({ correct: hasil.correct, points: hasil.points, timeout: false })
        setAnswers((current) => [
          ...current.filter((item) => item.questionId !== soal.id),
          { questionId: soal.id, correct: hasil.correct, points: hasil.points },
        ])
        if (hasil.correct) setScore((value) => value + hasil.points)
        if (suaraAktifRef.current) mainkanEfek(hasil.correct ? 'benar' : 'salah')
      } catch (issue) {
        raguRef.current = true

        if (galatDuplikat(issue) && (await pulihkanJawaban(soal))) {
          toast.info('Jawaban sudah tercatat', 'Jawaban Anda sebelumnya berhasil diterima server.')
          return
        }

        /* Gagal kirim BUKAN waktu habis: buka kunci supaya peserta bisa
         * mencoba lagi, dan biarkan hitung mundur yang menentukan takdir. */
        setSelected(null)
        selectedRef.current = null
        toast.error(
          'Jawaban gagal terkirim',
          issue.message || 'Periksa koneksi lalu tekan jawaban sekali lagi.'
        )
      } finally {
        setMengirim(false)
      }
    },
    [stage, selected, mengirim, question, sesi, pulihkanJawaban]
  )

  /** Mengirim jawaban isian singkat. */
  const jawabIsian = useCallback(async () => {
    if (stage !== STAGE.question || selected !== null || mengirim || !question || !sesi) return
    if (!textAnswer.trim()) return

    const soal = question
    setSelected('terkirim')
    selectedRef.current = 'terkirim' // cermin sinkron untuk tick waktu-habis
    setMengirim(true)

    try {
      const hasil = await denganBatas(
        submitAnswer({
          sessionId: sesi.sessionId,
          questionId: soal.id,
          textAnswer: textAnswer.trim(),
        }),
        BATAS_KIRIM_MS,
        'Server tidak merespons. Periksa koneksi lalu coba lagi.'
      )

      setLastResult({ correct: hasil.correct, points: hasil.points, timeout: false })
      setAnswers((current) => [
        ...current.filter((item) => item.questionId !== soal.id),
        { questionId: soal.id, correct: hasil.correct, points: hasil.points },
      ])
      if (hasil.correct) setScore((value) => value + hasil.points)
      if (suaraAktifRef.current) mainkanEfek(hasil.correct ? 'benar' : 'salah')
    } catch (issue) {
      raguRef.current = true

      if (galatDuplikat(issue) && (await pulihkanJawaban(soal))) {
        toast.info('Jawaban sudah tercatat', 'Jawaban Anda sebelumnya berhasil diterima server.')
        return
      }

      setSelected(null)
      selectedRef.current = null
      toast.error(
        'Jawaban gagal terkirim',
        issue.message || 'Periksa koneksi lalu kirim jawaban sekali lagi.'
      )
    } finally {
      setMengirim(false)
    }
  }, [stage, selected, mengirim, question, sesi, textAnswer, pulihkanJawaban])

  const mainLagi = () => {
    hapusSesiPeserta()
    pindah('join')
  }

  const kirimReaksi = useCallback(
    (emoji) => {
      if (!sesi) return
      const id = `${sesi.playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      tambahReaksi({ emoji, id })
      send('reaction', { emoji, id })
    },
    [sesi, tambahReaksi, send]
  )

  const benar = answers.filter((item) => item.correct).length

  if (!sesi) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <BrandLoader label="Mengalihkan ke halaman masuk" />
      </div>
    )
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-canvas text-chalk">
      <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-glow-violet" />
      <ReactionLayer reaksi={reaksi} />
      {stage === STAGE.finished ? <ConfettiBurst className="z-20" /> : null}

      <header className="relative z-10 flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-canvas/85 px-gutter backdrop-blur-md">
        <span className="text-pin text-xs text-accent-cyan">{sesi.pin}</span>
        <span className="hidden truncate text-xs font-bold text-chalk-faint sm:block">
          {sesi.quizTitle}
        </span>

        <span className="ml-auto flex items-center gap-2">
          <IconButton
            icon={(props) => <SpeakerIcon {...props} dentang={suaraAktif} />}
            label={suaraAktif ? 'Matikan efek suara' : 'Nyalakan efek suara'}
            size="sm"
            onClick={() => setSuaraAktif((nilai) => !nilai)}
          />
          <Badge tone={online ? 'success' : 'danger'} size="sm" dot>
            {online ? 'Terhubung' : 'Terputus'}
          </Badge>
          <span className="font-mono text-sm font-bold text-chalk">
            <AnimatedScore value={score} />
          </span>
        </span>
      </header>

      {stage !== STAGE.menunggu ? <ReactionBar onKirim={kirimReaksi} /> : null}

      {!online ? (
        <div
          role="alert"
          className="relative z-10 border-b border-danger/30 bg-danger/12 px-gutter py-2.5 text-center text-xs font-bold text-danger"
        >
          Koneksi terputus. Jawaban Anda mungkin tidak terkirim sampai koneksi kembali.
        </div>
      ) : null}

      <main className="relative z-10 flex flex-1 flex-col px-gutter pt-6 pb-24">
        {/* ---------------------------- Menunggu soal ---------------------------- */}
        {stage === STAGE.menunggu ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5 text-center">
            <div className="animate-float">
              <CharacterAvatar character={character} size="lg" />
            </div>
            <BrandLoader label="Menunggu host menampilkan soal" />
          </div>
        ) : null}

        {/* ------------------------------- Soal ------------------------------- */}
        {stage === STAGE.question && question ? (
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-5">
            <div className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <Badge tone="blue" size="sm">
                  Soal {question.index + 1} dari {question.total}
                </Badge>
                {tampilDiPerangkat ? (
                  <p className="mt-2 font-display text-lg font-bold leading-snug text-chalk">
                    {question.text}
                  </p>
                ) : (
                  <p className="mt-2 flex items-center gap-2 text-sm font-bold text-chalk-faint">
                    <EyeOffIcon className="h-4 w-4 shrink-0" />
                    Lihat soal di layar host
                  </p>
                )}
              </div>

              <TimerRing remaining={remaining} total={question.time} size={84} />
            </div>

            {tampilDiPerangkat && question.media ? (
              <img
                src={question.media}
                alt=""
                className="max-h-48 rounded-panel border border-hairline object-contain"
              />
            ) : null}

            {question.type === 'isian' ? (
              <div className="flex flex-col gap-3">
                <Input
                  id="player-isian"
                  label="Jawaban Anda"
                  placeholder="Ketik jawaban lalu kirim"
                  value={textAnswer}
                  onChange={(event) => setTextAnswer(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && textAnswer.trim() && selected === null) {
                      jawabIsian()
                    }
                  }}
                  disabled={selected !== null}
                  hint="Pencocokan mengabaikan huruf besar/kecil."
                />
                <Button
                  variant="brand"
                  full
                  loading={mengirim}
                  disabled={!textAnswer.trim() || selected !== null}
                  onClick={jawabIsian}
                >
                  Kirim jawaban
                </Button>
              </div>
            ) : (
              <div className="grid flex-1 content-start gap-3">
                {question.options.map((option, index) => (
                  <AnswerTile
                    key={option.id}
                    slot={index}
                    label={tampilDiPerangkat ? option.text : ''}
                    variant="button"
                    state={selected === index ? 'selected' : selected !== null ? 'dimmed' : 'idle'}
                    disabled={selected !== null}
                    onClick={() => jawab(index)}
                  />
                ))}
              </div>
            )}

            <p className="text-center text-xs font-semibold text-chalk-faint">
              {tampilDiPerangkat
                ? 'Pilih satu jawaban. Jawaban tidak dapat diubah.'
                : 'Tekan petak sesuai jawaban yang tertera di layar host.'}
            </p>
          </div>
        ) : null}

        {/* -------------- Sebaran jawaban — tahap HASIL milik host --------------
         * Peserta melihat persis yang host tampilkan: berapa banyak yang
         * memilih tiap jawaban dan mana yang benar. TANPA tombol apa pun —
         * host yang menekan Lanjut untuk pindah ke peringkat. */}
        {stage === STAGE.sebaran ? (
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="cyan" size="sm">
                Hasil soal
              </Badge>
              <span className="text-[11px] font-bold uppercase tracking-wide text-chalk-faint">
                Menunggu host melanjutkan
              </span>
            </div>

            {lastResult ? (
              <div
                className={
                  'animate-rise flex items-center gap-4 rounded-card border px-4 py-3.5 ' +
                  (lastResult.correct ? 'border-success/35 bg-success/12' : 'border-danger/35 bg-danger/12')
                }
              >
                <CharacterAvatar
                  character={character}
                  size="md"
                  className="h-16 w-16 shrink-0"
                  ekspresi={lastResult.correct ? 'senang' : 'sedih'}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      'font-display text-lg font-bold ' +
                      (lastResult.correct ? 'text-success' : 'text-danger')
                    }
                  >
                    {lastResult.correct ? 'Jawabanmu benar!' : lastResult.timeout ? 'Waktumu habis' : 'Jawabanmu salah'}
                  </p>
                  <p className="text-xs text-chalk-mute">
                    {lastResult.correct
                      ? `+${lastResult.points} poin untuk kamu.`
                      : 'Lihat di bawah berapa yang memilih tiap jawaban.'}
                  </p>
                </div>
              </div>
            ) : null}

            {/*
             * Petak grafik diberi tinggi TETAP (h-64/h-72), bukan min-h + flex-1.
             * Tinggi turunan flex membuat persentase tinggi batang di dalam
             * AnswerChart kolap ke nol — itulah kotak kosong raksasa dengan
             * isi tergantung di atas yang pernah muncul di layar peserta.
             */}
            <Card padding="md" className="flex flex-col">
              <h2 className="font-display text-base font-bold text-chalk">Berapa yang memilih</h2>
              <p className="mb-3 text-xs text-chalk-faint">Lingkaran ✓ menandai jawaban yang benar.</p>
              <div className="h-64 shrink-0 sm:h-72">
                <AnswerChart items={sebaran} />
              </div>
            </Card>
          </div>
        ) : null}

        {/* -------- Peringkat sementara di perangkat peserta (tahap HOST) --------
         * Tujuan: bermain TANPA proyektor. Proyektor hanya menambah layar untuk
         * melihat hal yang sama; host tetap satu-satunya pengendali. */}
        {stage === STAGE.peringkat ? (
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="warning" size="sm">
                Peringkat sementara
              </Badge>
              <span className="font-mono text-xs font-bold text-accent-cyan">{score} poin</span>
            </div>

            <Card padding="md" className="flex-1">
              <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-chalk">
                <TrophyIcon className="h-5 w-5 text-warning" />
                Papan sementara
              </h2>

              {leaderboard.length === 0 ? (
                <BrandLoader label="Menghitung peringkat" />
              ) : (
                <ol ref={papanRef} className="relative flex flex-col gap-1">
                  {leaderboard.slice(0, 8).map((row) => (
                    <li
                      key={row.id}
                      data-flip-key={row.id}
                      className={
                        'relative flex items-center gap-3 rounded-xl px-2.5 py-2 ' +
                        (row.id === sesi?.playerId ? 'bg-accent-violet/20 ring-1 ring-accent-violet/45' : '')
                      }
                    >
                      <span className="w-6 text-center font-mono text-sm font-bold text-chalk-faint">
                        {row.rank}
                      </span>
                      <CharacterAvatar
                        character={findCharacter(row.characterId)}
                        size="xs"
                        className="h-9 w-9 shrink-0"
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-bold text-chalk">
                        {row.name}
                      </span>
                      <span className="font-mono text-sm font-bold text-accent-cyan">
                        <AnimatedScore value={row.score} />
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              {!dalamDelapan && leaderboard.length > 8 ? (
                <p className="mt-2 text-center text-xs text-chalk-faint">
                  … {leaderboard.length - 8} peserta lagi di bawah — posisimu tampil di kartu bawah.
                </p>
              ) : null}
            </Card>

            <Card padding="md" className="flex items-center gap-4">
              <CharacterAvatar character={character} size="sm" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-chalk-faint">Posisi kamu</p>
                <p className="font-display text-xl font-black leading-tight text-chalk">
                  {posisiKu ? `ke-${posisiKu}` : '—'}
                  <span className="ml-2 font-mono text-sm font-bold text-accent-cyan">{score} poin</span>
                </p>
              </div>
            </Card>

            <p className="text-center text-xs font-semibold text-chalk-faint">
              Host yang menekan lanjut — soal berikutnya akan muncul otomatis.
            </p>
          </div>
        ) : null}

        {/* ---------------------------- Umpan balik ---------------------------- */}
        {stage === STAGE.feedback && lastResult ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6">
            <div
              className={
                'flex flex-col items-center gap-3 rounded-card border px-6 py-10 text-center ' +
                (lastResult.correct
                  ? 'animate-pop border-success/35 bg-success/12'
                  : 'animate-shake border-danger/35 bg-danger/12')
              }
            >
              <CharacterAvatar
                character={character}
                size="md"
                className="h-20 w-20 shrink-0"
                ekspresi={lastResult.correct ? 'senang' : 'sedih'}
              />

              <h1
                className={
                  'font-display text-2xl font-bold ' +
                  (lastResult.correct ? 'text-success' : 'text-danger')
                }
              >
                {lastResult.correct
                  ? 'Jawaban benar!'
                  : lastResult.timeout
                    ? 'Waktu habis'
                    : 'Jawaban salah'}
              </h1>

              <p className="text-sm text-chalk-mute">
                {lastResult.correct
                  ? `Kamu mendapat ${lastResult.points} poin.`
                  : 'Menunggu host melanjutkan.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Card padding="md" className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-chalk-faint">Skor</span>
                <AnimatedScore value={score} className="font-mono text-lg font-bold text-chalk" />
              </Card>
              <Card padding="md" className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-chalk-faint">Benar</span>
                <span className="font-mono text-lg font-bold text-success">{benar}</span>
              </Card>
              <Card padding="md" className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-chalk-faint">Soal</span>
                <span className="font-mono text-lg font-bold text-chalk">
                  {question ? question.index + 1 : 0}
                </span>
              </Card>
            </div>

            <p className="text-center text-sm text-chalk-mute">
              Lihat layar utama. Soal berikutnya muncul otomatis.
            </p>
          </div>
        ) : null}

        {/* ------------------------------ Selesai ------------------------------ */}
        {stage === STAGE.finished ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 py-6 text-center">
            {/* Panggung podium 3D = sama dengan layar host, plus lampu sorot.
                Mobile: tinggi wadah disusutkan; WebGL tak ada → podium 2D. */}
            {leaderboard.length === 0 ? (
              <div className="py-16">
                <BrandLoader label="Menyiapkan panggung juara" />
              </div>
            ) : (
              <Suspense fallback={<PodiumCadangan2D players={topTiga} className="w-full" />}>
                <PodiumCeremony3D
                  className="h-[320px] w-full sm:h-[420px]"
                  topThree={topTiga}
                  crowd={kerumunan}
                  fallback={<PodiumStage players={topTiga} className="w-full" />}
                />
              </Suspense>
            )}

            <div className="flex flex-col gap-2">
              <h1 className="font-display text-2xl font-bold text-chalk">Sesi selesai!</h1>
              <p className="text-sm text-chalk-mute">
                Kerja bagus, {sesi.nickname}.
                {posisiKu > 0 ? (
                  <>
                    {' '}
                    Posisi akhir kamu{' '}
                    <span className="font-bold text-warning">
                      No. {posisiKu} dari {leaderboard.length} peserta
                    </span>
                    .
                  </>
                ) : null}
              </p>
            </div>

            <Card padding="lg" className="w-full">
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-chalk-faint">Total skor</span>
                  <span className="font-mono text-xl font-bold text-accent-cyan sm:text-2xl">
                    {score.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-chalk-faint">Jawaban benar</span>
                  <span className="font-mono text-xl font-bold text-success sm:text-2xl">{benar}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-chalk-faint">Peringkat</span>
                  <span className="font-mono text-xl font-bold text-warning sm:text-2xl">
                    {posisiKu > 0 ? posisiKu : '—'}
                  </span>
                </div>
              </div>
            </Card>

            {leaderboard.length > 0 ? (
              <Card padding="lg" className="w-full text-left">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-chalk-faint">
                  Peringkat akhir
                </p>
                <ol className="flex flex-col gap-2">
                  {leaderboard.slice(0, 5).map((item) => (
                    <li key={item.id} className="flex items-center gap-3 text-sm">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-surface-soft font-mono text-xs font-bold text-chalk-mute">
                        {item.rank}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-bold text-chalk">
                        {item.name}
                      </span>
                      <span className="font-mono text-chalk-mute">
                        {item.score.toLocaleString('id-ID')}
                      </span>
                    </li>
                  ))}
                </ol>
              </Card>
            ) : null}

            <Button variant="secondary" full onClick={mainLagi}>
              Main lagi
            </Button>
          </div>
        ) : null}
      </main>
    </div>
  )
}
