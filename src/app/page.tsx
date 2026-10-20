import Hero from '@/components/home/Hero'
import BrandStatement from '@/components/home/BrandStatement'
import EventShowcase from '@/components/home/EventShowcase'
import ProcessStrip from '@/components/home/ProcessStrip'
import { ServicesCodex } from '@/components/quote/ServicesCodex'
import { BlogsTeaser } from '@/components/home/BlogsTeaser'
import { ContactAtelier } from '@/components/home/ContactAtelier'
import TestimonialsSection from '@/components/home/TestimonialsSection'
import {
  getHeroImageOverrides,
  getWeddingPackageTierPricing,
  getBlogPosts,
  getHomepageTestimonials,
  getPublicCatalogItems,
  getPortfolioProjects,
  type HeroImageOverrides,
  type WeddingTierPricing,
  type HomepageTestimonialsData,
  type PublicCatalogItem,
} from '@/lib/data'
import { PopularCatalogSection } from '@/components/home/PopularCatalogSection'
import { HomePortfolioSection } from '@/components/home/HomePortfolioSection'
import type { BlogPost } from '@/types/blog'
import type { PortfolioProjectWithDetails } from '@/types/portfolio'
import { Suspense } from 'react'
import { siteUrl, siteName, ogImages } from '@/lib/seo'
import Script from 'next/script'

// ISR: Revalidate every hour for fresh content
export const revalidate = 3600 // 1 hour in seconds

// Metadata override for homepage (complements layout.tsx)
export const metadata = {
  title: 'Events District | Event Planning in Nairobi & Across Kenya',
  description:
    'Events District offers full-service event planning in Nairobi, Kenya with nationwide delivery. We design weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations across the country. Get live pricing for selected events or request a custom picnic quote.',
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    title: 'Events District | Event Planning in Nairobi, Kenya',
    description:
      "Full-service event planning in Nairobi, Kenya. Transform your vision into reality with Kenya's trusted event design team for weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations.",
    url: siteUrl,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Events District | Event Planning in Nairobi, Kenya',
    description:
      'Full-service event planning in Nairobi, Kenya. Weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations.',
    images: ogImages,
  },
}

// Loading fallback for lazy-loaded sections
function SectionSkeleton({
  height = 'h-64',
  className = '',
}: {
  height?: string
  className?: string
}) {
  return (
    <div className={`w-full ${height} bg-foreground/5 animate-pulse rounded-xl ${className}`} />
  )
}

// Breadcrumb structured data for homepage
const breadcrumbSchema = {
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
}

// FAQ structured data for homepage
const homeFaqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What event planning services do you offer in Nairobi?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'We offer full-service event planning in Nairobi and across Kenya including weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do you offer instant quotes for events?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Our online quote builder provides live pricing for weddings, birthdays, and graduations. For picnics, submit a custom quote request and our team will prepare a tailored proposal.',
      },
    },
    {
      '@type': 'Question',
      name: 'Where do you serve in Kenya?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'We are based in Nairobi, Kenya and serve clients nationwide including Mombasa, Kisumu, Nakuru, Eldoret, and other major towns. We also offer destination event services across East Africa.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do you handle large-scale state events?',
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
  ],
}

