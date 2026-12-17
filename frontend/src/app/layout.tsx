import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Coloriage - Photo to Coloring Page',
  description: 'Turn your photos into beautiful coloring book pages',
  keywords: ['coloriage', 'coloring', 'photo', 'image processing', 'art'],
  authors: [{ name: 'Coloriage App' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://coloriage-app.com',
    siteName: 'Coloriage',
    title: 'Coloriage - Photo to Coloring Page',
    description: 'Turn your photos into beautiful coloring book pages',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Coloriage - Photo to Coloring Page',
    description: 'Turn your photos into beautiful coloring book pages',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
