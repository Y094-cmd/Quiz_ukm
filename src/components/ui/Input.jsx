import { useState } from 'react'

import { cn } from '../../lib/cn.js'
import { EyeIcon, EyeOffIcon } from '../common/Icons.jsx'
import Field from './Field.jsx'

/**
 * Kolom input teks.
 * Mendukung ikon di depan, elemen tambahan di belakang, serta status galat.
 * Kolom bertipe password mendapat tombol mata untuk melihat isinya.
 */
export default function Input({
  id,
  label,
  hint,
  error,
  required = false,
  type = 'text',
  leadingIcon: LeadingIcon = null,
  trailing = null,
  className = '',
  wrapperClassName = '',
  ...rest
}) {
  const [showPassword, setShowPassword] = useState(false)
  const isError = Boolean(error)
  const isPassword = type === 'password'

  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      <div className="relative">
        {LeadingIcon ? (
          <LeadingIcon
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-chalk-faint"
            aria-hidden="true"
          />
        ) : null}

        <input
          id={id}
          type={isPassword && showPassword ? 'text' : type}
          required={required}
          aria-invalid={isError || undefined}
          aria-describedby={hint || error ? `${id}-message` : undefined}
          className={cn(
            'h-11 w-full rounded-panel border bg-surface-soft text-sm font-semibold text-chalk',
            'placeholder:font-medium placeholder:text-chalk-faint',
            'transition-colors duration-200',
            'focus:outline-none focus:ring-2 focus:ring-accent-blue/45 focus:border-accent-blue',
            'disabled:cursor-not-allowed disabled:opacity-50',
            LeadingIcon ? 'pl-10' : 'pl-4',
            isPassword && trailing ? 'pr-20' : isPassword || trailing ? 'pr-12' : 'pr-4',
            isError ? 'border-danger/60' : 'border-hairline hover:border-hairline-strong',
            className
          )}
          {...rest}
        />

        {trailing || isPassword ? (
          <span className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
            {trailing}
            {isPassword ? (
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                aria-pressed={showPassword}
                title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="flex h-8 w-8 items-center justify-center rounded-full text-chalk-mute transition-colors hover:bg-white/8 hover:text-chalk focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue/45"
              >
                {showPassword ? (
                  <EyeOffIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </button>
            ) : null}
          </span>
        ) : null}
      </div>
    </Field>
  )
}
