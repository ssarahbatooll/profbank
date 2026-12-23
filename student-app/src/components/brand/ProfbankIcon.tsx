import Image from 'next/image'

export function ProfbankIcon({ size = 38 }: { size?: number }) {
  return (
    <Image
      src="/emblem.svg"
      alt=""
      width={size}
      height={size}
      className="pb-brand__icon"
      priority
    />
  )
}