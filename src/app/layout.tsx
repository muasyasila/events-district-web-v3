import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from 'next-themes'
import Navigation from '@/components/layout/Navigation'
import LuxuryFooter from '@/components/layout/Footer'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Events District',
  description: 'Luxury event design and decoration',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider 
          attribute="class" 
          defaultTheme="dark" 
          enableSystem={false}
          disableTransitionOnChange
          storageKey="events-district-theme"
        >
          <Navigation />
          <main className="pt-16 lg:pt-20">
            {children}
          </main>
          <LuxuryFooter />
        </ThemeProvider>
      </body>
    </html>
  )
}