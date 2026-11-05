import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ItemDetailClient } from '@/components/catalog/ItemDetailClient'
import { getPublicCatalogItemById, getPublicCatalogItemPageData } from '@/lib/data'
import { siteName, siteUrl } from '@/lib/seo'

interface ItemPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: ItemPageProps): Promise<Metadata> {
  const { id } = await params
  const item = await getPublicCatalogItemById(Number(id))
  if (!item) return {}
  const title = `${item.name} | ${siteName}`
  const description = item.description || `${item.name} from the Events District collection.`
  const url = `${siteUrl}/items/${item.id}`
  const images = item.imageUrl ? [{ url: item.imageUrl, alt: item.name }] : []

  return {
    title: item.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      title,
      description,
      url,
      siteName,
      locale: 'en_KE',
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images,
    },
  }
}

export default async function ItemPage({ params }: ItemPageProps) {
  const { id } = await params
  const itemId = Number(id)
  if (!Number.isInteger(itemId) || itemId < 1) notFound()

  const { item, relatedItems } = await getPublicCatalogItemPageData(itemId)
  if (!item) notFound()

  return <ItemDetailClient item={item} relatedItems={relatedItems} />
}
