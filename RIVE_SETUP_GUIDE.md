# Panduan Setup Rive — CodeLabz Quiz (Vite + React)

Dokumen ini mencatat hasil integrasi Rive pada proyek ini: Rive CLI, paket
React, folder aset, komponen `QuizCharacter`, dan alur desain di editor Rive.
Proyek ini **Vite + React 18** (bukan Next.js); semua contoh di bawah sudah
disesuaikan.

---

## 1. Rive CLI

**Status: terpasang.** Verifikasi:

```powershell
rive --version
# rive 1.7.0
```

- Biner: `C:\Users\U S E R\.rive\bin\rive.exe`
- Installer resmi: `irm https://releases.rive.app/cli/install.ps1 | iex`
- Bila `rive` belum dikenali di terminal lama, tutup-buka terminal atau pakai
  path penuh di atas (installer sudah menambahkan `~\.rive\bin` ke PATH user).
- Perintah berguna: `rive --help`, `rive doctor`, `rive whoami`,
  `rive login` (hanya perlu untuk `--publish`, `--rev`, dan `rive push`).

### Catatan tentang MCP

CLI **1.7.0 tidak punya subperintah `mcp`**. Panduan lama yang menyebut
`rive mcp` tidak berlaku untuk versi ini; yang tersedia adalah
`rive lsp` (language server stdio untuk integrasi editor). Karena itu
konfigurasi MCP **tidak** ditambahkan ke proyek — menaruh server yang
perintahnya tidak ada hanya akan menghasilkan error saat OpenCode start.

Bila Rive merilis server MCP (cek `rive --help` setelah `rive update`),
tambahkan ke `.opencode/opencode.json`:

```json
{
  "mcp": {
    "rive": {
      "type": "local",
      "command": ["rive", "mcp"],
      "enabled": true
    }
  }
}
```

Sementara ini, AI agent tetap dapat memakai CLI secara langsung lewat shell:
scaffold proyek, build headless, dan verifikasi tanpa editor:

```powershell
rive create proyek-baru           # scaffold (rive.yaml, scene.rml, AGENTS.md)
rive proyek-baru --once           # build .riv tanpa membuka jendela
rive proyek-baru --screenshot     # render satu frame ke PNG (verifikasi visual)
rive inspect proyek-baru --json   # ringkasan scene/artboard
rive samples                      # daftar contoh siap pakai
```

Contoh nyata: `public/assets/rive/contoh-rive.riv` dibuat dari sampel
`rml_triangle` (dokumen RML murni, tanpa script) dengan `rive samples` +
`rive --once`.

---

## 2. Struktur folder aset

```
public/
├── assets/
│   └── rive/
│       ├── characters.riv        ← berkas utama (ekspor editor)
│       ├── contoh-rive.riv        ← contoh build CLI (untuk uji jalur)
│       └── README.md
└── vendor/
    └── rive/
        ├── rive.wasm              ← runtime Rive (lokal, tanpa CDN)
        ├── rive_fallback.wasm
        └── README.md
```

Vite menyajikan isi `public/` di akar, sehingga URL-nya:

```
/assets/rive/characters.riv
/vendor/rive/rive.wasm
```

`QuizCharacter` memanggil `RuntimeLoader.setWasmUrl('/vendor/rive/rive.wasm')`
(modul `@rive-app/react-canvas` mengekspor ulang `RuntimeLoader`) sebelum
instance Rive dibuat. Jadi kanvas Rive tetap hidup meski `unpkg.com` /
`cdn.jsdelivr.net` diblokir. Untuk memperbarui WASM setelah versi paket naik:

```powershell
npm run rive:wasm   # node scripts/spine-work/salin-rive-wasm.mjs
```

Tidak perlu `import` aset `.riv` dan tidak ikut hashing — cukup timpa berkas
lama setelah mengekspor ulang dari editor.

---

## 3. Desain di editor Rive

Buka <https://editor.rive.app> → buat berkas baru → simpan sebagai
`characters.riv` ke folder di atas.

### Artboard

- Satu artboard per karakter. Konvensi yang dipakai komponen:
  `KarakterUtama`, `Karakter2`, `Karakter3`, ... hingga `Karakter13`
  (mendukung 13 karakter; jumlah sebenarnya bebas).
- Nama artboard dikirim lewat prop `artboardName`. Nama salah → Rive
  menampilkan artboard pertama.

### State Machine dan input `mood`

1. Buat State Machine (mis. `KarakterSM`; nama bawaan `State Machine 1`
   juga boleh).
2. Tambahkan **Inputs → Number** bernama **`mood`** (huruf kecil, persis).
3. Rangkai transisi:

   | Nilai `mood` | Kondisi transisi | Animasi |
   |---|---|---|
   | 0 | `mood == 0` | Idle (loop) |
   | 1 | `mood == 1` | ScoreUp (sekali, lalu balik Idle) |
   | 2 | `mood == 2` | Wrong/Sad (sekali, lalu Idle) |
   | 3 | `mood == 3` | Victory/Podium (loop) |

4. Pastikan semua transisi punya jalur kembali ke Idle supaya mood berikutnya
   tetap terbaca.

