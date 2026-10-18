import PodiumStage from './PodiumStage.jsx'

/**
 * Cadangan 2D + pemberitahuan bahwa panggung 3D sedang disiapkan.
 *
 * Dipakai HANYA sebagai `fallback` Suspense — podium 2D tampil seketika,
 * dengan tanda kecil bahwa versi 3D sedang diunduh. Niatnya: pengguna tidak
 * mengira panggung 3D hilang, supaya tidak menunggu di layar yang tampak
 * "selesai" padahal masih menyusul.
 *
 * Bila WebGL memang tidak tersedia di perangkat, PEMANGGIL tetap megirimkan
 * <PodiumStage> polos (tanpa tanda) ke prop `fallback` PodiumCeremony3D —
 * karena dana itu bukan keadaan "menunggu", melainkan hasil akhir untuk
 * perangkat tanpa dukungan 3D.
 */
export default function PodiumCadangan2D({ players, className = '' }) {
  return (
    <div className={'relative ' + className}>
      <PodiumStage players={players} className="w-full" />
      <span className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-pill border border-hairline bg-canvas/85 px-3 py-1.5 text-[11px] font-bold text-chalk-soft">
        Menyiapkan panggung 3D…
      </span>
    </div>
  )
}
