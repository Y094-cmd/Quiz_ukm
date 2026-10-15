import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Hook pemuatan data asinkron.
 *
 * Mengurus tiga keadaan yang selalu muncul saat mengambil data dari server:
 * memuat, berhasil, dan gagal. Halaman tinggal memakainya tanpa menulis ulang
 * logika yang sama di setiap tempat.
 *
 *   const { loading, data, error, reload } = useAsync(() => listMyQuizzes(), [])
 *
 * Catatan: `deps` sengaja diteruskan apa adanya ke useCallback. Isi array
 * dengan nilai yang bila berubah harus memicu pengambilan ulang.
 */
export default function useAsync(loader, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const mountedRef = useRef(true)

  const run = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const data = await loader()
      if (mountedRef.current) setState({ loading: false, data, error: null })
    } catch (error) {
      if (mountedRef.current) setState({ loading: false, data: null, error })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    mountedRef.current = true
    run()
    return () => {
      mountedRef.current = false
    }
  }, [run])

  return { ...state, reload: run }
}
