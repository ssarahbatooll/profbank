import { redirect } from 'next/navigation'

/** Single demo mode is signed-in free tier (15 MCQs per module). */
export default function DemoPage() {
  redirect('/register')
}