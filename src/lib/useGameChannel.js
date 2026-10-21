import { useEffect, useRef, useState } from 'react'

import { supabase } from './supabase.js'

/**
 * Langganan satu sesi permainan lewat Supabase Realtime.
 *
 * TIGA MEKANISME YANG DIPAKAI, dan alasan masing-masing:
 *
 *   Presence          Peserta yang benar-benar terhubung. Dipakai host untuk
 *                     menampilkan jumlah orang di lobi secara langsung.
 *   Postgres Changes  Perubahan tabel game_players dan game_answers. Dipakai
 *                     host untuk melihat peserta bergabung dan jawaban masuk.
 *   Broadcast         Pesan langsung antar-klien dengan latensi paling rendah.
 *                     Dipakai host untuk memberi tahu peserta bahwa soal
 *                     berikutnya sudah dimulai.
 *
 * `handlers` disimpan di dalam ref supaya perubahan fungsi dari pemanggil
 * TIDAK memicu langganan ulang — langganan ulang terus-menerus membuat
 * koneksi terputus-putus dan event bisa terlewat.
 */
export default function useGameChannel(sessionId, handlers = {}) {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  const channelRef = useRef(null)
  const [connected, setConnected] = useState(false)
  const [presenceCount, setPresenceCount] = useState(0)

  useEffect(() => {
    if (!supabase || !sessionId) return undefined

    const channel = supabase.channel(`session:${sessionId}`, {
      config: { presence: { key: handlersRef.current.presenceKey } },
    })

    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'game_players',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => handlersRef.current.onPlayerJoined?.(payload.new)
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'game_answers',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => handlersRef.current.onAnswer?.(payload.new)
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_sessions',
          filter: `id=eq.${sessionId}`,
        },
        (payload) => handlersRef.current.onSessionChange?.(payload.new)
      )
      .on('broadcast', { event: 'state' }, (message) =>
        handlersRef.current.onBroadcast?.(message.payload)
      )
      .on('broadcast', { event: 'reaction' }, (message) =>
        handlersRef.current.onReaction?.(message.payload)
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        setPresenceCount(Object.keys(state).length)
      })
      .subscribe((status) => setConnected(status === 'SUBSCRIBED'))

    channelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
      channelRef.current = null
      setConnected(false)
      setPresenceCount(0)
    }
  }, [sessionId])

  /** Mengirim pesan Broadcast ke seluruh penghuni kanal. */
  const send = (event, payload) => {
    channelRef.current?.send({ type: 'broadcast', event, payload })
  }

  /** Menandai kehadiran. Dipakai peserta agar terhitung di Presence. */
  const track = (meta) => {
    channelRef.current?.track(meta)
  }

  return { connected, presenceCount, send, track }
}
