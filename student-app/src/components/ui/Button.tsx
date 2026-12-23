import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'ghost'

export function Button({
  variant = 'primary',
  block,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  block?: boolean
}) {
  const base =
    variant === 'primary'
      ? `pb-button-primary ${block ? 'pb-button-block' : ''}`
      : 'pb-button-ghost'
  return <button type="button" className={`${base} ${className}`.trim()} {...props} />
}