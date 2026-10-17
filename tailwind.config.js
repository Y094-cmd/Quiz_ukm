/** @type {import('tailwindcss').Config} */

/**
 * Design token CodeLabz Quiz.
 *
 * CATATAN PENTING
 * ---------------
 * Ada DUA lapisan token di berkas ini:
 *
 * 1. Cyber-Arcade Dark  -> identitas visual baru (dipakai mulai Phase 1/2).
 *    Permukaan : canvas / elevated / surface / surface-soft
 *    Teks      : chalk (DEFAULT, soft, mute, faint)
 *    Aksen     : accent-blue / accent-violet / accent-cyan / accent-coral
 *    Status    : success / warning / danger / info
 *
 * 2. Legacy Kahoot      -> token lama, DIPERTAHANKAN agar halaman yang sudah
 *    berjalan tidak rusak. Akan dihapus bertahap setelah Phase 2 selesai
 *    memigrasikan seluruh halaman. Jangan pakai untuk komponen baru.
 */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      /* =====================================================================
       * WARNA
       * ===================================================================== */
      colors: {
        /* ---------- Cyber-Arcade Dark : permukaan ---------- */
        canvas: '#0B0F19', // latar paling belakang
        elevated: '#111827', // latar sekunder / section
        surface: '#161E2E', // panel, kartu, modal
        'surface-soft': '#1C2537', // panel di atas panel (hover, input)
        hairline: 'rgba(148, 163, 184, 0.14)', // garis pemisah halus
        'hairline-strong': 'rgba(148, 163, 184, 0.28)',

        /* ---------- Cyber-Arcade Dark : teks ---------- */
        chalk: {
          DEFAULT: '#F8FAFC', // teks primer
          soft: '#CBD5E1',
          mute: '#94A3B8', // teks sekunder
          faint: '#64748B', // teks tersier / placeholder
        },

        /* ---------- Cyber-Arcade Dark : aksen ---------- */
        accent: {
          blue: '#3B82F6',
          violet: '#8B5CF6',
          cyan: '#22D3EE',
          coral: '#FB7185',
          plum: '#C93CB0',
        },

        /* ---------- Cyber-Arcade Dark : status ---------- */
        success: '#34D399',
        warning: '#FBBF24',
        danger: '#F87171',
        info: '#60A5FA',

        /* =====================================================================
         * LEGACY KAHOOT — dipertahankan sementara, jangan dipakai komponen baru
         * ===================================================================== */
        kahoot: {
          purple: { DEFAULT: '#46178F', dark: '#2E0C63', light: '#864CBF' },
          red: '#E21B3C', // Segitiga
          blue: '#1368CE', // Wajik
          yellow: '#FFA602', // Lingkaran
          green: '#26890C', // Persegi
        },
        gold: '#FFCA05',
        ember: '#FF8A00',
        codelabz: {
          DEFAULT: '#1A6FD6',
          dark: '#1257AC',
          light: '#4A94E8',
        },
        ink: {
          DEFAULT: '#1F1E2C',
          soft: '#2E2C38',
          mute: '#5B5A69',
        },
        mist: '#F2F2F4',
        lilac: '#F2EAFB',
        royal: {
          DEFAULT: '#1355C9',
          dark: '#0B3A93',
          deep: '#0A2E77',
        },
        pumpkin: {
          DEFAULT: '#3B2417',
          dark: '#1B1210',
          light: '#6B3A17',
        },
      },

      /* =====================================================================
       * OPASITAS — ramp penuh 0-100
       * Supaya modifier warna non-standar (mis. bg-white/6, text-chalk/14)
       * selalu tergenerate tanpa perlu tanda kurung siku.
       * ===================================================================== */
      opacity: Object.fromEntries(
        Array.from({ length: 101 }, (_, index) => [String(index), String(index / 100)])
      ),

      /* =====================================================================
       * TIPOGRAFI
       * ===================================================================== */
      fontFamily: {
        sans: ['Nunito', 'Segoe UI', 'system-ui', '-apple-system', 'Arial', 'sans-serif'],
        display: ['"Space Grotesk"', 'Nunito', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },

      /* =====================================================================
       * SPACING — token semantik di atas skala 4px bawaan Tailwind
       * ===================================================================== */
      spacing: {
        gutter: '1.5rem', // padding tepi konten (ponsel)
        'gutter-lg': '2.5rem', // padding tepi konten (desktop)
        section: '5rem', // jarak antar section
        'section-lg': '7.5rem',
      },

      /* =====================================================================
       * RADIUS
       * ===================================================================== */
      borderRadius: {
        card: '1.25rem',
        panel: '1rem',
        pill: '999px',
        '4xl': '2rem',
      },

      /* =====================================================================
       * SHADOW — termasuk glow aksen khas Cyber-Arcade
       * ===================================================================== */
      boxShadow: {
        panel: 'inset 0 1px 0 0 rgba(255,255,255,0.05), 0 18px 40px -24px rgba(0,0,0,0.85)',
        lift: '0 28px 70px -32px rgba(0,0,0,0.95)',
        'glow-blue': '0 0 0 1px rgba(59,130,246,0.32), 0 14px 44px -14px rgba(59,130,246,0.55)',
        'glow-violet': '0 0 0 1px rgba(139,92,246,0.32), 0 14px 44px -14px rgba(139,92,246,0.55)',
        'glow-cyan': '0 0 0 1px rgba(34,211,238,0.32), 0 14px 44px -14px rgba(34,211,238,0.55)',
        'glow-coral': '0 0 0 1px rgba(251,113,133,0.32), 0 14px 44px -14px rgba(251,113,133,0.55)',
        /* legacy */
        card: '0 18px 40px -18px rgba(30, 20, 60, 0.45)',
        pill: '0 10px 24px -12px rgba(30, 20, 60, 0.55)',
      },

      /* =====================================================================
       * Z-INDEX semantik
       * ===================================================================== */
      zIndex: {
        backdrop: '40',
        modal: '50',
        toast: '60',
        tooltip: '70',
      },

      /* =====================================================================
       * BACKGROUND — motif grid & glow untuk latar Cyber-Arcade
       * ===================================================================== */
      backgroundImage: {
        'grid-cyber':
          'linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)',
        'glow-blue':
          'radial-gradient(60% 60% at 50% 0%, rgba(59,130,246,0.22) 0%, rgba(59,130,246,0) 70%)',
        'glow-violet':
          'radial-gradient(60% 60% at 50% 0%, rgba(139,92,246,0.22) 0%, rgba(139,92,246,0) 70%)',
        'glow-cyan':
          'radial-gradient(60% 60% at 50% 0%, rgba(34,211,238,0.20) 0%, rgba(34,211,238,0) 70%)',
        'brand-sweep': 'linear-gradient(120deg, #3B82F6 0%, #8B5CF6 50%, #22D3EE 100%)',
      },
      backgroundSize: {
        grid: '32px 32px',
      },

      /* =====================================================================
       * ANIMASI
       * ===================================================================== */
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
        snap: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        rise: {
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(16px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'spin-slow': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        // Sosok karakter 2D berlapis (GameAvatar)
        'avatar-napas': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '50%': { transform: 'translateY(-1.5%) scale(1.02)' },
        },
        'avatar-lompat': {
          '0%': { transform: 'translateY(0)' },
          '28%': { transform: 'translateY(-9%)' },
          '52%': { transform: 'translateY(0)' },
          '74%': { transform: 'translateY(-4%)' },
          '100%': { transform: 'translateY(0)' },
        },
        'avatar-tunduk': {
          '0%': { transform: 'translateY(0) rotate(0deg)' },
          '100%': { transform: 'translateY(1.8%) rotate(1deg)' },
        },
      },
      animation: {
        rise: 'rise 0.5s ease-out both',
        'fade-in': 'fade-in 0.35s ease-out both',
        'slide-up': 'slide-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        float: 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 3.2s ease-in-out infinite',
        shimmer: 'shimmer 1.8s linear infinite',
        'spin-slow': 'spin-slow 18s linear infinite',
        'avatar-napas': 'avatar-napas 4s ease-in-out infinite',
        'avatar-lompat': 'avatar-lompat 1.1s ease-in-out both',
        'avatar-tunduk': 'avatar-tunduk 0.6s ease-out both',
      },
    },
  },
  plugins: [],
}
