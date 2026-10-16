import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  /*
   * Vite tidak mengenali .glb/.gltf secara bawaan. Tanpa baris ini, impor
   * `import url from './logo.glb'` akan gagal. Dengan didaftarkan di sini,
   * model 3D diperlakukan sebagai aset dan mendapat nama berkas ber-hash
   * saat build.
   */
  assetsInclude: ['**/*.glb', '**/*.gltf'],

  /*
   * Vite secara bawaan MENGOSONGKAN folder `dist` sebelum menulis hasil build.
   * Di lingkungan pengembangan ini, penghapusan massal folder ditahan oleh
   * pengaman sandbox (`SAFE_DELETE_BULK_GUARD_ERROR`), sehingga build gagal
   * tepat di langkah awal — padahal berkas hasilnya sendiri sudah benar.
   *
   * Karena itu folder dibiarkan tidak dikosongkan. Nama berkas hasil build
   * memuat hash isi, dan `dist/index.html` selalu ditulis ulang, sehingga
   * berkas lama TIDAK PERNAH dimuat halaman — hanya menumpuk di disk.
   *
   * Untuk membersihkannya, jalankan di terminal Anda sendiri:
   *   rm -rf dist
   */
  build: {
    emptyOutDir: false,
  },

  server: {
    port: 5173,
  },
})
