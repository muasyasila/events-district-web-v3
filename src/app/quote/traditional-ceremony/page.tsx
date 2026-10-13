import type { Metadata } from 'next'
import { connection } from 'next/server'
import Link from 'next/link'
import { QuoteEngineClient } from '@/components/quote/QuoteEngineClient'
import { getQuoteBuilderCatalogBySlug } from '@/lib/data'
import { siteName, siteUrl, ogImages } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Traditional Ceremony Decor Quote',
  description:
    'Build a traditional ceremony decor quote with live catalog pricing from Events District in Nairobi, Kenya.',
  keywords: [
    'traditional ceremony decor quote Nairobi',
    'traditional ceremony decor pricing Kenya',
    'traditional ceremony setup Nairobi',
  ],
  alternates: { canonical: `${siteUrl}/quote/traditional-ceremony` },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Traditional Ceremony Quote | Events District',
    description:
      'Build a ceremony plan from the Events District catalog and receive a private quote.',
    url: `${siteUrl}/quote/traditional-ceremony`,
    siteName,
    locale: 'en_KE',
    type: 'website',
    images: ogImages,
  },
}

export default async function TraditionalCeremonyQuotePage() {
  await connection()
  let catalog: Awaited<ReturnType<typeof getQuoteBuilderCatalogBySlug>> = null

  try {
    catalog = await getQuoteBuilderCatalogBySlug('traditional-ceremony')
  } catch (error) {
    console.error('[TraditionalCeremonyQuotePage] Catalog load failed:', error)
  }

  if (!catalog || catalog.items.length === 0) {
    return (
      <main className="min-h-screen bg-background px-4 py-24 text-foreground sm:px-6">
        <div className="mx-auto max-w-2xl border-y border-foreground/10 py-10">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--gold-light)]">
            Traditional Ceremony
          </p>
          <h1 className="mt-4 text-3xl font-light">We are preparing your ceremony catalog.</h1>
          <p className="mt-3 text-sm leading-6 text-foreground/55">
            Our team can still help shape a plan for your event.
          </p>
          <Link
            href="/contact"
            className="mt-6 inline-flex rounded-full px-5 py-3 text-xs font-bold uppercase tracking-wider text-black"
            style={{ background: 'var(--gold-metallic)' }}
          >
            Contact the team
          </Link>
        </div>
      </main>
    )
  }

  return <QuoteEngineClient serviceSlug="traditional-ceremony" />
}
