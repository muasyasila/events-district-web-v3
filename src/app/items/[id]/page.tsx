import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ItemDetailClient } from '@/components/catalog/ItemDetailClient'
import { getPublicCatalogItemById, getPublicCatalogItemPageData } from '@/lib/data'

interface ItemPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: ItemPageProps): Promise<Metadata> {
  const { id } = await params
  const item = await getPublicCatalogItemById(Number(id))
  if (!item) return {}
  return {
    title: item.name,
    description: item.description || `${item.name} from the Events District collection.`,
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
