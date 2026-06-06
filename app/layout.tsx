import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'WA Catalog — WhatsApp Cloth Shop Automation',
  description: 'Automate your cloth shop on WhatsApp with smart catalogs and instant image replies.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#080b14] text-white antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
