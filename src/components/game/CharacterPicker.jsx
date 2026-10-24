import { useId, useState } from 'react'

import Button from '../ui/Button.jsx'
import CharacterAvatar from './CharacterAvatar.jsx'
import { CheckIcon, DiceIcon } from '../common/Icons.jsx'
import { cn } from '../../lib/cn.js'
import {
  AKSESORI,
  CHARACTERS,
  findCharacter,
  pickRandomCharacter,
} from '../../data/karakterPeserta.js'

/**
 * Pemilih tampilan peserta: tab Karakter dan tab Aksesori.
 *
 * Komponen ini hanya berisi isi dialog — bingkai modal, tombol Selesai, dan
 * tombol pensil berada di WaitingPage. Karakter dan aksesori dipilih dari data
 * yang sama dengan CharacterAvatar, jadi tidak ada aset baru yang perlu dimuat.
 */

/* 'jsata' mewakili pilihan tanpa aksesori di CharacterAvatar. */
const OPSI_AKSESORI = AKSESORI.map((item) => ({ ...item, benda: item.id || 'jsata' }))

export default function CharacterPicker({
  value,
  onChange,
  takenIds = [],
  aksesId = null,
  onAksesChange,
}) {
  const [tab, setTab] = useState('karakter')
  const idDasar = useId()

  const karakterSaatIni = findCharacter(value)
  /* Bila sesi belum punya karakter, yang tampil adalah karakter pertama. */
  const idAktif = value || karakterSaatIni.id

  const roll = () => {
    const next = pickRandomCharacter(takenIds)
    onChange?.(next.id)
  }

  const idTabKarakter = `${idDasar}-tab-karakter`
  const idTabAksesori = `${idDasar}-tab-aksesori`
  const idPanelKarakter = `${idDasar}-panel-karakter`
  const idPanelAksesori = `${idDasar}-panel-aksesori`

  return (
    <div className="flex flex-col gap-4">
      {/* Tab bergaya segmented control, seperti pemilih bawaan Kahoot. */}
      <div
        role="tablist"
        aria-label="Pilih tampilan peserta"
        className="mx-auto grid w-full max-w-sm grid-cols-2 gap-1 rounded-panel border border-hairline bg-canvas/60 p-1"
      >
        <button
          type="button"
          role="tab"
          id={idTabKarakter}
          aria-selected={tab === 'karakter'}
          aria-controls={idPanelKarakter}
          onClick={() => setTab('karakter')}
          className={cn(
            'rounded-panel px-4 py-2 text-sm font-bold transition-colors',
            tab === 'karakter'
              ? 'bg-surface-soft text-chalk shadow-card'
              : 'text-chalk-faint hover:text-chalk'
          )}
        >
          Karakter
        </button>
        <button
          type="button"
          role="tab"
          id={idTabAksesori}
          aria-selected={tab === 'aksesori'}
          aria-controls={idPanelAksesori}
          onClick={() => setTab('aksesori')}
          className={cn(
            'rounded-panel px-4 py-2 text-sm font-bold transition-colors',
            tab === 'aksesori'
              ? 'bg-surface-soft text-chalk shadow-card'
              : 'text-chalk-faint hover:text-chalk'
          )}
        >
          Aksesori
        </button>
      </div>

      {tab === 'karakter' ? (
        <div
          role="tabpanel"
          id={idPanelKarakter}
          aria-labelledby={idTabKarakter}
          className="flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-chalk-mute">
              Pilih karakter yang tampil di layar host.
            </p>
            <Button
              size="sm"
              variant="ghost"
              leadingIcon={DiceIcon}
              onClick={roll}
              className="shrink-0"
            >
              Acak
            </Button>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3">
            {CHARACTERS.map((character) => {
              const dipilih = idAktif === character.id
              const terkunci = takenIds.includes(character.id)

              return (
                <button
                  key={character.id}
                  type="button"
                  disabled={terkunci}
                  onClick={() => onChange?.(character.id)}
                  aria-label={
                    terkunci
                      ? `${character.name} sudah dipakai peserta lain`
                      : `Pilih ${character.name}`
                  }
                  aria-pressed={dipilih}
                  className={cn(
                    'relative flex flex-col items-center gap-1 rounded-panel border p-2 transition-colors',
                    dipilih
                      ? 'border-accent-cyan/70 bg-accent-cyan/10'
                      : 'border-hairline hover:border-hairline-strong hover:bg-white/5',
                    terkunci && 'cursor-not-allowed opacity-30'
                  )}
                >
                  <CharacterAvatar
                    character={character}
                    size="sm"
                    selected={dipilih}
                    aksesId="jsata"
                  />
                  <span
                    className={cn(
                      'w-full truncate text-center text-[10px] font-bold',
                      dipilih ? 'text-accent-cyan' : 'text-chalk-faint'
                    )}
                  >
                    {character.name}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div
          role="tabpanel"
          id={idPanelAksesori}
          aria-labelledby={idTabAksesori}
          className="flex flex-col gap-3"
        >
          <p className="text-xs text-chalk-mute">
            Boleh dikosongkan. Pratinjau memakai karakter{' '}
            <span className="font-bold text-chalk-soft">{karakterSaatIni.name}</span>.
          </p>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
            {OPSI_AKSESORI.map((opsi) => {
              const dipilih = (aksesId ?? null) === opsi.id

              return (
                <button
                  key={opsi.label}
                  type="button"
                  onClick={() => onAksesChange?.(opsi.id)}
                  aria-label={dipilih ? `${opsi.label} dipilih` : `Pilih ${opsi.label}`}
                  aria-pressed={dipilih}
                  className={cn(
                    'relative flex flex-col items-center gap-1 rounded-panel border p-2 pt-3 transition-colors',
                    dipilih
                      ? 'border-accent-cyan/70 bg-accent-cyan/10'
                      : 'border-hairline hover:border-hairline-strong hover:bg-white/5'
                  )}
                >
                  <CharacterAvatar
                    character={{ ...karakterSaatIni, akses: undefined }}
                    size="sm"
                    aksesId={opsi.benda}
                  />
                  <span
                    className={cn(
                      'w-full truncate text-center text-[10px] font-bold',
                      dipilih ? 'text-accent-cyan' : 'text-chalk-faint'
                    )}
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
        </div>
      )}
    </div>
  )
}
