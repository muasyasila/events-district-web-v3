import type { Metadata, Viewport } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from 'next-themes'
import { MotionConfig } from 'framer-motion'
import Navigation from '@/components/layout/Navigation'
import LuxuryFooter from '@/components/layout/Footer'
import WhatsAppBubble from '@/components/layout/WhatsAppBubble'
import FeedbackBubble from '@/components/layout/FeedbackBubble'
import CookieConsent from '@/components/layout/CookieConsent'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import Script from 'next/script'

// Optimize fonts for performance and SEO
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: true,
  variable: '--font-inter',
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-playfair',
  preload: true,
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
  colorScheme: 'light dark',
}

export const metadata: Metadata = {
  metadataBase: new URL('https://eventsdistrict.co.ke'),
  title: {
    default: 'Events District | Event Planning in Nairobi & Across Kenya',
    template: '%s | Events District',
  },
  description:
    'Events District offers full-service event planning in Nairobi, Kenya with nationwide delivery. We design weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations across the country. Our vision: creating extraordinary events from intimate gatherings to large-scale state events-with instant quotes available.',

  // Comprehensive keywords for maximum SEO reach
  keywords: [
    // Primary keywords
    'event decor',
    'wedding decor',
    'event design',
    'event planning',

    // Service-specific (all event types)
    'wedding decor Kenya',
    'wedding planner Nairobi',
    'birthday decor Nairobi',
    'graduation decor Kenya',
    'corporate event planners Nairobi',
    'corporate gala decor Kenya',
    'picnic setup Nairobi',
    'anniversary decor Kenya',
    'baby shower decor Nairobi',
    'private event planners Kenya',
    'party decorators',
    'event stylist Kenya',
    'wedding decorations',
    'party decorations Nairobi',

    // UNIVERSITY GRADUATIONS
    'university graduation decor Kenya',
    'graduation party planner Nairobi',
    'campus graduation events Kenya',
    'university graduation ceremonies Nairobi',
    'graduation decoration packages',
    'college graduation decor',
    'graduate party ideas Kenya',
    'university event planning Nairobi',
    'graduation stage decor Kenya',
    'student graduation celebration',
    'university convocation decor',
    'graduation photo backdrop Nairobi',

    // CORPORATE & COMPANY EVENTS
    'corporate event planner Nairobi',
    'company event planning Kenya',
    'corporate gala decor Kenya',
    'corporate event management Nairobi',
    'company anniversary events',
    'corporate team building decor',
    'business event planning Kenya',
    'corporate dinner gala Nairobi',
    'company celebration events',
    'corporate event stylist Kenya',
    'executive event planning Nairobi',
    'corporate awards ceremony decor',
    'company retreat event planning',
    'corporate product launch events',
    'staff appreciation event decor',
    'corporate Christmas party Nairobi',
    'company end of year party decor',
    'corporate event production Kenya',

    // STATE EVENTS (Your Vision)
    'state events Kenya',
    'government event planning Kenya',
    'national events Kenya',
    'presidential event decor',
    'diplomatic events Nairobi',

    // Location-based (Geo SEO)
    'Nairobi events',
    'Kenya events',
    'event decorators Nairobi',
    'wedding planner Kenya',
    'event management Nairobi',
    'event design Nairobi',
    'event planners Kenya',
    'corporate event decorators Nairobi',
    'wedding decorators Nairobi',
    'event planners Westlands',
    'event decor Lavington',
    'wedding planner Mombasa',
    'event decor Kisumu',

    // Long-tail keywords
    'best event decorators in Nairobi',
    'affordable wedding decor Kenya',
    'event design services Nairobi',
    'professional event stylists near me',
    'event decoration companies in Kenya',
    'wedding decoration packages Nairobi',
    'corporate event styling Kenya',
    'birthday party decorators Nairobi',
  ].join(', '),

  authors: [{ name: 'Events District', url: 'https://eventsdistrict.co.ke/about' }],
  creator: 'Events District',
  publisher: 'Events District',
  generator: 'Next.js',

  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // Canonical and language alternatives
  alternates: {
    canonical: 'https://www.eventsdistrict.co.ke',
    languages: {
      en: 'https://www.eventsdistrict.co.ke',
      'en-US': 'https://www.eventsdistrict.co.ke',
      'en-KE': 'https://www.eventsdistrict.co.ke',
      sw: 'https://www.eventsdistrict.co.ke/sw',
    },
  },

  // Open Graph for social media (Facebook, LinkedIn, etc.)
  openGraph: {
    title: 'Events District | Event Planning in Nairobi, Kenya',
    description:
      "Full-service event planning in Nairobi, Kenya. Transform your vision into reality with Kenya's trusted event design team for weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations.",
    url: 'https://www.eventsdistrict.co.ke',
    siteName: 'Events District',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Events District. Event Design and Decor in Nairobi, Kenya',
        type: 'image/jpeg',
      },
      {
        url: '/og-image-square.jpg',
        width: 600,
        height: 600,
        alt: 'Events District Logo. Event Design Nairobi',
        type: 'image/jpeg',
      },
    ],
    locale: 'en_KE',
    type: 'website',
    emails: ['hello@eventsdistrict.co.ke'],
    phoneNumbers: ['+254768842000', '+254722967379', '+254707057070'],
    countryName: 'Kenya',
    // Additional OG tags
    determiner: 'the',
    audio: [],
    videos: [],
  },

  // Twitter Card for optimal Twitter sharing
  twitter: {
    card: 'summary_large_image',
    site: '@eventsdistrict',
    siteId: 'eventsdistrict',
    creator: '@eventsdistrict',
    creatorId: 'eventsdistrict',
    title: 'Events District | Event Planning in Nairobi, Kenya',
    description:
      'Full-service event planning in Nairobi, Kenya. Weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations.',
    images: {
      url: '/twitter-image.jpg',
      alt: 'Events District. Professional Event Design in Nairobi, Kenya',
    },
  },

  // Favicons and app icons - Updated for realfavicongenerator output
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/favicon-128.png', sizes: '128x128', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { url: '/apple-touch-icon-152x152.png', sizes: '152x152', type: 'image/png' },
      { url: '/apple-touch-icon-120x120.png', sizes: '120x120', type: 'image/png' },
    ],
    other: [
      {
        rel: 'mask-icon',
        url: '/safari-pinned-tab.svg',
        color: '#D4AF37',
      },
      {
        rel: 'apple-touch-startup-image',
        url: '/apple-splash.png',
      },
      {
        rel: 'icon',
        url: '/android-chrome-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        rel: 'icon',
        url: '/android-chrome-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  },

  manifest: '/site.webmanifest',

  // Categorization for better search understanding
  category: 'event-design',
  classification:
    'Event Design & Décor Services | Wedding Planning | Corporate Events | Party Planning | Nairobi, Kenya',

  // Additional metadata
  applicationName: 'Events District',
  referrer: 'origin-when-cross-origin',
  formatDetection: {
    email: true,
    address: true,
    telephone: true,
  },

  // Bookmark and social links
  bookmarks: ['https://www.eventsdistrict.co.ke'],

  // Apple specific
  appleWebApp: {
    title: 'Events District',
    statusBarStyle: 'black-translucent',
    capable: true,
  },

  // Geo-targeting (Critical for local SEO)
  other: {
    // Geo positioning for local search
    'geo.region': 'KE-30', // Nairobi county code
    'geo.placename': 'Nairobi',
    'geo.position': '-1.286389;36.817223',
    ICBM: '-1.286389, 36.817223',

    // Additional geo tags for better local SEO
    'og:locality': 'Nairobi',
    'og:country-name': 'Kenya',

    // Contact information
    'contact:email': 'hello@eventsdistrict.co.ke',
    'contact:phone': '+254768842000',
    'contact:phone:wa': '+254768842000',

    // Business hours (schema.org compatible)
    'business:hours': 'Mon-Fri 09:00-18:00, Sat 10:00-16:00',

    // Service areas
    'area:served': 'Nairobi, Mombasa, Kisumu, Nakuru, Eldoret, Kenya',

    // Languages supported
    language: 'English, Swahili',

    // Currency
    currency: 'KES',

    // Price range indicator
    'price:range': 'KES 15,000 to KES 2,000,000+',

    'format-detection': 'telephone=yes',
  },
}

// ─── Structured Data for rich results ──────────────────────────────────────

const localBusinessSchemaString = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  '@id': 'https://www.eventsdistrict.co.ke/#localbusiness',
  name: 'Events District',
  alternateName: 'Events District',
  description:
    'Full-service event planning in Nairobi, Kenya specializing in weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations. Get instant quotes online.',
  url: 'https://www.eventsdistrict.co.ke',
  logo: 'https://www.eventsdistrict.co.ke/logo.png',
  image: 'https://www.eventsdistrict.co.ke/og-image.jpg',
  priceRange: 'KES 15,000 to KES 2,000,000+',
  telephone: '+254768842000',
  email: 'hello@eventsdistrict.co.ke',
  openingHours: 'Mo-Fr 09:00-18:00, Sa 10:00-16:00',
  inLanguage: 'en',
  citation: 'https://www.eventsdistrict.co.ke',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Nairobi',
    addressRegion: 'Nairobi County',
    addressCountry: 'KE',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: -1.286389,
    longitude: 36.817223,
  },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '09:00',
      closes: '21:00',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: 'Saturday',
      opens: '10:00',
      closes: '16:00',
    },
  ],
  sameAs: [
    'https://instagram.com/events_districtt',
    'https://facebook.com/events_district',
    'https://tiktok.com/@events_district',
    'https://youtube.com/@eventsdistrict',
    'https://www.pinterest.com/events_district/',
  ],
  serviceArea: {
    '@type': 'Country',
    name: 'Kenya',
  },
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Event Planning Services',
    itemListElement: [
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Wedding Decor',
          description:
            'Complete wedding decoration services including ceremonies and receptions, in Nairobi and across Kenya',
          provider: { '@type': 'LocalBusiness', name: 'Events District' },
          areaServed: 'Kenya',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'University Graduations',
          description:
            'Comprehensive graduation ceremony decor including stages, backdrops, photo areas, and celebration setups for universities in Nairobi and across Kenya',
          provider: { '@type': 'LocalBusiness', name: 'Events District' },
          areaServed: 'Kenya',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Corporate Events & Company Celebrations',
          description:
            'Professional corporate event planning including galas, awards ceremonies, product launches, company anniversaries, team building, and end-of-year parties in Nairobi and across Kenya',
          provider: { '@type': 'LocalBusiness', name: 'Events District' },
          areaServed: 'Kenya',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Birthday Parties',
          description: 'Milestone and themed birthday party decor in Nairobi, Kenya',
          provider: { '@type': 'LocalBusiness', name: 'Events District' },
          areaServed: 'Kenya',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Graduation Parties',
          description: 'Graduation celebration decor and achievement backdrops in Nairobi, Kenya',
          provider: { '@type': 'LocalBusiness', name: 'Events District' },
          areaServed: 'Kenya',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Picnics',
          description:
            'Styled outdoor picnic setups with florals and grazing platters in Nairobi, Kenya',
          provider: { '@type': 'LocalBusiness', name: 'Events District' },
          areaServed: 'Kenya',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Anniversary Celebrations',
          description: 'Milestone anniversary and vow renewal decor in Nairobi, Kenya',
          provider: { '@type': 'LocalBusiness', name: 'Events District' },
          areaServed: 'Kenya',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Baby Showers',
          description: 'Baby shower and gender reveal decor in Nairobi, Kenya',
          provider: { '@type': 'LocalBusiness', name: 'Events District' },
          areaServed: 'Kenya',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Private Celebrations',
          description: 'Bespoke private and social event planning in Nairobi, Kenya',
          provider: { '@type': 'LocalBusiness', name: 'Events District' },
          areaServed: 'Kenya',
        },
      },
    ],
  },
  potentialAction: {
    '@type': 'ReserveAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://www.eventsdistrict.co.ke/contact',
      inLanguage: 'en',
      actionPlatform: [
        'http://schema.org/DesktopWebPlatform',
        'http://schema.org/MobileWebPlatform',
      ],
    },
  },
})

