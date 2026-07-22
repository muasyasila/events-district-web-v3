import type { Metadata } from 'next'
import { QuoteEngineClient } from '@/components/quote/QuoteEngineClient'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Wedding Decor Quote',
  description: 'Instant wedding decor quote for Nairobi, Kenya. Ceremony arches, reception centrepieces, florals & lighting, priced in real time. Free to build.',
  keywords: [
    'wedding decor quote Nairobi',
    'wedding decor pricing Kenya',
    'wedding planner quote Nairobi',
    'ceremony decor cost Kenya',
  ],
  alternates: { canonical: `${siteUrl}/quote/wedding` },
  robots: defaultRobots,
  openGraph: {
    title: 'Wedding Decor Quote | Events District',
    description: 'Instant custom wedding decor pricing for ceremonies and receptions in Nairobi, Kenya.',
    url: `${siteUrl}/quote/wedding`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function WeddingQuotePage() {
  return <QuoteEngineClient serviceSlug="wedding" />
}