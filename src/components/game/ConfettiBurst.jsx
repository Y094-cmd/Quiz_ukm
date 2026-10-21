import { useMemo } from 'react'

import { cn } from '../../lib/cn.js'

/**
 * Konfeti perayaan podium — potongan kertas jatuh dari atas layar.
 *
 * Digambar dengan elemen CSS, bukan kanvas, supaya tetap murah di ponsel dan
 * tidak menambah pustaka. Posisi dan warna dibuat deterministik agar tidak
 * berubah setiap render.
 */
const WARNA = ['#FBBF24', '#22D3EE', '#8B5CF6', '#FB7185', '#34D399', '#F8FAFC']

function pecahan(index, pengali) {
  const nilai = Math.sin((index + 1) * pengali) * 10000
  return nilai - Math.floor(nilai)
}

export default function ConfettiBurst({ jumlah = 64, className = '' }) {
  const potongan = useMemo(
    () =>
      Array.from({ length: jumlah }, (_, index) => ({
        id: index,
        left: `${pecahan(index, 12.9898) * 100}%`,
        jeda: `${pecahan(index, 78.233) * 2.8}s`,
        durasi: `${3.2 + pecahan(index, 43.758) * 2.4}s`,
        arah: `${(pecahan(index, 93.989) - 0.5) * 240}px`,
        putar: `${pecahan(index, 14.23) * 720 - 360}deg`,
        warna: WARNA[index % WARNA.length],
        lebar: `${6 + pecahan(index, 7.1) * 6}px`,
        tinggi: `${8 + pecahan(index, 3.7) * 8}px`,
        bulat: index % 3 === 0 ? '999px' : '2px',
      })),
    [jumlah]
  )

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden',
        className
      )}
    >
      {potongan.map((item) => (
        <span
          key={item.id}
          className="confetti-piece"
          style={{
            left: item.left,
            width: item.lebar,
            height: item.tinggi,
            backgroundColor: item.warna,
            borderRadius: item.bulat,
            '--jeda': item.jeda,
            '--durasi': item.durasi,
            '--arah': item.arah,
            '--putar': item.putar,
          }}
        />
      ))}
    </div>
  )
}