const organizationSchemaString = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': 'https://www.eventsdistrict.co.ke/#organization',
  name: 'Events District',
  url: 'https://www.eventsdistrict.co.ke',
  logo: {
    '@type': 'ImageObject',
    url: 'https://www.eventsdistrict.co.ke/logo.png',
    width: '512',
    height: '512',
  },
  contactPoint: [
    {
      '@type': 'ContactPoint',
      telephone: '+254768842000',
      contactType: 'customer service',
      areaServed: 'KE',
      availableLanguage: ['English', 'Swahili'],
      responseTime: 'within 1 hour',
    },
    {
      '@type': 'ContactPoint',
      telephone: '+254722967379',
      contactType: 'sales',
      areaServed: 'KE',
      availableLanguage: ['English', 'Swahili'],
    },
  ],
  founder: {
    '@type': 'Person',
    name: 'Rodah Sila',
  },
  foundingDate: '2015',
  foundingLocation: 'Nairobi, Kenya',
  numberOfEmployees: {
    '@type': 'QuantitativeValue',
    value: '3',
  },
  brand: {
    '@type': 'Brand',
    name: 'Events District',
    logo: 'https://www.eventsdistrict.co.ke/logo.png',
  },
})

const websiteSchemaString = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': 'https://www.eventsdistrict.co.ke/#website',
  name: 'Events District',
  url: 'https://www.eventsdistrict.co.ke',
  inLanguage: 'en',
  mainEntityOfPage: {
    '@type': 'WebPage',
    '@id': 'https://www.eventsdistrict.co.ke/#webpage',
  },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://www.eventsdistrict.co.ke/services?q={search_term_string}',
    },
    'query-input': 'required name=search_term_string',
  },
})

