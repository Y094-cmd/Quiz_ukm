/**
 * Registry karakter yang punya ASET BERLAPIS 2D.
 *
 * Setiap entri: id karakter (charactersMock) → berkas geometri lapisannya.
 * Karakter di luar daftar ini tetap memakai lambang cadangan CharacterAvatar.
 *
 * Menambah karakter baru:
 *   1. potong PNG-nya ke `src/assets/characters/<folder>/`,
 *   2. buat berkas geometri serupa `geometri<Folder>.js`,
 *   3. daftarkan di sini.
 */
export const LAPISAN_TERPASANG = {
  anjing: { folder: 'karakter-8' },
}

/** Benar bila karakter punya sosok berlapis siap pakai. */
export function lapisanAda(characterId) {
  return Boolean(LAPISAN_TERPASANG[characterId])
}
