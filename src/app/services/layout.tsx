import type { Metadata } from 'next'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Services',
  description: 'Weddings, corporate galas, birthdays, graduations, picnics, anniversaries, baby showers and private events. Full-service event design in Nairobi, Kenya.',
  keywords: [
    'event design services Nairobi',
    'wedding decor Kenya',
    'corporate event planners Nairobi',
    'birthday decor Nairobi',
    'graduation decor Kenya',
    'anniversary decor Kenya',
    'baby shower decor Nairobi',
    'picnic setup Nairobi',
  ],
  alternates: { canonical: `${siteUrl}/services` },
  robots: defaultRobots,
  openGraph: {
    title: 'Services | Events District',
    description: "Nairobi, Kenya's full-service event design studio for weddings, corporate events, celebrations, and picnics.",
    url: `${siteUrl}/services`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function ServicesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
