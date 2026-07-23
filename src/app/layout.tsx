import type { Metadata, Viewport } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from 'next-themes'
import Navigation from '@/components/layout/Navigation'
import LuxuryFooter from '@/components/layout/Footer'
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
}

export const metadata: Metadata = {
  metadataBase: new URL('https://eventsdistrict.co.ke'),
  title: {
    default: 'Events District | Event Planning Nairobi, Kenya',
    template: '%s | Events District'
  },
  description: 'Full-service event design studio in Nairobi, Kenya. We design weddings, corporate galas, birthdays, graduations, picnics, anniversaries, baby showers, and private celebrations with instant quotes available.',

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

    // Location-based (Geo SEO)
    'Nairobi events',
    'Kenya events',
    'event decorators Nairobi',
    'wedding planner Kenya',
    'event management Nairobi',
    'event design studio Nairobi',
    'event planners Kenya',
    'corporate event decorators Nairobi',
    'wedding decorators Karen Nairobi',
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
      'en': 'https://www.eventsdistrict.co.ke',
      'en-US': 'https://www.eventsdistrict.co.ke',
      'en-KE': 'https://www.eventsdistrict.co.ke/ke',
      'sw': 'https://www.eventsdistrict.co.ke/sw',
    },
  },
  
  // Open Graph for social media (Facebook, LinkedIn, etc.)
  openGraph: {
    title: 'Events District | Event Planning in Nairobi, Kenya',
    description: 'Full-service event design studio in Nairobi, Kenya. Transform your vision into reality with Kenya\'s trusted event design team for weddings, corporate galas, birthdays, graduations, picnics, anniversaries, baby showers, and private celebrations.',
    url: 'https://www.eventsdistrict.co.ke',
    siteName: 'Events District',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Events District - Event Design & Decor in Nairobi, Kenya',
        type: 'image/jpeg',
      },
      {
        url: '/og-image-square.jpg',
        width: 600,
        height: 600,
        alt: 'Events District Logo - Event Design Studio Nairobi',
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
    title: 'Events District | Event Design Studio Nairobi, Kenya',
    description: 'Full-service event design studio in Nairobi, Kenya. Weddings, corporate galas, birthdays, graduations, picnics, anniversaries, baby showers, and private celebrations.',
    images: {
      url: '/twitter-image.jpg',
      alt: 'Events District - Professional Event Design in Nairobi, Kenya',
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
  
  // Verification for search consoles
  verification: {
    google: 'your-google-verification-code', // Replace after Google Search Console setup
    yandex: 'your-yandex-verification-code', // Optional: For Yandex search
    other: {
      'msvalidate.01': 'your-bing-verification-code', // Bing Webmaster Tools
      'facebook-domain-verification': 'your-facebook-verification-code', // Facebook Business
      'p:domain_verify': 'your-pinterest-verification-code', // Pinterest
    },
  },
  
  // Categorization for better search understanding
  category: 'event-design',
  classification: 'Event Design & Décor Services | Wedding Planning | Corporate Events | Party Planning | Nairobi, Kenya',
  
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
    'ICBM': '-1.286389, 36.817223',
    
    // Contact information
    'contact:email': 'hello@eventsdistrict.co.ke',
    'contact:phone': '+254768842000',
    'contact:phone:wa': '+254768842000',
    
    // Business hours (schema.org compatible)
    'business:hours': 'Mon-Fri 09:00-18:00, Sat 10:00-16:00',
    
    // Service areas
    'area:served': 'Nairobi, Mombasa, Kisumu, Nakuru, Eldoret, Kenya',
    
    // Languages supported
    'language': 'English, Swahili',
    
    // Currency
    'currency': 'KES',
    
    // Price range indicator
    'price:range': 'KES 15,000 - KES 2,000,000+',
    
    'format-detection': 'telephone=yes',
  },
}

