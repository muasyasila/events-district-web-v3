import type { Metadata } from 'next'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Contact Events District in Nairobi, Kenya for a free consultation on weddings, corporate events, birthdays, and celebrations across the country.',
  keywords: [
    'contact Events District',
    'event planners Nairobi contact',
    'wedding consultation Kenya',
    'event design studio Nairobi',
    'book event decorators Kenya',
  ],
  alternates: { canonical: `${siteUrl}/contact` },
  robots: defaultRobots,
  openGraph: {
    title: 'Contact Us | Events District',
    description: "Reach out to Nairobi, Kenya's event design studio and start planning your event.",
    url: `${siteUrl}/contact`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
