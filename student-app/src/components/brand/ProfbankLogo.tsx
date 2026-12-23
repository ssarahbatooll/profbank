import Link from 'next/link'
import { ProfbankIcon } from './ProfbankIcon'
import { ProfbankWordmark } from './ProfbankWordmark'

export function ProfbankLogo({ href }: { href?: string }) {
  const inner = (
    <>
      <ProfbankIcon />
      <ProfbankWordmark />
    </>
  )
  if (href) {
    return (
      <Link href={href} className="pb-brand">
        {inner}
      </Link>
    )
  }
  return <div className="pb-brand">{inner}</div>
}