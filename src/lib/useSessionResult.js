import { useEffect, useState } from 'react'

import { getSessionDetail, listSessionQuestions, getLeaderboard } from '../data/api/game.js'
import { isSupabaseConfigured } from './supabase.js'

/**
 * Konteks sesi untuk halaman hasil (Hasil Soal, Peringkat, Podium).
 *
 * MENGAPA INI PERLU
 * -----------------
 * Halaman-halaman ini bisa dibuka langsung lewat alamat, misalnya
 * `#/result?session=<uuid>&q=2`. Tanpa hook ini setiap halaman harus menulis
 * sendiri logika yang sama: mencari id sesi, mengambil PIN, judul kuis,
 * jumlah soal, daftar soal, dan papan peringkat.
 *
 * Sesi aktif terakhir juga disimpan di sessionStorage supaya host yang
 * memuat ulang halaman tetap kembali ke sesi yang sama, bukan ke sesi baru.
 */

const STORAGE_KEY = 'codelabz-sesi-aktif'

/** Menyimpan id sesi yang sedang berjalan, agar tahan muat ulang halaman. */
export function ingatSesi(sessionId) {
  try {
    if (sessionId) sessionStorage.setItem(STORAGE_KEY, sessionId)
    else sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    /* sessionStorage bisa diblokir; bukan alasan untuk menghentikan permainan */
  }
}

/** Membaca id sesi yang terakhir disimpan. */
export function sesiTersimpan() {
  try {
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * Mengambil seluruh konteks satu sesi.
 *
 * Mengembalikan:
 *   detail      PIN, judul kuis, jumlah soal, jumlah peserta, tahap
 *   questions   daftar soal beserta jawaban benar (bila sudah dibuka server)
 *   players     papan peringkat dari server
 *   loading     true sampai pembacaan pertama selesai
 *   error       Error bila sesi tidak ditemukan atau bukan milik pengguna
 */
export default function useSessionResult(sessionId) {
  const [state, setState] = useState({
    loading: true,
    error: null,
    detail: null,
    questions: [],
    players: [],
  })

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setState({
        loading: false,
        error: new Error('Supabase belum dikonfigurasi.'),
        detail: null,
        questions: [],
        players: [],
      })
      return undefined
    }

    if (!sessionId) {
      setState({ loading: false, error: null, detail: null, questions: [], players: [] })
      return undefined
    }

    let active = true
    setState((current) => ({ ...current, loading: true, error: null }))

    Promise.all([
      getSessionDetail(sessionId),
      listSessionQuestions(sessionId).catch(() => []),
      getLeaderboard(sessionId).catch(() => []),
    ])
      .then(([detail, questions, players]) => {
        if (!active) return
        if (!detail) {
          setState({
            loading: false,
            error: new Error('Sesi tidak ditemukan atau sudah berakhir.'),
            detail: null,
            questions: [],
            players: [],
          })
          return
        }
        setState({ loading: false, error: null, detail, questions, players })
      })
      .catch((issue) => {
        if (active) {
          setState({ loading: false, error: issue, detail: null, questions: [], players: [] })
        }
      })

    return () => {
      active = false
    }
  }, [sessionId])

  return state
}
