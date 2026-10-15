import { useCallback, useEffect, useState } from 'react'

/**
 * Router berbasis hash (tanpa dependensi tambahan).
 *
 * Format alamat yang didukung:
 *   #/landing            -> path 'landing'
 *   #/system             -> path 'system'
 *   #/play?pin=123456    -> path 'play', params { pin: '123456' }
 *
 * Dipakai oleh AppRouter. Halaman lama yang menulis window.location.hash
 * secara langsung tetap berfungsi karena semuanya memicu event 'hashchange'.
 */

/**
 * Nama halaman semu untuk balikan otorisasi.
 *
 * Saat penyedia identitas (Google) mengembalikan pengguna, sebagian alur
 * menaruh token di dalam hash: #access_token=...&token_type=bearer.
 * Hash itu BUKAN nama halaman. Bila diperlakukan sebagai route, pengguna
 * akan melihat halaman 404 tepat setelah berhasil masuk — momen paling buruk
 * untuk gagal. Karena itu dikenali lebih dulu dan ditangani khusus.
 */
export const AUTH_CALLBACK_PATH = '__auth__'

const AUTH_HASH =
  /^(access_token|refresh_token|provider_token|provider_refresh_token|token_type|expires_in|expires_at|code|error|error_code|error_description)=/

function readHash() {
  const raw = window.location.hash.replace(/^#\/?/, '')

  if (AUTH_HASH.test(raw)) {
    return { path: AUTH_CALLBACK_PATH, segments: [], params: {}, authCallback: true }
  }

  const [pathPart = '', queryPart = ''] = raw.split('?')

  const segments = pathPart.split('/').filter(Boolean)
  const params = {}

  if (queryPart) {
    new URLSearchParams(queryPart).forEach((value, key) => {
      params[key] = value
    })
  }

  return {
    path: segments[0] || 'landing',
    segments,
    params,
  }
}

export default function useHashRouter() {
  const [state, setState] = useState(readHash)

  useEffect(() => {
    const onChange = () => setState(readHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = useCallback((target, options = {}) => {
    const clean = String(target).replace(/^#?\/?/, '')
    const next = '#/' + clean
    if (options.replace) {
      window.location.replace(window.location.pathname + window.location.search + next)
    } else {
      window.location.hash = '/' + clean
    }
  }, [])

  return { ...state, navigate }
}
