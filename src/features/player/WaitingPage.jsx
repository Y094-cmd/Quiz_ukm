import { useEffect, useRef, useState } from 'react'

import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Modal from '../../components/ui/Modal.jsx'
import BrandLoader from '../../components/common/BrandLoader.jsx'
import { PencilIcon } from '../../components/common/Icons.jsx'
import CharacterAvatar from '../../components/game/CharacterAvatar.jsx'
import CharacterPicker from '../../components/game/CharacterPicker.jsx'
import ReactionBar from '../../components/game/ReactionBar.jsx'
import ReactionLayer from '../../components/game/ReactionLayer.jsx'
import toast from '../../components/ui/toast.js'
import { CHARACTERS, findCharacter } from '../../data/karakterPeserta.js'
import { getSession, updatePlayerCharacter } from '../../data/api/game.js'
import { bacaAksesoriPeserta, bacaSesiPeserta, hapusSesiPeserta, simpanAksesoriPeserta, simpanSesiPeserta } from '../../lib/pesertaSesi.js'
import useGameChannel from '../../lib/useGameChannel.js'
import useReaksi from '../../lib/useReaksi.js'

/**
 * Ruang tunggu peserta — halaman TERPISAH dari halaman menjawab soal.
 *
 * Peserta melihat nama dan karakter mereka, bisa menggantinya, dan melihat
 * berapa peserta yang sudah siap. Begitu host menekan Mulai, peserta
 * dipindahkan otomatis ke halaman soal.
 *
 * CATATAN: jumlah peserta diambil dari Presence Realtime, bukan dari daftar
 * peserta. Peserta memang TIDAK boleh melihat daftar peserta lain (Row Level
 * Security hanya mengizinkan mereka membaca barisnya sendiri) — dan memang
 * begitu perilaku Kahoot: daftar lengkap hanya tampil di layar host.
 */
