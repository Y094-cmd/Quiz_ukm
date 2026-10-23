# Spine Web Player — runtime lokal

Berkas di folder ini adalah **Spine Web Player 4.2.11** yang dibundel lokal
agar aplikasi tidak bergantung pada CDN (jaringan sekolah/proxy sering
memblokir `unpkg.com`).

| Berkas | Asal |
|---|---|
| `spine-player.min.js` | `@esotericsoftware/spine-player/dist/iife/spine-player.min.js` |
| `spine-player.css` | `@esotericsoftware/spine-player/dist/spine-player.css` |
| `LICENSE` | lisensi *Spine Runtimes License* dari paket npm |

Jangan mengedit berkas di sini secara manual. Perbarui versi di
`package.json`, lalu jalankan:

```powershell
npm run spine:player
```

Lisensi: penggunaan runtime diizinkan menurut *Spine Runtimes License*;
pengguna produk komersial tetap wajib memiliki lisensi Spine Editor yang sah.
Lihat `LICENSE` dan `docs/spine-karakter.md`.
