# Rive runtime — WASM lokal

Berkas di folder ini berasal dari paket npm **`@rive-app/canvas` 2.45.1**
(dependensi `@rive-app/react-canvas` 4.37.1), lisensi **MIT**.

| Berkas | Kegunaan |
|---|---|
| `rive.wasm` | runtime utama |
| `rive_fallback.wasm` | fallback untuk lingkungan tanpa dukungan WASM tertentu |

`QuizCharacter` memanggil `RuntimeLoader.setWasmUrl()` ke `/vendor/rive/rive.wasm`
sebelum instance Rive dibuat, sehingga tidak ada permintaan ke
`unpkg.com`/`cdn.jsdelivr.net`. Jangan mengedit berkas biner di sini.

Perbarui dengan:

```powershell
npm run rive:wasm
```

Sumber: https://github.com/rive-app/rive-wasm