export default function WaitingPage({ navigate }) {
  const [sesi] = useState(() => bacaSesiPeserta())
  const [status, setStatus] = useState('lobby')
  const [characterId, setCharacterId] = useState(sesi?.characterId || null)
  /* Aksesori terpisah dari karakter; bawaan kosong (polos). */
  const [aksesId, setAksesId] = useState(() => bacaAksesoriPeserta())
  const [ubahTerbuka, setUbahTerbuka] = useState(false)
  const { daftar: reaksi, tambah: tambahReaksi } = useReaksi()

  /*
   * Ketukan cepat pada pemilih karakter bisa tiba tidak berurutan. Setiap
   * pilihan diantrekan supaya yang terakhir diklik juga yang terakhir
   * tersimpan di server.
   */
  const antreanKarakter = useRef(Promise.resolve())
  const infoMigrasiTampil = useRef(false)
  const aktifRef = useRef(true)

  useEffect(() => {
    aktifRef.current = true
    return () => {
      aktifRef.current = false
    }
  }, [])

  /*
   * Host menonaktifkan karakter? Peserta tanpa avatar: hanya nama yang
   * tampil di layar host (prefs.karakter === false dari kolom prefs sesi).
   */
  const karakterMati = sesi?.pengaturan?.karakter === false

  const character = findCharacter(characterId)

  const pindah = (tujuan) => {
    if (typeof navigate === 'function') navigate(tujuan)
    else window.location.hash = `/${tujuan}`
  }

  /* Belum punya sesi? Kembalikan ke halaman masuk peserta. */
  useEffect(() => {
    if (!sesi) pindah('join')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesi])

  /*
   * Status sesi diperiksa BERULANG, bukan hanya sekali.
   *
   * Realtime (onSessionChange di bawah) tetap dipakai agar perpindahan terasa
   * seketika. Tetapi pengujian nyata menunjukkan langganan Realtime tidak
   * selalu bertahan — kanal bisa tertutup tanpa diketahui aplikasi, sehingga
   * peserta menetap di ruang tunggu selamanya walau host sudah memulai.
   * Penghitungan berulang dua detik sekali adalah jaringan pengaman: kecil
   * (satu baris sesi), dan memastikan peserta tidak pernah tertinggal.
   */
  useEffect(() => {
    if (!sesi) return undefined

    let aktif = true

    const periksa = () => {
      getSession(sesi.sessionId)
        .then((row) => {
          if (aktif && row?.status) setStatus(row.status)
        })
        .catch(() => {
          /* kegagalan sesaat tidak mengubah apa pun; digaulang nanti */
        })
    }

    periksa()
    const timer = window.setInterval(periksa, 2000)

    return () => {
      aktif = false
      window.clearInterval(timer)
    }
  }, [sesi])

  /* Langganan Realtime: kehadiran peserta, host memulai, dan reaksi emoji. */
  const { connected, presenceCount, send } = useGameChannel(sesi?.sessionId || null, {
    presenceKey: sesi?.playerId || undefined,
    onSessionChange: (row) => setStatus(row.status),
    onReaction: tambahReaksi,
  })

  const kirimReaksi = (emoji) => {
    if (!sesi) return
    const id = `${sesi.playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    tambahReaksi({ emoji, id })
    send('reaction', { emoji, id })
  }

  /* Begitu host memulai, pindah ke halaman soal. */
  useEffect(() => {
    if (!sesi) return
    if (status === 'lobby') return
    pindah('play')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, sesi])

  const gantiKarakter = (id) => {
    if (id === characterId) return

    setCharacterId(id)
    simpanSesiPeserta({ ...sesi, characterId: id })

    /*
     * Pilihan lokal langsung dipakai agar UI responsif. Sinkronisasi server
     * berjalan di antrean; kegagalannya tidak membatalkan pilihan peserta.
     */
    antreanKarakter.current = antreanKarakter.current
      .then(() => updatePlayerCharacter(sesi.sessionId, id))
      .then((tersimpan) => {
        if (!aktifRef.current || tersimpan !== false || infoMigrasiTampil.current) return
        infoMigrasiTampil.current = true
        toast.warning(
          'Karakter tersimpan di perangkat',
          'Sinkronisasi karakter ke server belum aktif. Layar host baru menampilkannya setelah migrasi 0012 dijalankan.'
        )
      })
      .catch((issue) => {
        if (!aktifRef.current) return
        toast.error(
          'Gagal menyimpan karakter ke server',
          issue?.message || 'Pilihan tetap tersimpan di perangkat ini. Coba lagi sebentar lagi.'
        )
      })
  }

  const keluar = () => {
    hapusSesiPeserta()
    pindah('join')
  }

  /* Pilihan aksesori hanya kosmetik lokal — tidak menyentuh kontrak server. */
  const gantiAksesori = (id) => {
    if ((id ?? null) === aksesId) return

    setAksesId(id)
    simpanAksesoriPeserta(id)
  }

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
      <ReactionBar onKirim={kirimReaksi} />

      <header className="relative z-10 flex h-14 shrink-0 items-center gap-3 border-b border-hairline bg-canvas/85 px-gutter backdrop-blur-md">
        <span className="text-pin text-xs text-accent-cyan">{sesi.pin}</span>
        <span className="hidden truncate text-xs font-bold text-chalk-faint sm:block">
          {sesi.quizTitle}
        </span>
        <span className="ml-auto flex items-center gap-2">
          <Badge tone={connected ? 'success' : 'warning'} size="sm" dot>
            {connected ? 'Terhubung' : 'Menghubungkan'}
          </Badge>
        </span>
      </header>

      <main className="relative z-10 flex flex-1 flex-col gap-6 px-gutter pt-6 pb-24">
        <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 text-center">
          {karakterMati ? (
            <span className="grid h-64 w-full max-w-xs place-items-center rounded-panel border border-hairline bg-surface/80">
              <span className="grid h-24 w-24 place-items-center rounded-full bg-accent-violet font-display text-4xl font-black text-white">
                {sesi.nickname.slice(0, 2).toUpperCase()}
              </span>
            </span>
          ) : (
            <div className="w-full max-w-xs">
              <div className="relative flex h-72 w-full items-center justify-center overflow-hidden rounded-card border border-hairline bg-gradient-to-br from-accent-violet/30 via-surface to-surface shadow-card">
                <span className="pointer-events-none absolute inset-0 cyber-grid opacity-25" />
                <div className="animate-float">
                  <CharacterAvatar character={character} size="xl" aksesId={aksesId} />
                </div>

                <button
                  type="button"
                  onClick={() => setUbahTerbuka(true)}
                  aria-label="Ubah karakter dan aksesori"
                  title="Ubah karakter dan aksesori"
                  className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-canvas/75 text-chalk shadow-card backdrop-blur transition-colors hover:bg-surface-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-blue"
                >
                  <PencilIcon className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-[11px] font-semibold text-chalk-faint">
                Ketuk pensil untuk mengganti karakter atau aksesori.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-bold text-chalk">{sesi.nickname}</h1>
            <p className="text-sm text-chalk-mute">
              Kamu sudah masuk! Lihat layar utama untuk melihat namamu.
            </p>
          </div>

          <Badge tone="cyan" dot>
            Menunggu host memulai
          </Badge>
        </div>

        <Card padding="lg" className="mx-auto w-full max-w-lg">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <p className="text-xs font-bold uppercase tracking-wider text-chalk-faint">
                Peserta siap
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-accent-cyan">
                {Math.max(presenceCount, 1)}
              </p>
            </div>
            <p className="max-w-[16rem] text-right text-xs text-chalk-mute">
              Daftar lengkap peserta tampil di layar host. Bagikan PIN agar yang lain ikut bergabung.
            </p>
          </div>
        </Card>

        <div className="mx-auto w-full max-w-lg">
          <Button variant="ghost" full onClick={keluar}>
            Keluar dari ruang tunggu
          </Button>
        </div>
      </main>

      <footer className="relative z-10 border-t border-hairline px-gutter py-3 text-center">
        <p className="text-[11px] font-semibold text-chalk-faint">
          {CHARACTERS.length} karakter · skor dihitung server
        </p>
      </footer>

      <Modal
        open={ubahTerbuka && !karakterMati}
        onClose={() => setUbahTerbuka(false)}
        title="Ubah tampilan"
        description="Pilih karakter dan aksesori untuk dirimu."
        size="lg"
        footer={
          <Button variant="brand" full onClick={() => setUbahTerbuka(false)}>
            Selesai
          </Button>
        }
      >
        <CharacterPicker
          value={characterId}
          onChange={gantiKarakter}
          aksesId={aksesId}
          onAksesChange={gantiAksesori}
          takenIds={[]}
        />
      </Modal>
    </div>
  )
}
