import type { Metadata } from 'next'
import { QuoteStartSelector } from '@/components/quote/QuoteStartSelector'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Free Instant Event Quote',
  description:
    'Choose the right Events District planning experience for your wedding, birthday, graduation, picnic, or other event in Kenya.',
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
    description:
      'Choose an instant quote or book a consultation for your next event across Nairobi and Kenya.',
    url: `${siteUrl}/quote`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function QuoteLandingPage() {
  return <QuoteStartSelector />
}
