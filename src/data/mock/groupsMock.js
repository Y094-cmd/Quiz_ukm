/**
 * ============================================================================
 * DATA SIMULASI — BUKAN DATA PRODUKSI
 * ============================================================================
 * Daftar grup untuk halaman Grup. Saat backend tersedia (Phase 6+), isi berkas
 * ini digantikan hasil query dari server.
 * ============================================================================
 */

export const MOCK_GROUPS = [
  {
    id: 'g-1',
    name: 'Kelas XI RPL 1',
    description: 'Kelas pemrograman tingkat menengah. Sesi kuis diadakan setiap Jumat.',
    members: 32,
    sharedQuizzes: 14,
    lastActivity: 'Hari ini',
    role: 'pemilik',
    tone: 'blue',
  },
  {
    id: 'g-2',
    name: 'Tim Onboarding',
    description: 'Materi pengenalan untuk anggota baru divisi teknologi.',
    members: 12,
    sharedQuizzes: 6,
    lastActivity: 'Kemarin',
    role: 'pemilik',
    tone: 'violet',
  },
  {
    id: 'g-3',
    name: 'Komunitas Belajar Malam',
    description: 'Belajar bersama lintas jurusan, terbuka untuk umum.',
    members: 87,
    sharedQuizzes: 23,
    lastActivity: '3 hari lalu',
    role: 'anggota',
    tone: 'cyan',
  },
  {
    id: 'g-4',
    name: 'Pelatihan Guru',
    description: 'Pendampingan pengajar untuk memakai kuis di kelas.',
    members: 19,
    sharedQuizzes: 9,
    lastActivity: '1 minggu lalu',
    role: 'anggota',
    tone: 'coral',
  },
]

/** Anggota pada satu grup, dipakai di panel detail. */
export const MOCK_GROUP_MEMBERS = [
  { id: 'm-1', name: 'Rani', role: 'pemilik', joinedAt: '12 Agu' },
  { id: 'm-2', name: 'Bagas', role: 'pengelola', joinedAt: '14 Agu' },
  { id: 'm-3', name: 'Sinta', role: 'anggota', joinedAt: '20 Agu' },
  { id: 'm-4', name: 'Dimas', role: 'anggota', joinedAt: '22 Agu' },
  { id: 'm-5', name: 'Ayu', role: 'anggota', joinedAt: '1 Sep' },
  { id: 'm-6', name: 'Fajar', role: 'anggota', joinedAt: '5 Sep' },
]
