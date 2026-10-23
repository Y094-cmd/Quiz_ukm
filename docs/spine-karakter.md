# Karakter Spine 2D — Rig v3 (Tangan Bawaan Badan)

Dokumentasi teknis rig Spine untuk maskot karakter kuis. Rig dibuat dari
potongan aset karakter yang sudah ada, **tanpa mengubah kontrak JSON**
`src/types/character.ts`, dan memakai kanvas yang sama dengan renderer PNG
berlapis (`409 × 610`).

> **Perubahan penting v3:** tangan/guansi tambahan dari rig v2 **dihapus**.
> Badan `badan-1` sudah memiliki tangan sendiri (tangan hitam bulat di kedua
> sisi), jadi menambahkan `tangan-g`/`tangan-d` membuat tangan ganda. Animasi
> `wave` kini mengandalkan goyangan torso + kepala + hip, bukan flap lengan
> terpisah.

---

## 1. Ringkasan hasil

| Aspek | Nilai |
|---|---|
| Berkas runtime | `public/assets/spine/skeleton.json` (13 KB), `skeleton.atlas`, `skeleton.png` (512×512, 13 region) |
| Kanvas | 409 × 610 px (sama dengan `peta-karakter.json`) |
| Tulang | 5 — `root`, `hip`, `torso`, `head`, `tangan` |
| Slot | 13 — `sepatu`, `badan`, `kepala-1..3`, `mata-1..3`, `aksesoris-1..5` |
| Attachment di skin | 13 varian (semua ada); hanya 3 yang terpasang default |
| Animasi | `idle`, `jump`, `wave` (klip `bounce`/`shake` = CSS) |
| Versi JSON | `"spine": "4.2.0"` (cocok dengan spine-player 4.2.11) |
| Komponen React | `src/components/SpineKarakter.tsx` |
| Runtime player | `public/vendor/spine-player/` (lokal, tanpa CDN) |
| Alat kerja | `scripts/spine-work/` (config, builder, atlas, verifikasi, preview) |
| Halaman uji | `#/karakter` → tombol **mode spine**; preview di `scripts/spine-work/preview.html` |

Karakter yang dipakai: **blau folder-10** (badan + kepala). Gaya wajah dan
gimik aksesori tetap seperti versi PNG. Tidak ada aset tangan terpisah yang
dipakai lagi.

---

## 2. Rangka & lapisan

```
root
└── hip                        (titik dasar)
    └── torso                  (pusat badan, kanvas 303, 378)
        ├── head               (pusat kepala, kanvas 303.5, 231)
        └── tangan             (235, 419.8) — ANKER aksesori
```

Urutan slot (z bawah → atas) sama dengan aplikasi:

```
sepatu → badan → kepala-1..3 → mata-1..3 → aksesoris-1..5
```

### Kebijakan attachment default (penting)

Setup pose sengaja **bersih** agar tidak ada lapisan bertumpuk bila runtime
gagal menukar attachment:

| Slot | Attachment default |
|---|---|
| `sepatu` | `badan-2` |
| `badan` | `badan-1` |
| `kepala-1` | `kepala-1` |
| `kepala-2`, `kepala-3` | **null** |
| `mata-1..3` | **null** |
| `aksesoris-1..5` | **null** |

Semua varian tetap tersimpan di **skin default**, sehingga
`skin.getAttachment(slotIndex, nama)` dapat memasangnya kapan saja. Slot
`kepala-2/3`, `mata-*`, dan `aksesoris-*` baru terisi setelah komponen
memanggil `slot.setAttachment(...)`. Ini yang mencegah tiga kepala/tiga mata
tampil bersamaan seperti pada rig v2.

Posisi attachment diverifikasi terhadap `src/assets/peta-karakter.json`
(kanvas `cx = wx + 204.5`, `cy = 610 - wy`). Semua 13 attachment cocok
(toleransi ≤ 0,6 px); lihat `node scripts/spine-work/verif-rangka.mjs`.

Catatan aksesori: `tangan` **dipertahankan** sebagai anker agar topi/mahkota/
dorayaki tetap di area tangan. Posisi anker adalah rata-rata pusat aksesori
(235, 419.8); tiap aksesori memiliki offset lokal yang sudah dipresisi.

---

## 3. Animasi