// Structured Data for rich results - Updated domain to include www
const localBusinessSchemaString = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://www.eventsdistrict.co.ke/#localbusiness",
  "name": "Events District",
  "alternateName": "Events District Studio",
  "description": "Full-service event design studio in Nairobi, Kenya specializing in weddings, corporate galas, birthdays, graduations, picnics, anniversaries, baby showers, and private celebrations. Get instant quotes online.",
  "url": "https://www.eventsdistrict.co.ke",
  "logo": "https://www.eventsdistrict.co.ke/logo.png",
  "image": "https://www.eventsdistrict.co.ke/og-image.jpg",
  "priceRange": "KES 15,000 - KES 2,000,000+",
  "telephone": "+254768842000",
  "email": "hello@eventsdistrict.co.ke",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Karen Shopping Centre",
    "addressLocality": "Nairobi",
    "addressRegion": "Nairobi County",
    "postalCode": "00509",
    "addressCountry": "KE"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": -1.286389,
    "longitude": 36.817223
  },
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      "opens": "09:00",
      "closes": "18:00"
    },
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": "Saturday",
      "opens": "10:00",
      "closes": "16:00"
    }
  ],
  "sameAs": [
    "https://instagram.com/eventsdistrict",
    "https://facebook.com/eventsdistrict",
    "https://twitter.com/eventsdistrict",
    "https://linkedin.com/company/eventsdistrict",
    "https://pinterest.com/eventsdistrict",
    "https://tiktok.com/@eventsdistrict"
  ],
  "serviceArea": {
    "@type": "Country",
    "name": "Kenya"
  },
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Event Design Services",
    "itemListElement": [
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Wedding Decor",
          "description": "Complete wedding decoration services including ceremonies and receptions, in Nairobi and across Kenya",
          "provider": { "@type": "LocalBusiness", "name": "Events District" },
          "areaServed": "Kenya"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Corporate Events & Galas",
          "description": "Professional corporate event and gala design and execution in Nairobi, Kenya",
          "provider": { "@type": "LocalBusiness", "name": "Events District" },
          "areaServed": "Kenya"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Birthday Parties",
          "description": "Milestone and themed birthday party decor in Nairobi, Kenya",
          "provider": { "@type": "LocalBusiness", "name": "Events District" },
          "areaServed": "Kenya"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Graduation Parties",
          "description": "Graduation celebration decor and achievement backdrops in Nairobi, Kenya",
          "provider": { "@type": "LocalBusiness", "name": "Events District" },
          "areaServed": "Kenya"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Picnics",
          "description": "Styled outdoor picnic setups with florals and grazing platters in Nairobi, Kenya",
          "provider": { "@type": "LocalBusiness", "name": "Events District" },
          "areaServed": "Kenya"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Anniversary Celebrations",
          "description": "Milestone anniversary and vow renewal decor in Nairobi, Kenya",
          "provider": { "@type": "LocalBusiness", "name": "Events District" },
          "areaServed": "Kenya"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Baby Showers",
          "description": "Baby shower and gender reveal decor in Nairobi, Kenya",
          "provider": { "@type": "LocalBusiness", "name": "Events District" },
          "areaServed": "Kenya"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": "Private Celebrations",
          "description": "Bespoke private and social event design in Nairobi, Kenya",
          "provider": { "@type": "LocalBusiness", "name": "Events District" },
          "areaServed": "Kenya"
        }
      }
    ]
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.9",
    "ratingCount": "150",
    "bestRating": "5",
    "worstRating": "1",
    "reviewCount": "150"
  },
  "potentialAction": {
    "@type": "ReserveAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": "https://www.eventsdistrict.co.ke/contact",
      "inLanguage": "en",
      "actionPlatform": [
        "http://schema.org/DesktopWebPlatform",
        "http://schema.org/MobileWebPlatform"
      ]
    }
  }
})

const organizationSchemaString = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://www.eventsdistrict.co.ke/#organization",
  "name": "Events District",
  "url": "https://www.eventsdistrict.co.ke",
  "logo": {
    "@type": "ImageObject",
    "url": "https://www.eventsdistrict.co.ke/logo.png",
    "width": "512",
    "height": "512"
  },
  "contactPoint": [
    {
      "@type": "ContactPoint",
      "telephone": "+254768842000",
      "contactType": "customer service",
      "areaServed": "KE",
      "availableLanguage": ["English", "Swahili"],
      "responseTime": "within 1 hour"
    },
    {
      "@type": "ContactPoint",
      "telephone": "+254722967379",
      "contactType": "sales",
      "areaServed": "KE",
      "availableLanguage": ["English", "Swahili"]
    }
  ],
  "founder": {
    "@type": "Person",
    "name": "Events District Team"
  },
  "foundingDate": "2014",
  "foundingLocation": "Nairobi, Kenya",
  "numberOfEmployees": {
    "@type": "QuantitativeValue",
    "value": "15"
  },
  "award": [
    "Best Event Design Studio - Kenya 2023",
    "Wedding Planner of the Year 2023"
  ],
  "brand": {
    "@type": "Brand",
    "name": "Events District",
    "logo": "https://www.eventsdistrict.co.ke/logo.png"
  }
})

