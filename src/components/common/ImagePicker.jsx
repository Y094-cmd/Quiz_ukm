import { useRef, useState } from 'react'

import { cn } from '../../lib/cn.js'
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES, readImageFile } from '../../lib/imageFile.js'
import { CloseIcon, ImageIcon } from './Icons.jsx'
import IconButton from '../ui/IconButton.jsx'

/**
 * Pemilih gambar dengan pratinjau.
 *
 * Berkas dibaca menjadi data URL di sisi klien sehingga tidak memerlukan
 * server. Batas ukuran dan jenis berkas divalidasi sebelum dibaca agar
 * pengguna mendapat pesan yang jelas, bukan kegagalan senyap.
 */
export default function ImagePicker({
  id,
  label,
  value = null,
  onChange,
  hint,
  height = 'h-44',
  className = '',
}) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')

  const pick = async (file) => {
    try {
      const dataUrl = await readImageFile(file)
      setError('')
      onChange?.(dataUrl)
    } catch (issue) {
      setError(issue.message)
    }
  }

  const clear = () => {
    setError('')
    onChange?.(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <span className="text-sm font-bold text-chalk-soft" id={id ? `${id}-label` : undefined}>
          {label}
        </span>
      ) : null}

      {value ? (
        <div className={cn('relative overflow-hidden rounded-panel border border-hairline', height)}>
          <img src={value} alt="Pratinjau gambar" className="h-full w-full object-cover" />

          <span className="absolute right-2 top-2">
            <IconButton
              icon={CloseIcon}
              label="Hapus gambar"
              size="sm"
              variant="solid"
              onClick={clear}
            />
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cn(
            'flex w-full flex-col items-center justify-center gap-2 rounded-panel border border-dashed',
            'border-hairline-strong bg-surface-soft text-chalk-mute transition-colors',
            'hover:border-accent-blue/50 hover:text-chalk',
            height
          )}
        >
          <ImageIcon className="h-6 w-6" />
          <span className="text-sm font-bold">Pilih gambar</span>
          <span className="text-xs text-chalk-faint">
            PNG, JPG, WEBP, atau GIF · maks {MAX_IMAGE_BYTES / (1024 * 1024)} MB
          </span>
        </button>
      )}

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        className="sr-only"
        onChange={(event) => pick(event.target.files?.[0])}
      />

      {error ? (
        <p role="alert" className="text-xs font-bold text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs font-semibold text-chalk-faint">{hint}</p>
      ) : null}
    </div>
  )
}
