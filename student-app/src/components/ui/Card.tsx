import type { HTMLAttributes } from 'react'

export function Card({
  accent,
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement> & { accent?: boolean }) {
  return (
    <div
      className={`pb-card ${accent ? 'pb-card--accent' : ''} ${className}`.trim()}
      {...props}
    />
  )
}