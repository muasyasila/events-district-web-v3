import type { Metadata } from 'next'
import { BirthdayQuoteClient } from '@/components/quote/BirthdayQuoteClient'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Birthday Decor Quote',
  description: 'Instant birthday party decor quote for Nairobi, Kenya. Balloons, backdrops, florals & full styling packages, priced in real time. Free to build.',
  keywords: [
    'birthday decor quote Nairobi',
    'birthday party decor pricing Kenya',
    'birthday decorators Nairobi',
    'party decor cost Kenya',
  ],
  alternates: { canonical: `${siteUrl}/quote/birthday` },
  robots: defaultRobots,
  openGraph: {
    title: 'Birthday Decor Quote | Events District',
    description: 'Instant custom birthday party decor pricing across Nairobi, Kenya.',
    url: `${siteUrl}/quote/birthday`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function BirthdayQuotePage() {
  return <BirthdayQuoteClient />
}