import { cn } from '../../lib/cn.js'
import useAnimatedNumber from '../../lib/useAnimatedNumber.js'

/** Angka skor yang berjalan halus saat nilainya berubah. */
export default function AnimatedScore({ value = 0, className = '' }) {
  const angka = useAnimatedNumber(value)
  return <span className={cn('tabular-nums', className)}>{angka.toLocaleString('id-ID')}</span>
}
