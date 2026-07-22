import type { Metadata } from 'next'
import { PicnicQuoteClient } from '@/components/quote/PicnicQuoteClient'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Picnic Setup Quote',
  description: 'Instant picnic setup quote for Nairobi, Kenya. Florals, grazing platters & styled seating for dates, proposals & celebrations. Free to build.',
  keywords: [
    'picnic setup quote Nairobi',
    'picnic decor pricing Kenya',
    'picnic planners Nairobi',
    'outdoor picnic setup Kenya',
  ],
  alternates: { canonical: `${siteUrl}/quote/picnic` },
  robots: defaultRobots,
  openGraph: {
    title: 'Picnic Setup Quote | Events District',
    description: 'Instant custom picnic setup pricing across Nairobi, Kenya.',
    url: `${siteUrl}/quote/picnic`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function PicnicQuotePage() {
  return <PicnicQuoteClient />
}