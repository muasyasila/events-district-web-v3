import type { Metadata } from 'next'
import { ServicesCodex } from '@/components/quote/ServicesCodex'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Free Instant Event Quote',
  description: 'Get a free instant quote for weddings, birthdays, graduations, or picnics in Nairobi, Kenya. Build your custom event package online in minutes.',
  keywords: [
    'instant event quote Nairobi',
    'free wedding quote Kenya',
    'birthday decor quote Nairobi',
    'event quote calculator Kenya',
  ],
  alternates: { canonical: `${siteUrl}/quote` },
  robots: defaultRobots,
  openGraph: {
    title: 'Free Instant Event Quote | Events District',
    description: 'Instant, free quotes for weddings, birthdays, graduations, and picnics across Nairobi, Kenya.',
    url: `${siteUrl}/quote`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function QuoteLandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <ServicesCodex />
    </div>
  )
}