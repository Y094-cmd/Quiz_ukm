import { useMemo, useState } from 'react'

import Button from '../ui/Button.jsx'
import Card from '../ui/Card.jsx'
import CharacterAvatar from './CharacterAvatar.jsx'
import { CHARACTERS, pickRandomCharacter } from '../../data/mock/charactersMock.js'
import { DiceIcon } from '../common/Icons.jsx'

/**
 * Pemilihan karakter peserta.
 *
 * Peserta mendapat karakter acak saat bergabung, dan boleh menggantinya di
 * sini. Grid menampilkan seluruh 30 karakter; karakter yang sudah dipakai
 * peserta lain pada sesi yang sama ditandai agar tidak bertabrakan.
 */
export default function CharacterPicker({
  value,
  onChange,
  takenIds = [],
  onConfirm,
  confirmLabel = 'Pakai karakter ini',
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

  return (
    <Card padding="lg" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold text-chalk">Pilih karakter</h3>
        <span className="text-xs text-chalk-faint">
          {CHARACTERS.length} karakter tersedia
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
                <CharacterAvatar
                  character={character}
                  size="xs"
                  selected={value === character.id}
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
  )
}
