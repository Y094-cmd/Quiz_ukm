import { useEffect, useState } from 'react'

import { requireClient, supabase, isSupabaseConfigured } from './supabase.js'

/**
 * Otentikasi lewat Supabase Auth.
 *
 * Dua jenis pengguna:
 *   - Pengajar  : mendaftar dengan email + kata sandi (atau Google)
 *   - Peserta   : MASUK ANONIM, tanpa akun, tetapi tetap punya auth.uid()
 *                 sendiri sehingga RLS dapat membatasi aksesnya
 *
 * Seluruh fungsi di sini mengembalikan data atau melempar Error dengan pesan
 * yang sudah siap ditampilkan ke pengguna.
 */

/* ------------------------------- Pengajar ------------------------------- */

export async function signUpWithEmail(email, password, metadata = {}) {
  const client = requireClient()
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: { data: metadata },
  })
  if (error) throw new Error(terjemahkan(error.message))
  return data
}

export async function signInWithEmail(email, password) {
  const client = requireClient()
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw new Error(terjemahkan(error.message))
  return data
}

/**
 * Memulai masuk dengan Google.
 *
 * PENTING soal tujuan pengalihan.
 * Aplikasi ini memakai routing hash (#/dashboard). Bila redirectTo hanya berisi
 * alamat asal tanpa hash, setelah login pengguna mendarat di beranda — atau
 * lebih buruk, potongan URL balikan Supabase terbaca sebagai nama halaman dan
 * memunculkan 404. Karena itu tujuan bawaannya sudah menyertakan #/dashboard.
 */
export async function signInWithGoogle(redirectTo, tujuanSetelahMasuk = 'dashboard') {
  const client = requireClient()
  const tujuan = redirectTo || `${window.location.origin}/#/${tujuanSetelahMasuk}`

  // Simpan tujuan lebih dulu: bila server mengabaikan tujuan pengalihan,
  // aplikasi tetap tahu ke mana pengguna harus dikembalikan.
  simpanTujuanTertunda(tujuanSetelahMasuk)

  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: tujuan },
  })
  if (error) throw new Error(terjemahkan(error.message))
  return data
}

export async function sendPasswordReset(email) {
  const client = requireClient()
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/#/login`,
  })
  if (error) throw new Error(terjemahkan(error.message))
  return true
}

export async function signOut() {
  const client = requireClient()
  const { error } = await client.auth.signOut()
  if (error) throw new Error(terjemahkan(error.message))
}

/* --------------------------- Tujuan tertunda --------------------------- */

/**
 * Menyimpan halaman yang ingin dibuka pengguna SEBELUM dialihkan ke penyedia
 * identitas, lalu membacanya kembali setelah mereka kembali.
 *
 * MENGAPA PERLU
 * -------------
 * Bila Supabase menganggap tujuan pengalihan tidak cocok dengan daftar
 * izinnya, ia memakai Site URL sebagai gantinya — dan hash tujuan ikut
 * hilang, sehingga pengguna mendarat di beranda alih-alih halaman yang tadi
 * ingin dibuka. Menyimpan tujuan di perangkat membuat hal itu tidak lagi
 * bergantung pada perilaku server.
 */
const TUJUAN_KEY = 'codelabz-quiz-tujuan-tertunda'

export function simpanTujuanTertunda(route) {
  try {
    window.localStorage.setItem(TUJUAN_KEY, String(route))
  } catch {
    // Mode privat dapat menolak localStorage — bukan alasan menggagalkan masuk.
  }
}

/** Membaca sekaligus menghapus tujuan tertunda (sekali pakai). */
export function ambilTujuanTertunda() {
  try {
    const nilai = window.localStorage.getItem(TUJUAN_KEY)
    if (nilai) window.localStorage.removeItem(TUJUAN_KEY)
    return nilai || null
  } catch {
    return null
  }
}

/* -------------------------------- Peserta -------------------------------- */

/**
 * Masuk anonim untuk peserta.
 *
 * Bila peramban sudah punya sesi anonim, sesi itu dipakai ulang agar peserta
 * yang menyegarkan halaman tidak kehilangan identitasnya di tengah permainan.
 */
export async function signInAnonymously() {
  const client = requireClient()

  const { data: existing } = await client.auth.getSession()
  if (existing?.session?.user) return existing.session.user

  const { data, error } = await client.auth.signInAnonymously()
  if (error) throw new Error(terjemahkan(error.message))
  return data.user
}

/* --------------------------------- Sesi --------------------------------- */

export async function getCurrentUser() {
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data?.user || null
}

/**
 * Hook sesi. Mengembalikan:
 *   loading  true sampai sesi pertama selesai dibaca
 *   user     pengguna aktif, atau null
 *   isAnonymous  true bila pengguna masuk sebagai peserta tanpa akun
 */
export function useAuthSession() {
  const [state, setState] = useState({
    loading: isSupabaseConfigured,
    user: null,
    isAnonymous: false,
  })

  useEffect(() => {
    if (!supabase) return undefined

    let active = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        const user = data?.session?.user || null
        setState({
          loading: false,
          user,
          isAnonymous: Boolean(user?.is_anonymous),
        })
      })
      .catch(() => {
        if (active) setState({ loading: false, user: null, isAnonymous: false })
      })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user || null
      setState({
        loading: false,
        user,
        isAnonymous: Boolean(user?.is_anonymous),
      })
    })

    return () => {
      active = false
      subscription?.subscription?.unsubscribe?.()
    }
  }, [])

  return state
}

