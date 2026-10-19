/**
 * Data langkah wizard registrasi.
 * Warna memakai palet Cyber-Arcade, bentuk mengikuti sistem kuadran.
 */

export const userTypes = [
  { id: 'pengajar', label: 'Pengajar', color: '#FB7185', shape: 'triangle' },
  { id: 'profesional', label: 'Profesional', color: '#3B82F6', shape: 'square' },
  { id: 'pelajar', label: 'Pelajar', color: '#FBBF24', shape: 'diamond' },
  { id: 'keluarga', label: 'Keluarga & teman', color: '#34D399', shape: 'circle' },
]

export const workplaces = [
  { id: 'school', label: 'Sekolah', color: '#FB7185', shape: 'triangle' },
  { id: 'higher-education', label: 'Perguruan tinggi', color: '#3B82F6', shape: 'diamond' },
  { id: 'school-admin', label: 'Administrasi sekolah', color: '#FBBF24', shape: 'circle' },
  { id: 'business', label: 'Perusahaan', color: '#34D399', shape: 'square' },
  { id: 'other', label: 'Lainnya', color: '#8B5CF6', shape: 'triangle', flip: true },
]

export const stepMeta = {
  options: {
    heading: 'Daftar akun',
    width: 'max-w-[460px]',
  },
  'user-type': {
    heading: 'Pilih yang paling sesuai dengan Anda.',
    subheading: 'Kalau belum yakin, bisa diubah nanti.',
    width: 'max-w-[480px]',
  },
  workplace: {
    heading: 'Di mana Anda akan memakai CodeLabz Quiz?',
    subheading: 'Kalau belum yakin, bisa diubah nanti.',
    width: 'max-w-[480px]',
  },
  done: {
    heading: 'Selamat datang di CodeLabz Quiz!',
    width: 'max-w-[460px]',
  },
  'selesai-sukses': {
    heading: 'Cek email Anda',
    width: 'max-w-[460px]',
  },
}
