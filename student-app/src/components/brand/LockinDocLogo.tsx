import Link from 'next/link'
import { LockinDocIcon } from './LockinDocIcon'
import { LockinDocWordmark } from './LockinDocWordmark'

export function LockinDocLogo({
  href,
  onClick,
  expanded,
}: {
  href?: string
  onClick?: () => void
  expanded?: boolean
}) {
  const inner = (
    <>
      <LockinDocIcon />
      <LockinDocWordmark />
    </>
  )
  if (onClick) {
    return (
      <button
        type="button"
        className="pb-brand"
        onClick={onClick}
        aria-expanded={expanded}
        aria-controls="study-nav"
        aria-label={expanded ? 'Hide study menu' : 'Show study menu'}
      >
        {inner}
      </button>
    )
  }
  if (href) {
    return (
      <Link href={href} className="pb-brand">
        {inner}
      </Link>
    )
  }
  return <div className="pb-brand">{inner}</div>
}