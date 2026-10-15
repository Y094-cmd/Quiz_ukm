/**
 * ShapeIcon: ikon bentuk geometris dasar sistem kuadran 4 warna.
 *
 * Pemetaan warna default mengikuti sistem kuadran:
 * merah (segitiga), biru (wajik), kuning (lingkaran), hijau (persegi).
 */

const PATHS = {
  triangle: <polygon points="12,2.5 22.5,21 1.5,21" />,
  diamond: <polygon points="12,1.5 22.5,12 12,22.5 1.5,12" />,
  circle: <circle cx="12" cy="12" r="10" />,
  square: <rect x="2.5" y="2.5" width="19" height="19" rx="1.5" />,
  pentagon: <polygon points="12,2 22,9.2 18.2,20.8 5.8,20.8 2,9.2" />,
  hexagon: <polygon points="12,2 20.7,7 20.7,17 12,22 3.3,17 3.3,7" />,
  star: (
    <polygon points="12,2.5 15,9.4 22.4,10.3 16.9,15.4 18.6,22.7 12,18.9 5.4,22.7 7.1,15.4 1.6,10.3 9,9.4" />
  ),
}

export const SHAPE_COLOR = {
  triangle: '#E21B3C',
  diamond: '#1368CE',
  circle: '#FFA602',
  square: '#26890C',
  pentagon: '#46178F',
  hexagon: '#864CBF',
  star: '#FFCA05',
}

export default function ShapeIcon({
  shape = 'circle',
  size = 16,
  color = 'currentColor',
  className = '',
}) {
  const shapeNode = PATHS[shape] || PATHS.circle

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      style={{ color, display: 'block' }}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="currentColor">{shapeNode}</g>
    </svg>
  )
}