/**
 * Nama tampilan pengguna yang sedang masuk.
 *
 * Sumber utama: tabel `profiles`. Sementara data belum tiba, dipakai metadata
 * sesi — termasuk `full_name`/`name` dari Google — supaya sapaan tidak jatuh
 * ke awalan email.
 */
export function useDisplayName() {
  const { user, loading } = useAuthSession()

  /* Nama cepat dari sesi — tampil seketika tanpa menunggu jaringan. */
  const meta = user?.user_metadata || {}
  const fallback =
    meta.display_name || meta.full_name || meta.name || user?.email?.split('@')[0] || 'Pengguna'

  const [dariProfil, setDariProfil] = useState(null)

  useEffect(() => {
    let aktif = true
    setDariProfil(null)

    if (!user || user.is_anonymous || !supabase) return undefined

    supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (aktif && data?.display_name) setDariProfil(data.display_name)
      })
      .catch(() => {
        /* Data fallback metadata cukup dipakai bila pembacaan gagal. */
      })

    return () => {
      aktif = false
    }
  }, [user?.id])

  const nama = dariProfil || fallback
  return { name: nama, loading }
}

/**
 * Status admin pengguna aktif.
 *
 * `is_admin` dibaca dari tabel profiles. Bila kolom belum ada (migrasi 0014
 * belum dijalankan), status jatuh ke false — halaman admin tidak muncul dan
 * seluruh RPC admin memang belum tersedia.
 */
export function useAdminStatus() {
  const { user, loading } = useAuthSession()
  const [state, setState] = useState({ loading: true, isAdmin: false })

  useEffect(() => {
    let aktif = true

    if (loading) return undefined
    if (!user || user.is_anonymous || !supabase) {
      setState({ loading: false, isAdmin: false })
      return undefined
    }

    setState({ loading: true, isAdmin: false })
    supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (aktif) setState({ loading: false, isAdmin: !error && Boolean(data?.is_admin) })
      })
      .catch(() => {
        if (aktif) setState({ loading: false, isAdmin: false })
      })

    return () => {
      aktif = false
    }
  }, [user?.id, user?.is_anonymous, loading])

  return state
}

/* ----------------------------- Penyedia aktif ----------------------------- */

/**
 * Memeriksa penyedia login yang BENAR-BENAR aktif pada proyek Supabase.
 *
 * MENGAPA INI PERLU
 * -----------------
 * Bila tombol Google ditampilkan padahal provider Google belum diaktifkan,
 * menekannya akan membawa pengguna ke halaman galat mentah dari Supabase:
 *
 *   {"code":400,"error_code":"validation_failed",
 *    "msg":"Unsupported provider: provider is not enabled"}
 *
 * Pengguna tidak bisa berbuat apa-apa di halaman itu. Lebih baik tombolnya
 * tidak ditampilkan sampai providernya benar-benar siap.
 *
 * Endpoint /auth/v1/settings dapat diakses memakai kunci anon dan memang
 * dirancang untuk keperluan seperti ini.
 */
export async function getEnabledProviders() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY

  if (!url || !key) return { google: false, email: false, loaded: true }

  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    })
    if (!response.ok) return { google: false, email: true, loaded: true }

    const data = await response.json()
    return {
      google: Boolean(data?.external?.google),
      email: Boolean(data?.external?.email),
      loaded: true,
    }
  } catch {
    // Bila pemeriksaan gagal, jangan tampilkan tombol pihak ketiga.
    return { google: false, email: true, loaded: true }
  }
}

/** Hook penyedia aktif. `loaded` false berarti pemeriksaan belum selesai. */
export function useEnabledProviders() {
  const [state, setState] = useState({ google: false, email: true, loaded: false })

  useEffect(() => {
    let active = true
    getEnabledProviders().then((result) => {
      if (active) setState(result)
    })
    return () => {
      active = false
    }
  }, [])

  return state
}

/* ------------------------------- Bantuan ------------------------------- */

/** Mengubah pesan galat Supabase (Inggris) menjadi kalimat Indonesia. */
function terjemahkan(message = '') {
  const text = message.toLowerCase()

  if (text.includes('invalid login credentials')) return 'Email atau kata sandi salah.'
  if (text.includes('email not confirmed')) return 'Email belum dikonfirmasi. Periksa kotak masuk Anda.'
  if (text.includes('user already registered')) return 'Email ini sudah terdaftar.'
  if (text.includes('password should be at least')) return 'Kata sandi minimal 6 karakter.'
  if (text.includes('anonymous sign-ins are disabled'))
    return 'Masuk anonim belum diaktifkan pada proyek Supabase.'
  if (text.includes('rate limit') || text.includes('too many requests'))
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  if (text.includes('failed to fetch') || text.includes('networkerror'))
    return 'Tidak dapat menghubungi server. Periksa koneksi internet Anda.'

  return message || 'Terjadi kesalahan yang tidak dikenali.'
}

export default {
  signUpWithEmail,
  signInWithEmail,
  signInWithGoogle,
  sendPasswordReset,
  signOut,
  signInAnonymously,
  getCurrentUser,
  getEnabledProviders,
  simpanTujuanTertunda,
  ambilTujuanTertunda,
  useDisplayName,
  useEnabledProviders,
  useAuthSession,
  useAdminStatus,
}
