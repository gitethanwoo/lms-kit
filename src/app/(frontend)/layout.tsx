import { Geist } from 'next/font/google'
import React from 'react'

import { Toaster } from '@/components/ui/sonner'

import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' })

export const metadata = {
  description: 'A learning management kit built on Payload.',
  title: 'Folio',
}

export const viewport = { viewportFit: 'cover' }

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html lang="en" className={geist.variable}>
      <body className="font-sans antialiased">
        {children}
        <Toaster
          position="bottom-right"
          offset={{ bottom: 'calc(24px + var(--bottom-bar))', right: '24px' }}
          mobileOffset={{ bottom: 'calc(16px + var(--bottom-bar))' }}
        />
      </body>
    </html>
  )
}