export default async function Home() {
  let heroImageOverrides: HeroImageOverrides[] = []
  try {
    heroImageOverrides = await getHeroImageOverrides()
  } catch (error) {
    console.error('[Home] Failed to fetch hero image overrides:', error)
  }

  // Fetch wedding pricing with better error handling
  let weddingPricing: WeddingTierPricing | undefined
  try {
    weddingPricing = await getWeddingPackageTierPricing()
  } catch (error) {
    console.error('[Home] Failed to fetch live wedding package pricing:', error)
  }

  // Fetch blog posts with better error handling
  let blogPosts: BlogPost[] = []
  try {
    blogPosts = await getBlogPosts()
  } catch (error) {
    console.error('[Home] Failed to fetch latest blog posts:', error)
  }

  // Limit posts to 10 for performance
  const limitedPosts = blogPosts.slice(0, 10)

  let testimonials: HomepageTestimonialsData | undefined
  try {
    testimonials = await getHomepageTestimonials()
  } catch (error) {
    console.error('[Home] Failed to fetch testimonials:', error)
  }

  let catalogItems: PublicCatalogItem[] = []
  try {
    catalogItems = await getPublicCatalogItems()
  } catch (error) {
    console.error('[Home] Failed to fetch catalog items for the homepage:', error)
  }

  let portfolioProjects: PortfolioProjectWithDetails[] = []
  try {
    portfolioProjects = await getPortfolioProjects()
  } catch (error) {
    console.error('[Home] Failed to fetch portfolio projects for the homepage:', error)
  }

  // Structured data for the homepage
  const homePageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': 'https://www.eventsdistrict.co.ke/#webpage',
    name: 'Events District | Event Planning in Nairobi & Across Kenya',
    description:
      'Events District offers full-service event planning in Nairobi, Kenya with nationwide delivery. We design weddings, university graduations, corporate galas, company events, birthdays, picnics, anniversaries, baby showers, and private celebrations.',
    url: 'https://www.eventsdistrict.co.ke',
    isPartOf: {
      '@type': 'WebSite',
      '@id': 'https://www.eventsdistrict.co.ke/#website',
    },
    about: {
      '@type': 'Thing',
      name: 'Event Planning Services',
    },
    mainEntity: {
      '@type': 'LocalBusiness',
      '@id': 'https://www.eventsdistrict.co.ke/#localbusiness',
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: 'https://www.eventsdistrict.co.ke/services?q={search_term_string}',
      },
      'query-input': 'required name=search_term_string',
    },
  }

  // AggregateRating schema for social proof
  const ratingSchema = {
    '@context': 'https://schema.org',
    '@type': 'AggregateRating',
    itemReviewed: {
      '@type': 'LocalBusiness',
      name: 'Events District',
    },
    ratingValue: '4.9',
    reviewCount: '150',
    bestRating: '5',
    worstRating: '1',
  }

  return (
    <main>
      {/* Hidden structured data for SEO and GEO */}
      <Script
        id="homepage-schema"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homePageSchema) }}
      />
      <Script
        id="homepage-breadcrumb-schema"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Script
        id="homepage-faq-schema"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqSchema) }}
      />
      <Script
        id="homepage-rating-schema"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ratingSchema) }}
      />

      {/* Hero Section - Priority loaded for LCP */}
      <section
        aria-label="Hero section - Event planning services in Nairobi"
        data-hero-section
        className="scroll-mt-16"
      >
        <Hero heroImageOverrides={heroImageOverrides} testimonialData={testimonials} />
      </section>

      {/* Brand Statement */}
      <section aria-label="Brand statement - Who we are" className="scroll-mt-16">
        <BrandStatement />
      </section>

      {/* Featured portfolio projects */}
      <HomePortfolioSection projects={portfolioProjects} />

      {/* Services Codex - With Suspense for performance */}
      <section aria-label="Our services - Event planning offerings" className="scroll-mt-16">
        <Suspense fallback={<SectionSkeleton height="h-96" />}>
          <ServicesCodex weddingPricing={weddingPricing} />
        </Suspense>
      </section>

      {/* Catalog preview - event-first, curated, low-overhead */}
      <section aria-label="Popular event catalog preview" className="scroll-mt-16">
        <PopularCatalogSection items={catalogItems} />
      </section>

      {/* Event Showcase */}
      <section aria-label="Event showcase - Our work" className="scroll-mt-16">
        <EventShowcase />
      </section>

      {/* Process Strip */}
      <section aria-label="Our process - How we work" className="scroll-mt-16">
        <ProcessStrip />
      </section>

      {/* Client testimonials */}
      <section aria-label="Client testimonials" className="scroll-mt-16">
        <TestimonialsSection data={testimonials} />
      </section>

      {/* Blogs teaser */}
      <section aria-label="Latest blog posts" className="scroll-mt-16">
        <Suspense fallback={<SectionSkeleton height="h-80" />}>
          <BlogsTeaser posts={limitedPosts} />
        </Suspense>
      </section>

      {/* Contact Atelier */}
      <section aria-label="Contact us - Get in touch" className="scroll-mt-16">
        <ContactAtelier />
      </section>
    </main>
  )
}
