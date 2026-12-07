import { Geist } from 'next/font/google'
import React from 'react'

import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' })

export const metadata = {
  description: 'A learning management kit built on Payload.',
  title: 'Folio',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html lang="en" className={geist.variable}>
      <body className="font-sans antialiased">
        <main>{children}</main>
      </body>
    </html>
  )
}
