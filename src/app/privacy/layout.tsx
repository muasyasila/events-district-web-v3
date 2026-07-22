import type { Metadata } from 'next'
import { siteUrl, siteName, defaultRobots, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: "Read how Events District, a Nairobi, Kenya event design studio, collects, uses, and protects your personal information.",
  keywords: ['Events District privacy policy', 'data protection Kenya', 'event studio privacy Nairobi'],
  alternates: { canonical: `${siteUrl}/privacy` },
  robots: defaultRobots,
  openGraph: {
    title: 'Privacy Policy | Events District',
    description: 'How Events District protects your personal information.',
    url: `${siteUrl}/privacy`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
