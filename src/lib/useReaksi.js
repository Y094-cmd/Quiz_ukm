import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Daftar reaksi emoji yang boleh dikirim lewat Broadcast.
 *
 * Hanya emoji di daftar ini yang diterima, sehingga payload Realtime tidak
 * bisa dipakai untuk menampilkan teks sembarang di layar host.
 */
export const EMOJI_REAKSI = ['❤️', '🔥', '👏', '😂', '😮', '😢']

const BOLEH = new Set(EMOJI_REAKSI)
const MAKSIMAL = 28

export default function useReaksi() {
  const [daftar, setDaftar] = useState([])
  const nomorRef = useRef(0)
  const terlihatRef = useRef(new Set())
  const timerRef = useRef([])

  useEffect(() => {
    return () => {
      timerRef.current.forEach((timer) => window.clearTimeout(timer))
      timerRef.current = []
    }
  }, [])

  const tambah = useCallback((payload) => {
    const emoji = typeof payload === 'string' ? payload : payload?.emoji
    const kunci = typeof payload === 'object' ? payload?.id : null

    if (!BOLEH.has(emoji)) return

    /* Pesan Broadcast bisa sampai kembali ke pengirim — cegah tampil ganda. */
    if (kunci) {
      if (terlihatRef.current.has(kunci)) return
      terlihatRef.current.add(kunci)
      if (terlihatRef.current.size > 300) terlihatRef.current.clear()
    }

    nomorRef.current += 1
    const id = nomorRef.current
    const durasi = 2200 + Math.random() * 900

    const item = {
      id,
      emoji,
      left: 8 + Math.random() * 84,
      arah: `${Math.round((Math.random() - 0.5) * 140)}px`,
      durasi: `${Math.round(durasi)}ms`,
    }

    setDaftar((current) => [...current.slice(-(MAKSIMAL - 1)), item])

    const timer = window.setTimeout(() => {
      setDaftar((current) => current.filter((reaksi) => reaksi.id !== id))
      timerRef.current = timerRef.current.filter((item) => item !== timer)
    }, durasi + 120)
    timerRef.current.push(timer)
  }, [])

  return { daftar, tambah }
}
