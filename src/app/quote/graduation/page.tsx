import type { Metadata } from 'next'
import { GraduationQuoteClient } from '@/components/quote/GraduationQuoteClient'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Graduation Decor Quote',
  description: 'Instant graduation decor quote for Nairobi, Kenya. Achievement backdrops, celebration setups & themed styling, priced in real time. Free to build.',
  keywords: [
    'graduation decor quote Nairobi',
    'graduation party decor pricing Kenya',
    'graduation decorators Nairobi',
    'graduation celebration decor Kenya',
  ],
  alternates: { canonical: `${siteUrl}/quote/graduation` },
  robots: defaultRobots,
  openGraph: {
    title: 'Graduation Decor Quote | Events District',
    description: 'Instant custom graduation decor pricing across Nairobi, Kenya.',
    url: `${siteUrl}/quote/graduation`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function GraduationQuotePage() {
  return <GraduationQuoteClient />
}