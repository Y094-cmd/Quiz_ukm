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
        pop: {
          '0%': { transform: 'scale(0.94)', opacity: '0' },
          '62%': { transform: 'scale(1.025)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '22%': { transform: 'translateX(-6px)' },
          '44%': { transform: 'translateX(5px)' },
          '66%': { transform: 'translateX(-3px)' },
          '84%': { transform: 'translateX(2px)' },
        },
        /* ---- Karakter Studio (KahootCharacter, src/components) ---- */
        /* idle: napas pelan naik-turun. */
        'karakter-idle': {
          '0%, 100%': { transform: 'translateY(0) scale(1, 1)' },
          '50%': { transform: 'translateY(-6px) scale(1.01, 0.985)' },
        },
        /* jump: jongkok → melayang → mendarat (squash & stretch), lalu istirahat. */
        'karakter-jump': {
          '0%, 58%, 100%': { transform: 'translateY(0) scale(1, 1)' },
          '66%': { transform: 'translateY(3px) scale(1.12, 0.86)' },
          '76%': { transform: 'translateY(-30px) scale(0.94, 1.07)' },
          '90%': { transform: 'translateY(0) scale(1.08, 0.9)' },
        },
        /* bounce: memantul kecil berulang. */
        'karakter-bounce': {
          '0%, 100%': { transform: 'translateY(0) scale(1, 1)' },
          '30%': { transform: 'translateY(-11px) scale(0.97, 1.03)' },
          '55%': { transform: 'translateY(0) scale(1.06, 0.93)' },
          '78%': { transform: 'translateY(-4px)' },
        },
        /* shake: guncangan horizontal penuh energi. */
        'karakter-shake': {
          '0%, 100%': { transform: 'translateX(0) rotate(0deg)' },
          '20%': { transform: 'translateX(-6px) rotate(-2.5deg)' },
          '45%': { transform: 'translateX(5px) rotate(2.5deg)' },
          '70%': { transform: 'translateX(-3px) rotate(-1.5deg)' },
          '88%': { transform: 'translateX(2px) rotate(1deg)' },
        },
        /* wave: dipasang khusus di layer TANGAN (rotasi di pergelangan). */
        'karakter-wave': {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%': { transform: 'rotate(-16deg)' },
          '55%': { transform: 'rotate(14deg)' },
          '80%': { transform: 'rotate(-8deg)' },
        },
        /* gelembung dialog: pop + tetap tergeser 50% saat tampil (mid translate). */
        'gelembung-muncul': {
          '0%': { transform: 'translateX(-50%) scale(0.7) translateY(6px)', opacity: '0' },
          '70%': { transform: 'translateX(-50%) scale(1.04) translateY(0)', opacity: '1' },
          '100%': { transform: 'translateX(-50%) scale(1) translateY(0)', opacity: '1' },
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
        pop: 'pop 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        shake: 'shake 0.42s ease-out both',
        /* ---- Karakter Studio ---- */
        'karakter-idle': 'karakter-idle 3.4s ease-in-out infinite',
        'karakter-jump': 'karakter-jump 1.45s cubic-bezier(0.34, 0.9, 0.32, 1.05) infinite',
        'karakter-bounce': 'karakter-bounce 1.05s ease-in-out infinite',
        'karakter-shake': 'karakter-shake 0.55s ease-in-out infinite',
        'karakter-wave': 'karakter-wave 1.25s ease-in-out infinite',
        'gelembung-muncul': 'gelembung-muncul 0.35s cubic-bezier(0.2, 1.1, 0.4, 1) both',
      },
    },
  },
  plugins: [],
}
