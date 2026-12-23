import Link from 'next/link'
import { StudyApp } from '@/components/StudyApp'

export default function DemoPage() {
  return (
    <>
      <StudyApp guest />
      <p className="pb-helper" style={{ textAlign: 'center', paddingBottom: 32 }}>
        <Link href="/" className="pb-link">
          Back to login
        </Link>
      </p>
    </>
  )
}