const breadcrumbSchemaString = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: 'https://www.eventsdistrict.co.ke',
    },
  ],
})

const faqSchemaString = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What event decor services do you offer?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'We offer comprehensive event planning services in Nairobi, Kenya including weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do you offer instant quotes?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes! We offer instant quotes for weddings, university graduations, birthdays, graduations, and picnics through our online quote engine. Custom quotes are available for corporate galas, company events, anniversaries, baby showers, and private celebrations.',
      },
    },
    {
      '@type': 'Question',
      name: 'Where are you located?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'We are based in Nairobi, Kenya and serve clients across the country including Mombasa, Kisumu, Nakuru, and Eldoret.',
      },
    },
    {
      '@type': 'Question',
      name: 'How far in advance should I book?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'We recommend booking 3-6 months in advance for weddings, university graduations, and large corporate galas. For smaller events like birthdays and picnics, 1-2 months is typically sufficient.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do you plan university graduation events?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes! We specialize in university graduation ceremony decor including stage design, backdrop setups, photo areas, and celebration packages for graduations across Kenya.',
      },
    },
    {
      '@type': 'Question',
      name: 'What corporate events do you handle?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'We plan and design all types of corporate events including galas, awards ceremonies, product launches, company anniversaries, team building events, staff appreciation days, and end-of-year parties.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can you handle large corporate events?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Absolutely. We have experience managing corporate events for companies of all sizes across Nairobi and Kenya, from intimate executive dinners to large-scale galas and conferences.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do you offer instant quotes for events?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes! We offer instant quotes for weddings, university graduations, birthdays, graduations, and picnics through our online quote engine. Custom quotes are available for corporate galas, company events, anniversaries, baby showers, and private celebrations.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do you handle state events and large-scale celebrations?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, our vision includes creating extraordinary events from intimate gatherings to large-scale state events. We have the capacity and experience to handle events of any size and complexity across Kenya.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is your pricing range?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Our event planning services range from KES 15,000 for intimate setups to over KES 2,000,000 for large-scale luxury events. We offer transparent pricing with no hidden fees.',
      },
    },
    {
      '@type': 'Question',
      name: 'What areas do you serve?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: "We serve clients across Kenya including Nairobi, Mombasa, Kisumu, Nakuru, Eldoret, and other major towns. Whether it's a university graduation, corporate event, or private celebration, we bring our expertise to your preferred venue anywhere in Kenya and East Africa.",
      },
    },
  ],
})

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${playfair.variable}`}>
      <head>
        {/* ─── Preconnect to external resources for faster loading ─── */}
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* ─── Performance hints ─── */}
        <link rel="preload" href="/og-image.jpg" as="image" type="image/jpeg" />
        <link rel="preload" href="/logo.png" as="image" type="image/png" />

        {/* ─── Security headers ─── */}
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta httpEquiv="X-Frame-Options" content="DENY" />
        <meta httpEquiv="X-XSS-Protection" content="1; mode=block" />

        {/* ─── Blog RSS feed ─── */}
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Events District Journal"
          href="/feed.xml"
        />

        {/* ─── Additional SEO meta tags ─── */}
        <meta
          name="bingbot"
          content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
        />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className={`${inter.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
          storageKey="events-district-theme"
        >
          <MotionConfig reducedMotion="user">
            <Navigation />
            <main className="pt-16 lg:pt-20">{children}</main>
            <LuxuryFooter />
            <WhatsAppBubble />
            <FeedbackBubble />
          </MotionConfig>
        </ThemeProvider>

        {/* Analytics and Performance Monitoring, enabled after consent */}
        <CookieConsent>
          <Analytics />
          <SpeedInsights />
        </CookieConsent>

        {/* Schema.org markup for rich results - Moved to body with Script component */}
        <Script
          id="local-business-schema"
          type="application/ld+json"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: localBusinessSchemaString }}
        />
        <Script
          id="organization-schema"
          type="application/ld+json"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: organizationSchemaString }}
        />
        <Script
          id="website-schema"
          type="application/ld+json"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: websiteSchemaString }}
        />
        <Script
          id="breadcrumb-schema"
          type="application/ld+json"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: breadcrumbSchemaString }}
        />
        <Script
          id="faq-schema"
          type="application/ld+json"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: faqSchemaString }}
        />
      </body>
    </html>
  )
}
