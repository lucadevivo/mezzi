import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'I miei turni · Portapizze',
  description: 'Registra e tieni traccia dei tuoi turni da portapizze: fisso, consegne e mance.',
  icons: {
    icon: [
      { url: '/icon-light-v2-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-v2-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon-v2.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon-v2.png',
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f4ef' },
    { media: '(prefers-color-scheme: dark)', color: '#171717' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it" className="bg-background" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <div className="app-bg" aria-hidden="true" />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
