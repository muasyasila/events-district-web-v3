import { NextResponse } from 'next/server'
import { getPublicCatalogItems } from '@/lib/data'

export async function GET(request: Request) {
  const idsParam = new URL(request.url).searchParams.get('ids')
  if (!idsParam || idsParam.length > 1000) {
    return NextResponse.json({ error: 'A valid item ID list is required' }, { status: 400 })
  }

  const ids = idsParam.split(',').map(Number)
  if (ids.length === 0 || ids.length > 60 || ids.some((id) => !Number.isInteger(id) || id < 1)) {
    return NextResponse.json({ error: 'The item ID list is invalid' }, { status: 400 })
  }

  try {
    const requestedIds = new Set(ids)
    const items = (await getPublicCatalogItems()).filter((item) => requestedIds.has(item.id))
    return NextResponse.json({ items })
  } catch (error) {
    console.error('[CatalogItems] Failed to load selected public catalog items:', error)
    return NextResponse.json({ error: 'Unable to load selected catalog items' }, { status: 500 })
  }
}
