import type { Metadata } from 'next'
import { CatalogBrowser } from '@/components/catalog/CatalogBrowser'
import { CatalogDraftSummary } from '@/components/catalog/CatalogDraftSummary'
import { getPublicCatalogItems, type PublicCatalogItem } from '@/lib/data'
import { siteName, siteUrl } from '@/lib/seo'

const title = 'Event Collection | Events District'
const description =
  'Browse the Events District event decor collection and carry your selections into a live quote.'
const url = `${siteUrl}/items`

export const metadata: Metadata = {
  title: 'Event Collection',
  description,
  alternates: { canonical: url },
  openGraph: {
    type: 'website',
    title,
    description,
    url,
    siteName,
    locale: 'en_KE',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
}

interface ItemsPageProps {
  searchParams: Promise<{ event?: string }>
}

export default async function ItemsPage({ searchParams }: ItemsPageProps) {
  const { event } = await searchParams
  let items: PublicCatalogItem[] = []
  try {
    items = await getPublicCatalogItems()
  } catch (error) {
    console.error('[Items] Failed to load public catalog:', error)
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-20 md:px-6 md:pb-16 md:pt-28 lg:px-8">
        <p className="text-[10px] uppercase tracking-[0.35em] text-[var(--gold-light)]">
          The collection
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-light leading-tight md:text-6xl">
          Choose the pieces that make the event yours.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-foreground/55">
          Explore active decor items across our quote-ready event experiences. Add what catches your
          eye, then continue into a live guest-based quote.
        </p>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-20 md:px-6 lg:px-8">
        <CatalogDraftSummary items={items} />
        <CatalogBrowser items={items} initialServiceSlug={event} />
      </section>
    </main>
  )
}
