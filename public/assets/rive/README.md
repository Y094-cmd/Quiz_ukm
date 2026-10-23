# Folder aset Rive

Letakkan berkas ekspor Rive (`*.riv`) di folder ini.

- Berkas di `public/` disajikan Vite di akar situs, jadi
  `public/assets/rive/characters.riv` dapat dibuka lewat URL
  `/assets/rive/characters.riv` — tanpa perlu `import`.
- Berkas bawaan yang dicari komponen `QuizCharacter`:
  `characters.riv` (satu berkas berisi banyak artboard, mis. `KarakterUtama`,
  `Karakter2`, ...).
- `contoh-rive.riv` adalah contoh bawaan hasil build Rive CLI (segitiga RML) —
  berguna untuk memastikan jalur pemuatan dan kanvas bekerja sebelum berkas
  karakter asli tersedia. Coba lewat halaman `#/rive`.

Cara ekspor dari editor Rive: lihat `RIVE_SETUP_GUIDE.md` di akar proyek.
