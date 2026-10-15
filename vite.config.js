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

  server: {
    port: 5173,
  },
})
