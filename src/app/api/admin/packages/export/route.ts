import { requireAdmin } from '@/lib/adminAuth'
import {
  calculatePackageItem,
  DEFAULT_PACKAGE_GUEST_COUNT,
  isScalableQuantityRule,
} from '@/lib/quoteCalculations'
import { getTableSize } from '@/lib/settings'
import { createClient } from '@supabase/supabase-js'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

type Package = {
  id: number
  name: string
  description: string | null
  source_tier: string | null
}

type Item = {
  id: number
  name: string
  base_price: number
  unit_type: string | null
  quantity_rule: string | null
  max_capacity: number | null
  default_auto_calculate: boolean | null
  category_id: number | null
}

type PackageItem = {
  package_id: number
  item_id: number
  quantity_included: number | null
  setup_type: 'theater' | 'restaurant'
  is_manual_override: boolean | null
  manual_quantity: number | null
}

type Category = { id: number; name: string }
type Service = { id: number; name: string }

const PAGE_WIDTH = 595
const PAGE_HEIGHT = 842
const MARGIN = 42
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2

function formatPrice(value: number) {
  return `KES ${Math.round(value).toLocaleString('en-KE')}`
}

function formatLabel(value: string | null | undefined) {
  if (!value) return 'Not set'
  return value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function createWriter(pdf: PDFDocument, font: Awaited<ReturnType<typeof pdf.embedFont>>) {
  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  let y = PAGE_HEIGHT - MARGIN

  return {
    get page() {
      return page
    },
    get y() {
      return y
    },
    write(text: string, size = 9, color = rgb(0.12, 0.12, 0.12), gap = 12) {
      if (y < MARGIN + gap) {
        page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
        y = PAGE_HEIGHT - MARGIN
      }
      page.drawText(text, { x: MARGIN, y, size, font, color, maxWidth: CONTENT_WIDTH })
      y -= gap
    },
    space(amount: number) {
      y -= amount
    },
  }
}

export async function GET(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  const authHeader = request.headers.get('authorization') || ''
  const token = authHeader.slice(7)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    }
  )

  const url = new URL(request.url)
  const serviceIdParam = url.searchParams.get('serviceId')
  const serviceId = serviceIdParam ? Number(serviceIdParam) : 1
  const guestCountParam = url.searchParams.get('guestCount')
  const setupFilter = url.searchParams.get('setupType') || 'all'
  const packageIdParam = url.searchParams.get('packageId')
  const guestCount = guestCountParam ? Number(guestCountParam) : DEFAULT_PACKAGE_GUEST_COUNT
  const packageId = packageIdParam ? Number(packageIdParam) : null
  if (
    !Number.isInteger(guestCount) ||
    guestCount < 1 ||
    guestCount > 500 ||
    !Number.isInteger(serviceId) ||
    serviceId < 1 ||
    !['all', 'theater', 'restaurant'].includes(setupFilter) ||
    (packageIdParam !== null && (!Number.isInteger(packageId) || (packageId || 0) < 1))
  ) {
    return Response.json({ error: 'Invalid package export options' }, { status: 400 })
  }

  try {
    let packagesQuery = supabase
      .from('packages')
      .select('id, name, description, source_tier')
      .eq('service_id', serviceId)
      .eq('is_active', true)
      .order('display_order')
    if (packageId) packagesQuery = packagesQuery.eq('id', packageId)

    const [serviceResult, packagesResult, packageItemsResult, itemsResult, categoriesResult] =
      await Promise.all([
        supabase.from('services').select('id, name').eq('id', serviceId).maybeSingle(),
        packagesQuery,
        supabase
          .from('package_items')
          .select(
            'package_id, item_id, quantity_included, setup_type, is_manual_override, manual_quantity'
          ),
        supabase
          .from('items')
          .select(
            'id, name, base_price, unit_type, quantity_rule, max_capacity, default_auto_calculate, category_id'
          )
          .eq('service_id', serviceId),
        supabase.from('categories').select('id, name').eq('service_id', serviceId),
      ])

    const queryError = [
      serviceResult,
      packagesResult,
      packageItemsResult,
      itemsResult,
      categoriesResult,
    ].find((result) => result.error)?.error
    if (queryError) throw queryError

    const service = serviceResult.data as Service | null
    if (!service) return Response.json({ error: 'Service is not available' }, { status: 404 })
    const packages = (packagesResult.data || []) as Package[]
    if (packageId && packages.length === 0) {
      return Response.json({ error: 'Package is not available' }, { status: 404 })
    }
    const packageItems = (packageItemsResult.data || []) as PackageItem[]
    const items = (itemsResult.data || []) as Item[]
    const categories = (categoriesResult.data || []) as Category[]
    const itemsById = new Map(items.map((item) => [item.id, item]))
    const categoryById = new Map(categories.map((category) => [category.id, category.name]))
    const configuredTableSize = await getTableSize()
    const tableSize = configuredTableSize > 0 ? configuredTableSize : 9
    const pdf = await PDFDocument.create()
    const font = await pdf.embedFont(StandardFonts.Helvetica)
    const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold)
    const writer = createWriter(pdf, font)

    writer.page.drawText(
      packageId
        ? 'EVENTS DISTRICT PACKAGE DETAIL'
        : `EVENTS DISTRICT ${service.name.toUpperCase()} PACKAGES`,
      {
        x: MARGIN,
        y: writer.y,
        size: 18,
        font: boldFont,
        color: rgb(0.12, 0.12, 0.12),
      }
    )
    writer.space(22)
    writer.write(
      `Included items and calculated prices | ${guestCount} guests | ${tableSize} guests/table | ${new Date().toLocaleDateString('en-KE')}`,
      9,
      rgb(0.35, 0.35, 0.35),
      16
    )
    writer.write(
      'Totals are calculated from active item prices, package quantities, quantity rules, capacities, and manual overrides.',
      8,
      rgb(0.35, 0.35, 0.35),
      14
    )
    writer.space(8)

    for (const packageRecord of packages) {
      writer.write(packageRecord.name.toUpperCase(), 15, rgb(0.55, 0.4, 0.08), 20)
      if (packageRecord.source_tier) {
        writer.write(
          `Tier: ${formatLabel(packageRecord.source_tier)}`,
          8,
          rgb(0.35, 0.35, 0.35),
          11
        )
      }
      if (packageRecord.description) {
        writer.write(packageRecord.description, 8, rgb(0.35, 0.35, 0.35), 12)
      }

      const setupTypes: Array<'theater' | 'restaurant'> =
        setupFilter === 'all'
          ? ['theater', 'restaurant']
          : [setupFilter as 'theater' | 'restaurant']
      for (const setupType of setupTypes) {
        const setupItems = packageItems.filter(
          (packageItem) =>
            packageItem.package_id === packageRecord.id && packageItem.setup_type === setupType
        )
        if (setupItems.length === 0) continue

        writer.write(`${formatLabel(setupType)} setup`, 11, rgb(0.18, 0.18, 0.18), 16)
        let setupTotal = 0

        for (const packageItem of setupItems) {
          const item = itemsById.get(packageItem.item_id)
          if (!item) continue
          const quantityRule = item.quantity_rule || 'fixed'
          const calculation = calculatePackageItem(
            {
              basePrice: item.base_price,
              quantityRule,
              maxCapacity: item.max_capacity || 0,
              quantityIncluded: packageItem.quantity_included || 1,
              isManualOverride:
                isScalableQuantityRule(quantityRule) && (packageItem.is_manual_override || false),
              manualQuantity: packageItem.manual_quantity || packageItem.quantity_included || 1,
              defaultAutoCalculate: item.default_auto_calculate !== false,
            },
            guestCount,
            tableSize
          )
          const { quantity, lineTotal } = calculation
          setupTotal += lineTotal
          const category = categoryById.get(item.category_id || 0) || 'Uncategorised'
          writer.write(
            `${item.name} | ${formatPrice(item.base_price)} each | Qty ${quantity} | ${formatPrice(lineTotal)}`,
            9,
            rgb(0.1, 0.1, 0.1),
            12
          )
          writer.write(
            `Category: ${category} | Unit: ${formatLabel(item.unit_type)} | Rule: ${formatLabel(quantityRule)} | Capacity: ${item.max_capacity || 'N/A'} | Included: ${packageItem.quantity_included || 1} | ${calculation.explanation}`,
            8,
            rgb(0.3, 0.3, 0.3),
            11
          )
        }

        writer.write(
          `Calculated ${formatLabel(setupType)} total: ${formatPrice(setupTotal)}`,
          10,
          rgb(0.55, 0.4, 0.08),
          15
        )
        writer.space(7)
      }
      writer.space(8)
    }

    const bytes = await pdf.save()
    return new Response(new Uint8Array(bytes).buffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="eventsdistrict-${service.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-packages-${guestCount}-guests-${new Date().toISOString().slice(0, 10)}.pdf"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('[PackagesExport] Failed to generate PDF:', error)
    return Response.json({ error: 'Failed to export packages' }, { status: 500 })
  }
}
