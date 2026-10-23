import { useMemo, useState } from 'react'

import Button from '../ui/Button.jsx'
import Card from '../ui/Card.jsx'
import CharacterAvatar from './CharacterAvatar.jsx'
import { CheckIcon, DiceIcon } from '../common/Icons.jsx'
import { CHARACTERS, AKSESORI, findCharacter, pickRandomCharacter } from '../../data/karakterPeserta.js'

/**
 * ============================================================================
 * Dua menu terpisah: (1) Pilih karakter, (2) Pilih aksesori.
 * ============================================================================
 * Karakter TIDAK lagi membawa kelengkapan menyatunya — grid karakter tampil
 * polos, lalu aksesori dipilih di menu kedua (bawaan: kosong). Pratinjau tiap
 * opsi aksesori memakai karakter yang sedang dipilih supaya peserta langsung
 * melihat hasil akhirnya.
 */

/* Opsi aksesori yang tampil di menu kedua. 'polos' mewakili pilihan kosong. */
const OPSI_AKSESORI = AKSESORI.map((item) => ({ ...item, benda: item.id || 'jsata' }))

export default function CharacterPicker({
  value,
  onChange,
  takenIds = [],
  onConfirm,
  confirmLabel = 'Pakai karakter ini',
  aksesId = null,
  onAksesChange,
}) {
  const [query, setQuery] = useState('')

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return CHARACTERS
    return CHARACTERS.filter((item) => item.name.toLowerCase().includes(keyword))
  }, [query])

  const roll = () => {
    const next = pickRandomCharacter(takenIds)
    onChange?.(next.id)
  }

  /* Karakter rujukan untuk pratinjau aksesori (fallback karakter pertama). */
  const karakterSaatIni = findCharacter(value)

  return (
    <>
      {/* ============================ MENU 1: KARAKTER ========================= */}
      <Card padding="lg" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-chalk">Pilih karakter</h3>
          <span className="text-xs text-chalk-faint">
            {CHARACTERS.length} karakter · tampil polos (aksesori dipilih di menu bawah)
          </span>
          <Button size="sm" variant="ghost" leadingIcon={DiceIcon} className="ml-auto" onClick={roll}>
            Acak lagi
          </Button>
        </div>

        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari karakter..."
          aria-label="Cari karakter"
          className="h-10 w-full rounded-panel border border-hairline bg-surface-soft px-4 text-sm
            font-semibold text-chalk placeholder:text-chalk-faint
            focus:border-accent-blue focus:outline-none focus:ring-2 focus:ring-accent-blue/45"
        />

        {visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-chalk-faint">
            Tidak ada karakter yang cocok dengan &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <div className="dark-scroll grid max-h-64 grid-cols-4 gap-3 overflow-y-auto pr-1 sm:grid-cols-6">
            {visible.map((character) => {
              const isTaken = takenIds.includes(character.id)
              return (
                <button
                  key={character.id}
                  type="button"
                  disabled={isTaken}
                  onClick={() => onChange?.(character.id)}
                  aria-label={
                    isTaken
                      ? `${character.name} sudah dipakai peserta lain`
                      : `Pilih ${character.name}`
                  }
                  aria-pressed={value === character.id}
                  className={
                    'flex flex-col items-center gap-1 rounded-panel p-1 transition-opacity ' +
                    (isTaken ? 'cursor-not-allowed opacity-30' : 'hover:bg-white/5')
                  }
                >
                  {/* Grid menampilkan wajah polos — aksesori jadi menu terpisah */}
                  <CharacterAvatar
                    character={character}
                    size="xs"
                    selected={value === character.id}
                    aksesId="jsata"
                  />
                  <span className="w-full truncate text-center text-[10px] font-bold text-chalk-faint">
                    {character.name}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {onConfirm ? (
          <Button variant="brand" full onClick={onConfirm}>
            {confirmLabel}
          </Button>
        ) : null}
      </Card>

      {/* ============================ MENU 2: AKSESORI ========================= */}
      <Card padding="lg" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-chalk">Pilih aksesori</h3>
          <span className="text-xs text-chalk-faint">
            Terpisah dari karakter — boleh dibiarkan kosong
          </span>
        </div>

        <div className="dark-scroll grid grid-cols-3 gap-3 overflow-y-auto pr-1 sm:grid-cols-6">
          {OPSI_AKSESORI.map((opsi) => {
            const dipilih = (aksesId ?? null) === opsi.id
            return (
              <button
                key={opsi.label}
                type="button"
                onClick={() => onAksesChange?.(opsi.id)}
                aria-label={dipilih ? `${opsi.label} dipilih` : `Pilih ${opsi.label}`}
                aria-pressed={dipilih}
                className={
                  'relative flex flex-col items-center gap-1 rounded-panel border p-2 pt-3 transition-colors ' +
                  (dipilih
                    ? 'border-accent-cyan/70 bg-accent-cyan/10'
                    : 'border-hairline hover:bg-white/5')
                }
              >
                <CharacterAvatar
                  character={{ ...karakterSaatIni, akses: undefined }}
                  size="xs"
                  aksesId={opsi.benda}
                />
                <span
                  className={
                    'w-full truncate text-center text-[10px] font-bold ' +
                    (dipilih ? 'text-accent-cyan' : 'text-chalk-faint')
                  }
                >
                  {opsi.label}
                </span>
                {dipilih ? (
                  <CheckIcon className="absolute right-1 top-1 h-3.5 w-3.5 text-accent-cyan" />
                ) : null}
              </button>
            )
          })}
        </div>

        <p className="text-[11px] leading-relaxed text-chalk-faint">
          Pratinjau memakai karakter yang sedang kamu pilih ({' '}
          <span className="font-bold text-chalk-soft">{karakterSaatIni.name}</span>). Pilihan
          menyimpan di perangkat dan langsung terpasang.
        </p>
      </Card>
    </>
  )
}
