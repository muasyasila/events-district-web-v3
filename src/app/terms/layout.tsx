import type { Metadata } from 'next'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of service for Events District, covering bookings, quotes, and use of our event design services in Nairobi, Kenya.',
  keywords: ['Events District terms of service', 'event booking terms Kenya', 'event studio terms Nairobi'],
  alternates: { canonical: `${siteUrl}/terms` },
  robots: defaultRobots,
  openGraph: {
    title: 'Terms of Service | Events District',
    description: 'Terms governing bookings and quotes with Events District.',
    url: `${siteUrl}/terms`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
