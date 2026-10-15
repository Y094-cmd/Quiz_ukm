import logoFull from '../../assets/codelabz-logo.png'
import logoMark from '../../assets/codelabz-mark.png'
import logoWord from '../../assets/codelabz-word.png'
import { cn } from '../../lib/cn.js'

/**
 * Logo CodeLabz.
 *
 * Tiga berkas aset resmi memiliki bentuk yang BERBEDA, jadi tidak boleh
 * dipertukarkan sembarangan:
 *
 *   codelabz-logo.png  245x288  logo bertumpuk (lambang di atas, wordmark di bawah)
 *   codelabz-mark.png  245x233  lambang saja
 *   codelabz-word.png  245x55   wordmark "codeLabz;" saja (rasio 4.45:1)
 *
 * Memakai logo bertumpuk di header setinggi 30px membuat lebarnya hanya ~25px
 * sehingga wordmark-nya tidak terbaca — inilah penyebab logo tampak "gepeng".
 * Untuk header dan footer, lambang dan wordmark dipasang BERDAMPINGAN.
 *
 * varian:
 *   lockup  lambang + wordmark berdampingan (bawaan) -> header, footer, sidebar
 *   full    logo bertumpuk utuh                      -> tampilan tengah / besar
 *   word    wordmark saja                            -> ruang sangat sempit
 *   mark    lambang saja                             -> avatar, favicon, ikon
 */
export default function BrandLogo({
  variant = 'lockup',
  height = 32,
  alt = 'CodeLabz',
  className = '',
  ...rest
}) {
  if (variant === 'lockup') {
    return (
      <span className={cn('inline-flex select-none items-center gap-2', className)} {...rest}>
        <img
          src={logoMark}
          alt=""
          aria-hidden="true"
          style={{ height, width: 'auto' }}
          className="shrink-0 object-contain"
          draggable={false}
        />
        <img
          src={logoWord}
          alt={alt}
          style={{ height: Math.max(10, Math.round(height * 0.46)), width: 'auto' }}
          className="shrink-0 object-contain"
          draggable={false}
        />
      </span>
    )
  }

  const source = variant === 'mark' ? logoMark : variant === 'word' ? logoWord : logoFull

  return (
    <img
      src={source}
      alt={alt}
      style={{ height, width: 'auto' }}
      className={cn('select-none object-contain', className)}
      draggable={false}
      {...rest}
    />
  )
}
