'use client'

import {
  useEffect,
  useState,
  useRef,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import Link from 'next/link'
import { ImageUpload } from '@/components/admin/ImageUpload'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  GripVertical,
  Loader2,
  Mail,
  Plus,
  RotateCcw,
  Search,
  Save,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { useGold } from '@/hooks/useGold'
import { calculateExtraServiceTotal, calculateItemQuantity } from '@/lib/quoteCalculations'
import {
  prepareAdminDocument,
  type AdminDocumentFormat,
  type AdminDocumentData,
  type AdminExportFormulaContext,
} from '@/lib/adminDocumentExport'
import {
  clampAdminQuoteItemQuantity,
  isValidAdminQuoteGuestCount,
  MAX_ADMIN_QUOTE_GUEST_COUNT,
  MAX_ADMIN_QUOTE_ITEM_QUANTITY,
} from '@/lib/quoteLimits'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { ItemFormModal } from '@/app/admin/items/_components/ItemFormModal'
import type {
  Category as ItemCategory,
  ItemFormData,
  Service as ItemService,
} from '@/app/admin/items/_components/types'
import { useParams } from 'next/navigation'
import type { CartItem, ExtraService } from '@/types/quote'

interface QuoteRow {
  id: number
  token: string
  client_id: string | null
  customer_name: string | null
  customer_email: string | null
  customer_phone: string | null
  floor_plan_url: string | null
  transport_status: 'not_included' | 'pending' | 'quoted' | 'included'
  transport_amount: number
  transport_note: string | null
  service_id: number | null
  event_type: string | null
  guest_count: number
  total_price: number
  items_snapshot: CartItem[]
  extra_services: ExtraService[]
  event_date: string | null
  client_note: string | null
  prepared_by_name: string | null
  expires_at: string
  automation_profile: 'one_time' | 'assisted' | 'full_nurture'
}

type TransportStatus = QuoteRow['transport_status']

interface CatalogItem {
  id: number
  service_id: number
  name: string
  base_price: number
  unit_type: string
  source_tier: string
  quantity_rule: string
  max_capacity: number
  default_auto_calculate: boolean
  image_url?: string | null
  category_id?: number | null
  description?: string | null
  category_name?: string
  service_name?: string
}

interface CatalogCategory extends ItemCategory {
  service_id: number
}

interface PendingRevision {
  id: number
  revision_number: number
  status:
    | 'draft'
    | 'pending_review'
    | 'approved'
    | 'sending'
    | 'sent'
    | 'failed'
    | 'rejected'
    | 'superseded'
  items_snapshot: CartItem[]
  extra_services: ExtraService[]
  transport_status: TransportStatus | null
  transport_amount: number | null
  transport_note: string | null
  guest_count: number
  event_date: string | null
  client_note: string | null
  floor_plan_url: string | null
  sent_at: string | null
  send_started_at?: string | null
  send_error?: string | null
}

interface DraftItem extends CartItem {
  catalogAvailable: boolean
  originalUnitPrice: number
  originalBasePrice: number
  currentCatalogPrice: number
}

interface RevisionComparison {
  revisionId: number
  revisionNumber: number
  beforeItems: CartItem[]
  afterItems: CartItem[]
  beforeGuestCount: number
  afterGuestCount: number
  beforeEventDate: string | null
  afterEventDate: string | null
  beforeClientNote: string | null
  afterClientNote: string | null
  beforeExtraServices: ExtraService[]
  afterExtraServices: ExtraService[]
  beforeTransportStatus: TransportStatus
  afterTransportStatus: TransportStatus
  beforeTransportAmount: number
  afterTransportAmount: number
  beforeTransportNote: string | null
  afterTransportNote: string | null
}

type ItemChangeType = 'added' | 'removed' | 'changed' | 'unchanged'

interface ItemChange {
  type: ItemChangeType
  before: CartItem | null
  after: CartItem | null
  details: string[]
}

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
}

function formatCurrency(value: number) {
  return `KES ${value.toLocaleString('en-KE')}`
}

function emptyExtraService(): ExtraService {
  return { name: '', quantity: 1, unitPrice: 0, total: 0 }
}

function getComparablePrice(item: CartItem) {
  return item.negotiatedPrice ?? item.unitPrice
}

function getTransportCharge(status: TransportStatus, amount: number | null | undefined) {
  return status === 'quoted' || status === 'included' ? amount || 0 : 0
}

function getExtraServicesTotal(services: ExtraService[]) {
  return services.reduce(
    (sum, service) => sum + (service.total || service.quantity * service.unitPrice),
    0
  )
}

function normalizeExtraServices(services: ExtraService[]) {
  return services
    .filter((service) => service.name.trim())
    .map((service) => {
      const quantity = clampAdminQuoteItemQuantity(service.quantity)
      const unitPrice = Math.max(0, service.unitPrice)
      return {
        name: service.name.trim(),
        quantity,
        unitPrice,
        total: calculateExtraServiceTotal(quantity, unitPrice),
      }
    })
}

function areSameItemsInOrder(first: CartItem[], second: CartItem[]) {
  const fields: (keyof CartItem)[] = [
    'itemId',
    'name',
    'quantity',
    'manualQuantity',
    'isManual',
    'unitPrice',
    'total',
    'sourceTier',
    'unitType',
    'serviceName',
    'categoryName',
    'description',
    'basePrice',
    'negotiatedPrice',
    'discountAmount',
    'discountReason',
    'imageUrl',
  ]
  return (
    first.length === second.length &&
    first.every((item, index) => {
      const other = second[index]
      return fields.every((field) => item[field] === other[field])
    })
  )
}

function getItemChanges(beforeItems: CartItem[], afterItems: CartItem[]): ItemChange[] {
  const beforeById = new Map(beforeItems.map((item) => [item.itemId, item]))
  const afterById = new Map(afterItems.map((item) => [item.itemId, item]))
  const itemIds = Array.from(new Set([...beforeById.keys(), ...afterById.keys()]))

  return itemIds.map((itemId) => {
    const before = beforeById.get(itemId) || null
    const after = afterById.get(itemId) || null
    if (!before && after) {
      return {
        type: 'added',
        before,
        after,
        details: [`Added at ${after.quantity} × ${formatCurrency(getComparablePrice(after))}`],
      }
    }
    if (before && !after) {
      return { type: 'removed', before, after, details: [`Removed from the requested revision`] }
    }
    if (!before || !after) return { type: 'unchanged', before, after, details: [] }

    const details: string[] = []
    if (before.name !== after.name) {
      details.push(`Item ${before.name} → ${after.name}`)
    }
    if (before.quantity !== after.quantity) {
      details.push(`Quantity ${before.quantity} → ${after.quantity}`)
    }
    if (getComparablePrice(before) !== getComparablePrice(after)) {
      details.push(
        `Price ${formatCurrency(getComparablePrice(before))} → ${formatCurrency(getComparablePrice(after))}`
      )
    }
    if (before.total !== after.total) {
      details.push(`Line total ${formatCurrency(before.total)} → ${formatCurrency(after.total)}`)
    }
    return { type: details.length > 0 ? 'changed' : 'unchanged', before, after, details }
  })
}

function formatRevisionDate(value: string | null) {
  if (!value) return 'Not set'
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(
    new Date(`${value}T12:00:00`)
  )
}

function stripDraftMetadata(item: DraftItem): CartItem {
  return {
    itemId: item.itemId,
    name: item.name,
    quantity: item.quantity,
    manualQuantity: item.manualQuantity,
    isManual: item.isManual,
    unitPrice: item.unitPrice,
    total: item.total,
    sourceTier: item.sourceTier,
    unitType: item.unitType,
    serviceName: item.serviceName,
    categoryName: item.categoryName,
    description: item.description || null,
    basePrice: item.currentCatalogPrice,
    negotiatedPrice: item.negotiatedPrice,
    discountAmount: item.discountAmount ?? 0,
    discountReason: item.discountReason || '',
    imageUrl: item.imageUrl || null,
  }
}

