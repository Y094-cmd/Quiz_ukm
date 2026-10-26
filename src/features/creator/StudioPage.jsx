import { useEffect, useMemo, useState } from 'react'

import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import Input from '../../components/ui/Input.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Select from '../../components/ui/Select.jsx'
import Switch from '../../components/ui/Switch.jsx'
import Tooltip from '../../components/ui/Tooltip.jsx'
import ShapeIcon from '../../components/game/ShapeIcon.jsx'
import AnswerTile, { ANSWER_TONES } from '../../components/game/AnswerTile.jsx'
import ImagePicker from '../../components/common/ImagePicker.jsx'
import QuizPicker from '../../components/library/QuizPicker.jsx'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  EyeIcon,
  LibraryIcon,
  PaletteIcon,
  PlayIcon,
  PlusIcon,
  RocketIcon,
  SlidersIcon,
} from '../../components/common/Icons.jsx'
import useAsync from '../../lib/useAsync.js'
import ErrorState from '../../components/ui/ErrorState.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import {
  listMyQuizzes,
  createQuiz,
  getQuizWithQuestions,
  saveQuizTree,
} from '../../data/api/quizzes.js'
import toast from '../../components/ui/toast.js'
import {
  bacaDrafStudio,
  simpanDrafStudio,
  hapusDrafStudio,
  bersihkanDrafStudio,
} from '../../lib/drafStudio.js'

/**
 * Studio pembuat kuis — mengikuti pola pembuat kuis Kahoot, dengan semua fitur
 * BEBAS (tanpa warkah premium):
 *
 *   - Bar atas: judul, Pengaturan, Pratinjau, Simpan, Mainkan.
 *   - Kiri: daftar pertanyaan + tombol tambah baru.
 *   - Tengah: kanvas soal besar, media, petak jawaban berwarna 2×3,
 *     jumlah jawaban bisa 2–6 (slot 5–6 pentagon ungu & hexagon magenta).
 *   - Kanan: tipe soal, batas waktu (+ terapkan ke semua soal), poin,
 *     duplikat & hapus.
 *   - Pratinjau: simulasi layar peserta lengkap dengan hitungan waktu dan
 *     tekan jawaban — dipakai SEBELUM kuis disimpan, semuanya di lokal.
 *   - Pengaturan: judul, deskripsi, sampul, visibilitas, bahasa, folder.
 *
 * Tipe soal aktif hari ini:
 *   ganda        pilihan ganda 2–6 petak, satu jawaban benar
 *   benar-salah  dua pilihan tetap
 *   isian        satu jawaban singkat, dicocokkan tanpa peduli huruf besar/kecil
 *
 * Tipe soal lain (pilih beberapa, geser angka, susun jawaban, pin jawaban,
 * jajak pendapat, skala, NPS, pin peta, awan kata) ditampilkan di katalog
 * tanpa tanda premium; masing-masing tampil "Segera hadir" sampai
 * logika servernya di tayangkan pada tahap berikutnya.
 *
 * Kuis mana yang dibuka ditentukan oleh ALAMAT:
 *   #/studio            kuis terbaru; bila belum punya kuis, satu draf dibuat
 *   #/studio?quiz=<id>  kuis tertentu (dipakai tombol "Ubah" di Perpustakaan/Dasbor)
 *   #/studio?baru=1     memaksa membuat kuis baru
 *
 * Admin dapat membuka kuis guru lain lewat tautan yang sama. Kuis itu dimuat
 * langsung karena tidak ada di daftar "kuis saya"; izin menyimpannya diperiksa
 * server lewat RLS.
 */

const MAX_ANSWERS = 6
const MIN_ANSWERS = 2
const TITLE_MAX = 76
const DESC_MAX = 500

/** Label singkat untuk tipe yang sudah aktif. */
const TYPE_LABEL = {
  ganda: 'Pilihan ganda',
  'benar-salah': 'Benar / Salah',
  isian: 'Isian singkat',
}

/**
 * Katalog tipe soal. `siap: true` berarti dapat langsung dibuat dan dimainkan;
 * `siap: false` masih dalam pengerjaan — tetap tampil di katalog TANPA tanda
 * premium karena semuanya akan gratis untuk semua pengguna.
 */
const TYPE_CATALOG = [
  { value: 'ganda', label: 'Pilihan Ganda', desc: 'Satu jawaban benar dari 2–6 pilihan', shape: 'triangle', color: '#E21B3C', siap: true },
  { value: 'benar-salah', label: 'Benar / Salah', desc: 'Dua pilihan tetap, benar atau salah', shape: 'diamond', color: '#1368CE', siap: true },
  { value: 'isian', label: 'Isian Singkat', desc: 'Peserta mengetik jawaban pendek', shape: 'circle', color: '#FFA602', siap: true },
  { value: 'multi', label: 'Pilih Beberapa', desc: 'Beberapa jawaban benar sekaligus', shape: 'square', color: '#26890C', siap: false },
  { value: 'geser', label: 'Geser Angka', desc: 'Peserta menyeret penanda pada garis angka', shape: 'pentagon', color: '#46178F', siap: false },
  { value: 'susun', label: 'Susun Jawaban', desc: 'Peserta mengurutkan jawaban yang benar', shape: 'hexagon', color: '#864CBF', siap: false },
  { value: 'pin-jawaban', label: 'Pin Jawaban', desc: 'Pesan teks bebas ditempel pada gambar', shape: 'circle', color: '#1368CE', siap: false },
  { value: 'jajak', label: 'Jajak Pendapat', desc: 'Guna mengumpulkan pendapat, tanpa poin', shape: 'circle', color: '#E21B3C', siap: false },
  { value: 'skala', label: 'Skala', desc: 'Beri skor dari satu rentang angka', shape: 'triangle', color: '#FFA602', siap: false },
  { value: 'nps', label: 'Skala NPS', desc: 'Skala 0–10, baku dari rekomendasi', shape: 'triangle', color: '#26890C', siap: false },
  { value: 'pin-peta', label: 'Pin Peta', desc: 'Pilih titik lokasi pada peta', shape: 'square', color: '#1368CE', siap: false },
  { value: 'awan-kata', label: 'Awan Kata', desc: 'Jawaban bebas membentuk awan kata', shape: 'square', color: '#E21B3C', siap: false },
]

const TIME_OPTIONS = [
  { value: '5', label: '5 detik' },
  { value: '10', label: '10 detik' },
  { value: '15', label: '15 detik' },
  { value: '20', label: '20 detik' },
  { value: '30', label: '30 detik' },
  { value: '45', label: '45 detik' },
  { value: '60', label: '1 menit' },
  { value: '90', label: '1 menit 30 detik' },
  { value: '120', label: '2 menit' },
  { value: '180', label: '3 menit' },
  { value: '240', label: '4 menit' },
]

/** Pesan penjelasan untuk tiap pilihan poin, mengikuti bunyi Kahoot. */
const POINT_HINTS = {
  standard: 'Poin standar — jawaban benar cepat memberi skor penuh.',
  double: 'Poin ganda — jawaban benar pada soal ini bernilai dua kali lipat.',
  none: 'Tanpa poin — soal ini tidak memengaruhi skor.',
}

/*
 * Tema latar kuis.
 *
 * Tema mengubah latar gradasi kartu pertanyaan di editor DAN di pratinjau,
 * sehingga pengajar dapat memandang suasana kuis sebelum dimainkan. Tema
 * disimpan selama sesi Studio saja — kolom tema belum ada di database, jadi
 * pilihannya tidak ikut tersimpan ke server. Hint di dalam modal menyatakan
 * hal ini apa adanya.
 */