| Animasi | Durasi | Isi |
|---|---|---|
| `idle` | 1,6 s (loop) | napas halus: torso naik ±1,5 px, torso ±1,5°, kepala ±2° |
| `jump` | 1,0 s | hip turun −20 px lalu naik +70 px di apex; torso ±8°; kepala ±8° |
| `wave` | 1,45 s | torso ±4,5°, hip ±2°, kepala ±3° — **tanpa** lengan terpisah |

`bounce` dan `shake` tidak dibuat sebagai klip Spine; komponen memakai klip
`idle` + kelas CSS `animate-karakter-bounce` / `animate-karakter-shake` pada
bungkus panggung (perilaku sama dengan renderer PNG).

Verifikasi rentang gerak (termasuk translate hip) menunjukkan seluruh karakter
tetap di dalam kanvas:

```
idle   x 216.0..390.0  y 165.5..481.0
jump   x 204.5..394.8  y  97.6..501.0
wave   x 200.2..406.7  y 164.6..484.6
```

---

## 4. Regenerasi aset

Semua perintah dari akar proyek (PowerShell). Alat builder sudah disalin ke
`scripts/spine-work/alat/` agar repo tidak bergantung pada folder skill lokal.

```powershell
$env:PYTHONIOENCODING='utf-8'

# 1. Rakit konfigurasi rangka (tulang, slot, attachment) dari peta karakter.
node scripts/spine-work/rakit-config.mjs
#    → scripts/spine-work/config.json

# 2. Buat skeleton.json + animasi idle/jump/wave.
python -X utf8 scripts/spine-work/alat/build_spine_json.py `
  --config scripts/spine-work/config.json `
  --output scripts/spine-work/skeleton.json

# 3. Bersihkan attachment default varian (kepala-2/3, mata, aksesori).
#    WAJIB dijalankan setiap kali skeleton.json dibuat ulang.
node scripts/spine-work/rapikan-lapisan.mjs

# 4. Atlas 13 region dari parts (tangan sudah diarsipkan di parts-arsip/).
python -X utf8 scripts/spine-work/alat/make_atlas.py `
  --parts scripts/spine-work/parts `
  --output scripts/spine-work/atlas `
  --name skeleton

# 5. Verifikasi numerik posisi + batas kanvas.
node scripts/spine-work/verif-rangka.mjs

# 6. Salin hasil final ke aset aplikasi.
Copy-Item scripts/spine-work/skeleton.json public/assets/spine/skeleton.json -Force
Copy-Item scripts/spine-work/atlas/skeleton.atlas public/assets/spine/skeleton.atlas -Force
Copy-Item scripts/spine-work/atlas/skeleton.png public/assets/spine/skeleton.png -Force
```

Runtime player lokal (hanya perlu bila versi paket berubah):

```powershell
npm run spine:player   # node scripts/spine-work/salin-player.mjs
```

### Preview interaktif (opsional)

```powershell
python -X utf8 scripts/spine-work/alat/generate_spine_player.py `
  --skeleton scripts/spine-work/skeleton.json `
  --atlas scripts/spine-work/atlas/skeleton.atlas `
  --output scripts/spine-work/preview.html `
  --animation idle `
  --title "Pratinjau Rig Karakter v3"
node scripts/spine-work/lengkapi-preview.mjs
```

Buka `http://localhost:5188/scripts/spine-work/preview.html` (butuh dev
server, bukan `file://`). Panel uji di bawah memakai API yang sama dengan
`SpineKarakter` (`slot.setAttachment` + `animationState.setAnimation`), plus
tombol kepala/mata/aksesori/animasi. Preview memakai runtime lokal
`/vendor/spine-player/` dan viewport 409×610.

---

## 5. Integrasi React

`src/components/SpineKarakter.tsx` — antarmuka identik dengan
`KahootCharacter`:

```jsx
<SpineKarakter
  state={{ action: 'wave', expression: 'happy', accessory: 'aksesoris-1', message: 'Hai!' }}
  kepalaId="kepala-1"
  badanId="badan-1"
  debug
/>
```

Pemetaan:

| Kontrak | Rig Spine |
|---|---|
| `action: idle` | klip `idle` |
| `action: jump` | klip `jump` |
| `action: wave` | klip `wave` |
| `action: bounce / shake` | klip `idle` + kelas CSS `animate-karakter-bounce / -shake` |
| `expression` | slot `mata-1..3` via `setAttachment` |
| `accessory` | slot `aksesori-1..5` |
| `kepalaId` | slot `kepala-1..3` |
| `badanId` | diterima agar kontrak prop sama; varian torso hanya `badan-1` |

