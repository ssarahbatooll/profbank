import type { Metadata } from 'next'
import { DM_Sans, Playfair_Display } from 'next/font/google'
import { THEME_BOOT } from '@/lib/theme-boot'
import './globals.css'

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
})

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  weight: '700',
  variable: '--font-playfair-display',
  display: 'swap',
})

const siteUrl =
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://lockindoc.vercel.app'

const shareDescription =
  'Final-year MBBS study for DIMC and DMC. Practice questions with Dr Cat.'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'LockinDoc · Final year MBBS',
  description: shareDescription,
  applicationName: 'LockinDoc',
  icons: {
    icon: [
      { url: '/logo.png', type: 'image/png' },
      { url: '/favicon.ico' },
    ],
    apple: '/logo.png',
  },
  openGraph: {
    type: 'website',
    siteName: 'LockinDoc',
    title: 'LockinDoc',
    description: shareDescription,
    url: '/',
    locale: 'en_PK',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LockinDoc',
    description: shareDescription,
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body className={`${dmSans.variable} ${playfairDisplay.variable}`}>
        {children}
      </body>
    </html>
  )
}