const THEMES = [
  { id: 'standar', label: 'Standar', gradient: 'from-accent-violet/25 via-accent-blue/12 to-canvas' },
  { id: 'senja', label: 'Senja', gradient: 'from-accent-coral/25 via-accent-violet/12 to-canvas' },
  { id: 'samudra', label: 'Samudra', gradient: 'from-accent-blue/25 via-accent-cyan/12 to-canvas' },
  { id: 'hutan', label: 'Hutan', gradient: 'from-success/22 via-accent-cyan/10 to-canvas' },
  { id: 'nebula', label: 'Nebula', gradient: 'from-accent-violet/30 via-accent-blue/10 to-canvas' },
  { id: 'fajar', label: 'Fajar', gradient: 'from-warning/22 via-accent-coral/10 to-canvas' },
]

function temaAktif(id) {
  return THEMES.find((theme) => theme.id === id) || THEMES[0]
}

const LANGUAGE_OPTIONS = [
  { value: 'id', label: 'Bahasa Indonesia' },
  { value: 'en', label: 'English' },
]

const VISIBILITY_OPTIONS = [
  { value: 'privat', label: 'Privat', desc: 'Hanya saya yang dapat membuka dan memainkannya.' },
  {
    value: 'publik',
    label: 'Publik',
    desc: 'Tampil di Jelajahi dan dapat dipakai pengajar lain sebagai template.',
  },
]

/**
 * Menerjemahkan galat database menjadi pesan yang bisa dipahami pengajar.
 *
 * Galat Row Level Security terdengar seperti galat teknis
 * ("new row violates row-level security policy for table \"quizzes\"") padahal
 * artinya sederhana: server menolak karena pengguna yang sedang masuk tidak
 * berhak atas data itu — biasanya karena belum masuk sebagai pengajar.
 *
 * Pesannya sengaja tidak memastikan satu sebab saja. Menyebut "Anda belum
 * masuk" secara pasti akan menyesatkan bila pengguna sebenarnya sudah masuk.
 */
function jelaskanGalat(pesan) {
  const teks = String(pesan || '')
  if (/order_index_check/i.test(teks))
    return 'Server masih membatasi 4 pilihan jawaban per soal. Jalankan sekali SQL migrasi jawaban 6 pilihan dari laporan tahap ini, lalu Simpan lagi.'
  if (/row[- ]level security|rls|permission denied|not allowed/i.test(teks))
    return 'Server menolak permintaan ini. Pastikan Anda sudah masuk sebagai pengajar, lalu coba lagi.'
  if (/failed to fetch|network/i.test(teks))
    return 'Tidak dapat menghubungi server. Periksa koneksi internet Anda, lalu coba lagi.'
  return teks || 'Kuis tidak dapat diambil dari server.'
}

/** Ikon tempat sampah lokal. */
function TrashIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16" />
      <path d="M9.5 7V5.2A1.2 1.2 0 0110.7 4h2.6a1.2 1.2 0 011.2 1.2V7" />
      <path d="M6.5 7l.9 12.1A1.9 1.9 0 009.3 21h5.4a1.9 1.9 0 001.9-1.9L17.5 7" />
      <path d="M10.5 11v6M13.5 11v6" />
    </svg>
  )
}

/** Ikon salin lokal (duplikat soal). */
function CopyIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4.2A1.2 1.2 0 013 13.8V4.2A1.2 1.2 0 014.2 3h9.6A1.2 1.2 0 0115 4.2V5" />
    </svg>
  )
}

/** Bentuk jawaban baku untuk setiap tipe pertanyaan. */
function answersForType(type) {
  if (type === 'benar-salah') {
    return [
      { text: 'Benar', correct: true },
      { text: 'Salah', correct: false },
    ]
  }
  if (type === 'isian') {
    return [{ text: '', correct: true }]
  }
  return ANSWER_TONES.slice(0, 4).map((_, index) => ({ text: '', correct: index === 0 }))
}

/** Bentuk kuis kosong, dipakai sebelum data selesai dimuat dari server. */
function emptyQuiz() {
  return {
    title: '',
    description: '',
    cover: null,
    language: 'id',
    visibility: 'privat',
    folder: '',
    subject: '',
    questions: [],
  }
}

/** Satu pertanyaan kosong baru. Id sementara; server memberi id asli saat disimpan. */
function newQuestion() {
  return {
    id: 'baru-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    type: 'ganda',
    text: '',
    media: null,
    time: '20',
    points: 'standard',
    answers: answersForType('ganda'),
  }
}

/**
 * Benar bila pertanyaan sudah layak dimainkan.
 *
 * Untuk pilihan ganda, jumlah petak bisa 2–6 dan petak yang sengaja dibiarkan
 * kosong tidak ikut dimainkan — yang wajib lengkap hanyalah minimal dua
 * teks terisi dan minimal satu di antaranya ditandai benar.
 */
function isComplete(question) {
  if (!question.text.trim()) return false

  if (question.type === 'isian') return Boolean(question.answers[0]?.text.trim())

  const terisi = question.answers.filter((answer) => answer.text.trim())
  if (question.type === 'ganda') {
    return terisi.length >= MIN_ANSWERS && terisi.some((answer) => answer.correct)
  }
  return terisi.every((answer) => Boolean(answer.correct))
}

/** Teks jawaban yang benar-benar ikut dimainkan (petak kosong ditinggal). */
function jawabanTampil(question) {
  return question.answers
    .map((answer, index) => ({ ...answer, index }))
    .filter((answer) => answer.text.trim() !== '')
}

