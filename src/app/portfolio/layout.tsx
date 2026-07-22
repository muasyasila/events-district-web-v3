import type { Metadata } from 'next'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Portfolio | Our Work',
  description: 'See real weddings, galas, birthdays, graduations, and picnics designed by Events District across Nairobi and Kenya. Browse our full portfolio of work.',
  keywords: [
    'event decor portfolio Nairobi',
    'wedding decor examples Kenya',
    'event design gallery Nairobi',
    'past events Events District',
    'party decor photos Kenya',
  ],
  alternates: { canonical: `${siteUrl}/portfolio` },
  robots: defaultRobots,
  openGraph: {
    title: 'Portfolio | Events District',
    description: 'Browse real weddings, celebrations, and corporate events designed in Nairobi, Kenya by Events District.',
    url: `${siteUrl}/portfolio`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function PortfolioLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
