/**
 * Registry karakter yang punya ASET BERLAPIS 2D.
 *
 * Setiap entri: id karakter (charactersMock) → folder sosoknya.
 * Karakter di luar daftar ini tetap memakai lambang cadangan CharacterAvatar.
 *
 * Menambah karakter baru:
 *   1. potong PNG-nya ke `src/assets/characters/<folder>/`,
 *   2. daftarkan geometrinya (geometriKarakter8 / geometriBingkai) di GameAvatar,
 *   3. daftarkan di sini.
 */
export const LAPISAN_TERPASANG = {
  anjing: { folder: 'karakter-8' },
  kelinci: { folder: 'karakter-4' },
  penguin: { folder: 'karakter-5' },
}

/** Benar bila karakter punya sosok berlapis siap pakai. */
export function lapisanAda(characterId) {
  return Boolean(LAPISAN_TERPASANG[characterId])
}

/** Folder sosok bila tersedia, `null` kalau tidak. */
export function folderDari(characterId) {
  return LAPISAN_TERPASANG[characterId]?.folder || null
}