const websiteSchemaString = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://www.eventsdistrict.co.ke/#website",
  "name": "Events District",
  "url": "https://www.eventsdistrict.co.ke",
  "potentialAction": {
    "@type": "SearchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": "https://www.eventsdistrict.co.ke/services?q={search_term_string}"
    },
    "query-input": "required name=search_term_string"
  },
  "inLanguage": "en"
})

const breadcrumbSchemaString = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": "https://www.eventsdistrict.co.ke"
    }
  ]
})

const faqSchemaString = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What event decor services do you offer?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "We offer comprehensive event design services in Nairobi, Kenya including weddings, corporate events and galas, birthdays, graduations, picnics, anniversaries, baby showers, and private celebrations."
      }
    },
    {
      "@type": "Question",
      "name": "Do you offer instant quotes?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes! We offer instant quotes for weddings, birthdays, graduations, and picnics through our online quote engine, with custom quotes available for corporate events, anniversaries, baby showers, and private celebrations."
      }
    },
    {
      "@type": "Question",
      "name": "Where are you located?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "We are based in Nairobi, Kenya and serve clients across the country including Mombasa, Kisumu, Nakuru, and Eldoret."
      }
    },
    {
      "@type": "Question",
      "name": "How far in advance should I book?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "We recommend booking 3-6 months in advance for weddings and large events. For smaller events, 1-2 months is typically sufficient."
      }
    },
    {
      "@type": "Question",
      "name": "What areas do you serve?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "We serve clients across Kenya including Nairobi, Mombasa, Kisumu, Nakuru, Eldoret, and other major towns. We also provide services for destination events across East Africa."
      }
    },
    {
      "@type": "Question",
      "name": "Do you have a physical location?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes, our studio is located at Karen Shopping Centre in Nairobi, Kenya. We welcome clients by appointment for consultations and planning sessions."
      }
    }
  ]
})

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${playfair.variable}`}>
      <head>
        {/* Preconnect to external resources for faster loading */}
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="dns-prefetch" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        
        {/* Performance hints */}
        <link rel="preload" href="/og-image.jpg" as="image" type="image/jpeg" />
        <link rel="preload" href="/logo.png" as="image" type="image/png" />
        
        {/* Security headers (can be moved to middleware for production) */}
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta httpEquiv="X-Frame-Options" content="DENY" />
        <meta httpEquiv="X-XSS-Protection" content="1; mode=block" />
        
        {/* FAVICON FIX - Force browser to use your custom favicon instead of Next.js default */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="shortcut icon" href="/favicon.ico" />
        
        {/* Additional SEO meta tags that Google looks for */}
        <meta name="google-site-verification" content="your-google-verification-code" />
        <meta name="bingbot" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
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
          <Navigation />
          <main className="pt-16 lg:pt-20">
            {children}
          </main>
          <LuxuryFooter />
        </ThemeProvider>
        
        {/* Analytics and Performance Monitoring */}
        <Analytics />
        <SpeedInsights />
        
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
        
        {/* Google Analytics (replace with your measurement ID) */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-XXXXXXXXXX');
          `}
        </Script>
        
        {/* Facebook Pixel (replace with your pixel ID) */}
        <Script id="facebook-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', 'YOUR-PIXEL-ID');
            fbq('track', 'PageView');
          `}
        </Script>
        
        {/* Microsoft Clarity (optional - for heatmaps) */}
        <Script id="microsoft-clarity" strategy="lazyOnload">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "YOUR-CLARITY-ID");
          `}
        </Script>
      </body>
    </html>
  )
}