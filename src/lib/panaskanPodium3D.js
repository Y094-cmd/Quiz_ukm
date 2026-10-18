/**
 * Pemanasan chunk podium 3D.
 *
 * Chunk three.js + @react-three/fiber (±250 kB gzip) diunduh SEKALI per
 * perangkat dan kemudian menetap di cache. Bila unduhan pertama terjadi
 * TEPAT SAAT layar podium terbuka, perangkat dengan jaringan lambat akan
 * memperlihatkan podium 2D cukup lama tanpa penjelasan — terlihat seperti
 * "podium 3D tidak jalan".
 *
 * Solusinya: panggilan import() ini menyiapkan unduhan DI AWAL SESI
 * (lobi/soal pertama), jauh sebelum layar akhir. Ini tidak mengubah tampilan
 * apa pun saat itu; React.lazy nanti menemukan modul yang sudah siap dan
 * panggung 3D muncul seketika.
 */
const KUNCI = 'codelabz-podium3d-panas'

export default function panaskanPodium3D() {
  if (typeof window === 'undefined') return
  if (window[KUNCI]) return
  window[KUNCI] = true
  import('../components/game/PodiumCeremony3D.jsx').catch(() => {
    /* Unduhan putus: buka jalurnya lagi supaya panggilan berikutnya mencoba ulang */
    window[KUNCI] = false
  })
}