export default function StudioPage({ params = {} }) {
  const dimintaId = params.quiz || ''
  /* #/studio?baru=1 — paksa membuat kuis baru, dipakai tombol "Buat kuis baru". */
  const mintaBaru = params.baru === '1'

  const [quiz, setQuiz] = useState(emptyQuiz)
  const [activeId, setActiveId] = useState(null)
  const [quizId, setQuizId] = useState(null)
  const [savedOpen, setSavedOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [themesOpen, setThemesOpen] = useState(false)
  const [tipeOpen, setTipeOpen] = useState(false)
  const [themeId, setThemeId] = useState('standar')
  const [shuffle, setShuffle] = useState(false)
  const [showRank, setShowRank] = useState(true)
  const [saving, setSaving] = useState(false)
  const [menyimpanSetelan, setMenyimpanSetelan] = useState(false)

  /* Daftar kuis milik pengguna, untuk tombol "Ganti kuis". */
  const [daftar, setDaftar] = useState([])
  const [pickerOpen, setPickerOpen] = useState(false)
  /* Kuis yang ingin dibuka padahal masih ada perubahan belum disimpan. */
  const [pendingQuiz, setPendingQuiz] = useState(null)
  /* Isi kuis saat terakhir dimuat atau disimpan — untuk mendeteksi perubahan. */
  const [snapshot, setSnapshot] = useState('')

  /*
   * Memuat kuis yang diminta. Bila alamat tidak menyebut kuis tertentu, yang
   * dibuka adalah kuis terbaru; bila pengguna belum punya kuis sama sekali,
   * satu kuis draf dibuat otomatis supaya Studio langsung dapat dipakai.
   */
  const { loading, error, reload } = useAsync(async () => {
    const semua = await listMyQuizzes()
    setDaftar(semua)

    let diminta = dimintaId ? semua.find((item) => item.id === dimintaId) : null
    let lengkapDiminta = null

    /*
     * Kuis guru lain tidak ada di daftar "kuis saya". Admin tetap boleh
     * membukanya lewat tombol Ubah di Perpustakaan atau panel Admin; izin
     * menulisnya diperiksa RLS server saat disimpan.
     */
    if (!mintaBaru && dimintaId && !diminta) {
      try {
        lengkapDiminta = await getQuizWithQuestions(dimintaId)
        diminta = { id: lengkapDiminta.id, title: lengkapDiminta.title }
      } catch {
        toast.info(
          'Kuis tidak ditemukan',
          'Kuis pada tautan itu mungkin sudah dihapus. Membuka kuis terbaru Anda.'
        )
      }
    }

    /*
     * Tiga kemungkinan, berurutan sesuai prioritas:
     *   1. ?baru=1          -> buat kuis baru
     *   2. ?quiz=<id>       -> buka kuis itu
     *   3. tanpa penunjuk   -> buka kuis terbaru, atau buat bila belum ada
     */
    let target = null
    if (mintaBaru) {
      target = await createQuiz({ title: 'Kuis tanpa judul' })
    } else {
      target = diminta || semua[0] || (await createQuiz({ title: 'Kuis tanpa judul' }))
    }

    /* Draf kuis yang sudah tidak ada lagi tidak perlu menetap di peramban. */
    bersihkanDrafStudio([...semua.map((item) => item.id), target.id])

    /*
     * Bila kuis yang benar-benar terbuka tidak sama dengan id pada alamat
     * (tautan menunjuk kuis milik orang lain, kuis yang sudah dihapus, atau
     * ?baru=1), tuliskan-ulang alamat ke kuis yang sedang disunting. Tanpa
     * ini, alamat tetap menunjuk id yang salah — tombol Muat-ulang dan
     * berganti kuis akan terus menabrak "Kuis tidak ditemukan". replaceState
     * dipakai agar tidak menambah riwayat dan tidak memicu muat-ulang.
     */
    if (dimintaId !== target.id) {
      window.history.replaceState(null, '', `#/studio?quiz=${target.id}`)
    }

    const lengkap = lengkapDiminta || (await getQuizWithQuestions(target.id))

    const pertanyaan = lengkap.questions.length > 0 ? lengkap.questions : [newQuestion()]
    /* Baris lama mungkin masih menyimpan visibilitas "grup"; perlakukan privat. */
    const berikut = {
      ...lengkap,
      visibility: lengkap.visibility === 'publik' ? 'publik' : 'privat',
      questions: pertanyaan,
    }
    const serverJson = JSON.stringify(berikut)

    setQuizId(target.id)

    /*
     * Draf tahan-refresh: bila pengguna sempat mengetik sesuatu sebelum halaman
     * ter-refresh, itu masih tersimpan di penyimpanan peramban. Kembalikan dan
     * tandai sebagai perubahan yang belum disimpan — bukan diam-diam menimpanya.
     */
    const draf = bacaDrafStudio(target.id)
    if (draf && JSON.stringify({ ...draf.quiz, id: berikut.id }) !== serverJson) {
      setQuiz({
        ...draf.quiz,
        id: berikut.id,
        visibility: draf.quiz.visibility === 'publik' ? 'publik' : 'privat',
      })
      const aktifAda = draf.aktifId && draf.quiz.questions.some((q) => q.id === draf.aktifId)
      setActiveId(aktifAda ? draf.aktifId : draf.quiz.questions[0].id)
      setSnapshot(serverJson)
      toast.info(
        'Draf dipulihkan',
        'Perubahan sebelum refresh sudah dikembalikan dari penyimpanan peramban. Tekan Simpan untuk menetapkan.'
      )
      return target
    }

    setQuiz(berikut)
    setActiveId(pertanyaan[0].id)
    setSnapshot(serverJson)

    return target
  }, [dimintaId, mintaBaru])

  /**
   * Menyimpan seluruh kuis ke server.
   *
   * `tujuanId` diisi bila penyimpanan dilakukan sebagai bagian dari berpindah
   * ke kuis lain ("Simpan lalu ganti") — dalam hal itu halaman tidak perlu
   * memuat ulang kuis yang sedang ditinggalkan.
   */
  /*
   * Penggolong inti penyimpanan: diketuk oleh tombol Simpan di halaman dan oleh
   * tombol "Simpan pengaturan" pada modal Pengaturan — supaya keduanya pasti
   * menulis ke server, membarui pencuplak, dan merapikan draf peramban.
   */
  const kirimPerubahan = async () => {
    await saveQuizTree(
      quizId,
      {
        title: quiz.title.trim() || 'Kuis tanpa judul',
        description: quiz.description,
        cover: quiz.cover,
        language: quiz.language,
        visibility: quiz.visibility,
        folder: quiz.folder,
        subject: quiz.subject,
      },
      quiz.questions
    )

    setSnapshot(JSON.stringify(quiz))
    /* Draf peramban tidak diperlukan lagi — isi sudah di server. */
    hapusDrafStudio(quizId)
  }

  const simpan = async (tujuanId = null) => {
    if (!quizId) return

    setSaving(true)
    try {
      await kirimPerubahan()

      if (tujuanId) {
        pindahKeKuis(tujuanId)
        return
      }

      setSavedOpen(true)
      toast.success('Kuis tersimpan', 'Perubahan sudah tersimpan di server.')
      reload()
    } catch (issue) {
      toast.error('Gagal menyimpan', jelaskanGalat(issue.message))
    } finally {
      setSaving(false)
    }
  }

  /*
   * Tombol modal Pengaturan: menyimpan LANGSUNG lalu menutup. Dulu tombol ini
   * hanya menutup dialog — di desktop, pengguna yang baru mengisi Pengaturan
   * merasa isian "tidak bisa dipakai" karena tidak ada jejak tersimpan.
   */
  const simpanPengaturan = async () => {
    if (!quizId || menyimpanSetelan) return

    setMenyimpanSetelan(true)
    try {
      await kirimPerubahan()
      setSettingsOpen(false)
      toast.success('Pengaturan kuis tersimpan', 'Informasi dasar kuis sudah tetap di server.')
    } catch (issue) {
      toast.error('Gagal menyimpan pengaturan', jelaskanGalat(issue.message))
    } finally {
      setMenyimpanSetelan(false)
    }
  }

  /* ------------------------------ Ganti kuis ------------------------------ */

  /*
   * Benar bila ada perubahan yang belum disimpan. Dipakai untuk dua hal:
   * memberi tahu pengguna di kepala halaman, dan menahan pergantian kuis agar
   * pekerjaan yang belum disimpan tidak hilang tanpa peringatan.
   */
  const adaPerubahan = snapshot !== '' && snapshot !== JSON.stringify(quiz)

  /*
   * Draf otomatis: setiap kali isi berbelok dari versi tersimpan, tulis ke
   * penyimpanan peramban — dengan tunda waktu singkat supaya mengetik cepat
   * tidak memicu tulisan seribu kali. Tujuannya satu: refresh kapan pun tidak
   * lagi menghilangkan soal yang belum sempat disimpan.
   */
  useEffect(() => {
    if (!quizId || !adaPerubahan) return undefined
    const tunda = window.setTimeout(() => simpanDrafStudio(quizId, quiz, activeId), 500)
    return () => window.clearTimeout(tunda)
  }, [quiz, activeId, quizId, adaPerubahan])

  /*
   * Kepala halaman selalu terlihat, termasuk saat kuis masih dimuat atau gagal
   * dimuat. Tanpa penjagaan ini, tombol Simpan diam-diam tidak melakukan apa
   * pun (quizId masih kosong) dan tombol Mainkan mengarah ke `?quiz=null`.
   */
  const siap = !loading && !error && Boolean(quizId)

  const pindahKeKuis = (id) => {
    setPickerOpen(false)
    setPendingQuiz(null)
    window.location.hash = `/studio?quiz=${id}`
  }

  /** Membuka kuis lain; perubahan yang belum disimpan ditanyakan lebih dulu. */
  const bukaKuis = (target) => {
    if (target.id === quizId) {
      setPickerOpen(false)
      return
    }
    if (adaPerubahan) {
      setPendingQuiz(target)
      return
    }
    pindahKeKuis(target.id)
  }

  const buatKuisBaru = async () => {
    try {
      const baru = await createQuiz({ title: 'Kuis tanpa judul' })
      pindahKeKuis(baru.id)
    } catch (issue) {
      toast.error('Gagal membuat kuis', issue.message)
    }
  }

  /**
   * Menjalankan kuis yang sedang dibuka di Host View.
   *
   * Bila masih ada perubahan yang belum disimpan, pengguna diberi tahu bahwa
   * sesi akan memakai versi tersimpan — bukan diam-diam memakai versi lama.
   */
  const mainkan = () => {
    if (adaPerubahan) {
      toast.info(
        'Perubahan belum disimpan',
        'Sesi memakai versi yang tersimpan. Tekan Simpan dulu bila ingin memakai perubahan terbaru.'
      )
    }
    window.location.hash = `/host?quiz=${quizId}`
  }

  const active = useMemo(
    () => quiz.questions.find((question) => question.id === activeId) || quiz.questions[0],
    [quiz, activeId]
  )
  const activeIndex = quiz.questions.findIndex((question) => question.id === active?.id)

  /* ------------------------------ Ubah data kuis ------------------------------ */

  const patchQuestion = (id, patch) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.id === id ? { ...question, ...patch } : question
      ),
    }))
  }

  const changeType = (id, type) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.id === id ? { ...question, type, answers: answersForType(type) } : question
      ),
    }))
  }

  const setAnswerText = (questionId, index, text) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) => {
        if (question.id !== questionId) return question
        return {
          ...question,
          answers: question.answers.map((answer, position) =>
            position === index ? { ...answer, text } : answer
          ),
        }
      }),
    }))
  }

  const markCorrect = (questionId, index) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) => {
        if (question.id !== questionId) return question
        return {
          ...question,
          answers: question.answers.map((answer, position) => ({
            ...answer,
            correct: position === index,
          })),
        }
      }),
    }))
  }

  /**
   * Menambah satu petak jawaban (maksimal 6). Petak baru selalu salah sampai
   * pengajar menandainya benar lewat lambang bentuk di tile.
   */
  const tambahJawaban = (questionId) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) => {
        if (question.id !== questionId) return question
        if (question.answers.length >= MAX_ANSWERS) return question
        return { ...question, answers: [...question.answers, { text: '', correct: false }] }
      }),
    }))
  }

  /**
   * Menghapus satu petak jawaban. Tersisa minimal dua petak. Bila petak yang
   * dihapus adalah satu-satunya jawaban benar, penanda benar dipindahkan ke
   * petak pertama di atasnya supaya soal tetap bisa dimainkan.
   */
  const hapusJawaban = (questionId, index) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) => {
        if (question.id !== questionId) return question
        if (question.answers.length <= MIN_ANSWERS) return question

        const sisa = question.answers.filter((_, position) => position !== index)
        if (question.answers[index]?.correct && !sisa.some((answer) => answer.correct)) {
          sisa[0] = { ...sisa[0], correct: true }
        }
        return { ...question, answers: sisa }
      }),
    }))
  }

  /** Salin batas waktu soal yang aktif ke seluruh soal dalam kuis ini. */
  const terapkanWaktuKeSemua = () => {
    if (!active) return
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) => ({ ...question, time: active.time })),
    }))
    toast.success('Batas waktu diterapkan', `Semua soal sekarang ${active.time} detik.`)
  }

  const addQuestion = () => {
    const id = 'q' + Date.now()
    setQuiz((current) => ({
      ...current,
      questions: [
        ...current.questions,
        {
          id,
          type: 'ganda',
          text: '',
          media: null,
          time: '20',
          points: 'standard',
          answers: answersForType('ganda'),
        },
      ],
    }))
    setActiveId(id)
  }

  const removeQuestion = (id) => {
    if (quiz.questions.length <= 1) return
    const remaining = quiz.questions.filter((question) => question.id !== id)
    setQuiz((current) => ({ ...current, questions: remaining }))
    setActiveId(remaining[0].id)
  }

  /** Menyalin satu soal tepat setelah aslinya. Id baru dibuat di sisi klien. */
  const duplicateQuestion = (id) => {
    const sumber = quiz.questions.find((question) => question.id === id)
    if (!sumber) return

    const salinan = {
      ...sumber,
      id: 'baru-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      text: sumber.text ? `${sumber.text} (salinan)` : '',
      answers: sumber.answers.map((answer) => ({ ...answer })),
    }

    setQuiz((current) => {
      const index = current.questions.findIndex((question) => question.id === id)
      const questions = [...current.questions]
      questions.splice(index + 1, 0, salinan)
      return { ...current, questions }
    })
    setActiveId(salinan.id)
  }

  const completeCount = quiz.questions.filter(isComplete).length
  const allComplete = completeCount === quiz.questions.length

  /* --------------------------------- Pratinjau --------------------------------- */

  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewIndex, setPreviewIndex] = useState(0)
  const [previewPicked, setPreviewPicked] = useState(null)
  const [previewHasil, setPreviewHasil] = useState(null) // 'benar' | 'salah' | 'habis'
  const [previewIsian, setPreviewIsian] = useState('')
  const [previewLeft, setPreviewLeft] = useState(null)

  const previewQuestion = previewOpen ? quiz.questions[previewIndex] || null : null

  /** Membuka pratinjau dari soal yang sedang disunting. */
  const bukaPreview = () => {
    const awal = Math.max(
      0,
      quiz.questions.findIndex((question) => question.id === active?.id)
    )
    setPreviewIndex(awal)
    setPreviewOpen(true)
  }

  /* Setiap kali pratinjau dibuka atau pindah soal, mulai dari awal. */
  useEffect(() => {
    if (!previewQuestion) return
    setPreviewPicked(null)
    setPreviewHasil(null)
    setPreviewIsian('')
    setPreviewLeft(Number(previewQuestion.time) || 20)
  }, [previewOpen, previewQuestion?.id])

  /* Hitungan waktu hanya berjalan selama jawaban belum ditekan. */
  useEffect(() => {
    if (!previewOpen || previewHasil || !previewQuestion) return undefined

    const timer = setInterval(() => {
      setPreviewLeft((sisa) => Math.max(0, sisa - 1))
    }, 1000)

    return () => clearInterval(timer)
  }, [previewOpen, previewHasil, previewQuestion?.id])

  /* Waktu habis ketika peserta belum menekan apa pun. `previewLeft` masih
   * `null` selama pratinjau belum selesai diinisialisasi — abaikan itu. */
  useEffect(() => {
    if (previewOpen && previewLeft === 0 && previewHasil === null) {
      setPreviewHasil('habis')
    }
  }, [previewLeft, previewHasil, previewOpen])

  /** Memilih jawaban di pratinjau; hasil langsung terlihat tanpa menyimpan. */
  const pilihDiPreview = (jawaban) => {
    if (previewHasil || !previewQuestion) return
    const benar = Boolean(jawaban.correct)
    setPreviewPicked(jawaban.index)
    setPreviewHasil(benar ? 'benar' : 'salah')
  }

  const kirimIsianPreview = () => {
    if (previewHasil || !previewQuestion) return
    const diterima = (previewQuestion.answers[0]?.text || '').trim().toLowerCase()
    const benar = diterima !== '' && previewIsian.trim().toLowerCase() === diterima
    setPreviewPicked('isian')
    setPreviewHasil(benar ? 'benar' : 'salah')
  }

  /* --------------------------------- Tampilan --------------------------------- */

  /** Petak jawaban di kanvas untuk GANDA dan BENAR/SALAH. */
  const answerEditor = () => {
    if (!active) return null

    /* --- Isian singkat: satu jawaban yang diterima --- */
    if (active.type === 'isian') {
      return (
        <Input
          id="studio-isian"
          label="Jawaban yang diterima"
          placeholder="Contoh: hypertext markup language"
          value={active.answers[0]?.text || ''}
          onChange={(event) => setAnswerText(active.id, 0, event.target.value)}
          hint="Pencocokan mengabaikan huruf besar/kecil dan spasi di awal atau akhir."
        />
      )
    }

    const bisaHapus = active.type === 'ganda' && active.answers.length > MIN_ANSWERS
    const bisaTambah = active.type === 'ganda' && active.answers.length < MAX_ANSWERS

    /* --- Benar/Salah & Pilihan ganda: ubin warna berisi teks jawaban --- */
    return (
      <>
        <div className="grid gap-3 sm:grid-cols-2">
          {active.answers.map((answer, index) => {
            const tone = ANSWER_TONES[index] || ANSWER_TONES[0]
            const locked = active.type === 'benar-salah'
            const teksGelap = tone.text !== 'text-white'

            return (
              <div
                key={index}
                className={
                  'relative flex flex-col gap-3 rounded-panel border p-3 transition-shadow ' +
                  (answer.correct
                    ? 'border-canvas/50 ring-2 ring-canvas/30'
                    : 'border-transparent hover:brightness-105')
                }
                style={{ backgroundColor: tone.hex, color: teksGelap ? '#0B0F19' : '#ffffff' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => markCorrect(active.id, index)}
                    aria-label={
                      answer.correct
                        ? `Jawaban ${index + 1} sudah ditandai benar`
                        : `Tandai jawaban ${index + 1} sebagai benar`
                    }
                    aria-pressed={answer.correct}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-panel bg-canvas/20 transition-transform hover:scale-105"
                  >
                    <ShapeIcon shape={tone.shape} size={20} color={teksGelap ? '#0B0F19' : '#ffffff'} />
                  </button>

                  <div className="flex min-w-0 items-center gap-1.5">
                    {answer.correct ? (
                      <span className="inline-flex items-center gap-1 rounded-pill bg-canvas/25 px-2 py-0.5 text-[11px] font-extrabold">
                        <CheckCircleIcon className="h-3.5 w-3.5" />
                        Benar
                      </span>
                    ) : null}
                    {bisaHapus ? (
                      <button
                        type="button"
                        onClick={() => hapusJawaban(active.id, index)}
                        aria-label={`Hapus jawaban ${index + 1}`}
                        className="grid h-7 w-7 place-items-center rounded-full opacity-70 transition-opacity hover:opacity-100"
                      >
                        <CloseIcon className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {locked ? (
                  <span className="flex h-11 min-w-0 flex-1 items-center px-2 text-base font-extrabold">
                    {answer.text}
                  </span>
                ) : (
                  <input
                    value={answer.text}
                    onChange={(event) => setAnswerText(active.id, index, event.target.value)}
                    aria-label={`Teks jawaban ${index + 1}`}
                    placeholder={`Jawaban ${index + 1}`}
                    className="h-11 min-w-0 flex-1 rounded-panel border border-transparent bg-canvas/15 px-3
                      text-base font-extrabold placeholder:font-bold placeholder:opacity-60
                      focus:border-canvas/40 focus:outline-none"
                    style={{ color: teksGelap ? '#0B0F19' : '#ffffff' }}
                  />
                )}
              </div>
            )
          })}
        </div>

        {active.type === 'ganda' ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={PlusIcon}
                disabled={!bisaTambah}
                onClick={() => tambahJawaban(active.id)}
              >
                Tambah jawaban
              </Button>
              {bisaTambah ? (
                <span className="text-xs font-semibold text-chalk-faint">
                  {active.answers.length}/{MAX_ANSWERS} petak — petak kosong tidak ikut dimainkan.
                </span>
              ) : (
                <span className="text-xs font-semibold text-chalk-faint">
                  Maksimal {MAX_ANSWERS} petak.
                </span>
              )}
            </div>
            {active.answers.length > 4 ? (
              <p className="text-xs font-semibold text-warning">
                Petak ke-5 dan ke-6 butuh sekali pembaruan tabel server (SQL migrasi jawaban 6
                pilihan — lihat laporan tahap). Selama itu belum dijalankan, Simpan akan menolak.
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="text-xs font-semibold text-chalk-faint">
          Klik lambang di kiri atas setiap ubin untuk menandai jawaban benar.
        </p>
      </>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-chalk">
      {/* --------------------------------- Header --------------------------------- */}
      <header className="sticky top-0 z-backdrop border-b border-hairline bg-canvas/90 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3 px-gutter py-3 lg:px-gutter-lg">
          <IconButton
            icon={ArrowLeftIcon}
            label="Kembali ke dasbor"
            onClick={() => {
              window.location.hash = '/dashboard'
            }}
          />

          <div className="min-w-0 flex-1">
            <input
              value={quiz.title}
              onChange={(event) => setQuiz((current) => ({ ...current, title: event.target.value }))}
              disabled={!siap}
              maxLength={TITLE_MAX}
              aria-label="Judul kuis"
              placeholder={loading ? 'Memuat kuis...' : 'Judul kuis'}
              className="w-full max-w-md rounded-panel border border-transparent bg-transparent px-2 py-1
                font-display text-lg font-bold text-chalk transition-colors
                hover:border-hairline focus:border-accent-blue focus:bg-surface-soft focus:outline-none
                disabled:cursor-not-allowed disabled:opacity-60"
            />
            <div className="flex flex-wrap items-center gap-2 px-2 pt-0.5">
              {siap ? (
                <>
                  <Badge tone={allComplete ? 'success' : 'warning'} size="sm" dot>
                    {completeCount}/{quiz.questions.length} soal lengkap
                  </Badge>
                  <Badge tone="neutral" size="sm">
                    {quiz.visibility === 'publik' ? 'Publik' : 'Privat'}
                  </Badge>
                  {adaPerubahan ? (
                    <Badge tone="cyan" size="sm" dot>
                      Belum disimpan
                    </Badge>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Tooltip label="Buka kuis lain">
              <Button
                variant="ghost"
                size="sm"
                leadingIcon={LibraryIcon}
                disabled={!siap}
                onClick={() => setPickerOpen(true)}
              >
                Ganti kuis
              </Button>
            </Tooltip>

            <Tooltip label="Pengaturan kuis">
              <Button
                variant="ghost"
                size="sm"
                leadingIcon={SlidersIcon}
                disabled={!siap}
                onClick={() => setSettingsOpen(true)}
              >
                Pengaturan
              </Button>
            </Tooltip>

            <Button
              variant="secondary"
              size="sm"
              leadingIcon={EyeIcon}
              disabled={!siap}
              onClick={bukaPreview}
            >
              Pratinjau
            </Button>

            <Button
              variant="brand"
              size="sm"
              leadingIcon={CheckIcon}
              loading={saving}
              disabled={!siap}
              onClick={() => simpan()}
            >
              Simpan
            </Button>

            <Button
              variant="primary"
              size="sm"
              leadingIcon={PlayIcon}
              className="hidden sm:inline-flex"
              disabled={!siap}
              onClick={mainkan}
            >
              Mainkan
            </Button>
          </div>
        </div>
      </header>

      {/* --------------------------------- Konten --------------------------------- */}
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-24">
          <Spinner size="lg" label="Memuat kuis" />
        </div>
      ) : error ? (
        <div className="px-gutter py-10 lg:px-gutter-lg">
          <ErrorState
            title="Gagal memuat kuis"
            description={jelaskanGalat(error.message)}
            onRetry={reload}
          />
        </div>
      ) : (
        <div className="grid flex-1 gap-5 px-gutter py-5 lg:grid-cols-[240px_minmax(0,1fr)_290px] lg:px-gutter-lg">
          {/* ----------------------------- Daftar soal ----------------------------- */}
          <aside className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-chalk">Daftar pertanyaan</h2>
              <Badge tone="neutral" size="sm">
                {quiz.questions.length}
              </Badge>
            </div>

            <ol className="dark-scroll flex max-h-[58vh] flex-col gap-2 overflow-y-auto pr-1">
              {quiz.questions.map((question, index) => {
                const isActive = question.id === activeId
                const complete = isComplete(question)

                return (
                  <li key={question.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(question.id)}
                      aria-current={isActive ? 'true' : undefined}
                      className={
                        'flex w-full items-start gap-3 rounded-panel border px-3 py-2.5 text-left transition-colors ' +
                        (isActive
                          ? 'border-accent-blue/45 bg-accent-blue/12'
                          : 'border-hairline bg-surface hover:border-hairline-strong')
                      }
                    >
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-surface-soft font-mono text-xs font-bold text-chalk-mute">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-chalk">
                          {question.text || 'Pertanyaan kosong'}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-chalk-faint">
                          <span>{TYPE_LABEL[question.type]}</span>
                          <span aria-hidden="true">·</span>
                          <span className={complete ? 'text-success' : 'text-warning'}>
                            {complete ? 'lengkap' : 'belum lengkap'}
                          </span>
                        </span>
                      </span>
                      {question.media ? (
                        <span className="mt-0.5 shrink-0 rounded bg-surface-soft px-1.5 py-0.5 text-[10px] font-bold text-chalk-faint">
                          IMG
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ol>

            <Button variant="secondary" full leadingIcon={PlusIcon} onClick={addQuestion}>
              Tambah pertanyaan
            </Button>
          </aside>

          {/* ------------------------------- Editor ------------------------------- */}
          <main className="flex min-w-0 flex-col gap-5">
            {active ? (
              <Card padding="none" className="flex flex-col overflow-hidden">
                {/* Bagian atas bergradasi sesuai tema kuis yang dipilih. */}
                <div
                  className={
                    'flex flex-col gap-4 bg-gradient-to-br px-5 py-4 lg:px-6 ' +
                    temaAktif(themeId).gradient
                  }
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="blue" size="sm">
                      Soal {activeIndex + 1}
                    </Badge>
                    <Badge tone="neutral" size="sm">
                      {TYPE_LABEL[active.type]}
                    </Badge>
                    <Badge tone="neutral" size="sm" className="ml-auto">
                      <ClockIcon className="h-3.5 w-3.5" />
                      {active?.time || 20} detik
                    </Badge>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="studio-question" className="text-sm font-bold text-chalk-soft">
                      Pertanyaan
                    </label>
                    <textarea
                      id="studio-question"
                      rows={3}
                      value={active.text}
                      onChange={(event) => patchQuestion(active.id, { text: event.target.value })}
                      placeholder="Tulis pertanyaan di sini..."
                      className="w-full resize-y rounded-panel border border-hairline bg-surface-soft px-4 py-3
                        font-display text-lg font-bold text-chalk
                        placeholder:font-sans placeholder:text-base placeholder:font-medium placeholder:text-chalk-faint
                        focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/45"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-5 p-5 lg:p-6">
                  <ImagePicker
                    id="studio-question-image"
                    label="Cari dan sisipkan media (opsional)"
                    value={active.media}
                    onChange={(dataUrl) => patchQuestion(active.id, { media: dataUrl })}
                    hint="Gambar tampil di atas pertanyaan pada layar host."
                    height="h-40"
                  />

                  <h3 className="text-sm font-bold text-chalk">
                    {active.type === 'isian' ? 'Jawaban' : 'Pilihan jawaban'}
                  </h3>
                  {answerEditor()}
                </div>
              </Card>
            ) : null}
          </main>

          {/* --------------------------- Panel properti --------------------------- */}
          <aside className="flex min-w-0 flex-col gap-4">
            <Card padding="lg" className="flex flex-col gap-4">
              <h3 className="text-sm font-bold text-chalk">Properti soal</h3>

              <div>
                <Select
                  id="studio-type"
                  label="Tipe soal"
                  options={TYPE_CATALOG.filter((tipe) => tipe.siap).map((tipe) => ({
                    value: tipe.value,
                    label: tipe.label,
                  }))}
                  value={active?.type || 'ganda'}
                  onChange={(event) => changeType(active.id, event.target.value)}
                  hint="Mengganti tipe akan mengatur ulang daftar jawaban."
                />
                <button
                  type="button"
                  onClick={() => setTipeOpen(true)}
                  className="mt-2 text-xs font-bold text-accent-blue underline-offset-2 hover:underline"
                >
                  Lihat semua tipe soal (semuanya gratis)
                </button>
              </div>

              <Select
                id="studio-time"
                label="Batas waktu"
                options={TIME_OPTIONS}
                value={active?.time || '20'}
                onChange={(event) => patchQuestion(active.id, { time: event.target.value })}
              />
              <Button variant="secondary" size="sm" onClick={terapkanWaktuKeSemua}>
                Terapkan ke semua soal
              </Button>

              <Select
                id="studio-points"
                label="Poin"
                options={[
                  { value: 'standard', label: 'Standar' },
                  { value: 'double', label: 'Poin ganda' },
                  { value: 'none', label: 'Tanpa poin' },
                ]}
                value={active?.points || 'standard'}
                onChange={(event) => patchQuestion(active.id, { points: event.target.value })}
                hint={POINT_HINTS[active?.points || 'standard']}
              />

              {active?.type === 'ganda' ? (
                <div className="rounded-panel border border-hairline bg-surface-soft px-3 py-2.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-chalk-faint">
                    Opsi jawaban
                  </p>
                  <p className="text-sm font-bold text-chalk">Pilih tunggal</p>
                  <p className="mt-0.5 text-xs text-chalk-mute">
                    Peserta memilih salah satu; pilih beberapa hadir bersama tipe tambahan.
                  </p>
                </div>
              ) : null}

              {active ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="secondary" leadingIcon={PaletteIcon} onClick={() => setThemesOpen(true)}>
                      Tema
                    </Button>
                    <Button variant="secondary" leadingIcon={CopyIcon} onClick={() => duplicateQuestion(active.id)}>
                      Duplikat
                    </Button>
                  </div>

                  <Button
                    variant="danger"
                    full
                    leadingIcon={TrashIcon}
                    disabled={quiz.questions.length <= 1}
                    onClick={() => removeQuestion(active.id)}
                  >
                    Hapus soal ini
                  </Button>
                </>
              ) : null}
            </Card>

            <Card padding="lg" className="flex flex-col gap-4">
              <h3 className="text-sm font-bold text-chalk">Ringkasan kuis</h3>

              <dl className="flex flex-col gap-2 text-sm">
                {[
                  ['Jumlah soal', quiz.questions.length],
                  ['Soal lengkap', `${completeCount} dari ${quiz.questions.length}`],
                  ['Bahasa', quiz.language === 'id' ? 'Indonesia' : 'English'],
                  ['Folder', quiz.folder || '—'],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <dt className="text-chalk-faint">{label}</dt>
                    <dd className="font-bold text-chalk">{value}</dd>
                  </div>
                ))}
              </dl>

              <Button variant="secondary" full onClick={() => setSettingsOpen(true)}>
                Ubah pengaturan kuis
              </Button>
            </Card>

            <Card padding="lg" variant="glass" className="flex flex-col gap-2">
              <Badge tone={adaPerubahan ? 'warning' : 'success'} dot>
                {adaPerubahan ? 'Ada perubahan belum disimpan' : 'Tersimpan di server'}
              </Badge>
              <p className="text-xs leading-relaxed text-chalk-mute">
                {adaPerubahan
                  ? 'Tekan Simpan agar perubahan tersimpan. Bila Anda mengganti kuis, perubahan ini ditanyakan lebih dulu.'
                  : 'Isi kuis ini sudah sama dengan yang tersimpan di server.'}
              </p>
            </Card>
          </aside>
        </div>
      )}

      {/* ---------------------------- Modal pengaturan ---------------------------- */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Pengaturan kuis"
        description="Informasi dasar kuis yang berlaku untuk seluruh soal."
        size="lg"
        footer={
          <Button
            variant="brand"
            loading={menyimpanSetelan}
            onClick={simpanPengaturan}
          >
            Simpan pengaturan
          </Button>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-x-6">
          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor="studio-title" className="text-sm font-bold text-chalk-soft">
                Judul
              </label>
              <span className="text-xs text-chalk-faint">{quiz.title.length}/{TITLE_MAX}</span>
            </div>
            <input
              id="studio-title"
              maxLength={TITLE_MAX}
              value={quiz.title}
              onChange={(event) => setQuiz((current) => ({ ...current, title: event.target.value }))}
              placeholder="Judul kuis"
              className="w-full rounded-panel border border-hairline bg-surface-soft px-4 py-2.5 text-base
                font-bold text-chalk placeholder:font-medium placeholder:text-chalk-faint
                focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/45"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor="studio-desc" className="text-sm font-bold text-chalk-soft">
                Deskripsi
              </label>
              <span className="text-xs text-chalk-faint">{quiz.description.length}/{DESC_MAX}</span>
            </div>
            <textarea
              id="studio-desc"
              rows={3}
              maxLength={DESC_MAX}
              value={quiz.description}
              onChange={(event) =>
                setQuiz((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="Deskripsi singkat — apa yang dilatih kuis ini"
              className="w-full resize-y rounded-panel border border-hairline bg-surface-soft px-4 py-2.5
                text-sm text-chalk placeholder:text-chalk-faint
                focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/45"
            />
          </div>

          <div>
            <ImagePicker
              id="studio-cover"
              label="Gambar sampul"
              value={quiz.cover}
              onChange={(dataUrl) => setQuiz((current) => ({ ...current, cover: dataUrl }))}
              hint="Tampil pada kartu kuis di Perpustakaan."
              height="h-36"
            />
          </div>

          <div>
            <p className="mb-1.5 text-sm font-bold text-chalk-soft">Visibilitas</p>
            <div role="radiogroup" aria-label="Visibilitas kuis" className="flex flex-col gap-2">
              {VISIBILITY_OPTIONS.map((opt) => {
                const dipilih = quiz.visibility === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={dipilih}
                    onClick={() => setQuiz((current) => ({ ...current, visibility: opt.value }))}
                    className={
                      'flex items-start gap-3 rounded-panel border px-4 py-3 text-left transition-colors ' +
                      (dipilih
                        ? 'border-accent-blue bg-accent-blue/10'
                        : 'border-hairline bg-surface-soft hover:border-hairline-strong')
                    }
                  >
                    <span
                      aria-hidden="true"
                      className={
                        'mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 ' +
                        (dipilih ? 'border-accent-blue' : 'border-chalk-faint')
                      }
                    >
                      {dipilih ? <span className="h-2 w-2 rounded-full bg-accent-blue" /> : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-chalk">{opt.label}</span>
                      <span className="block text-xs text-chalk-mute">{opt.desc}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <Select
              id="studio-language"
              label="Bahasa"
              options={LANGUAGE_OPTIONS}
              value={quiz.language}
              onChange={(event) => setQuiz((current) => ({ ...current, language: event.target.value }))}
            />
          </div>

          <div>
            <Input
              id="studio-folder"
              label="Folder"
              value={quiz.folder}
              onChange={(event) => setQuiz((current) => ({ ...current, folder: event.target.value }))}
              placeholder="Contoh: Kelas XI RPL 1"
              hint="Memudahkan pencarian saat kuis sudah banyak."
            />
          </div>

          <div className="flex flex-col gap-4 rounded-panel border border-hairline bg-surface-soft p-4 sm:col-span-2">
            <p className="text-sm font-bold text-chalk">Preferensi permainan langsung</p>
            <Switch
              id="studio-shuffle"
              checked={shuffle}
              onChange={setShuffle}
              label="Acak urutan soal"
              description="Urutan berbeda untuk setiap peserta."
            />
            <Switch
              id="studio-rank"
              checked={showRank}
              onChange={setShowRank}
              label="Tampilkan peringkat antar soal"
              description="Perlihatkan papan skor setelah setiap pertanyaan."
            />
            <p className="text-xs text-chalk-faint">
              Opsi ini berlaku penuh pada pembaruan berikutnya, tanpa biaya tambahan.
            </p>
          </div>
        </div>
      </Modal>

      {/* ------------------------------- Modal tema ------------------------------- */}
      <Modal
        open={themesOpen}
        onClose={() => setThemesOpen(false)}
        title="Tema kuis"
        description="Memilih latar gradasi untuk kartu soal dan pratinjau."
        footer={
          <Button variant="brand" onClick={() => setThemesOpen(false)}>
            Selesai
          </Button>
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => setThemeId(theme.id)}
              aria-pressed={themeId === theme.id}
              className={
                'flex flex-col gap-2 rounded-card border p-3 text-left transition-transform hover:-translate-y-px ' +
                (themeId === theme.id
                  ? 'border-accent-blue ring-2 ring-accent-blue/40'
                  : 'border-hairline')
              }
            >
              <span className={'h-16 w-full rounded-panel bg-gradient-to-br ' + theme.gradient} />
              <span className="text-sm font-bold text-chalk">{theme.label}</span>
              {themeId === theme.id ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent-blue">
                  <CheckCircleIcon className="h-3.5 w-3.5" />
                  Dipakai
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <p className="mt-4 text-xs font-semibold text-chalk-faint">
          Semua tema gratis. Pilihan tema berlaku selama Studio terbuka; kolom tema belum ada di
          database, jadi pilihan ini belum ikut tersimpan ke server.
        </p>
      </Modal>

      {/* --------------------------- Modal katalog tipe --------------------------- */}
      <Modal
        open={tipeOpen}
        onClose={() => setTipeOpen(false)}
        title="Semua tipe soal"
        description="Seluruh tipe bebas dipakai — tidak ada yang dikunci di balik biaya."
        footer={
          <Button variant="brand" onClick={() => setTipeOpen(false)}>
            Selesai
          </Button>
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {TYPE_CATALOG.map((tipe) => {
            const dipakai = tipe.siap && active?.type === tipe.value

            return (
              <button
                key={tipe.value}
                type="button"
                onClick={() => {
                  if (!tipe.siap) {
                    toast.info(
                      'Segera hadir',
                      `Tipe ${tipe.label} sedang dikerjakan dan akan hadir gratis untuk semua pengguna.`
                    )
                    return
                  }
                  changeType(active.id, tipe.value)
                  setTipeOpen(false)
                }}
                aria-disabled={!tipe.siap}
                className={
                  'flex flex-col items-start gap-2 rounded-card border p-3 text-left transition-transform ' +
                  (dipakai
                    ? 'border-accent-blue ring-2 ring-accent-blue/40'
                    : 'border-hairline hover:-translate-y-px hover:border-hairline-strong') +
                  (tipe.siap ? '' : ' opacity-80')
                }
              >
                <ShapeIcon shape={tipe.shape} size={22} color={tipe.color} />
                <span className="text-sm font-bold text-chalk">{tipe.label}</span>
                <span className="text-[11px] leading-snug text-chalk-mute">{tipe.desc}</span>
                {dipakai ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent-blue">
                    <CheckCircleIcon className="h-3.5 w-3.5" />
                    Dipakai di soal ini
                  </span>
                ) : tipe.siap ? (
                  <span className="text-[11px] font-bold text-success">Dapat dipakai</span>
                ) : (
                  <span className="text-[11px] font-bold text-chalk-mute">Segera hadir</span>
                )}
              </button>
            )
          })}
        </div>
      </Modal>

      {/* ------------------------- Modal kuis sudah siap ------------------------- */}
      <Modal
        open={savedOpen}
        onClose={() => setSavedOpen(false)}
        title="Kuis sudah siap"
        description={`${quiz.title} disimpan di server — memilih langkah berikutnya.`}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSavedOpen(false)}>
              Lanjut menyunting
            </Button>
            <Button variant="brand" onClick={() => setSavedOpen(false)}>
              Selesai
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          {!allComplete ? (
            <div className="rounded-panel border border-warning/30 bg-warning/10 px-4 py-3">
              <p className="text-xs font-bold text-warning">
                Masih ada soal yang belum lengkap. Soal tersebut tidak akan tampil saat dimainkan.
              </p>
            </div>
          ) : null}

          <ul className="flex flex-col gap-2">
            <li>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-panel border border-hairline bg-canvas px-4 py-3 text-left transition hover:border-brand/50"
                onClick={() => {
                  setSavedOpen(false)
                  bukaPreview()
                }}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-panel bg-accent-cyan/15 text-accent-cyan">
                  <EyeIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-chalk">Coba demo dulu</span>
                  <span className="block text-xs text-chalk-mute">
                    Jalankan pratinjau jawab-sendiri sebelum tampil di kelas.
                  </span>
                </span>
              </button>
            </li>

            <li>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-panel border border-hairline bg-canvas px-4 py-3 text-left transition hover:border-brand/50"
                onClick={mainkan}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-panel bg-brand/15 text-brand">
                  <RocketIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-chalk">Mulai sesi langsung</span>
                  <span className="block text-xs text-chalk-mute">
                    Tampilkan lobi PIN di layar besar dan panggil peserta bergabung.
                  </span>
                </span>
              </button>
            </li>

            <li>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-panel border border-hairline bg-canvas px-4 py-3 text-left transition hover:border-brand/50"
                onClick={() => {
                  const tautan = `${window.location.origin}/#/join`
                  navigator.clipboard
                    ?.writeText(tautan)
                    .then(() => toast.success('Tautan disalin', tautan))
                    .catch(() =>
                      toast.info(
                        'Salin manual',
                        'Tautan: ' + tautan + ' — tulis sendiri bila papan klip terkunci.'
                      )
                    )
                }}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-panel bg-accent-violet/15 text-accent-violet">
                  <LibraryIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-chalk">Salin tautan gabung</span>
                  <span className="block text-xs text-chalk-mute">
                    Bagikan halaman masuk PIN ke peserta lewat pesan atau papan tulis.
                  </span>
                </span>
              </button>
            </li>
          </ul>
        </div>
      </Modal>

      {/* ------------------------- Konfirmasi ganti kuis kotor ------------------------- */}
      <Modal
        open={Boolean(pendingQuiz)}
        onClose={() => setPendingQuiz(null)}
        title="Perubahan belum disimpan"
        description="Simpan dulu pekerjaan Anda, atau buka kuis lain tanpa menyimpan."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingQuiz(null)}>
              Batalkan
            </Button>
            <Button
              variant="secondary"
              onClick={() => simpan(pendingQuiz?.id)}
              disabled={saving}
              loading={saving}
            >
              Simpan lalu buka
            </Button>
            <Button
              variant="danger"
              onClick={() => pindahKeKuis(pendingQuiz?.id)}
              disabled={saving}
            >
              Buka tanpa menyimpan
            </Button>
          </>
        }
      >
        <p className="text-sm text-chalk-mute">
          Kuis <span className="font-bold text-chalk">{quiz.title || 'tanpa judul'}</span> masih
          memiliki perubahan yang belum dikirim ke server.
        </p>
      </Modal>

      {/* --------------------------------- Modal pratinjau --------------------------------- */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Pratinjau tampilan peserta"
        description="Pratinjau memakai draf saat ini — tidak perlu menyimpan dahulu."
      >
        {previewQuestion ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-pill px-2 py-1 text-xs font-bold text-chalk-mute transition-colors hover:bg-surface-soft hover:text-chalk disabled:opacity-30"
                disabled={previewIndex === 0}
                onClick={() => setPreviewIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeftIcon className="h-3.5 w-3.5" />
                Sebelumnya
              </button>
              <span className="text-xs font-bold text-chalk-faint">
                Soal {previewIndex + 1} dari {quiz.questions.length}
              </span>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-pill px-2 py-1 text-xs font-bold text-chalk-mute transition-colors hover:bg-surface-soft hover:text-chalk disabled:opacity-30"
                disabled={previewIndex >= quiz.questions.length - 1}
                onClick={() => setPreviewIndex((i) => Math.min(quiz.questions.length - 1, i + 1))}
              >
                Berikutnya
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              className={
                'flex flex-col gap-4 rounded-card bg-gradient-to-br p-4 lg:p-6 ' +
                temaAktif(themeId).gradient
              }
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-canvas/25 px-2.5 py-1 text-xs font-extrabold text-chalk">
                  <ClockIcon className="h-3.5 w-3.5" />
                  {previewLeft} detik
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-canvas/25 px-2.5 py-1 text-xs font-extrabold text-chalk">
                  {TYPE_LABEL[previewQuestion.type]}
                </span>
              </div>

              {/* batang waktu mengecil seiring hitungan berjalan */}
              <div className="h-1.5 w-full overflow-hidden rounded-pill bg-canvas/20">
                <div
                  className="h-full rounded-pill bg-accent-coral transition-[width] duration-1000 ease-linear"
                  style={{
                    width: `${
                      previewLeft === null
                        ? 100
                        : Math.max(0, (previewLeft / (Number(previewQuestion.time) || 20)) * 100)
                    }%`,
                  }}
                />
              </div>

              {previewQuestion.media ? (
                <img
                  src={previewQuestion.media}
                  alt="Gambar pertanyaan"
                  className="max-h-52 w-full rounded-panel border border-hairline object-cover"
                />
              ) : null}

              <p className="font-display text-lg font-bold text-chalk">
                {previewQuestion.text || 'Pertanyaan akan tampil di sini'}
              </p>

              {/* ------------------ Petak jawaban pratinjau ------------------ */}
              {previewQuestion.type === 'isian' ? (
                <div className="flex flex-col gap-2">
                  <input
                    value={previewIsian}
                    disabled={previewHasil !== null}
                    onChange={(event) => setPreviewIsian(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') kirimIsianPreview()
                    }}
                    placeholder="Ketik jawaban Anda..."
                    aria-label="Isian jawaban pratinjau"
                    className="h-12 w-full rounded-panel bg-canvas/20 px-4 font-extrabold text-chalk
                      placeholder:font-medium placeholder:opacity-60 focus:outline-none focus:ring-2
                      focus:ring-white/40 disabled:opacity-60"
                  />
                  <Button
                    variant="primary"
                    disabled={!previewIsian.trim() || previewHasil !== null}
                    onClick={kirimIsianPreview}
                  >
                    Kirim jawaban
                  </Button>
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {jawabanTampil(previewQuestion).map((jawaban) => {
                    const slot = jawaban.index
                    const terpilih = previewPicked === slot
                    const selesai = previewHasil !== null

                    return (
                      <AnswerTile
                        key={jawaban.index}
                        slot={slot}
                        label={jawaban.text}
                        variant="button"
                        state={
                          selesai && terpilih && !jawaban.correct
                            ? 'wrong'
                            : selesai && jawaban.correct
                              ? 'correct'
                              : terpilih
                                ? 'selected'
                                : selesai
                                  ? 'dimmed'
                                  : 'idle'
                        }
                        showCorrect={selesai && (terpilih || jawaban.correct)}
                        correct={jawaban.correct}
                        disabled={selesai}
                        onClick={() => pilihDiPreview(jawaban)}
                      />
                    )
                  })}
                </div>
              )}

              {/* ------- Hasil pratinjau: benar / salah / waktu habis ------- */}
              {previewHasil ? (
                <div
                  className={
                    'rounded-panel border px-4 py-3 text-center ' +
                    (previewHasil === 'benar'
                      ? 'border-success/40 bg-success/15'
                      : 'border-danger/40 bg-danger/12')
                  }
                >
                  <p className="text-sm font-extrabold text-chalk">
                    {previewHasil === 'benar'
                      ? 'Jawaban benar!'
                      : previewHasil === 'salah'
                        ? 'Jawaban salah'
                        : 'Waktu habis — jawaban benar diberi tanda.'}
                  </p>
                </div>
              ) : (
                <p className="text-center text-xs font-semibold text-chalk-faint">
                  Tekan salah satu jawaban untuk melihat reaksi benar/salah.
                </p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* --------------------------------- Modal pilih kuis --------------------------------- */}
      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Ganti kuis"
        description="Pilih kuis yang ingin disunting."
        size="md"
      >
        <QuizPicker
          items={daftar}
          activeId={quizId}
          onPick={bukaKuis}
          actionLabel="Buka"
          onCreate={buatKuisBaru}
          createLabel="Buat kuis baru"
        />
      </Modal>
    </div>
  )
}
