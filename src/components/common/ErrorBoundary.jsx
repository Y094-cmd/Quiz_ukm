import { Component } from 'react'

import Button from '../ui/Button.jsx'

/**
 * Jaring pengaman terakhir untuk galat render yang tidak tertangani.
 * Tanpa ini, satu galat di pohon komponen membuat seluruh halaman kosong.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Kesalahan tak tertangani:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-gutter text-center text-chalk">
        <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
        <div className="relative flex flex-col items-center gap-4">
          <p className="text-[11px] font-black uppercase tracking-widest text-danger">
            Terjadi kesalahan
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Halaman berhenti karena galat
          </h1>
          <p className="max-w-md text-sm text-chalk-mute">
            Muat ulang halaman untuk melanjutkan. Bila masalah ini berulang, periksa konsol
            peramban untuk detailnya.
          </p>
          <Button variant="brand" onClick={() => window.location.reload()}>
            Muat ulang halaman
          </Button>
        </div>
      </div>
    )
  }
}
