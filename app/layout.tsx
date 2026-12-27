import '@fontsource-variable/anek-latin/standard.css'
import '@fontsource/mukta/400.css'
import '@fontsource/mukta/600.css'
import './globals.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: { default: 'Twiggy Genie', template: '%s | Twiggy Genie' },
  description: 'Order food by saying it, with proof that it is safe for every person at the table.',
}
export const viewport: Viewport = { themeColor: '#2b1026' }

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
