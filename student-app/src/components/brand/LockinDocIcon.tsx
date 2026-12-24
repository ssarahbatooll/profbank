import Image from 'next/image'

export function LockinDocIcon({ size = 48 }: { size?: number }) {
  return (
    <Image
      src="/logo.png"
      alt=""
      width={size}
      height={size}
      className="pb-brand__icon"
      priority
    />
  )
}
