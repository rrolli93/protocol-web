import type { Metadata } from 'next'
import { Barlow_Condensed, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'
import { Suspense } from 'react'
import AuthCatcher from './components/AuthCatcher'
import DevSwitcher from './components/DevSwitcher'
import './globals.css'

const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-barlow',
  display: 'swap',
})

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-jetbrains',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: 'Dare — friends fund the challenge',
  description: 'Dare a friend for a good cause. The doer never pays. Done pays the bounty minus a fee. Missed refunds the funder.',
  manifest: '/manifest.json',
  openGraph: {
    title: 'Dare — friends fund the challenge',
    description: 'The doer never pays. Done pays the doer. Missed refunds the funder.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dare — friends fund the challenge',
    description: 'The doer never pays. Done pays the doer. Missed refunds the funder.',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${barlow.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <body>
        <DevSwitcher />
        <Suspense>
          <AuthCatcher />
        </Suspense>
        {children}
      </body>
    </html>
  )
}
