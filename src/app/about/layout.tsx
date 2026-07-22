import type { Metadata } from 'next'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'About Us',
  description: "Events District is Nairobi, Kenya's event design studio, planning weddings, galas, birthdays & celebrations since 2015. Meet the team behind the work.",
  keywords: [
    'about Events District',
    'event design studio Nairobi',
    'wedding planners Kenya',
    'event decor company Nairobi',
    'event planning team Kenya',
  ],
  alternates: { canonical: `${siteUrl}/about` },
  robots: defaultRobots,
  openGraph: {
    title: 'About Us | Events District',
    description: "The story behind Nairobi, Kenya's event design studio, from 2015 to today.",
    url: `${siteUrl}/about`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