export default function EditAdminQuotePage() {
  const params = useParams()
  const quoteId = Number(params.id)
  const goldTheme = useGold()
  const dragPointerId = useRef<number | null>(null)
  const preparedDownloadUrls = useRef(new Map<AdminDocumentFormat, string>())
  const [quote, setQuote] = useState<QuoteRow | null>(null)
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [services, setServices] = useState<ItemService[]>([])
  const [categories, setCategories] = useState<CatalogCategory[]>([])
  const [items, setItems] = useState<DraftItem[]>([])
  const [catalogSearch, setCatalogSearch] = useState('')
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [quickAddSaving, setQuickAddSaving] = useState(false)
  const [quickItem, setQuickItem] = useState<ItemFormData>({
    service_id: 0,
    category_id: null,
    name: '',
    description: '',
    base_price: 0,
    unit_type: 'each',
    source_tier: 'standalone',
    image_url: '',
    popular: false,
    is_active: true,
    quantity_rule: 'fixed',
    max_capacity: 0,
    default_auto_calculate: true,
  })
  const [guestCount, setGuestCount] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [clientNote, setClientNote] = useState('')
  const [floorPlanUrl, setFloorPlanUrl] = useState('')
  const [floorPlanUploading, setFloorPlanUploading] = useState(false)
  const [customerEmail, setCustomerEmail] = useState('')
  const [transportStatus, setTransportStatus] = useState<TransportStatus>('not_included')
  const [transportAmount, setTransportAmount] = useState(0)
  const [transportNote, setTransportNote] = useState('')
  const [extraServices, setExtraServices] = useState<ExtraService[]>([])
  const [isReviewingClientRevision, setIsReviewingClientRevision] = useState(false)
  const [approvedRevisionAwaitingSend, setApprovedRevisionAwaitingSend] = useState(false)
  const [approvedRevisionId, setApprovedRevisionId] = useState<number | null>(null)
  const [latestRevision, setLatestRevision] = useState<PendingRevision | null>(null)
  const [revisionComparison, setRevisionComparison] = useState<RevisionComparison | null>(null)
  const [priceDrafts, setPriceDrafts] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [exportingFormat, setExportingFormat] = useState<AdminDocumentFormat | null>(null)
  const [preparedDownloads, setPreparedDownloads] = useState<
    Partial<Record<AdminDocumentFormat, { url: string; filename: string }>>
  >({})
  const [draggingItemId, setDraggingItemId] = useState<number | null>(null)

  useEffect(
    () => () => {
      preparedDownloadUrls.current.forEach((url) => URL.revokeObjectURL(url))
    },
    []
  )

  const goldColors = { light: goldTheme.colors.light, border: goldTheme.colors.border }
  const extraServicesTotal = getExtraServicesTotal(extraServices)
  const normalizedExtraServices = normalizeExtraServices(extraServices)
  const effectiveTransportAmount = getTransportCharge(transportStatus, transportAmount)
  const total =
    items.reduce((sum, item) => sum + item.total, 0) + extraServicesTotal + effectiveTransportAmount
  const priceDifference = total - (quote?.total_price || 0)
  const hasChangedSystemPrices = items.some(
    (item) => item.catalogAvailable && item.unitPrice !== item.currentCatalogPrice
  )
  const availableToAdd = catalog.filter(
    (item) => !items.some((selected) => selected.itemId === item.id)
  )
  const normalizedCatalogSearch = catalogSearch.trim().toLowerCase()
  const filteredAvailableToAdd = availableToAdd.filter((item) =>
    [
      item.name,
      item.category_name || '',
      item.service_name || '',
      item.source_tier,
      item.description || '',
    ].some((value) => value.toLowerCase().includes(normalizedCatalogSearch))
  )
  const canCreateCatalogItem =
    quote?.service_id === null
      ? services.length > 0
      : services.some((service) => service.id === quote?.service_id)
  const quickAddServices =
    quote?.service_id === null
      ? services
      : services.filter((service) => service.id === quote?.service_id)
  const quickAddCategories = categories
    .filter((category) => category.service_id === quickItem.service_id)
    .map(({ id, name }) => ({ id, name }))
  const revisionChanges = revisionComparison
    ? getItemChanges(revisionComparison.beforeItems, revisionComparison.afterItems)
    : []
  const changedItems = revisionChanges.filter((change) => change.type !== 'unchanged')
  const beforeRevisionItemsTotal =
    revisionComparison?.beforeItems.reduce((sum, item) => sum + item.total, 0) || 0
  const afterRevisionTotal =
    (revisionComparison?.afterItems.reduce((sum, item) => sum + item.total, 0) || 0) +
    getExtraServicesTotal(revisionComparison?.afterExtraServices || []) +
    getTransportCharge(
      revisionComparison?.afterTransportStatus || 'not_included',
      revisionComparison?.afterTransportAmount
    )
  const beforeRevisionFullTotal =
    beforeRevisionItemsTotal +
    getExtraServicesTotal(revisionComparison?.beforeExtraServices || []) +
    getTransportCharge(
      revisionComparison?.beforeTransportStatus || 'not_included',
      revisionComparison?.beforeTransportAmount
    )
  const transportChanged = Boolean(
    revisionComparison &&
    (revisionComparison.beforeTransportStatus !== revisionComparison.afterTransportStatus ||
      revisionComparison.beforeTransportAmount !== revisionComparison.afterTransportAmount ||
      revisionComparison.beforeTransportNote !== revisionComparison.afterTransportNote)
  )
  const extraServicesChanged = Boolean(
    revisionComparison &&
    JSON.stringify(revisionComparison.beforeExtraServices) !==
      JSON.stringify(revisionComparison.afterExtraServices)
  )
  const revisionChangeCount =
    changedItems.length + Number(transportChanged) + Number(extraServicesChanged)
  const customerEmailChanged =
    customerEmail.trim().toLowerCase() !== (quote?.customer_email || '').trim().toLowerCase()
  const hasUnsavedRevisionChanges = Boolean(
    latestRevision &&
    (!areSameItemsInOrder(items.map(stripDraftMetadata), latestRevision.items_snapshot || []) ||
      JSON.stringify(normalizedExtraServices) !==
        JSON.stringify(latestRevision.extra_services || []) ||
      Number(guestCount) !== latestRevision.guest_count ||
      (eventDate || null) !== latestRevision.event_date ||
      (clientNote.trim() || null) !== latestRevision.client_note ||
      (floorPlanUrl.trim() || null) !== latestRevision.floor_plan_url ||
      transportStatus !== (latestRevision.transport_status || quote?.transport_status) ||
      transportAmount !== (latestRevision.transport_amount ?? quote?.transport_amount) ||
      (transportNote.trim() || null) !==
        (latestRevision.transport_note ?? quote?.transport_note ?? null))
  )
  const guestCountChanged = revisionComparison
    ? revisionComparison.beforeGuestCount !== revisionComparison.afterGuestCount
    : false
  const eventDateChanged = revisionComparison
    ? revisionComparison.beforeEventDate !== revisionComparison.afterEventDate
    : false
  const clientNoteChanged = revisionComparison
    ? revisionComparison.beforeClientNote !== revisionComparison.afterClientNote
    : false

  useEffect(() => {
    async function load() {
      if (!Number.isInteger(quoteId)) return
      const { data, error } = await supabase
        .from('quotes')
        .select(
          'id, token, client_id, customer_name, customer_email, customer_phone, floor_plan_url, transport_status, transport_amount, transport_note, service_id, event_type, guest_count, total_price, items_snapshot, extra_services, event_date, client_note, prepared_by_name, expires_at, automation_profile'
        )
        .eq('id', quoteId)
        .single()
      if (error || !data) {
        toast.error('Unable to load this quote')
        setLoading(false)
        return
      }
      const row = data as QuoteRow
      const { data: revisions, error: revisionsError } = await supabase
        .from('quote_revisions')
        .select(
          'id, revision_number, status, items_snapshot, extra_services, transport_status, transport_amount, transport_note, guest_count, event_date, client_note, floor_plan_url, sent_at'
        )
        .eq('quote_id', row.id)
        .order('revision_number', { ascending: false })
        .limit(20)
      if (revisionsError) {
        console.error('[AdminQuoteEdit] Failed to load quote revisions:', revisionsError)
        toast.error(
          'Unable to load quote revisions. Verify the quote revision migration is applied.'
        )
        setLoading(false)
        return
      }
      const itemQuery = supabase
        .from('items')
        .select(
          'id, service_id, name, base_price, unit_type, source_tier, quantity_rule, max_capacity, default_auto_calculate, image_url, category_id, description'
        )
        .eq('is_active', true)
      const categoryQuery = supabase
        .from('categories')
        .select('id, name, service_id')
        .eq('is_active', true)
      const [catalogResult, categoryResult, serviceResult] = await Promise.all([
        (row.service_id ? itemQuery.eq('service_id', row.service_id) : itemQuery).order('name'),
        (row.service_id ? categoryQuery.eq('service_id', row.service_id) : categoryQuery).order(
          'display_order'
        ),
        supabase.from('services').select('id, name').eq('is_active', true),
      ])
      if (catalogResult.error || categoryResult.error || serviceResult.error) {
        toast.error('Unable to load the current catalog')
        setLoading(false)
        return
      }
      const currentCatalog = (catalogResult.data || []) as CatalogItem[]
      const activeCategories = (categoryResult.data || []) as CatalogCategory[]
      const activeServices = (serviceResult.data || []) as ItemService[]
      setCategories(activeCategories)
      setServices(activeServices)
      const categoryNames = new Map(
        activeCategories.map((category) => [category.id, category.name])
      )
      const serviceNames = new Map(activeServices.map((service) => [service.id, service.name]))
      const byId = new Map(
        currentCatalog.map((item) => [
          item.id,
          {
            ...item,
            category_name: categoryNames.get(item.category_id || 0) || 'Uncategorised',
            service_name: serviceNames.get(item.service_id) || 'Service',
          },
        ])
      )
      const revisionRows = (revisions || []) as PendingRevision[]
      setLatestRevision(revisionRows[0] || null)
      const sourceRevision =
        revisionRows.find((revision) => revision.status === 'pending_review') ||
        revisionRows.find((revision) => revision.status === 'approved' && !revision.sent_at) ||
        revisionRows.find((revision) => revision.status === 'draft') ||
        null
      const sourceItems = sourceRevision?.items_snapshot || row.items_snapshot || []
      const draftItems = sourceItems.map((savedItem) => {
        const current = byId.get(savedItem.itemId)
        const unitPrice = savedItem.negotiatedPrice ?? current?.base_price ?? savedItem.unitPrice
        return {
          ...savedItem,
          name: current?.name || savedItem.name,
          unitPrice,
          total: unitPrice * savedItem.quantity,
          catalogAvailable: Boolean(current),
          originalUnitPrice: savedItem.unitPrice,
          originalBasePrice: savedItem.basePrice ?? savedItem.unitPrice,
          currentCatalogPrice: current?.base_price ?? savedItem.basePrice ?? savedItem.unitPrice,
          imageUrl: current?.image_url || savedItem.imageUrl || null,
          categoryName: current?.category_name || savedItem.categoryName || 'Uncategorised',
          serviceName: current?.service_name || savedItem.serviceName,
          description: current?.description || savedItem.description || null,
          basePrice: current?.base_price ?? savedItem.basePrice ?? savedItem.unitPrice,
          discountAmount: savedItem.discountAmount ?? 0,
          discountReason: savedItem.discountReason || '',
          negotiatedPrice: savedItem.negotiatedPrice,
        }
      })
      setQuote(row)
      setCatalog(currentCatalog)
      setItems(draftItems)
      setCustomerEmail(row.customer_email || '')
      setTransportStatus(sourceRevision?.transport_status || row.transport_status || 'not_included')
      setTransportAmount(sourceRevision?.transport_amount ?? row.transport_amount ?? 0)
      setTransportNote(sourceRevision?.transport_note ?? row.transport_note ?? '')
      setIsReviewingClientRevision(sourceRevision?.status === 'pending_review')
      setApprovedRevisionAwaitingSend(
        Boolean(
          row.customer_email && sourceRevision?.status === 'approved' && !sourceRevision.sent_at
        )
      )
      setApprovedRevisionId(
        row.customer_email && sourceRevision?.status === 'approved' && !sourceRevision.sent_at
          ? sourceRevision.id
          : null
      )
      setRevisionComparison(
        sourceRevision?.status === 'pending_review'
          ? {
              revisionId: sourceRevision.id,
              revisionNumber: sourceRevision.revision_number,
              beforeItems: row.items_snapshot || [],
              afterItems: sourceRevision.items_snapshot || [],
              beforeGuestCount: row.guest_count,
              afterGuestCount: sourceRevision.guest_count,
              beforeEventDate: row.event_date,
              afterEventDate: sourceRevision.event_date,
              beforeClientNote: row.client_note,
              afterClientNote: sourceRevision.client_note,
              beforeExtraServices: row.extra_services || [],
              afterExtraServices: sourceRevision.extra_services || row.extra_services || [],
              beforeTransportStatus: row.transport_status,
              afterTransportStatus: sourceRevision.transport_status || row.transport_status,
              beforeTransportAmount: row.transport_amount,
              afterTransportAmount: sourceRevision.transport_amount ?? row.transport_amount,
              beforeTransportNote: row.transport_note,
              afterTransportNote: sourceRevision.transport_note ?? row.transport_note,
            }
          : null
      )
      setGuestCount(String(sourceRevision?.guest_count || row.guest_count))
      setEventDate(sourceRevision?.event_date || row.event_date || '')
      setClientNote(sourceRevision?.client_note || row.client_note || '')
      setFloorPlanUrl(
        sourceRevision ? sourceRevision.floor_plan_url || '' : row.floor_plan_url || ''
      )
      setExtraServices(sourceRevision?.extra_services || row.extra_services || [])
      setLoading(false)
    }
    void load()
  }, [quoteId])

  function updateQuantity(itemId: number, value: string) {
    const quantity = clampAdminQuoteItemQuantity(Number(value) || 1)
    setItems((previous) =>
      previous.map((item) =>
        item.itemId === itemId
          ? {
              ...item,
              quantity,
              manualQuantity: quantity,
              isManual: true,
              total: (item.negotiatedPrice ?? item.unitPrice) * quantity,
            }
          : item
      )
    )
  }

  function updateNegotiatedPrice(itemId: number, value: string) {
    setPriceDrafts((previous) => ({ ...previous, [itemId]: value }))
    const numericValue = Number(value)
    const safeValue = Number.isFinite(numericValue) ? Math.max(0, numericValue) : 0
    setItems((previous) =>
      previous.map((item) => {
        if (item.itemId !== itemId) return item
        const resolvedBase = item.currentCatalogPrice
        const negotiatedPrice = safeValue > 0 ? safeValue : undefined
        const effectivePrice = negotiatedPrice ?? resolvedBase
        return {
          ...item,
          negotiatedPrice,
          unitPrice: effectivePrice,
          total: effectivePrice * item.quantity,
          originalUnitPrice: resolvedBase,
        }
      })
    )
  }

  function commitNegotiatedPrice(itemId: number) {
    setPriceDrafts((previous) => {
      const next = { ...previous }
      delete next[itemId]
      return next
    })
  }

  function resetItemPriceToCurrent(itemId: number) {
    const item = items.find((selected) => selected.itemId === itemId)
    if (!item?.catalogAvailable) {
      toast.error('The current catalog price is unavailable')
      return
    }
    setItems((previous) =>
      previous.map((selected) =>
        selected.itemId === itemId
          ? {
              ...selected,
              basePrice: item.currentCatalogPrice,
              unitPrice: item.currentCatalogPrice,
              total: item.currentCatalogPrice * selected.quantity,
              negotiatedPrice: undefined,
              discountAmount: 0,
              discountReason: '',
            }
          : selected
      )
    )
    setPriceDrafts((previous) => {
      const next = { ...previous }
      delete next[itemId]
      return next
    })
  }

  function resetAllPricesToCurrent() {
    setItems((previous) =>
      previous.map((item) => ({
        ...item,
        ...(item.catalogAvailable
          ? {
              basePrice: item.currentCatalogPrice,
              unitPrice: item.currentCatalogPrice,
              total: item.currentCatalogPrice * item.quantity,
              negotiatedPrice: undefined,
              discountAmount: 0,
              discountReason: '',
            }
          : {}),
      }))
    )
    setPriceDrafts({})
  }

  function removeItem(itemId: number) {
    setItems((previous) => previous.filter((item) => item.itemId !== itemId))
  }

  function reorderItem(itemId: number, targetItemId: number, insertAfter: boolean) {
    if (itemId === targetItemId) return
    setItems((previous) => {
      const sourceIndex = previous.findIndex((item) => item.itemId === itemId)
      const targetIndex = previous.findIndex((item) => item.itemId === targetItemId)
      if (sourceIndex < 0 || targetIndex < 0) return previous

      const next = [...previous]
      const [movedItem] = next.splice(sourceIndex, 1)
      const adjustedTargetIndex = next.findIndex((item) => item.itemId === targetItemId)
      next.splice(adjustedTargetIndex + (insertAfter ? 1 : 0), 0, movedItem)
      return next
    })
  }

  function startItemDrag(event: ReactPointerEvent<HTMLButtonElement>, itemId: number) {
    if (event.button !== 0) return
    event.preventDefault()
    dragPointerId.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    setDraggingItemId(itemId)
  }

  function moveDraggedItem(event: ReactPointerEvent<HTMLButtonElement>, itemId: number) {
    if (draggingItemId !== itemId || dragPointerId.current !== event.pointerId) return
    const targetRow = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>('[data-quote-item-id]')
    if (!targetRow) return

    const targetItemId = Number(targetRow.dataset.quoteItemId)
    if (!Number.isInteger(targetItemId) || targetItemId === itemId) return

    const bounds = targetRow.getBoundingClientRect()
    reorderItem(itemId, targetItemId, event.clientY >= bounds.top + bounds.height / 2)
  }

  function finishItemDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (dragPointerId.current !== event.pointerId) return
    dragPointerId.current = null
    setDraggingItemId(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function updateExtraService(
    index: number,
    field: 'name' | 'quantity' | 'unitPrice',
    value: string
  ) {
    setExtraServices((previous) =>
      previous.map((service, serviceIndex) => {
        if (serviceIndex !== index) return service
        const next =
          field === 'name'
            ? { ...service, name: value }
            : field === 'quantity'
              ? { ...service, quantity: clampAdminQuoteItemQuantity(Number(value) || 0) }
              : { ...service, unitPrice: Math.max(0, Number(value) || 0) }
        return { ...next, total: calculateExtraServiceTotal(next.quantity, next.unitPrice) }
      })
    )
  }

  async function persistClientEmail(): Promise<{
    customerEmail: string | null
    clientId: string | null
  }> {
    if (!quote) throw new Error('Quote could not be found')

    const emailInput = customerEmail.trim()
    let formattedEmail: string | null = null
    if (emailInput) {
      const validation = validateAndFormatEmail(emailInput)
      if (!validation.valid || !validation.formattedEmail) {
        throw new Error(validation.error || 'Enter a valid client email address')
      }
      formattedEmail = validation.formattedEmail
    }

    let clientId = quote.client_id
    if (formattedEmail) {
      const { data: matchingClient, error: matchingClientError } = await supabase
        .from('clients')
        .select('id')
        .eq('email', formattedEmail)
        .maybeSingle()
      if (matchingClientError) throw matchingClientError

      if (matchingClient) {
        clientId = matchingClient.id
      } else {
        const { data: newClient, error: newClientError } = await supabase
          .from('clients')
          .insert({
            email: formattedEmail,
            name: quote.customer_name,
            phone: quote.customer_phone,
            preferred_channel: 'email',
          })
          .select('id')
          .single()
        if (newClientError || !newClient) {
          throw newClientError || new Error('Client profile could not be created')
        }
        clientId = newClient.id
      }
    } else if (!clientId && quote.customer_phone) {
      const { data: phoneClient, error: phoneClientError } = await supabase
        .from('clients')
        .select('id')
        .eq('phone', quote.customer_phone)
        .order('last_activity_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (phoneClientError) throw phoneClientError
      clientId = phoneClient?.id || null
    }

    if (!clientId) {
      const { data: nameOnlyClient, error: nameOnlyClientError } = await supabase
        .from('clients')
        .insert({
          email: null,
          name: quote.customer_name,
          phone: quote.customer_phone,
          preferred_channel: quote.customer_phone ? 'phone' : 'email',
        })
        .select('id')
        .single()
      if (nameOnlyClientError || !nameOnlyClient) {
        throw nameOnlyClientError || new Error('Client profile could not be created')
      }
      clientId = nameOnlyClient.id
    }

    if (formattedEmail !== quote.customer_email || clientId !== quote.client_id) {
      const { error } = await supabase
        .from('quotes')
        .update({ customer_email: formattedEmail, client_id: clientId })
        .eq('id', quote.id)
      if (error) throw error

      setQuote({ ...quote, customer_email: formattedEmail, client_id: clientId })
    }

    setCustomerEmail(formattedEmail || '')
    const canSendApprovedRevision = Boolean(
      formattedEmail && latestRevision?.status === 'approved' && !latestRevision.sent_at
    )
    setApprovedRevisionAwaitingSend(canSendApprovedRevision)
    setApprovedRevisionId(canSendApprovedRevision ? latestRevision?.id || null : null)

    return { customerEmail: formattedEmail, clientId }
  }

  async function saveClientEmail() {
    if (!quote || saving || sending) return
    setSaving(true)
    try {
      const contact = await persistClientEmail()
      toast.success(
        contact.customerEmail
          ? 'Client email saved. No email has been sent.'
          : 'Email removed from this quote. The client profile was left unchanged.'
      )
    } catch (error) {
      console.error('[AdminQuoteEdit] Failed to save client email:', error)
      toast.error(error instanceof Error ? error.message : 'Unable to save the client email')
    } finally {
      setSaving(false)
    }
  }

  async function addCatalogItem(item: CatalogItem) {
    const guests = Math.max(1, Number(guestCount) || 1)
    const quantity = await calculateItemQuantity({
      guestCount: guests,
      tableCount: Math.ceil(guests / 9),
      item: {
        id: item.id,
        name: item.name,
        quantity_rule: item.quantity_rule,
        max_capacity: item.max_capacity,
        default_auto_calculate: item.default_auto_calculate,
      },
    })
    setItems((previous) => [
      ...previous,
      {
        itemId: item.id,
        name: item.name,
        quantity,
        manualQuantity: quantity,
        isManual: false,
        unitPrice: item.base_price,
        total: item.base_price * quantity,
        sourceTier: item.source_tier,
        unitType: item.unit_type,
        serviceName: item.service_name,
        catalogAvailable: true,
        originalUnitPrice: item.base_price,
        originalBasePrice: item.base_price,
        currentCatalogPrice: item.base_price,
        imageUrl: item.image_url || null,
        categoryName: item.category_name || 'Uncategorised',
        description: item.description || null,
        basePrice: item.base_price,
        discountAmount: 0,
        discountReason: '',
      },
    ])
  }

  function openQuickAddItem() {
    if (!quote || !canCreateCatalogItem) {
      toast.error('No active service is available for this catalog item')
      return
    }

    setQuickItem({
      service_id: quote.service_id ?? services[0].id,
      category_id: null,
      name: '',
      description: '',
      base_price: 0,
      unit_type: 'each',
      source_tier: 'standalone',
      image_url: '',
      popular: false,
      is_active: true,
      quantity_rule: 'fixed',
      max_capacity: 0,
      default_auto_calculate: true,
    })
    setQuickAddOpen(true)
  }

  function updateQuickItemFormData(data: ItemFormData) {
    setQuickItem((previous) => ({
      ...data,
      category_id: data.service_id === previous.service_id ? data.category_id : null,
    }))
  }

  async function createCatalogItem(event: FormEvent) {
    event.preventDefault()
    if (!quote || quickAddSaving) return

    const name = quickItem.name.trim()
    const description = quickItem.description.trim()
    const serviceId = quickItem.service_id
    const categoryId = quickItem.category_id
    if (!name || name.length > 120) {
      toast.error('Enter an item name of 1 to 120 characters')
      return
    }
    if (description.length > 1000) {
      toast.error('Keep the item description to 1000 characters or fewer')
      return
    }
    if (
      !Number.isInteger(serviceId) ||
      serviceId < 1 ||
      (quote.service_id !== null && serviceId !== quote.service_id)
    ) {
      toast.error('Choose an active service for this catalog item')
      return
    }
    if (!services.some((service) => service.id === serviceId)) {
      toast.error('Choose an active service for this catalog item')
      return
    }
    if (
      categoryId !== null &&
      !categories.some(
        (category) => category.id === categoryId && category.service_id === serviceId
      )
    ) {
      toast.error('Choose a category from the selected service')
      return
    }
    if (
      !Number.isInteger(quickItem.base_price) ||
      quickItem.base_price < 0 ||
      quickItem.base_price > 100000000
    ) {
      toast.error('Enter a valid whole-number price in KES')
      return
    }
    if (
      quickItem.quantity_rule === 'per_capacity' &&
      (!Number.isInteger(quickItem.max_capacity) ||
        quickItem.max_capacity < 1 ||
        quickItem.max_capacity > 10000)
    ) {
      toast.error('Enter a guest capacity between 1 and 10,000')
      return
    }

    setQuickAddSaving(true)
    try {
      const { data, error } = await supabase
        .from('items')
        .insert({
          service_id: serviceId,
          category_id: categoryId,
          name,
          description,
          base_price: quickItem.base_price,
          unit_type: quickItem.unit_type,
          source_tier: quickItem.source_tier,
          image_url: quickItem.image_url,
          popular: quickItem.popular,
          is_active: true,
          quantity_rule: quickItem.quantity_rule,
          max_capacity: quickItem.quantity_rule === 'per_capacity' ? quickItem.max_capacity : 0,
          default_auto_calculate: quickItem.default_auto_calculate,
        })
        .select(
          'id, service_id, name, category_id, base_price, unit_type, source_tier, quantity_rule, max_capacity, default_auto_calculate, description, image_url'
        )
        .single()

      if (error || !data) {
        console.error('[AdminQuoteEdit] Failed to create catalog item:', error)
        toast.error('Could not create the catalog item. Check your access and try again.')
        return
      }

      const createdItem: CatalogItem = {
        ...(data as CatalogItem),
        category_name:
          categories.find((category) => category.id === categoryId)?.name || 'Uncategorised',
        service_name: services.find((service) => service.id === serviceId)?.name || 'Service',
      }
      setCatalog((previous) =>
        [...previous, createdItem].sort((first, second) => first.name.localeCompare(second.name))
      )
      setQuickAddOpen(false)
      try {
        await addCatalogItem(createdItem)
        toast.success('Catalog item created and added to this revision')
      } catch (error) {
        console.error('[AdminQuoteEdit] Created catalog item could not be added:', error)
        toast.error('The catalog item was created, but could not be added to this revision')
      }
    } catch (error) {
      console.error('[AdminQuoteEdit] Failed to create catalog item:', error)
      toast.error('Unable to create the catalog item')
    } finally {
      setQuickAddSaving(false)
    }
  }

  async function exportQuote(format: AdminDocumentFormat) {
    if (!quote) return
    if (exportingFormat) return

    setExportingFormat(format)
    const exportRows: AdminDocumentData['rows'] = [
      ...items.map((item) => ({
        item: item.name,
        details: [
          item.serviceName,
          item.categoryName,
          item.discountReason ? `Price note: ${item.discountReason}` : '',
        ]
          .filter(Boolean)
          .join(' | '),
        quantity: item.quantity,
        unitPrice: getComparablePrice(item),
        lineTotal: {
          formula: ({ rowNumber }: AdminExportFormulaContext) => `C${rowNumber}*D${rowNumber}`,
          result: item.total,
        },
      })),
      ...extraServices.map((service) => ({
        item: service.name || 'Additional service',
        details: 'Additional service',
        quantity: service.quantity,
        unitPrice: service.unitPrice,
        lineTotal: {
          formula: ({ rowNumber }: AdminExportFormulaContext) => `C${rowNumber}*D${rowNumber}`,
          result: calculateExtraServiceTotal(service.quantity, service.unitPrice),
        },
      })),
    ]
    if (effectiveTransportAmount > 0) {
      exportRows.push({
        item: 'Transport',
        details: transportNote || 'Transport charge',
        quantity: 1,
        unitPrice: effectiveTransportAmount,
        lineTotal: {
          formula: ({ rowNumber }: AdminExportFormulaContext) => `C${rowNumber}*D${rowNumber}`,
          result: effectiveTransportAmount,
        },
      })
    }

    const documentData: AdminDocumentData = {
      title: `${quote.event_type?.trim() || 'Event'} Proposal`,
      subtitle: 'A considered plan for your celebration | All amounts in KES',
      filename: `eventsdistrict-quote-${quote.id}`,
      metadata: [
        { label: 'Prepared for', value: quote.customer_name || 'Client' },
        { label: 'Quote reference', value: String(quote.id) },
        ...(customerEmail.trim() ? [{ label: 'Email', value: customerEmail.trim() }] : []),
        ...(quote.customer_phone ? [{ label: 'Phone', value: quote.customer_phone }] : []),
        { label: 'Guests', value: guestCount || String(quote.guest_count) },
        { label: 'Event date', value: formatRevisionDate(eventDate || quote.event_date) },
        {
          label: 'Prepared by',
          value: quote.prepared_by_name || 'Events District',
        },
        { label: 'Valid until', value: formatRevisionDate(quote.expires_at) },
      ],
      columns: [
        { key: 'item', label: 'Item / service', width: 2.4 },
        { key: 'details', label: 'Details', width: 2.2 },
        { key: 'quantity', label: 'Qty', width: 0.6 },
        {
          key: 'unitPrice',
          label: 'Unit price (KES)',
          width: 1.1,
          numberFormat: '#,##0.00;[Red]-#,##0.00',
        },
        {
          key: 'lineTotal',
          label: 'Line total (KES)',
          width: 1.2,
          numberFormat: '#,##0.00;[Red]-#,##0.00',
        },
      ],
      rows: exportRows,
      summary: [
        {
          label: 'TOTAL (KES)',
          value: {
            formula: ({ dataStartRow, lastDataRow }) =>
              exportRows.length ? `SUM(E${dataStartRow}:E${lastDataRow})` : '0',
            result: total,
          },
        },
      ],
      footnote: clientNote.trim() ? `A note from Events District: ${clientNote.trim()}` : undefined,
    }

    try {
      const file = await prepareAdminDocument(documentData, format)
      const previousUrl = preparedDownloadUrls.current.get(format)
      if (previousUrl) URL.revokeObjectURL(previousUrl)
      const url = URL.createObjectURL(file.blob)
      preparedDownloadUrls.current.set(format, url)
      setPreparedDownloads((previous) => ({
        ...previous,
        [format]: { url, filename: file.filename },
      }))
      const label = format === 'docx' ? 'Word' : format === 'xlsx' ? 'Excel' : 'PDF'
      toast.success(`${label} is ready. Click its download link to save it.`)
    } catch (error) {
      console.error('[AdminQuoteEdit] Failed to generate quote document:', error)
      toast.error('Unable to create the quote document')
    } finally {
      setExportingFormat(null)
    }
  }

  async function saveRevision(status: 'draft' | 'approved'): Promise<{
    expiresAt: string
    revisionId: number
    customerEmail: string | null
    clientId: string | null
  } | null> {
    if (!quote) return null
    if (floorPlanUploading) {
      toast.error('Wait for the floor plan upload to finish before saving this revision')
      return null
    }
    const guests = Number(guestCount)
    if (
      !isValidAdminQuoteGuestCount(guests) ||
      items.length === 0 ||
      !Number.isFinite(transportAmount) ||
      transportAmount < 0 ||
      transportAmount > 100000000 ||
      transportNote.trim().length > 500
    ) {
      toast.error(
        `Enter a guest count from 1 to ${MAX_ADMIN_QUOTE_GUEST_COUNT.toLocaleString()}, keep at least one item, and check the transport details`
      )
      return null
    }
    const savedExtraServices = normalizedExtraServices
    setSaving(true)
    try {
      const contact = await persistClientEmail()
      const { data: latest, error: latestError } = await supabase
        .from('quote_revisions')
        .select('revision_number')
        .eq('quote_id', quote.id)
        .order('revision_number', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (latestError) throw latestError
      const revisionNumber = (latest?.revision_number || 0) + 1
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 15)
      const { data: revision, error: revisionError } = await supabase
        .from('quote_revisions')
        .insert({
          quote_id: quote.id,
          revision_number: revisionNumber,
          revision_source: 'admin',
          status,
          items_snapshot: items.map(stripDraftMetadata),
          extra_services: savedExtraServices,
          transport_status: transportStatus,
          transport_amount: transportAmount,
          transport_note: transportNote.trim() || null,
          guest_count: guests,
          total_price: total,
          event_date: eventDate || null,
          client_note: clientNote.trim() || null,
          floor_plan_url: floorPlanUrl.trim() || null,
          expires_at: expiresAt.toISOString(),
        })
        .select('id')
        .single()
      if (revisionError || !revision)
        throw revisionError || new Error('Revision could not be saved')

      const needsEmailDelivery = status === 'approved' && Boolean(contact.customerEmail)
      setApprovedRevisionAwaitingSend(needsEmailDelivery)
      setApprovedRevisionId(needsEmailDelivery ? revision.id : null)
      setLatestRevision({
        id: revision.id,
        revision_number: revisionNumber,
        status,
        items_snapshot: items.map(stripDraftMetadata),
        extra_services: savedExtraServices,
        transport_status: transportStatus,
        transport_amount: transportAmount,
        transport_note: transportNote.trim() || null,
        guest_count: guests,
        event_date: eventDate || null,
        client_note: clientNote.trim() || null,
        floor_plan_url: floorPlanUrl.trim() || null,
        sent_at: null,
      })

      await supabase
        .from('quote_revisions')
        .update({ status: 'superseded' })
        .eq('quote_id', quote.id)
        .in('status', ['pending_review', 'approved'])
        .neq('id', revision.id)

      const quoteUpdate: Record<string, unknown> = {
        automation_status: 'paused',
        client_edit_status: 'closed',
        client_edit_expires_at: null,
      }
      if (status === 'approved') {
        quoteUpdate.current_revision_id = revision.id
        quoteUpdate.items_snapshot = items.map(stripDraftMetadata)
        quoteUpdate.extra_services = savedExtraServices
        quoteUpdate.transport_status = transportStatus
        quoteUpdate.transport_amount = transportAmount
        quoteUpdate.transport_note = transportNote.trim() || null
        quoteUpdate.guest_count = guests
        quoteUpdate.total_price = total
        quoteUpdate.event_date = eventDate || null
        quoteUpdate.client_note = clientNote.trim() || null
        quoteUpdate.floor_plan_url = floorPlanUrl.trim() || null
        quoteUpdate.expires_at = expiresAt.toISOString()
        quoteUpdate.status = 'active'
      }
      const { error: quoteError } = await supabase
        .from('quotes')
        .update(quoteUpdate)
        .eq('id', quote.id)
      if (quoteError) throw quoteError
      await supabase
        .from('email_queue')
        .update({ status: 'cancelled' })
        .eq('quote_id', quote.id)
        .in('status', ['pending', 'paused'])
      await supabase.from('quote_activity').insert({
        quote_id: quote.id,
        client_id: contact.clientId,
        activity_type: status === 'approved' ? 'quote_revision_approved' : 'quote_revision_saved',
        metadata: { revision_id: revision.id, revision_number: revisionNumber, total_price: total },
      })
      setQuote({
        ...quote,
        customer_email: contact.customerEmail,
        client_id: contact.clientId,
        ...(status === 'approved'
          ? {
              transport_status: transportStatus,
              transport_amount: transportAmount,
              transport_note: transportNote.trim() || null,
              extra_services: savedExtraServices,
              items_snapshot: items.map(stripDraftMetadata),
              total_price: total,
              guest_count: guests,
              expires_at: expiresAt.toISOString(),
              floor_plan_url: floorPlanUrl.trim() || null,
            }
          : {}),
      })
      toast.success(
        status === 'approved'
          ? contact.customerEmail
            ? 'Revision approved. Send it when you are ready.'
            : 'Proposal link updated with the approved revision.'
          : 'Draft revision saved'
      )
      return {
        expiresAt: expiresAt.toISOString(),
        revisionId: revision.id,
        customerEmail: contact.customerEmail,
        clientId: contact.clientId,
      }
    } catch (error) {
      console.error('[AdminQuoteEdit] Failed to save revision:', error)
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to save revision. Verify the quote revision migration is applied.'
      )
      return null
    } finally {
      setSaving(false)
    }
  }

  async function sendUpdatedQuote() {
    if (!quote) return
    const emailValidation = validateAndFormatEmail(customerEmail)
    if (!emailValidation.valid || !emailValidation.formattedEmail) {
      toast.error(emailValidation.error || 'Add a valid client email before sending the proposal.')
      return
    }
    const canReuseApprovedRevision =
      approvedRevisionAwaitingSend &&
      approvedRevisionId &&
      !customerEmailChanged &&
      !hasUnsavedRevisionChanges
    const approvedRevision = canReuseApprovedRevision
      ? {
          expiresAt: quote.expires_at,
          revisionId: approvedRevisionId,
          customerEmail: quote.customer_email,
          clientId: quote.client_id,
        }
      : await saveRevision('approved')
    if (!approvedRevision) return
    if (!approvedRevision.customerEmail || !approvedRevision.clientId) {
      toast.error('Save a valid client email and profile before sending this proposal.')
      return
    }
    setSending(true)
    try {
      const response = await adminFetch('/api/admin/quotes/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: quote.token,
          quoteId: quote.id,
          clientId: approvedRevision.clientId,
          revisionId: approvedRevision.revisionId,
          customerName: quote.customer_name || 'there',
          customerEmail: approvedRevision.customerEmail,
          quoteTotal: total,
          expiresAt: approvedRevision.expiresAt,
          eventType: quote.event_type,
          eventDate: eventDate || null,
          clientNote: clientNote.trim() || null,
          preparedByName: quote.prepared_by_name || 'Events District',
          automationProfile: 'one_time',
          transport: {
            status: transportStatus,
            amount: effectiveTransportAmount,
            note: transportNote.trim(),
          },
          extraServices: normalizedExtraServices,
        }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error || 'Updated quote delivery failed')
      setApprovedRevisionAwaitingSend(false)
      setApprovedRevisionId(null)
      setLatestRevision((previous) =>
        previous
          ? { ...previous, status: 'sent', sent_at: new Date().toISOString(), send_error: null }
          : previous
      )
      toast.success('Updated quote sent. Follow-up remains paused.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Updated quote delivery failed')
    } finally {
      setSending(false)
    }
  }

  async function copyProposalLink() {
    if (!quote) return
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/quote/build/${encodeURIComponent(quote.token)}`
      )
      toast.success('Proposal link copied')
    } catch (error) {
      console.error('[AdminQuoteEdit] Failed to copy proposal link:', error)
      toast.error('Unable to copy the proposal link')
    }
  }

  if (loading)
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin" style={{ color: goldColors.light }} />
      </div>
    )
  if (!quote) return <div className="p-8 text-sm text-foreground/50">Quote not found.</div>

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link
            href={quote.customer_email ? '/admin/clients' : '/admin/quotes'}
            className="mb-3 inline-flex items-center gap-2 text-xs text-foreground/50"
          >
            <ArrowLeft size={13} /> Back to{' '}
            {quote.customer_email ? 'client history' : 'quote builder'}
          </Link>
          <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: goldColors.light }}>
            Quote revision
          </p>
          <h1 className="mt-1 break-words text-xl font-light text-foreground sm:text-2xl">
            Edit {quote.customer_name || 'client'}&apos;s plan
          </h1>
          {quote.event_type && (
            <p className="mt-2 text-xs text-foreground/45">Event type: {quote.event_type}</p>
          )}
          <p className="mt-1 max-w-2xl text-sm leading-6 text-foreground/50">
            Catalog prices are refreshed intentionally here. Nothing is sent until you choose an
            action.
          </p>
          {isReviewingClientRevision && (
            <div
              className="mt-3 max-w-2xl rounded-lg border px-3 py-2 text-xs text-foreground/70"
              style={{ borderColor: goldColors.border, background: 'var(--gold-glow)' }}
            >
              This is a client-submitted change request. Review the requested items and quantities,
              confirm the total, then approve or send a new version.
            </div>
          )}
          {approvedRevisionAwaitingSend && (
            <div
              className="mt-3 flex max-w-2xl flex-col gap-3 rounded-lg border px-3 py-3 text-xs text-foreground/70 sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: goldColors.border, background: 'var(--gold-glow)' }}
            >
              <span>
                This revision is approved but has not been sent to the client yet. The client has
                not received this update by email.
              </span>
              <button
                type="button"
                disabled={saving || sending || floorPlanUploading}
                onClick={() => void sendUpdatedQuote()}
                className="inline-flex shrink-0 items-center justify-center rounded-full px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-black disabled:opacity-50"
                style={{ background: gold.metallic }}
              >
                <Mail size={12} className="mr-1" /> Send update
              </button>
            </div>
          )}
          {!quote.customer_email &&
            latestRevision?.status === 'approved' &&
            !latestRevision.sent_at && (
              <div
                className="mt-3 flex max-w-2xl flex-col gap-3 rounded-lg border px-3 py-3 text-xs text-foreground/70 sm:flex-row sm:items-center sm:justify-between"
                style={{ borderColor: goldColors.border, background: 'var(--gold-glow)' }}
              >
                <span>
                  This revision is approved and now appears on the existing private proposal link.
                </span>
                <button
                  type="button"
                  onClick={() => void copyProposalLink()}
                  className="inline-flex shrink-0 items-center justify-center rounded-full border px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-foreground"
                  style={{ borderColor: goldColors.border }}
                >
                  <Copy size={12} className="mr-1" /> Copy link
                </button>
              </div>
            )}
          {latestRevision && latestRevision.status !== 'approved' && (
            <div
              className="mt-3 max-w-2xl rounded-lg border px-3 py-2 text-xs text-foreground/70"
              style={{ borderColor: goldColors.border }}
            >
              Revision {latestRevision.revision_number}:{' '}
              {latestRevision.status === 'sent'
                ? `sent to the client${latestRevision.sent_at ? ` on ${new Date(latestRevision.sent_at).toLocaleString('en-KE')}` : ''}.`
                : latestRevision.status === 'sending'
                  ? 'is currently being sent by another admin. Refresh before trying again.'
                  : latestRevision.status === 'failed'
                    ? `was not sent${latestRevision.send_error ? `: ${latestRevision.send_error}` : '.'} You can retry delivery.`
                    : latestRevision.status.replaceAll('_', ' ') + '.'}
            </div>
          )}
        </div>
        <div className="flex w-full flex-col items-start gap-2 text-left text-xs text-foreground/50 sm:w-auto sm:items-end sm:text-right">
          <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end">
            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => void exportQuote('pdf')}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-foreground/15 px-3 py-2 text-[10px] uppercase tracking-[0.15em] hover:bg-foreground/5 disabled:opacity-50 sm:min-h-0 sm:py-1.5 sm:tracking-[0.2em]"
            >
              {exportingFormat === 'pdf' ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Download size={12} />
              )}{' '}
              {preparedDownloads.pdf ? 'Prepare PDF again' : 'Prepare PDF'}
            </button>
            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => void exportQuote('docx')}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-foreground/15 px-3 py-2 text-[10px] uppercase tracking-[0.15em] hover:bg-foreground/5 disabled:opacity-50 sm:min-h-0 sm:py-1.5 sm:tracking-[0.2em]"
            >
              {exportingFormat === 'docx' ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Download size={12} />
              )}{' '}
              {preparedDownloads.docx ? 'Prepare Word again' : 'Prepare Word'}
            </button>
            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => void exportQuote('xlsx')}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-foreground/15 px-3 py-2 text-[10px] uppercase tracking-[0.15em] hover:bg-foreground/5 disabled:opacity-50 sm:min-h-0 sm:py-1.5 sm:tracking-[0.2em]"
            >
              {exportingFormat === 'xlsx' ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Download size={12} />
              )}{' '}
              {preparedDownloads.xlsx ? 'Prepare Excel again' : 'Prepare Excel'}
            </button>
            {(['pdf', 'docx', 'xlsx'] as const).map((format) => {
              const preparedDownload = preparedDownloads[format]
              if (!preparedDownload) return null
              const label = format === 'docx' ? 'Word' : format === 'xlsx' ? 'Excel' : 'PDF'
              return (
                <a
                  key={format}
                  href={preparedDownload.url}
                  download={preparedDownload.filename}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-foreground/15 px-3 py-2 text-[10px] uppercase tracking-[0.15em] hover:bg-foreground/5 sm:min-h-0 sm:py-1.5 sm:tracking-[0.2em]"
                >
                  <Download size={12} /> Download {label}
                </a>
              )
            })}
          </div>
          <div className="space-y-1">
            <p>Original: {formatCurrency(quote.total_price)}</p>
            <p
              className={
                priceDifference === 0 ? '' : priceDifference > 0 ? 'text-danger' : 'text-green-600'
              }
            >
              Current: {formatCurrency(total)} ({priceDifference >= 0 ? '+' : ''}
              {formatCurrency(priceDifference)})
            </p>
          </div>
        </div>
      </div>
      {revisionComparison && (
        <section
          className="rounded-xl border p-4 sm:p-5"
          style={{ borderColor: goldColors.border, background: 'var(--gold-glow)' }}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p
                className="text-[10px] uppercase tracking-[0.25em]"
                style={{ color: goldColors.light }}
              >
                Client revision {revisionComparison.revisionNumber}
              </p>
              <h2 className="mt-1 text-lg font-light text-foreground">Before and after</h2>
              <p className="mt-1 text-xs text-foreground/50">
                The left side is the last approved quote. The requested changes are listed below.
              </p>
            </div>
            <span
              className="rounded-full border px-3 py-1 text-[10px] uppercase tracking-wider"
              style={{ borderColor: goldColors.border }}
            >
              {revisionChangeCount} quote {revisionChangeCount === 1 ? 'change' : 'changes'}
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div
              className="rounded-lg border bg-background/40 p-3"
              style={{ borderColor: goldColors.border }}
            >
              <p className="text-[10px] uppercase tracking-wider text-foreground/40">Quote total</p>
              <p className="mt-1 text-sm text-foreground">
                {formatCurrency(beforeRevisionFullTotal)}{' '}
                <span className="text-foreground/35">→</span>{' '}
                <span style={{ color: goldColors.light }}>
                  {formatCurrency(afterRevisionTotal)}
                </span>
              </p>
            </div>
            <div
              className="rounded-lg border bg-background/40 p-3"
              style={{ borderColor: goldColors.border }}
            >
              <p className="text-[10px] uppercase tracking-wider text-foreground/40">Guests</p>
              <p className="mt-1 text-sm text-foreground">
                {revisionComparison.beforeGuestCount} <span className="text-foreground/35">→</span>{' '}
                <span
                  className={guestCountChanged ? 'font-medium' : ''}
                  style={guestCountChanged ? { color: goldColors.light } : undefined}
                >
                  {revisionComparison.afterGuestCount}
                </span>
              </p>
            </div>
            <div
              className="rounded-lg border bg-background/40 p-3"
              style={{ borderColor: goldColors.border }}
            >
              <p className="text-[10px] uppercase tracking-wider text-foreground/40">Transport</p>
              <p className="mt-1 text-sm text-foreground">
                {revisionComparison.beforeTransportStatus.replaceAll('_', ' ')} ·{' '}
                {formatCurrency(
                  getTransportCharge(
                    revisionComparison.beforeTransportStatus,
                    revisionComparison.beforeTransportAmount
                  )
                )}{' '}
                <span className="text-foreground/35">→</span>{' '}
                <span
                  className={transportChanged ? 'font-medium' : ''}
                  style={transportChanged ? { color: goldColors.light } : undefined}
                >
                  {revisionComparison.afterTransportStatus.replaceAll('_', ' ')} ·{' '}
                  {formatCurrency(
                    getTransportCharge(
                      revisionComparison.afterTransportStatus,
                      revisionComparison.afterTransportAmount
                    )
                  )}
                </span>
              </p>
              {transportChanged && (
                <p className="mt-1 break-words text-[10px] text-foreground/45">
                  {revisionComparison.beforeTransportNote || 'No transport note'}{' '}
                  <span className="text-foreground/35">→</span>{' '}
                  {revisionComparison.afterTransportNote || 'No transport note'}
                </p>
              )}
            </div>
            <div
              className="rounded-lg border bg-background/40 p-3"
              style={{ borderColor: goldColors.border }}
            >
              <p className="text-[10px] uppercase tracking-wider text-foreground/40">
                Additional services
              </p>
              <p className="mt-1 text-sm text-foreground">
                {formatCurrency(getExtraServicesTotal(revisionComparison.beforeExtraServices))}{' '}
                <span className="text-foreground/35">→</span>{' '}
                <span
                  className={extraServicesChanged ? 'font-medium' : ''}
                  style={extraServicesChanged ? { color: goldColors.light } : undefined}
                >
                  {formatCurrency(getExtraServicesTotal(revisionComparison.afterExtraServices))}
                </span>
              </p>
            </div>
            <div
              className="rounded-lg border bg-background/40 p-3"
              style={{ borderColor: goldColors.border }}
            >
              <p className="text-[10px] uppercase tracking-wider text-foreground/40">Event date</p>
              <p className="mt-1 text-sm text-foreground">
                {formatRevisionDate(revisionComparison.beforeEventDate)}{' '}
                <span className="text-foreground/35">→</span>{' '}
                <span
                  className={eventDateChanged ? 'font-medium' : ''}
                  style={eventDateChanged ? { color: goldColors.light } : undefined}
                >
                  {formatRevisionDate(revisionComparison.afterEventDate)}
                </span>
              </p>
            </div>
          </div>

          <div
            className="mt-4 overflow-hidden rounded-lg border"
            style={{ borderColor: goldColors.border }}
          >
            <div
              className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] gap-3 border-b px-3 py-2 text-[10px] uppercase tracking-wider text-foreground/40 sm:grid"
              style={{ borderColor: goldColors.border }}
            >
              <span>Before</span>
              <span>After</span>
              <span>What changed</span>
            </div>
            {revisionChanges
              .filter((change) => change.type !== 'unchanged')
              .map((change) => {
                const name = change.after?.name || change.before?.name || 'Unnamed item'
                const beforeSummary = change.before
                  ? `${change.before.quantity} × ${formatCurrency(getComparablePrice(change.before))}`
                  : 'Not in approved quote'
                const afterSummary = change.after
                  ? `${change.after.quantity} × ${formatCurrency(getComparablePrice(change.after))}`
                  : 'Removed'
                const statusLabel =
                  change.type === 'added'
                    ? 'Added'
                    : change.type === 'removed'
                      ? 'Removed'
                      : 'Changed'
                return (
                  <div
                    key={change.after?.itemId || change.before?.itemId}
                    className="grid gap-2 border-b px-3 py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] sm:gap-3"
                    style={{ borderColor: goldColors.border }}
                  >
                    <div className="min-w-0">
                      <p className="break-words text-xs font-medium text-foreground">{name}</p>
                      <p className="mt-1 text-[10px] text-foreground/50 sm:hidden">Before</p>
                      <p className="text-xs text-foreground/60">{beforeSummary}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="mt-1 text-[10px] text-foreground/50 sm:hidden">After</p>
                      <p className="break-words text-xs text-foreground/60">{afterSummary}</p>
                    </div>
                    <div className="min-w-0">
                      <span
                        className="inline-flex rounded-full border px-2 py-1 text-[10px] uppercase tracking-wider"
                        style={{ borderColor: goldColors.border, color: goldColors.light }}
                      >
                        {statusLabel}
                      </span>
                      {change.details.map((detail) => (
                        <p key={detail} className="mt-1 break-words text-[10px] text-foreground/55">
                          {detail}
                        </p>
                      ))}
                    </div>
                  </div>
                )
              })}
            {changedItems.length === 0 && (
              <p className="p-4 text-sm text-foreground/50">
                No catalog item changes were submitted. Review the transport and additional-service
                details above.
              </p>
            )}
          </div>

          {clientNoteChanged && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border p-3" style={{ borderColor: goldColors.border }}>
                <p className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Previous note
                </p>
                <p className="mt-2 whitespace-pre-wrap text-xs text-foreground/65">
                  {revisionComparison.beforeClientNote || 'No note'}
                </p>
              </div>
              <div className="rounded-lg border p-3" style={{ borderColor: goldColors.border }}>
                <p className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Client&apos;s new note
                </p>
                <p className="mt-2 whitespace-pre-wrap text-xs text-foreground/65">
                  {revisionComparison.afterClientNote || 'No note'}
                </p>
              </div>
            </div>
          )}
        </section>
      )}
      <div className="grid min-w-0 gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section
          className="min-w-0 rounded-xl border p-4 sm:p-5"
          style={{ borderColor: goldColors.border }}
        >
          <section
            className="mb-5 rounded-lg border p-3 sm:p-4"
            style={{ borderColor: goldColors.border }}
          >
            <div className="mb-3">
              <h2 className="text-sm font-medium text-foreground">Client contact</h2>
              <p className="mt-1 text-xs text-foreground/40">
                Saving an email links this quote to the matching client profile. It does not send
                the proposal or opt the client into marketing.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="min-w-0 flex-1 text-xs text-foreground/50">
                Client email (optional)
                <input
                  type="email"
                  autoComplete="email"
                  value={customerEmail}
                  onChange={(event) => setCustomerEmail(event.target.value)}
                  placeholder="client@example.com"
                  className="mt-1 min-h-11 w-full min-w-0 border-b border-foreground/20 bg-transparent py-2 text-base text-foreground outline-none sm:text-sm"
                />
              </label>
              <button
                type="button"
                disabled={!customerEmailChanged || saving || sending}
                onClick={() => void saveClientEmail()}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border px-4 py-2 text-[10px] uppercase tracking-wider text-foreground disabled:opacity-50"
                style={{ borderColor: goldColors.border }}
              >
                {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                Save email
              </button>
            </div>
          </section>
          <section
            className="mb-5 rounded-lg border p-3 sm:p-4"
            style={{ borderColor: goldColors.border }}
          >
            <div className="mb-3">
              <h2 className="text-sm font-medium text-foreground">Transport</h2>
              <p className="mt-1 text-xs text-foreground/40">
                The amount is included in the total only when transport is quoted or included.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-foreground/50">
                Transport status
                <select
                  value={transportStatus}
                  onChange={(event) => setTransportStatus(event.target.value as TransportStatus)}
                  className="mt-1 min-h-11 w-full border-b border-foreground/20 bg-background py-2 text-base text-foreground outline-none sm:text-sm"
                >
                  <option value="not_included">Not included</option>
                  <option value="pending">Pending venue confirmation</option>
                  <option value="quoted">Quoted separately</option>
                  <option value="included">Included in total</option>
                </select>
              </label>
              <label className="text-xs text-foreground/50">
                Transport amount (KES)
                <input
                  type="number"
                  min="0"
                  max="100000000"
                  step="100"
                  value={transportAmount}
                  onChange={(event) => {
                    const value = Number(event.target.value)
                    setTransportAmount(
                      Number.isFinite(value) ? Math.min(100000000, Math.max(0, value)) : 0
                    )
                  }}
                  className="mt-1 min-h-11 w-full border-b border-foreground/20 bg-transparent py-2 text-base text-foreground outline-none sm:text-sm"
                />
              </label>
            </div>
            <label className="mt-3 block text-xs text-foreground/50">
              Transport note for the client
              <textarea
                value={transportNote}
                onChange={(event) => setTransportNote(event.target.value)}
                maxLength={500}
                rows={2}
                className="mt-1 w-full rounded-lg border border-foreground/20 bg-transparent p-3 text-base text-foreground outline-none sm:text-sm"
              />
            </label>
          </section>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-foreground/50">
              Guests
              <input
                type="number"
                min="1"
                max={MAX_ADMIN_QUOTE_GUEST_COUNT}
                value={guestCount}
                onChange={(event) => setGuestCount(event.target.value)}
                className="mt-1 min-h-11 w-full min-w-0 border-b border-foreground/20 bg-transparent py-2 text-base text-foreground outline-none sm:text-sm"
              />
            </label>
            <label className="text-xs text-foreground/50">
              Event date
              <input
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
                className="mt-1 min-h-11 w-full min-w-0 border-b border-foreground/20 bg-transparent py-2 text-base text-foreground outline-none sm:text-sm"
              />
            </label>
          </div>
          <label className="mb-5 block text-xs text-foreground/50">
            Client-facing note
            <textarea
              value={clientNote}
              onChange={(event) => setClientNote(event.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-foreground/20 bg-transparent p-3 text-base text-foreground outline-none sm:text-sm"
            />
          </label>
          <section
            className="mb-5 rounded-lg border p-3 sm:p-4"
            style={{ borderColor: goldColors.border }}
          >
            <h2 className="text-sm font-medium text-foreground">Floor plan (optional)</h2>
            <p className="mb-4 mt-1 text-xs leading-5 text-foreground/45">
              Upload a 16:9 landscape image. It will be optimized to fit within 1920 × 1080 pixels
              without cropping. Changes appear on the client quote after approval.
            </p>
            <ImageUpload
              key={floorPlanUrl || 'no-floor-plan'}
              folder="floor-plans"
              preset="floor-plan"
              existingImage={floorPlanUrl}
              disabled={saving || sending || floorPlanUploading}
              onImageUploaded={setFloorPlanUrl}
              onUploadingChange={setFloorPlanUploading}
            />
          </section>
          <section
            className="mb-5 rounded-lg border p-3 sm:p-4"
            style={{ borderColor: goldColors.border }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium text-foreground">Extra services</h2>
                <p className="mt-1 text-xs text-foreground/40">
                  Setup, set down, accommodation, or other additional charges.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExtraServices((previous) => [...previous, emptyExtraService()])}
                className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full border px-3 py-2 text-[10px] uppercase tracking-wider text-foreground/70 hover:bg-foreground/5"
                style={{ borderColor: goldColors.border }}
              >
                <Plus size={12} /> Add service
              </button>
            </div>
            {extraServices.map((service, index) => (
              <div
                key={index}
                className="mt-3 grid grid-cols-2 gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_80px_120px_auto] sm:items-end"
                style={{ borderColor: goldColors.border }}
              >
                <label className="col-span-2 min-w-0 text-xs text-foreground/50 sm:col-span-1">
                  Service name
                  <input
                    value={service.name}
                    onChange={(event) => updateExtraService(index, 'name', event.target.value)}
                    placeholder="Worker accommodation"
                    className="mt-1 min-h-11 w-full min-w-0 border-b border-foreground/20 bg-transparent py-2 text-base text-foreground outline-none sm:text-sm"
                  />
                </label>
                <label className="text-xs text-foreground/50">
                  Quantity
                  <input
                    type="number"
                    min="1"
                    max={MAX_ADMIN_QUOTE_ITEM_QUANTITY}
                    value={service.quantity}
                    onChange={(event) => updateExtraService(index, 'quantity', event.target.value)}
                    className="mt-1 min-h-11 w-full min-w-0 border-b border-foreground/20 bg-transparent py-2 text-base text-foreground outline-none sm:text-sm"
                  />
                </label>
                <label className="text-xs text-foreground/50">
                  Unit price
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={service.unitPrice}
                    onChange={(event) => updateExtraService(index, 'unitPrice', event.target.value)}
                    className="mt-1 min-h-11 w-full min-w-0 border-b border-foreground/20 bg-transparent py-2 text-base text-foreground outline-none sm:text-sm"
                  />
                </label>
                <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:block sm:text-right">
                  <span className="text-xs text-foreground/50">
                    {formatCurrency(service.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setExtraServices((previous) =>
                        previous.filter((_, serviceIndex) => serviceIndex !== index)
                      )
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-full text-foreground/40 hover:bg-foreground/5 hover:text-foreground"
                    title="Remove extra service"
                    aria-label="Remove extra service"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </section>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-medium text-foreground">Quote items</h2>
              <p className="mt-1 text-[10px] text-foreground/45">
                Drag items into the order the client should see. Use the arrows for precise
                keyboard-accessible moves.
              </p>
            </div>
            {hasChangedSystemPrices && (
              <button
                type="button"
                onClick={resetAllPricesToCurrent}
                className="inline-flex items-center gap-1 self-start text-[9px] uppercase tracking-wider text-foreground/60 hover:text-foreground sm:self-auto"
              >
                <RotateCcw size={12} /> Reset all to current system prices
              </button>
            )}
          </div>
          <div className="space-y-3">
            {items.map((item, index) => (
              <div
                key={item.itemId}
                data-quote-item-id={item.itemId}
                className={`flex min-w-0 flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center ${
                  draggingItemId === item.itemId ? 'opacity-60' : ''
                }`}
                style={{ borderColor: goldColors.border }}
              >
                <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                  <button
                    type="button"
                    aria-label={`Drag to move ${item.name}`}
                    title="Hold and drag to reorder"
                    onPointerDown={(event) => startItemDrag(event, item.itemId)}
                    onPointerMove={(event) => moveDraggedItem(event, item.itemId)}
                    onPointerUp={finishItemDrag}
                    onPointerCancel={finishItemDrag}
                    onLostPointerCapture={finishItemDrag}
                    className="flex h-10 w-10 touch-none items-center justify-center rounded-full text-foreground/45 hover:bg-foreground/5 hover:text-foreground"
                  >
                    <GripVertical size={17} />
                  </button>
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={index === 0}
                      aria-label={`Move ${item.name} up`}
                      onClick={() => reorderItem(item.itemId, items[index - 1].itemId, false)}
                      className="flex h-6 w-8 items-center justify-center rounded text-foreground/45 hover:bg-foreground/5 hover:text-foreground disabled:opacity-25"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1}
                      aria-label={`Move ${item.name} down`}
                      onClick={() => reorderItem(item.itemId, items[index + 1].itemId, true)}
                      className="flex h-6 w-8 items-center justify-center rounded text-foreground/45 hover:bg-foreground/5 hover:text-foreground disabled:opacity-25"
                    >
                      <ChevronDown size={14} />
                    </button>
                  </div>
                </div>
                <div className="flex min-w-0 items-center gap-3 sm:flex-1">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-foreground/5"
                    style={{ borderColor: goldColors.border }}
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="text-[9px] uppercase tracking-[0.2em] text-foreground/30">
                        {item.categoryName?.slice(0, 2) || 'IT'}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] uppercase tracking-[0.15em] text-foreground/45 sm:text-[10px] sm:tracking-[0.2em]">
                      {quote.service_id === null && item.serviceName
                        ? `${item.serviceName} · `
                        : ''}
                      {item.categoryName || 'Uncategorised'} · {item.sourceTier || 'standalone'}
                    </p>
                    <p title={item.name} className="mt-1 break-words text-sm text-foreground">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-foreground/50">
                      Base {formatCurrency(item.basePrice ?? item.originalUnitPrice)} · Effective{' '}
                      {formatCurrency(item.unitPrice)}
                      {item.catalogAvailable ? '' : ' · no longer active'}
                    </p>
                    {item.catalogAvailable &&
                      item.originalBasePrice !== item.currentCatalogPrice && (
                        <p className="mt-1 text-[10px] leading-4 text-amber-500">
                          System price changed: {formatCurrency(item.originalBasePrice)} →{' '}
                          {formatCurrency(item.currentCatalogPrice)}
                        </p>
                      )}
                    {item.description && (
                      <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-foreground/45">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.itemId)}
                    className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/45 hover:bg-foreground/5 hover:text-danger sm:hidden"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="grid grid-cols-2 items-end gap-x-4 gap-y-3 sm:contents">
                  <label className="min-w-0 text-[9px] uppercase tracking-[0.15em] text-foreground/50 sm:w-20 sm:shrink-0 sm:tracking-[0.2em]">
                    Quantity
                    <input
                      aria-label={`Quantity for ${item.name}`}
                      type="number"
                      min="1"
                      max={MAX_ADMIN_QUOTE_ITEM_QUANTITY}
                      value={item.quantity}
                      onChange={(event) => updateQuantity(item.itemId, event.target.value)}
                      className="mt-1 min-h-11 w-full min-w-0 border-b border-foreground/20 bg-transparent py-2 text-base text-foreground outline-none sm:text-sm"
                    />
                  </label>
                  <label className="flex min-w-0 flex-col text-[9px] uppercase tracking-[0.15em] text-foreground/50 sm:w-24 sm:shrink-0 sm:tracking-[0.2em]">
                    Client price
                    <input
                      aria-label={`Client price for ${item.name}`}
                      type="number"
                      min="0"
                      value={priceDrafts[item.itemId] ?? String(item.unitPrice)}
                      onFocus={(event) => {
                        const currentPrice = event.currentTarget.value
                        event.currentTarget.select()
                        setPriceDrafts((previous) => ({
                          ...previous,
                          [item.itemId]: currentPrice,
                        }))
                      }}
                      onChange={(event) => updateNegotiatedPrice(item.itemId, event.target.value)}
                      onBlur={() => commitNegotiatedPrice(item.itemId)}
                      className="mt-1 min-h-11 w-full min-w-0 border-b border-foreground/20 bg-transparent py-2 text-right text-base text-foreground outline-none sm:text-sm"
                    />
                    {item.catalogAvailable && item.unitPrice !== item.currentCatalogPrice && (
                      <button
                        type="button"
                        onClick={() => resetItemPriceToCurrent(item.itemId)}
                        className="mt-1 inline-flex min-h-8 items-center gap-1 text-[9px] text-foreground/50 hover:text-foreground"
                        aria-label={`Reset ${item.name} to current system price`}
                      >
                        <RotateCcw size={11} /> Reset
                      </button>
                    )}
                  </label>
                  <div className="col-span-2 flex items-center justify-between border-t border-foreground/10 pt-2 sm:col-span-1 sm:w-28 sm:shrink-0 sm:justify-end sm:border-0 sm:pt-0">
                    <span className="text-[9px] uppercase tracking-wider text-foreground/45 sm:hidden">
                      Line total
                    </span>
                    <span className="text-sm font-medium" style={{ color: goldColors.light }}>
                      {formatCurrency(item.total)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.itemId)}
                  className="hidden text-foreground/40 hover:text-danger sm:block"
                  aria-label={`Remove ${item.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </section>
        <aside className="space-y-4">
          <section
            className="min-w-0 rounded-xl border p-4 sm:p-5"
            style={{ borderColor: goldColors.border }}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-foreground">Add current catalog items</h2>
              <button
                type="button"
                disabled={!canCreateCatalogItem || saving || sending}
                onClick={openQuickAddItem}
                className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full border px-3 py-2 text-[9px] uppercase tracking-wider text-foreground/70 transition-colors hover:bg-foreground/5 disabled:opacity-40"
                style={{ borderColor: goldColors.border }}
              >
                <Plus size={12} /> Create item
              </button>
            </div>
            <label className="relative mb-3 block">
              <Search
                size={14}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-foreground/30"
              />
              <input
                type="search"
                aria-label="Search catalog items"
                value={catalogSearch}
                onChange={(event) => setCatalogSearch(event.target.value)}
                placeholder="Search items, categories, or services"
                className="min-h-11 w-full border-b border-foreground/20 bg-transparent py-2 pl-8 text-base text-foreground outline-none placeholder:text-foreground/35 sm:text-sm"
              />
            </label>
            <div className="max-h-[min(60vh,28rem)] space-y-2 overflow-y-auto overscroll-contain pr-1 sm:max-h-72">
              {filteredAvailableToAdd.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => void addCatalogItem(item)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border p-2 text-left transition-colors hover:bg-foreground/5"
                  style={{ borderColor: goldColors.border }}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-foreground/5"
                      style={{ borderColor: goldColors.border }}
                    >
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[9px] uppercase tracking-[0.2em] text-foreground/30">
                          {item.category_name?.slice(0, 2) || 'IT'}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        title={item.name}
                        className="block min-w-0 max-w-[11rem] truncate text-sm text-foreground"
                      >
                        {item.name}
                      </span>
                      <span className="block text-[10px] text-foreground/40">
                        {quote.service_id === null ? `${item.service_name || 'Service'} · ` : ''}
                        {item.category_name || 'Uncategorised'} · {item.source_tier}
                      </span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-foreground/70">
                    {formatCurrency(item.base_price)}
                    <Plus size={13} style={{ color: goldColors.light }} />
                  </span>
                </button>
              ))}
              {filteredAvailableToAdd.length === 0 && (
                <p className="py-3 text-xs text-foreground/45">
                  {availableToAdd.length === 0
                    ? 'All active catalog items are already in this revision.'
                    : 'No catalog items match your search. Create an item to add it to this revision.'}
                </p>
              )}
            </div>
          </section>
          <section
            className="rounded-xl border p-4 sm:p-5"
            style={{ borderColor: goldColors.border }}
          >
            <p className="text-[10px] uppercase tracking-widest text-foreground/40">
              Revision total
            </p>
            <p
              className="mt-2 break-words text-2xl font-light sm:text-3xl"
              style={{ color: goldColors.light }}
            >
              {formatCurrency(total)}
            </p>
            {effectiveTransportAmount > 0 && (
              <p className="mt-1 text-xs text-foreground/50">
                Includes transport: {formatCurrency(effectiveTransportAmount)}
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-foreground/50">
              The client sees this only after approval. Approval updates the private token page;
              sending is a separate one-time email action.
            </p>
            <div className="mt-5 space-y-2">
              <button
                type="button"
                disabled={saving || sending || floorPlanUploading}
                onClick={() => void saveRevision('draft')}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border px-3 py-3 text-center text-[9px] uppercase tracking-[0.12em] text-foreground disabled:opacity-50 sm:text-[10px] sm:tracking-widest"
                style={{ borderColor: goldColors.border }}
              >
                <Save size={13} /> Save draft revision
              </button>
              <button
                type="button"
                disabled={saving || sending || floorPlanUploading}
                onClick={() => void saveRevision('approved')}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-3 py-3 text-center text-[9px] font-bold uppercase tracking-[0.12em] text-black disabled:opacity-50 sm:text-[10px] sm:tracking-widest"
                style={{ background: gold.metallic }}
              >
                <Check size={13} />{' '}
                {quote.customer_email ? 'Approve revision' : 'Approve and update proposal link'}
              </button>
              {quote.customer_email ? (
                <button
                  type="button"
                  disabled={saving || sending}
                  onClick={() => void sendUpdatedQuote()}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border px-3 py-3 text-center text-[9px] uppercase tracking-[0.12em] text-foreground disabled:opacity-50 sm:text-[10px] sm:tracking-widest"
                  style={{ borderColor: goldColors.border }}
                >
                  <Mail size={13} /> Send updated quote
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void copyProposalLink()}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border px-3 py-3 text-center text-[9px] uppercase tracking-[0.12em] text-foreground sm:text-[10px] sm:tracking-widest"
                  style={{ borderColor: goldColors.border }}
                >
                  <Copy size={13} /> Copy proposal link
                </button>
              )}
            </div>
          </section>
        </aside>
      </div>
      <ItemFormModal
        open={quickAddOpen}
        editingItem={null}
        formData={quickItem}
        setFormData={updateQuickItemFormData}
        services={quickAddServices}
        categories={quickAddCategories}
        packageImpacts={[]}
        onSubmit={createCatalogItem}
        onClose={() => {
          if (!quickAddSaving) setQuickAddOpen(false)
        }}
      />
    </div>
  )
}