> Catatan: input State Machine kini berstatus **deprecated** oleh Rive;
> arah baru adalah **Data Binding / ViewModel**. Komponen ini sengaja tetap
> memakai input `mood` sesuai kebutuhan awal. Migrasi nanti tidak mengubah
> prop publik komponen (cukup ganti isi `QuizCharacter.jsx`).

### Ekspor

Editor web: **File → Export → .riv** (atau `rive push` bila memakai CLI),
lalu letakkan hasilnya di `public/assets/rive/characters.riv`.

---

## 4. Komponen `QuizCharacter`

Berkas: `src/components/game/QuizCharacter.jsx`

```jsx
import QuizCharacter, { MOOD, moodDariJawaban } from '../../components/game/QuizCharacter.jsx'

<QuizCharacter
  artboardName="KarakterUtama"   // artboard di characters.riv
  mood={MOOD.SKOR_NAIK}          // 0..3, real-time
/>

// contoh saat peserta menjawab:
<QuizCharacter artboardName={`Karakter${nomor}`} mood={moodDariJawaban(benar)} />
```

| Prop | Default | Keterangan |
|---|---|---|
| `artboardName` | `'KarakterUtama'` | Nama artboard di berkas `.riv`. |
| `mood` | `0` | 0 Idle · 1 ScoreUp · 2 Wrong/Sad · 3 Victory. |
| `src` | `/assets/rive/characters.riv` | URL berkas `.riv`. |
| `stateMachineName` | `''` | Kosong = deteksi otomatis State Machine pertama. |
| `inputName` | `'mood'` | Nama input Number di State Machine. |
| `debug` | `false` | Label artboard/SM/mood + status input. |
| `className` | `''` | Kelas tambahan pembungkus. |

Perilaku:

- Nilai `mood` ditulis ke input Rive lewat `useEffect` setiap kali berubah.
- Ganti `src`/`artboardName` → komponen dipasang ulang (siklus Rive bersih).
- Selama memuat atau saat berkas gagal dimuat, tampil **fallback** (emoji
  sesuai mood + petunjuk path) — tidak pernah layar kosong.
- Runtime WASM dimuat dari `/vendor/rive/rive.wasm` (lokal). Bila tidak ada,
  Rive jatuh ke fallback; tidak ada permintaan ke CDN.

### Halaman uji

Route tersembunyi: **`#/rive`** (`src/features/rive/RivePreviewPage.jsx`).
Isi path `.riv`, nama artboard, lalu klik tombol mood. Tombol
`contoh-rive.riv` memakai contoh bawaan untuk memastikan kanvas dan
pemuatan berjalan tanpa berkas karakter asli.

---

## 5. Integrasi ke alur kuis

Contoh pemasangan di layar peserta (menyesuaikan komponen yang ada):

```jsx
// setelah jawaban dikirim
<QuizCharacter
  artboardName={`Karakter${nomorKarakter}`}
  mood={benar ? MOOD.SKOR_NAIK : MOOD.SALAH}
/>

// podium
<QuizCharacter artboardName={`Karakter${nomorKarakter}`} mood={MOOD.MENANG} />

// lobi / jeda
<QuizCharacter artboardName={`Karakter${nomorKarakter}`} mood={MOOD.IDLE} />
```

Karakter SVG bawaan (`CharacterAvatar`) tetap menjadi sistem utama; komponen
Rive berdampingan dan dapat dipakai bertahap per layar.

---

## 6. Troubleshooting

| Gejala | Penyebab | Solusi |
|---|---|---|
| Fallback "Animasi belum tersedia" | `.riv` belum ada / path salah | Taruh berkas di `public/assets/rive/`; cek Network tab (404). |
| Kanvas kosong tapi tidak ada error | Artboard salah nama | Isi `artboardName` persis seperti di editor; kosongkan untuk artboard pertama. |
| Mood tidak bereaksi | Nama input bukan `mood` | Ganti prop `inputName` atau rename input di editor. |
| `input mood —` di label debug | State Machine tidak di-instance | Pastikan nama SM ada di artboard; `stateMachineName` boleh diisi eksplisit. |
| Animasi berhenti setelah satu kali | Transisi tidak kembali ke Idle | Tambahkan transisi balik di State Machine. |
| Perubahan mood tidak terlihat | Transisi tidak memakai kondisi `mood == n` | Periksa kondisi transisi di editor. |
| Console: `ERR_TUNNEL_CONNECTION_FAILED` / `Failed to load WASM` | WASM diambil dari CDN dan jaringan memblokirnya | Jalankan `npm run rive:wasm`; pastikan `/vendor/rive/rive.wasm` ada. |
| Contoh `contoh-rive.riv` hanya segitiga | Itu memang sampel RML | Wajar; berkas itu hanya menguji jalur pemuatan, bukan karakter. |

---

## 7. Checklist

- [x] Rive CLI 1.7.0 terpasang + `rive --version` jalan.
- [x] `@rive-app/react-canvas@4.37.1` terpasang.
- [x] Folder `public/assets/rive/` + contoh `.riv` build CLI.
- [x] Komponen `QuizCharacter` (artboardName, mood, fallback, debug).
- [x] Halaman uji `#/rive`.
- [x] Runtime WASM Rive lokal di `public/vendor/rive/` (tanpa CDN).
- [ ] `characters.riv` hasil desain sendiri diletakkan di folder aset.
- [ ] Mood 0..3 dipetakan ke animasi di State Machine editor.
