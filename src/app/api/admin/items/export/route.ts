import { requireAdmin } from '@/lib/adminAuth'
import { createClient } from '@supabase/supabase-js'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

type Service = { id: number; name: string }
type Category = { id: number; service_id: number; name: string; display_order: number }
type Item = {
  id: number
  service_id: number
  category_id: number
  name: string
  description: string | null
  base_price: number
  unit_type: string | null
  source_tier: string | null
  popular: boolean | null
  is_active: boolean | null
  quantity_rule: string | null
  max_capacity: number | null
}
type Package = { id: number; service_id: number; name: string }
type PackageItem = { package_id: number; item_id: number; quantity_included: number | null }

const PAGE_WIDTH = 595
const PAGE_HEIGHT = 842
const MARGIN = 42
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2

function createPdfWriter(pdf: PDFDocument, font: Awaited<ReturnType<typeof pdf.embedFont>>) {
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

function formatLabel(value: string | null | undefined) {
  if (!value) return 'Not set'
  return value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function formatPrice(value: number) {
  return `KES ${value.toLocaleString('en-KE')}`
}

function wrapText(text: string, maxLength = 92) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxLength && current) {
      lines.push(current)
      current = word
    } else {
      current = `${current} ${word}`.trim()
    }
  }
  if (current) lines.push(current)
  return lines.length > 3 ? [...lines.slice(0, 2), `${lines[2].slice(0, maxLength - 3)}...`] : lines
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

  try {
    const [servicesResult, categoriesResult, itemsResult, packagesResult, packageItemsResult] =
      await Promise.all([
        supabase.from('services').select('id, name').order('display_order'),
        supabase
          .from('categories')
          .select('id, service_id, name, display_order')
          .order('display_order'),
        supabase
          .from('items')
          .select(
            'id, service_id, category_id, name, description, base_price, unit_type, source_tier, popular, is_active, quantity_rule, max_capacity'
          )
          .order('name'),
        supabase.from('packages').select('id, service_id, name').order('display_order'),
        supabase.from('package_items').select('package_id, item_id, quantity_included'),
      ])

    const queryError = [
      servicesResult,
      categoriesResult,
      itemsResult,
      packagesResult,
      packageItemsResult,
    ].find((result) => result.error)?.error
    if (queryError) throw queryError

    const services = (servicesResult.data || []) as Service[]
    const categories = (categoriesResult.data || []) as Category[]
    const items = (itemsResult.data || []) as Item[]
    const packages = (packagesResult.data || []) as Package[]
    const packageItems = (packageItemsResult.data || []) as PackageItem[]
    const pdf = await PDFDocument.create()
    const font = await pdf.embedFont(StandardFonts.Helvetica)
    const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold)
    const writer = createPdfWriter(pdf, font)

    writer.page.drawText('EVENTS DISTRICT CATALOG', {
      x: MARGIN,
      y: writer.y,
      size: 18,
      font: boldFont,
      color: rgb(0.12, 0.12, 0.12),
    })
    writer.space(22)
    writer.write(
      `Items and package references | Generated ${new Date().toLocaleDateString('en-KE')}`,
      9,
      rgb(0.35, 0.35, 0.35),
      16
    )
    writer.space(8)

    for (const service of services) {
      const serviceItems = items.filter((item) => item.service_id === service.id)
      if (serviceItems.length === 0) continue

      writer.write(service.name.toUpperCase(), 14, rgb(0.55, 0.4, 0.08), 20)
      const serviceCategories = categories.filter((category) => category.service_id === service.id)

      for (const category of serviceCategories) {
        const categoryItems = serviceItems.filter((item) => item.category_id === category.id)
        if (categoryItems.length === 0) continue
        writer.write(category.name, 11, rgb(0.18, 0.18, 0.18), 16)

        for (const item of categoryItems) {
          const itemPackages = packageItems
            .filter((relation) => relation.item_id === item.id)
            .map((relation) => {
              const packageName = packages.find((pkg) => pkg.id === relation.package_id)?.name
              return packageName ? `${packageName} (${relation.quantity_included ?? 0})` : null
            })
            .filter((name): name is string => Boolean(name))
          const details = [
            `${item.name} | ${formatPrice(item.base_price)} | ${formatLabel(item.unit_type)} | ${formatLabel(item.source_tier)}`,
            `Quantity: ${formatLabel(item.quantity_rule)}${item.max_capacity ? ` | Capacity: ${item.max_capacity}` : ''} | ${item.is_active ? 'Active' : 'Inactive'}${item.popular ? ' | Popular' : ''}`,
            `Packages: ${itemPackages.length ? itemPackages.join(', ') : 'None'}`,
          ]
          writer.write(details[0], 9, rgb(0.1, 0.1, 0.1), 12)
          writer.write(details[1], 8, rgb(0.3, 0.3, 0.3), 11)
          writer.write(details[2], 8, rgb(0.3, 0.3, 0.3), 11)
          if (item.description) {
            for (const line of wrapText(`Description: ${item.description}`)) {
              writer.write(line, 8, rgb(0.4, 0.4, 0.4), 10)
            }
          }
          writer.space(5)
        }
        writer.space(6)
      }
    }

    const bytes = await pdf.save()
    const body = new Uint8Array(bytes).buffer
    return new Response(body, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="eventsdistrict-items-${new Date().toISOString().slice(0, 10)}.pdf"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('[ItemsExport] Failed to generate PDF:', error)
    return Response.json({ error: 'Failed to export items' }, { status: 500 })
  }
}