Perilaku aman:

- **Runtime lokal**, bukan CDN: `public/vendor/spine-player/spine-player.min.js`
  + CSS (versi 4.2.11). Tidak ada lagi kegagalan `ERR_TUNNEL_CONNECTION_FAILED`.
- **Aset publik**: `/assets/spine/skeleton.json`, `.atlas`, `.png` disajikan
  apa adanya. Atlas memanggil `skeleton.png` relatif terhadap dirinya; tidak
  ada `rawDataURIs`/data URI yang bisa menggantung.
- **Viewport tetap 409×610** (`x = -204.5`, `y = 0`, pad 0) agar skala dan
  posisi karakter sama persis dengan renderer PNG. Tanpa ini player melakukan
  auto-fit ke bounding box karakter sehingga karakter tampak ~1,5× lebih besar
  dan kepala tampak melayang.
- **Lapisan diterapkan setelah `success`** melalui `setAttachment`; default
  slot bersih mencegah tumpukan tiga kepala/tiga mata.
- **Animasi tidak di-restart** saat hanya kepala/ekspresi/aksesori berubah.
- **Pemanggilan `play()` eksplisit**: `success` dipanggil sebelum player
  menyetel animasi awalnya. Karena komponen sudah membuat track animasi,
  cabang internal `if (!entry)` terlewati; tanpa `setViewport()` + `play()`
  kamera tetap kosong dan kanvas tampak blank.
- **Bug ref yang diperbaiki**: parameter callback tidak boleh bernama `pemain`
  karena menutupi `ref pemain` (`pemain.current` jadi menulis properti ke objek
  player, ref tetap null). Parameter dinamai `pemainBaru`.
- CDN/runtime gagal atau melewati 12 detik → komponen **jatuh otomatis** ke
  `<KahootCharacter>` (PNG berlapis); halaman tidak pernah kosong. Ada juga
  pengaman 15 detik bila atlas menggantung.
- `debug` menampilkan label `spine` kecil di panggung.

### Coba di aplikasi

Buka **`#/karakter`** (Karakter Studio) → tombol **`mode spine`** di caption
panggung. Aksi cepat (Lompat / Memantul / Melambai / Guncang / Diam) langsung
menggerakkan rig. Tombol kepala dan perintah aksesori (mis. “Lambai tangan
pakai aksesoris 1”) menguji pertukaran lapisan. Matikan lagi untuk kembali ke
renderer PNG.

---

## 6. Lisensi — WAJIB DIBACA SEBELUM RILIS KOMERSIAL

- **Aset seni karakter** berasal dari paket berlisensi **PolyForm
  Noncommercial 1.0.0** — hanya boleh dipakai untuk penggunaan nonkomersial.
  Untuk rilis komersial, ganti aset dengan karya berlisensi sendiri.
- **Runtime spine-player** (Esoteric Software) kini **dibundel lokal** di
  `public/vendor/spine-player/` sesuai *Spine Runtimes License*. Berkas
  `LICENSE` disertakan di folder tersebut. Setiap pengguna produk tetap wajib
  memiliki lisensi **Spine Editor** yang sah untuk penggunaan komersial.
- Kode integrasi (`SpineKarakter.tsx`, pipeline `scripts/spine-work/`) adalah
  bagian proyek ini dan tidak menambah batasan lisensi aset di atas.

---

## 7. Batasan yang diketahui

- Hanya satu varian torso (`badan-1`); `badanId` diterima agar kontrak prop
  sama, tetapi nilainya belum mengubah rig.
- Tidak ada tulang lengan terpisah: tangan adalah bagian dari gambar badan.
  Animasi `wave` karena itu berupa goyangan tubuh/kepala, bukan lambaian tangan.
- `bounce`/`shake` masih transform CSS pada bungkus panggung, bukan klip rig.
- Aksesori memakai satu anker `tangan`; belum ada IK/rotasi per aksesori.
- Preview HTML adalah alat kerja; halaman aplikasi tetap `#/karakter`.
- Folder `.opencode/` (skill animasi) adalah alat lokal, tidak di-commit.
  Salinan alat yang dibutuhkan sudah ada di `scripts/spine-work/alat/`.
