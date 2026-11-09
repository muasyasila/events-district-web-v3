'use client'

import { useEffect, useState } from 'react'
import {
  Calendar,
  Check,
  Clock3,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  PackageOpen,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useRouter, useSearchParams } from 'next/navigation'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { AdminDocumentExports } from '@/components/admin/AdminDocumentExports'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { calculateExtraServiceTotal, calculateItemQuantity } from '@/lib/quoteCalculations'
import {
  clampAdminQuoteItemQuantity,
  isValidAdminQuoteGuestCount,
  MAX_ADMIN_QUOTE_GUEST_COUNT,
  MAX_ADMIN_QUOTE_ITEM_QUANTITY,
} from '@/lib/quoteLimits'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import {
  getItemPricingDescription,
  quantityRules,
  sourceTiers,
  unitTypes,
} from '@/app/admin/items/_components/types'
import type { CartItem, ExtraService } from '@/types/quote'

interface Service {
  id: number
  name: string
}

interface Category {
  id: number
  name: string
  service_id: number
}

interface CatalogItem {
  id: number
  service_id: number
  name: string
  category_id: number | null
  base_price: number
  unit_type: string
  source_tier: string
  quantity_rule: string
  max_capacity: number
  default_auto_calculate: boolean
  description: string | null
  image_url: string | null
}

interface BuilderItem extends CatalogItem {
  categoryName: string
  serviceName: string
}

interface DraftCartItem extends CartItem {
  catalogItemId: number
  categoryName: string
  quantityRule: string
  maxCapacity: number
  defaultAutoCalculate: boolean
  sourceSystemPrice?: number
}

interface ClientRow {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  marketing_consent: boolean
  marketing_consent_at?: string | null
}

interface AssistedRequest {
  id: number
  service_id: number | null
  customer_name: string
  customer_email: string
  customer_phone: string
  event_type: string | null
  event_date: string | null
  guest_count: number | null
  budget_range: string | null
  message: string | null
  requested_items_snapshot: CartItem[]
}

interface PriorQuote {
  id: number
  service_id: number | null
  event_type: string | null
  setup_type: string | null
  customer_name: string | null
  guest_count: number
  total_price: number
  created_at: string
  items_snapshot: CartItem[]
  extra_services: ExtraService[]
  transport_status: 'not_included' | 'pending' | 'quoted' | 'included'
  transport_amount: number
  transport_note: string | null
}

interface PackageSelection {
  item_id: number
  quantity_included: number | null
  setup_type: string
  is_manual_override: boolean | null
  manual_quantity: number | null
  items:
    | { id: number; name: string; is_active: boolean }[]
    | { id: number; name: string; is_active: boolean }
    | null
}

interface PackageTemplate {
  id: number
  name: string
  service_id: number
  package_items: PackageSelection[]
}

interface DraftQuote extends PriorQuote {
  token: string
  client_id: string | null
  customer_email: string | null
  customer_phone: string | null
  floor_plan_url: string | null
  event_date: string | null
  client_note: string | null
  prepared_by_name: string | null
  automation_profile: AutomationProfile
  updated_at: string
}

interface LinkOnlyQuote {
  id: number
  token: string
  customer_name: string | null
  service_id: number | null
  event_type: string | null
  total_price: number
  created_at: string
  expires_at: string | null
}

interface QuickItemForm {
  service_id: string
  category_id: string
  name: string
  description: string
  image_url: string
  base_price: string
  unit_type: 'each' | 'per_guest' | 'set'
  source_tier: 'essential' | 'signature' | 'luxury' | 'standalone'
  quantity_rule: 'fixed' | 'per_guest' | 'per_table' | 'per_capacity'
  max_capacity: string
  default_auto_calculate: boolean
  popular: boolean
}

const AUTOMATION_OPTIONS = [
  {
    value: 'assisted',
    label: 'Assisted follow-up',
    description: 'Proposal plus day 3, 7, and 14 reminders',
  },
  {
    value: 'one_time',
    label: 'One-time delivery',
    description: 'Send the proposal once; follow up manually',
  },
  {
    value: 'full_nurture',
    label: 'Full nurture',
    description: 'Use the full 15-day quote sequence',
  },
] as const

type AutomationProfile = (typeof AUTOMATION_OPTIONS)[number]['value']

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
  glow: 'var(--gold-glow)',
}

function formatCurrency(value: number) {
  return `KES ${value.toLocaleString('en-KE')}`
}

function getQuoteEventName(
  eventType: string | null,
  serviceId: number | null,
  services: Service[]
) {
  return (
    eventType?.trim() || services.find((service) => service.id === serviceId)?.name || 'Event quote'
  )
}

function emptyExtraService(): ExtraService {
  return { name: '', quantity: 1, unitPrice: 0, total: 0 }
}

function getQuoteSaveErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error !== 'object' || error === null) return 'Failed to save quote'

  const code = 'code' in error && typeof error.code === 'string' ? error.code : null
  const message = 'message' in error && typeof error.message === 'string' ? error.message : null

  if (code === '23502' && message?.includes('column "email" of relation "clients"')) {
    return 'The database still requires an email for client profiles. Apply the pending admin client-profile migration before saving a name-only quote.'
  }
  if (code === 'PGRST116') {
    return 'This draft could not be updated because it is no longer available as a draft. Reload the saved drafts and resume it again.'
  }

  return message ? `Failed to save quote: ${message}` : 'Failed to save quote'
}

function toSnapshotItem(item: DraftCartItem): CartItem {
  const basePrice = typeof item.basePrice === 'number' ? item.basePrice : item.unitPrice
  const negotiatedPrice =
    typeof item.negotiatedPrice === 'number' && Number.isFinite(item.negotiatedPrice)
      ? item.negotiatedPrice
      : undefined
  const effectivePrice = negotiatedPrice ?? item.unitPrice ?? basePrice
  return {
    itemId: item.itemId,
    name: item.name,
    quantity: item.quantity,
    manualQuantity: item.manualQuantity,
    isManual: item.isManual,
    unitPrice: effectivePrice,
    total: effectivePrice * item.quantity,
    sourceTier: item.sourceTier,
    unitType: item.unitType,
    serviceName: item.serviceName,
    basePrice,
    negotiatedPrice,
    discountAmount: negotiatedPrice ? Math.max(0, basePrice - negotiatedPrice) : 0,
    discountReason: item.discountReason || '',
    imageUrl: item.imageUrl || null,
  }
}

export default function AdminQuotesPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const requestId = searchParams.get('requestId')
  const requestedDraftId = Number(searchParams.get('draftId'))
  const [services, setServices] = useState<Service[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<BuilderItem[]>([])
  const [catalogServiceId, setCatalogServiceId] = useState<number | 'all' | null>(null)
  const [cart, setCart] = useState<DraftCartItem[]>([])
  const [drafts, setDrafts] = useState<DraftQuote[]>([])
  const [draftsLoading, setDraftsLoading] = useState(true)
  const [draftsLoadError, setDraftsLoadError] = useState(false)
  const [linkOnlyQuotes, setLinkOnlyQuotes] = useState<LinkOnlyQuote[]>([])
  const [priorQuotes, setPriorQuotes] = useState<PriorQuote[]>([])
  const [selectedPriorQuoteId, setSelectedPriorQuoteId] = useState('')
  const [packageTemplates, setPackageTemplates] = useState<PackageTemplate[]>([])
  const [selectedPackageId, setSelectedPackageId] = useState('')
  const [packageSetupType, setPackageSetupType] = useState('theater')
  const [packagesLoading, setPackagesLoading] = useState(true)
  const [packagesLoadError, setPackagesLoadError] = useState(false)
  const [packageApplying, setPackageApplying] = useState(false)
  const [editingDraftId, setEditingDraftId] = useState<number | null>(null)
  const [editingDraftClientId, setEditingDraftClientId] = useState<string | null>(null)
  const [editingDraftToken, setEditingDraftToken] = useState<string | null>(null)
  const [pendingDraft, setPendingDraft] = useState<DraftQuote | null>(null)
  const [pendingTemplate, setPendingTemplate] = useState<PriorQuote | null>(null)
  const [sourceQuoteId, setSourceQuoteId] = useState<number | null>(null)
  const [sourcePackageId, setSourcePackageId] = useState<number | null>(null)
  const [sourcePricesByItemId, setSourcePricesByItemId] = useState<Record<number, number>>({})
  const [unavailableItemNames, setUnavailableItemNames] = useState<string[]>([])
  const [priceDrafts, setPriceDrafts] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [floorPlanUploading, setFloorPlanUploading] = useState(false)
  const [floorPlanUrl, setFloorPlanUrl] = useState('')
  const [showNoEmailConfirmation, setShowNoEmailConfirmation] = useState(false)
  const [shareableProposal, setShareableProposal] = useState<LinkOnlyQuote | null>(null)
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [quickAddSaving, setQuickAddSaving] = useState(false)
  const [quickAddImageUploading, setQuickAddImageUploading] = useState(false)
  const [quickItem, setQuickItem] = useState<QuickItemForm>({
    service_id: '',
    category_id: '',
    name: '',
    description: '',
    image_url: '',
    base_price: '',
    unit_type: 'each',
    source_tier: 'standalone',
    quantity_rule: 'fixed',
    max_capacity: '',
    default_auto_calculate: true,
    popular: false,
  })
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<'all' | number>('all')
  const [serviceId, setServiceId] = useState<number | null>(null)
  const [eventType, setEventType] = useState('')
  const [sendNow, setSendNow] = useState(true)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [automationProfile, setAutomationProfile] = useState<AutomationProfile>('assisted')
  const [transportStatus, setTransportStatus] = useState<
    'not_included' | 'pending' | 'quoted' | 'included'
  >('not_included')
  const [quoteSetupType, setQuoteSetupType] = useState('theater')
  const [transportAmount, setTransportAmount] = useState(0)
  const [transportNote, setTransportNote] = useState('')
  const [extraServices, setExtraServices] = useState<ExtraService[]>([])
  const [client, setClient] = useState({ name: '', email: '', phone: '' })
  const [quoteDetails, setQuoteDetails] = useState({
    guestCount: '50',
    eventDate: '',
    clientNote: '',
    preparedByName: 'Events District',
  })
  const [assistedRequest, setAssistedRequest] = useState<AssistedRequest | null>(null)
  const [prefilledRequestId, setPrefilledRequestId] = useState<number | null>(null)

  const filteredItems = items.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = categoryId === 'all' || item.category_id === categoryId
    const alreadyAdded = cart.some((cartItem) => cartItem.catalogItemId === item.id)
    return matchesSearch && matchesCategory && !alreadyAdded
  })
  const catalogMatchesSelection = catalogServiceId === (serviceId ?? 'all')
  const availablePackageTemplates = packageTemplates.filter(
    (template) => serviceId === null || template.service_id === serviceId
  )
  const selectedPackage = availablePackageTemplates.find(
    (template) => template.id === Number(selectedPackageId)
  )
  const selectedPackageSetups = selectedPackage
    ? [...new Set(selectedPackage.package_items.map((packageItem) => packageItem.setup_type))]
    : []
  const baseTotal = cart.reduce((sum, item) => sum + item.total, 0)
  const effectiveTransportAmount =
    transportStatus === 'quoted' || transportStatus === 'included' ? transportAmount : 0
  const extraServicesTotal = extraServices.reduce((sum, service) => sum + service.total, 0)
  const total = baseTotal + effectiveTransportAmount + extraServicesTotal
  const hasChangedSystemPrices = cart.some((item) => {
    const currentPrice = items.find(
      (catalogItem) => catalogItem.id === item.catalogItemId
    )?.base_price
    return typeof currentPrice === 'number' && item.unitPrice !== currentPrice
  })

  useEffect(() => {
    async function loadServices() {
      const { data, error } = await supabase
        .from('services')
        .select('id, name')
        .eq('is_active', true)
        .order('display_order')
      if (error || !data?.length) {
        toast.error('Unable to load event services')
        setLoading(false)
        return
      }
      setServices(data as Service[])
      if ((!Number.isInteger(requestedDraftId) || requestedDraftId < 1) && !requestId) {
        setServiceId(data[0].id)
      }
      setLoading(false)
    }

    void loadServices()
  }, [requestId, requestedDraftId])

  useEffect(() => {
    if (services.length === 0) return
    if (catalogMatchesSelection) return
    void loadCatalog(serviceId)
    // The effect's reactive inputs are represented by the selected scope and services.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogMatchesSelection, serviceId, services])

  useEffect(() => {
    void loadDraftsAndPriorQuotes()
  }, [])

  useEffect(() => {
    if (!Number.isInteger(requestedDraftId) || requestedDraftId < 1) return
    async function loadDraft() {
      const { data, error } = await supabase
        .from('quotes')
        .select(
          'id, token, client_id, customer_name, customer_email, customer_phone, service_id, event_type, setup_type, guest_count, total_price, items_snapshot, extra_services, transport_status, transport_amount, transport_note, floor_plan_url, event_date, client_note, prepared_by_name, automation_profile, updated_at, created_at'
        )
        .eq('id', requestedDraftId)
        .eq('status', 'draft')
        .eq('created_by_type', 'admin')
        .maybeSingle()
      if (error || !data) {
        toast.error('This saved draft is no longer available')
        router.replace('/admin/quotes')
        return
      }

      const draft = data as DraftQuote
      const { data: activity, error: activityError } = await supabase
        .from('quote_activity')
        .select('metadata')
        .eq('quote_id', draft.id)
        .eq('activity_type', 'quote_draft_saved')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (activityError) {
        toast.error('Unable to load quote draft history')
        return
      }

      const metadata = activity?.metadata as
        | {
            source_quote_id?: number
            source_package_id?: number
            source_prices_by_item_id?: Record<string, number>
          }
        | undefined
      const sourcePrices = Object.fromEntries(
        Object.entries(metadata?.source_prices_by_item_id || {}).flatMap(([itemId, price]) => {
          const parsedId = Number(itemId)
          return Number.isInteger(parsedId) && Number.isFinite(price) ? [[parsedId, price]] : []
        })
      )
      setEditingDraftId(draft.id)
      setEditingDraftClientId(draft.client_id)
      setEditingDraftToken(draft.token)
      setSourceQuoteId(metadata?.source_quote_id || null)
      setSourcePackageId(metadata?.source_package_id || null)
      setSourcePricesByItemId(sourcePrices)
      setClient({
        name: draft.customer_name || '',
        email: draft.customer_email || '',
        phone: draft.customer_phone || '',
      })
      setQuoteDetails({
        guestCount: String(draft.guest_count || 50),
        eventDate: draft.event_date || '',
        clientNote: draft.client_note || '',
        preparedByName: draft.prepared_by_name || 'Events District',
      })
      setFloorPlanUrl(draft.floor_plan_url || '')
      setTransportStatus(draft.transport_status || 'not_included')
      setQuoteSetupType(draft.setup_type || 'theater')
      setTransportAmount(draft.transport_amount || 0)
      setTransportNote(draft.transport_note || '')
      setExtraServices(draft.extra_services || [])
      setAutomationProfile(draft.automation_profile || 'assisted')
      setSendNow(false)
      setPendingDraft(draft)
      setEventType(draft.event_type || '')
      setServiceId(draft.service_id)
    }
    void loadDraft()
  }, [requestedDraftId, router])

  useEffect(() => {
    if (!pendingDraft || catalogServiceId !== (pendingDraft.service_id ?? 'all')) return
    const catalogById = new Map(items.map((item) => [item.id, item]))
    const missingNames: string[] = []
    const restoredCart = pendingDraft.items_snapshot.flatMap((savedItem) => {
      const catalogItem = catalogById.get(savedItem.itemId)
      if (!catalogItem) {
        missingNames.push(savedItem.name)
        return []
      }
      const quantity = Math.max(1, savedItem.quantity || 1)
      return [
        {
          itemId: catalogItem.id,
          catalogItemId: catalogItem.id,
          name: catalogItem.name,
          quantity,
          manualQuantity: Math.max(1, savedItem.manualQuantity || quantity),
          isManual: savedItem.isManual,
          unitPrice: savedItem.unitPrice,
          total: savedItem.unitPrice * quantity,
          sourceTier: catalogItem.source_tier,
          unitType: catalogItem.unit_type,
          serviceName: catalogItem.serviceName,
          categoryName: catalogItem.categoryName,
          quantityRule: catalogItem.quantity_rule,
          maxCapacity: catalogItem.max_capacity,
          defaultAutoCalculate: catalogItem.default_auto_calculate,
          imageUrl: catalogItem.image_url || null,
          basePrice: catalogItem.base_price,
          negotiatedPrice: savedItem.negotiatedPrice,
          discountAmount: savedItem.discountAmount || 0,
          discountReason: savedItem.discountReason || '',
          sourceSystemPrice: savedItem.basePrice ?? savedItem.unitPrice,
        },
      ]
    })
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the persisted admin draft once its catalog is ready
    setCart(restoredCart)
    setUnavailableItemNames(missingNames)
    toast.success('Draft resumed and ready to continue')
    setPendingDraft(null)
  }, [catalogServiceId, items, pendingDraft])

  useEffect(() => {
    if (!pendingTemplate || catalogServiceId !== (pendingTemplate.service_id ?? 'all')) return
    const catalogById = new Map(items.map((item) => [item.id, item]))
    const sourcePrices: Record<number, number> = {}
    const missingNames: string[] = []
    const templateCart = pendingTemplate.items_snapshot.flatMap((savedItem) => {
      const catalogItem = catalogById.get(savedItem.itemId)
      if (!catalogItem) {
        missingNames.push(savedItem.name)
        return []
      }
      const quantity = Math.max(1, savedItem.quantity || 1)
      sourcePrices[catalogItem.id] = savedItem.unitPrice
      return [
        {
          itemId: catalogItem.id,
          catalogItemId: catalogItem.id,
          name: catalogItem.name,
          quantity,
          manualQuantity: Math.max(1, savedItem.manualQuantity || quantity),
          isManual: savedItem.isManual,
          unitPrice: catalogItem.base_price,
          total: catalogItem.base_price * quantity,
          sourceTier: catalogItem.source_tier,
          unitType: catalogItem.unit_type,
          serviceName: catalogItem.serviceName,
          categoryName: catalogItem.categoryName,
          quantityRule: catalogItem.quantity_rule,
          maxCapacity: catalogItem.max_capacity,
          defaultAutoCalculate: catalogItem.default_auto_calculate,
          imageUrl: catalogItem.image_url || null,
          basePrice: catalogItem.base_price,
          negotiatedPrice: undefined,
          discountAmount: 0,
          discountReason: '',
          sourceSystemPrice: savedItem.basePrice ?? savedItem.unitPrice,
        },
      ]
    })
    // eslint-disable-next-line react-hooks/set-state-in-effect -- apply a selected quote template after its catalog is ready
    setCart(templateCart)
    setSourceQuoteId(pendingTemplate.id)
    setSourcePricesByItemId(sourcePrices)
    setUnavailableItemNames(missingNames)
    setQuoteDetails((previous) => ({
      ...previous,
      guestCount: String(pendingTemplate.guest_count || previous.guestCount),
      eventDate: '',
      clientNote: '',
    }))
    setTransportStatus(pendingTemplate.transport_status || 'not_included')
    setTransportAmount(pendingTemplate.transport_amount || 0)
    setTransportNote(pendingTemplate.transport_note || '')
    setExtraServices(pendingTemplate.extra_services || [])
    setPendingTemplate(null)
  }, [catalogServiceId, items, pendingTemplate])

  useEffect(() => {
    async function loadPackageTemplates() {
      setPackagesLoading(true)
      setPackagesLoadError(false)
      const { data, error } = await supabase
        .from('packages')
        .select(
          'id, name, service_id, package_items(item_id, quantity_included, setup_type, is_manual_override, manual_quantity, items(id, name, is_active))'
        )
        .eq('is_active', true)
        .order('display_order')
      if (error) {
        console.error('[AdminQuotes] Failed to load package templates:', error)
        setPackagesLoadError(true)
        toast.error('Unable to load package selections')
        setPackagesLoading(false)
        return
      }
      setPackageTemplates((data || []) as PackageTemplate[])
      setPackagesLoading(false)
    }

    void loadPackageTemplates()
  }, [])

  useEffect(() => {
    if (!requestId) return
    const id = Number(requestId)
    if (!Number.isInteger(id)) return
    async function loadAssistedRequest() {
      const { data, error } = await supabase
        .from('custom_quote_requests')
        .select(
          'id, service_id, customer_name, customer_email, customer_phone, event_type, event_date, guest_count, budget_range, message, requested_items_snapshot'
        )
        .eq('id', id)
        .single()
      if (error || !data) {
        toast.error('Unable to load the assisted quote request')
        return
      }
      const request = data as AssistedRequest
      setAssistedRequest(request)
      setClient({
        name: request.customer_name || '',
        email: request.customer_email || '',
        phone: request.customer_phone || '',
      })
      setQuoteDetails((previous) => ({
        ...previous,
        guestCount: String(request.guest_count || previous.guestCount),
        eventDate: request.event_date || '',
        clientNote: request.message || '',
      }))
      setSendNow(false)
      setEventType(request.event_type || '')
      setServiceId(request.service_id)
      await supabase
        .from('custom_quote_requests')
        .update({ status: 'building', contacted_at: new Date().toISOString() })
        .eq('id', request.id)
    }
    void loadAssistedRequest()
  }, [requestId])

  useEffect(() => {
    if (
      !assistedRequest ||
      assistedRequest.service_id !== serviceId ||
      prefilledRequestId === assistedRequest.id ||
      items.length === 0 ||
      cart.length > 0
    )
      return
    const requestedItems = assistedRequest.requested_items_snapshot || []
    const catalogById = new Map(items.map((item) => [item.id, item]))
    const prefilledCart = requestedItems.flatMap((savedItem) => {
      const catalogItem = catalogById.get(savedItem.itemId)
      if (!catalogItem) return []
      const quantity = Math.max(1, savedItem.quantity || 1)
      return [
        {
          itemId: catalogItem.id,
          catalogItemId: catalogItem.id,
          name: catalogItem.name,
          quantity,
          manualQuantity: quantity,
          isManual: true,
          unitPrice: catalogItem.base_price,
          total: catalogItem.base_price * quantity,
          sourceTier: catalogItem.source_tier,
          unitType: catalogItem.unit_type,
          serviceName: catalogItem.serviceName,
          categoryName: catalogItem.categoryName,
          quantityRule: catalogItem.quantity_rule,
          maxCapacity: catalogItem.max_capacity,
          defaultAutoCalculate: catalogItem.default_auto_calculate,
          imageUrl: catalogItem.image_url || null,
        },
      ]
    })
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate the builder from an external request record
    if (prefilledCart.length > 0) setCart(prefilledCart)
    setPrefilledRequestId(assistedRequest.id)
  }, [assistedRequest, cart.length, items, prefilledRequestId, serviceId])

  async function loadDraftsAndPriorQuotes() {
    setDraftsLoading(true)
    setDraftsLoadError(false)
    const [draftResult, quoteResult, linkOnlyResult] = await Promise.all([
      supabase
        .from('quotes')
        .select(
          'id, token, client_id, customer_name, customer_email, customer_phone, service_id, event_type, setup_type, guest_count, total_price, items_snapshot, extra_services, transport_status, transport_amount, transport_note, event_date, client_note, prepared_by_name, automation_profile, updated_at, created_at'
        )
        .eq('status', 'draft')
        .eq('created_by_type', 'admin')
        .order('updated_at', { ascending: false }),
      supabase
        .from('quotes')
        .select(
          'id, service_id, event_type, setup_type, customer_name, guest_count, total_price, created_at, items_snapshot, extra_services, transport_status, transport_amount, transport_note'
        )
        .neq('status', 'draft')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('quotes')
        .select(
          'id, token, customer_name, service_id, event_type, total_price, created_at, expires_at'
        )
        .eq('source', 'admin_builder')
        .eq('created_by_type', 'admin')
        .eq('status', 'active')
        .is('customer_email', null)
        .order('created_at', { ascending: false }),
    ])
    if (draftResult.error || quoteResult.error || linkOnlyResult.error) {
      console.error('[AdminQuotes] Failed to load saved quotes:', {
        drafts: draftResult.error,
        priorQuotes: quoteResult.error,
        linkOnlyQuotes: linkOnlyResult.error,
      })
      setDraftsLoadError(true)
      toast.error('Unable to load saved quotes')
      setDraftsLoading(false)
      return
    }
    setDrafts((draftResult.data || []) as DraftQuote[])
    setPriorQuotes((quoteResult.data || []) as PriorQuote[])
    setLinkOnlyQuotes((linkOnlyResult.data || []) as LinkOnlyQuote[])
    setDraftsLoading(false)
  }

  async function copyProposalLink(token: string) {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/quote/build/${encodeURIComponent(token)}`
      )
      toast.success('Proposal link copied')
    } catch (error) {
      console.error('[AdminQuotes] Failed to copy proposal link:', error)
      toast.error('Unable to copy the proposal link. Open it and copy the URL from your browser.')
    }
  }

  async function loadCatalog(selectedServiceId: number | null) {
    const categoryQuery = supabase
      .from('categories')
      .select('id, name, service_id')
      .eq('is_active', true)
    const itemQuery = supabase
      .from('items')
      .select(
        'id, service_id, name, category_id, base_price, unit_type, source_tier, quantity_rule, max_capacity, default_auto_calculate, description, image_url'
      )
      .eq('is_active', true)
    const [categoryResult, itemResult] = await Promise.all([
      (selectedServiceId === null
        ? categoryQuery
        : categoryQuery.eq('service_id', selectedServiceId)
      ).order('display_order'),
      (selectedServiceId === null
        ? itemQuery
        : itemQuery.eq('service_id', selectedServiceId)
      ).order('name'),
    ])
    if (categoryResult.error || itemResult.error) {
      toast.error('Unable to load the quote catalog')
      return
    }
    const categoryRows = (categoryResult.data || []) as Category[]
    const categoryNames = new Map(categoryRows.map((category) => [category.id, category.name]))
    setCategories(categoryRows)
    setItems(
      ((itemResult.data || []) as CatalogItem[]).map((item) => ({
        ...item,
        categoryName: categoryNames.get(item.category_id || 0) || 'Uncategorised',
        serviceName: services.find((service) => service.id === item.service_id)?.name || 'Service',
      }))
    )
    setCatalogServiceId(selectedServiceId ?? 'all')
    setCart([])
    setCategoryId('all')
  }

  function usePriorQuote() {
    const selectedQuote = priorQuotes.find((quote) => quote.id === Number(selectedPriorQuoteId))
    if (!selectedQuote) {
      toast.error('Choose a previous quote first')
      return
    }
    if (cart.length > 0 || editingDraftId !== null || packageApplying) {
      toast.error('Save or clear the current draft before reusing a previous quote')
      return
    }
    setPendingTemplate(selectedQuote)
    setSelectedPackageId('')
    setQuoteSetupType(selectedQuote.setup_type || 'theater')
    setSourcePackageId(null)
    setEventType(selectedQuote.event_type || '')
    if (selectedQuote.service_id !== serviceId) setServiceId(selectedQuote.service_id)
  }

  async function usePackageTemplate() {
    if (packageApplying) return
    const template = availablePackageTemplates.find(
      (packageTemplate) => packageTemplate.id === Number(selectedPackageId)
    )
    if (!template) {
      toast.error('Choose an active package first')
      return
    }
    if (cart.length > 0 || editingDraftId !== null || pendingDraft || pendingTemplate) {
      toast.error('Save or clear the current draft before using a package')
      return
    }
    if (!catalogMatchesSelection) {
      toast.error('Wait for the selected event catalog to finish loading')
      return
    }
    const packageItems = template.package_items.filter(
      (packageItem) => packageItem.setup_type === packageSetupType
    )
    if (packageItems.length === 0) {
      toast.error('Choose a setup that has package selections')
      return
    }

    setPackageApplying(true)
    try {
      const catalogById = new Map(items.map((item) => [item.id, item]))
      const missingNames: string[] = []
      const guestCount = Number(quoteDetails.guestCount)
      const packageCartResults: (DraftCartItem | null)[] = await Promise.all(
        packageItems.map(async (packageItem): Promise<DraftCartItem | null> => {
          const catalogItem = catalogById.get(packageItem.item_id)
          if (!catalogItem) {
            const relatedItem = Array.isArray(packageItem.items)
              ? packageItem.items[0]
              : packageItem.items
            missingNames.push(relatedItem?.name || `Item #${packageItem.item_id}`)
            return null
          }

          const includedQuantity = Math.max(1, packageItem.quantity_included || 1)
          const isManualOverride = packageItem.is_manual_override === true
          const quantity = await calculateItemQuantity({
            guestCount: Number.isInteger(guestCount) && guestCount > 0 ? guestCount : 1,
            tableCount: Math.ceil((guestCount || 1) / 9),
            item: catalogItem,
            fixedQuantity: includedQuantity,
            manualQuantity: packageItem.manual_quantity ?? includedQuantity,
            isManualOverride,
          })
          return {
            itemId: catalogItem.id,
            catalogItemId: catalogItem.id,
            name: catalogItem.name,
            quantity,
            manualQuantity: packageItem.manual_quantity ?? quantity,
            isManual: isManualOverride,
            unitPrice: catalogItem.base_price,
            total: catalogItem.base_price * quantity,
            sourceTier: catalogItem.source_tier,
            unitType: catalogItem.unit_type,
            serviceName: catalogItem.serviceName,
            categoryName: catalogItem.categoryName,
            quantityRule: catalogItem.quantity_rule,
            maxCapacity: catalogItem.max_capacity,
            defaultAutoCalculate: catalogItem.default_auto_calculate,
            imageUrl: catalogItem.image_url || null,
            basePrice: catalogItem.base_price,
            sourceSystemPrice: catalogItem.base_price,
          }
        })
      )
      const packageCart = packageCartResults.filter((item): item is DraftCartItem => item !== null)

      setCart(packageCart)
      setQuoteSetupType(packageSetupType)
      setPendingTemplate(null)
      setSelectedPriorQuoteId('')
      setSourceQuoteId(null)
      setSourcePackageId(template.id)
      setSourcePricesByItemId({})
      setUnavailableItemNames(missingNames)
      if (packageCart.length === 0) {
        toast.error(
          'No active items from this package are available; review the unavailable items below'
        )
      } else {
        toast.success(
          `${packageCart.length} package item${packageCart.length === 1 ? '' : 's'} added at current catalog prices`
        )
      }
    } catch (error) {
      console.error('[AdminQuotes] Failed to apply package selections:', error)
      toast.error('Unable to add these package selections. Try again.')
    } finally {
      setPackageApplying(false)
    }
  }

  async function addItem(item: BuilderItem) {
    if (packageApplying) return
    const guestCount = Number(quoteDetails.guestCount)
    const quantity = await calculateItemQuantity({
      guestCount: Number.isInteger(guestCount) && guestCount > 0 ? guestCount : 1,
      tableCount: Math.ceil((guestCount || 1) / 9),
      item,
    })
    setCart((previous) => [
      ...previous,
      {
        itemId: item.id,
        catalogItemId: item.id,
        name: item.name,
        quantity,
        manualQuantity: quantity,
        isManual: false,
        unitPrice: item.base_price,
        total: item.base_price * quantity,
        sourceTier: item.source_tier,
        unitType: item.unit_type,
        serviceName: item.serviceName,
        categoryName: item.categoryName,
        quantityRule: item.quantity_rule,
        maxCapacity: item.max_capacity,
        defaultAutoCalculate: item.default_auto_calculate,
        basePrice: item.base_price,
        negotiatedPrice: undefined,
        discountAmount: 0,
        discountReason: '',
        imageUrl: item.image_url || null,
        sourceSystemPrice: item.base_price,
      },
    ])
  }

  function openQuickAddItem() {
    const selectedCategory = categories.find((category) => category.id === categoryId)
    setQuickItem({
      service_id: String(selectedCategory?.service_id ?? serviceId ?? ''),
      category_id: selectedCategory ? String(selectedCategory.id) : '',
      name: '',
      description: '',
      image_url: '',
      base_price: '',
      unit_type: 'each',
      source_tier: 'standalone',
      quantity_rule: 'fixed',
      max_capacity: '',
      default_auto_calculate: true,
      popular: false,
    })
    setQuickAddOpen(true)
  }

  async function createCatalogItemForQuote() {
    const name = quickItem.name.trim()
    const description = quickItem.description.trim()
    const basePrice = Number(quickItem.base_price)
    const maxCapacity = Number(quickItem.max_capacity)
    const itemServiceId = Number(quickItem.service_id)
    const categoryIdValue = quickItem.category_id ? Number(quickItem.category_id) : null
    if (!Number.isInteger(itemServiceId) || itemServiceId < 1) {
      toast.error('Choose an existing service for this catalog item')
      return
    }
    if (!catalogMatchesSelection) {
      toast.error('Wait for the selected event catalog to finish loading')
      return
    }
    if (!name || name.length > 120) {
      toast.error('Enter an item name of 1 to 120 characters')
      return
    }
    if (description.length > 1000) {
      toast.error('Keep the item description to 1000 characters or fewer')
      return
    }
    if (!Number.isInteger(basePrice) || basePrice < 0 || basePrice > 100000000) {
      toast.error('Enter a valid whole-number price in KES')
      return
    }
    if (
      categoryIdValue !== null &&
      !categories.some(
        (category) => category.id === categoryIdValue && category.service_id === itemServiceId
      )
    ) {
      toast.error('Choose a category from the selected event type')
      return
    }
    if (
      quickItem.quantity_rule === 'per_capacity' &&
      (!Number.isInteger(maxCapacity) || maxCapacity < 1 || maxCapacity > 10000)
    ) {
      toast.error('Enter the guest capacity for this item')
      return
    }

    setQuickAddSaving(true)
    try {
      const { data, error } = await supabase
        .from('items')
        .insert({
          service_id: itemServiceId,
          category_id: categoryIdValue,
          name,
          description,
          base_price: basePrice,
          unit_type: quickItem.unit_type,
          source_tier: quickItem.source_tier,
          image_url: quickItem.image_url,
          popular: quickItem.popular,
          is_active: true,
          quantity_rule: quickItem.quantity_rule,
          max_capacity: quickItem.quantity_rule === 'per_capacity' ? maxCapacity : 0,
          default_auto_calculate: quickItem.default_auto_calculate,
        })
        .select(
          'id, service_id, name, category_id, base_price, unit_type, source_tier, quantity_rule, max_capacity, default_auto_calculate, description, image_url'
        )
        .single()

      if (error || !data) {
        console.error('[AdminQuotes] Failed to create catalog item:', error)
        toast.error('Could not create the catalog item. Check your access and try again.')
        return
      }

      const categoryName =
        categories.find((category) => category.id === categoryIdValue)?.name || 'Uncategorised'
      const createdItem: BuilderItem = {
        ...(data as CatalogItem),
        categoryName,
        serviceName: services.find((service) => service.id === itemServiceId)?.name || 'Service',
      }
      setItems((previous) => [...previous, createdItem])
      await addItem(createdItem)
      setQuickAddOpen(false)
      setQuickItem({
        service_id: '',
        category_id: '',
        name: '',
        description: '',
        image_url: '',
        base_price: '',
        unit_type: 'each',
        source_tier: 'standalone',
        quantity_rule: 'fixed',
        max_capacity: '',
        default_auto_calculate: true,
        popular: false,
      })
      toast.success('Catalog item created and added to this quote')
    } catch (error) {
      console.error('[AdminQuotes] Failed to add catalog item to quote:', error)
      toast.error('The catalog item was created, but could not be added to this quote')
    } finally {
      setQuickAddSaving(false)
    }
  }

  function updateCartItem(itemId: number, quantity: number) {
    const safeQuantity = clampAdminQuoteItemQuantity(quantity || 1)
    setCart((previous) =>
      previous.map((item) =>
        item.catalogItemId === itemId
          ? {
              ...item,
              quantity: safeQuantity,
              manualQuantity: safeQuantity,
              isManual: true,
              total: item.unitPrice * safeQuantity,
            }
          : item
      )
    )
  }

  function updateNegotiatedPrice(itemId: number, value: string) {
    setPriceDrafts((previous) => ({ ...previous, [itemId]: value }))
    const numericValue = Number(value)
    const safeValue = Number.isFinite(numericValue) ? Math.max(0, numericValue) : 0
    setCart((previous) =>
      previous.map((item) => {
        if (item.catalogItemId !== itemId) return item
        const basePrice = item.basePrice ?? item.unitPrice
        const negotiatedPrice = safeValue > 0 ? safeValue : undefined
        const effectivePrice = negotiatedPrice ?? basePrice
        return {
          ...item,
          negotiatedPrice,
          unitPrice: effectivePrice,
          total: effectivePrice * item.quantity,
          discountAmount: negotiatedPrice ? Math.max(0, basePrice - negotiatedPrice) : 0,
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

  function resetItemPriceToSystem(itemId: number) {
    const currentPrice = items.find((item) => item.id === itemId)?.base_price
    if (typeof currentPrice !== 'number') {
      toast.error('The current catalog price is unavailable')
      return
    }
    setCart((previous) =>
      previous.map((item) =>
        item.catalogItemId === itemId
          ? {
              ...item,
              basePrice: currentPrice,
              unitPrice: currentPrice,
              total: currentPrice * item.quantity,
              negotiatedPrice: undefined,
              discountAmount: 0,
              discountReason: '',
            }
          : item
      )
    )
    setPriceDrafts((previous) => {
      const next = { ...previous }
      delete next[itemId]
      return next
    })
  }

  function resetAllPricesToSystem() {
    const currentPrices = new Map(items.map((item) => [item.id, item.base_price]))
    setCart((previous) =>
      previous.map((item) => {
        const currentPrice = currentPrices.get(item.catalogItemId)
        if (typeof currentPrice !== 'number') return item
        return {
          ...item,
          basePrice: currentPrice,
          unitPrice: currentPrice,
          total: currentPrice * item.quantity,
          negotiatedPrice: undefined,
          discountAmount: 0,
          discountReason: '',
        }
      })
    )
    setPriceDrafts({})
  }

  function removeItem(itemId: number) {
    setCart((previous) => previous.filter((item) => item.catalogItemId !== itemId))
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

  async function findOrCreateClient(formattedEmail: string | null): Promise<ClientRow> {
    const phone = client.phone.trim()
    const clientSelection = 'id, name, email, phone, marketing_consent, marketing_consent_at'
    let existing: ClientRow | null = null
    if (formattedEmail) {
      const { data, error } = await supabase
        .from('clients')
        .select(clientSelection)
        .eq('email', formattedEmail)
        .maybeSingle()
      if (error) throw error
      existing = data as ClientRow | null
    } else if (phone) {
      const { data, error } = await supabase
        .from('clients')
        .select(clientSelection)
        .eq('phone', phone)
        .order('last_activity_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      existing = data as ClientRow | null
    } else if (editingDraftClientId) {
      const { data, error } = await supabase
        .from('clients')
        .select(clientSelection)
        .eq('id', editingDraftClientId)
        .maybeSingle()
      if (error) throw error
      existing = data as ClientRow | null
    }

    const values = {
      name: client.name.trim(),
      phone: phone || null,
      marketing_consent: marketingConsent || Boolean(existing?.marketing_consent),
      marketing_consent_at: marketingConsent
        ? new Date().toISOString()
        : existing?.marketing_consent_at || null,
      last_activity_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    if (existing) {
      const { data, error } = await supabase
        .from('clients')
        .update(values)
        .eq('id', existing.id)
        .select('id, name, email, phone, marketing_consent')
        .single()
      if (error) throw error
      return data as ClientRow
    }

    const { data, error } = await supabase
      .from('clients')
      .insert({
        email: formattedEmail,
        preferred_channel: formattedEmail ? 'email' : phone ? 'phone' : 'email',
        ...values,
      })
      .select('id, name, email, phone, marketing_consent')
      .single()
    if (error) throw error
    return data as ClientRow
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault()
    await saveQuote()
  }

  async function saveQuote(confirmedNoEmail = false, forceDraft = false) {
    if (floorPlanUploading) {
      toast.error('Wait for the floor plan upload to finish before saving')
      return
    }
    if (packageApplying) {
      toast.error('Wait for package selections to finish loading before saving')
      return
    }
    const shouldSend = sendNow && !forceDraft
    const emailInput = client.email.trim()
    const emailValidation = emailInput ? validateAndFormatEmail(emailInput) : null
    const formattedEmail = emailValidation?.formattedEmail
    const guestCount = Number(quoteDetails.guestCount)
    if (!client.name.trim()) {
      toast.error('Enter the client name')
      return
    }
    if (emailInput && (!emailValidation?.valid || !formattedEmail)) {
      toast.error(emailValidation?.error || 'Enter a valid email address')
      return
    }
    if (shouldSend && !formattedEmail && !confirmedNoEmail) {
      setShowNoEmailConfirmation(true)
      return
    }
    if (!isValidAdminQuoteGuestCount(guestCount)) {
      toast.error(
        `Guest count must be between 1 and ${MAX_ADMIN_QUOTE_GUEST_COUNT.toLocaleString()}`
      )
      return
    }
    if (cart.length === 0 || (serviceId === null && !eventType.trim())) {
      toast.error(
        serviceId === null
          ? 'Enter an event name and add at least one item'
          : 'Add at least one item to the quote'
      )
      return
    }
    if (eventType.trim().length > 120) {
      toast.error('Keep the custom event name to 120 characters or fewer')
      return
    }
    const savedExtraServices = extraServices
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

    setSaving(true)
    try {
      const clientRow = await findOrCreateClient(formattedEmail || null)
      const token = editingDraftId ? editingDraftToken : `qt_${crypto.randomUUID()}`
      if (!token) throw new Error('The saved draft token could not be loaded')
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 15)
      const session = await supabase.auth.getSession()
      const quoteValues = {
        token,
        client_id: clientRow.id,
        created_by_type: 'admin',
        created_by_admin_id: session.data.session?.user.id || null,
        source: 'admin_builder',
        customer_name: client.name.trim(),
        customer_email: formattedEmail || null,
        customer_phone: client.phone.trim() || null,
        service_id: serviceId,
        event_type: serviceId === null ? eventType.trim() : null,
        quote_type: 'build_your_own',
        guest_count: guestCount,
        items_snapshot: cart.map(toSnapshotItem),
        total_price: total,
        transport_status: transportStatus,
        transport_amount: transportAmount,
        transport_note: transportNote.trim() || null,
        extra_services: savedExtraServices,
        floor_plan_url: floorPlanUrl.trim() || null,
        setup_type: quoteSetupType,
        event_date: quoteDetails.eventDate || null,
        client_note: quoteDetails.clientNote.trim() || null,
        prepared_by_name: quoteDetails.preparedByName.trim() || 'Events District',
        automation_profile: automationProfile,
        automation_status: 'paused',
        expires_at: shouldSend ? expiresAt.toISOString() : null,
        status: shouldSend && !formattedEmail ? 'active' : 'draft',
        updated_at: new Date().toISOString(),
      }
      const { data: quote, error: quoteError } = editingDraftId
        ? await supabase
            .from('quotes')
            .update(quoteValues)
            .eq('id', editingDraftId)
            .eq('status', 'draft')
            .select('id, token, expires_at')
            .single()
        : await supabase.from('quotes').insert(quoteValues).select('id, token, expires_at').single()
      if (quoteError || !quote) throw quoteError || new Error('Quote could not be saved')

      if (!editingDraftId) {
        const { error: createdActivityError } = await supabase.from('quote_activity').insert({
          quote_id: quote.id,
          client_id: clientRow.id,
          activity_type: 'quote_created',
          metadata: {
            source: 'admin_builder',
            automation_profile: automationProfile,
            source_quote_id: sourceQuoteId,
            source_package_id: sourcePackageId,
          },
        })
        if (createdActivityError) {
          console.error('[AdminQuotes] Failed to record quote creation:', createdActivityError)
        }
      }

      const { error: draftActivityError } = await supabase.from('quote_activity').insert({
        quote_id: quote.id,
        client_id: clientRow.id,
        activity_type: shouldSend && !formattedEmail ? 'quote_link_created' : 'quote_draft_saved',
        metadata: {
          source_quote_id: sourceQuoteId,
          source_package_id: sourcePackageId,
          source_prices_by_item_id: sourcePricesByItemId,
        },
      })
      if (draftActivityError) {
        console.error('[AdminQuotes] Failed to record draft source details:', draftActivityError)
      }

      if (shouldSend && formattedEmail && clientRow) {
        const response = await adminFetch('/api/admin/quotes/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            quoteId: quote.id,
            clientId: clientRow.id,
            customerName: client.name.trim(),
            customerEmail: formattedEmail,
            quoteTotal: total,
            expiresAt: expiresAt.toISOString(),
            eventType: serviceId === null ? eventType.trim() : null,
            eventDate: quoteDetails.eventDate || null,
            clientNote: quoteDetails.clientNote.trim() || null,
            preparedByName: quoteDetails.preparedByName.trim() || 'Events District',
            automationProfile,
            transport: {
              status: transportStatus,
              amount: effectiveTransportAmount,
              note: transportNote.trim(),
            },
            extraServices: savedExtraServices,
          }),
        })
        const deliveryResult = (await response.json()) as { error?: string }
        if (!response.ok) {
          const failureReason = deliveryResult.error || 'Quote saved, but email delivery failed.'
          await supabase.from('email_queue').insert({
            quote_id: quote.id,
            client_id: clientRow.id,
            quote_token: token,
            customer_email: formattedEmail,
            customer_name: client.name.trim(),
            email_type: 'quote_ready',
            scheduled_for: new Date().toISOString(),
            status: 'failed',
            failure_reason: failureReason,
            sequence_key: 'admin_quote',
            sequence_step: 0,
          })
          await supabase.from('quote_activity').insert({
            quote_id: quote.id,
            client_id: clientRow.id,
            activity_type: 'email_failed',
            metadata: { email_type: 'quote_ready', reason: failureReason },
          })
          throw new Error(`${failureReason} The quote was saved and can be retried from Clients.`)
        }
        const sentAt = new Date().toISOString()
        await supabase.from('email_queue').insert({
          quote_id: quote.id,
          client_id: clientRow.id,
          quote_token: token,
          customer_email: formattedEmail,
          customer_name: client.name.trim(),
          email_type: 'quote_ready',
          scheduled_for: sentAt,
          sent_at: sentAt,
          status: 'sent',
          sequence_key: 'admin_quote',
          sequence_step: 0,
        })
        await supabase.from('quote_activity').insert({
          quote_id: quote.id,
          client_id: clientRow.id,
          activity_type: 'email_sent',
          metadata: { email_type: 'quote_ready', automation_profile: automationProfile },
        })
      }

      if (assistedRequest) {
        await supabase
          .from('custom_quote_requests')
          .update({
            linked_quote_id: quote.id,
            status: shouldSend && formattedEmail ? 'sent' : 'quote_ready',
            contacted_at: new Date().toISOString(),
          })
          .eq('id', assistedRequest.id)
      }

      const linkOnlyProposal =
        shouldSend && !formattedEmail
          ? {
              id: quote.id,
              token,
              customer_name: client.name.trim(),
              service_id: serviceId,
              event_type: serviceId === null ? eventType.trim() : null,
              total_price: total,
              created_at: new Date().toISOString(),
              expires_at: expiresAt.toISOString(),
            }
          : null
      setShareableProposal(linkOnlyProposal)
      setShowNoEmailConfirmation(false)
      toast.success(
        linkOnlyProposal
          ? 'Proposal saved. Copy and share its private link.'
          : shouldSend
            ? 'Quote saved and sent to the client'
            : 'Quote saved as a draft'
      )
      setCart([])
      setPriceDrafts({})
      setEditingDraftId(null)
      setEditingDraftClientId(null)
      setEditingDraftToken(null)
      setPendingDraft(null)
      setPendingTemplate(null)
      setSourceQuoteId(null)
      setSourcePackageId(null)
      setSourcePricesByItemId({})
      setUnavailableItemNames([])
      setClient({ name: '', email: '', phone: '' })
      setQuoteDetails({
        guestCount: '50',
        eventDate: '',
        clientNote: '',
        preparedByName: 'Events District',
      })
      setFloorPlanUrl('')
      setEventType('')
      setSearch('')
      setCategoryId('all')
      setMarketingConsent(false)
      setSendNow(true)
      setAutomationProfile('assisted')
      setTransportStatus('not_included')
      setQuoteSetupType('theater')
      setTransportAmount(0)
      setTransportNote('')
      setExtraServices([])
      setAssistedRequest(null)
      setPrefilledRequestId(null)
      setServiceId(services[0]?.id || null)
      setCatalogServiceId(null)
      setSelectedPriorQuoteId('')
      setSelectedPackageId('')
      setPackageSetupType('theater')
      await loadDraftsAndPriorQuotes()
      router.replace('/admin/quotes')
    } catch (error) {
      console.error('[AdminQuotes] Failed to save quote:', error)
      toast.error(getQuoteSaveErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin" style={{ color: gold.light }} />
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: gold.light }}>
            {assistedRequest && (
              <div
                className="flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between"
                style={{ borderColor: gold.border, background: gold.glow }}
              >
                <div>
                  <p
                    className="text-[10px] uppercase tracking-[0.25em]"
                    style={{ color: gold.light }}
                  >
                    Client build attached
                  </p>
                  <p className="mt-1 text-sm text-foreground/70">
                    {assistedRequest.requested_items_snapshot?.length || 0} selected item
                    {(assistedRequest.requested_items_snapshot?.length || 0) === 1
                      ? ''
                      : 's'} from {assistedRequest.customer_name || 'the client'} are loaded below.
                  </p>
                  <p className="mt-1 text-xs text-foreground/45">
                    Continue from these selections, adjust them, or restart with a fresh quote while
                    keeping this request linked.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCart([])
                    setSourceQuoteId(null)
                    setSourcePackageId(null)
                  }}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-[9px] font-bold uppercase tracking-widest text-foreground/65 transition-colors hover:bg-foreground/5"
                  style={{ borderColor: gold.border }}
                >
                  <RotateCcw size={13} /> Start fresh
                </button>
              </div>
            )}
            Assisted sales
          </p>
          <h1 className="mt-1 text-2xl font-light text-foreground">Build a quote for a client</h1>
          <p className="mt-1 text-sm text-foreground/40">
            Create a considered proposal, then share it through a private link.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-foreground/50">
            <FileText size={15} /> 15-day quote validity
          </div>
          <button
            type="button"
            disabled={saving || floorPlanUploading || cart.length === 0}
            onClick={() => void saveQuote(false, true)}
            className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            style={{ borderColor: gold.border }}
            title={cart.length === 0 ? 'Add at least one item before saving progress' : undefined}
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            Save progress
          </button>
        </div>
      </div>

      <section
        id="saved-quote-drafts"
        className="scroll-mt-6 rounded-xl border p-5"
        style={{ borderColor: gold.border }}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock3 size={15} style={{ color: gold.light }} />
            <h2 className="text-sm font-medium text-foreground">Saved quote drafts</h2>
          </div>
          {drafts.length > 0 && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <span className="text-[10px] text-foreground/40">{drafts.length} saved</span>
              <AdminDocumentExports
                data={{
                  title: 'Saved Quote Drafts',
                  subtitle: `${drafts.length} admin draft(s)`,
                  filename: 'eventsdistrict-quote-drafts',
                  columns: [
                    { key: 'id', label: 'Quote ID' },
                    { key: 'client', label: 'Client' },
                    { key: 'event', label: 'Event' },
                    { key: 'guests', label: 'Guests' },
                    { key: 'eventDate', label: 'Event date' },
                    {
                      key: 'total',
                      label: 'Total (KES)',
                      numberFormat: '#,##0.00;[Red]-#,##0.00',
                    },
                    { key: 'updated', label: 'Updated' },
                  ],
                  rows: drafts.map((draft) => ({
                    id: draft.id,
                    client: draft.customer_name || 'Unnamed client',
                    event: getQuoteEventName(draft.event_type, draft.service_id, services),
                    guests: draft.guest_count,
                    eventDate: draft.event_date || '',
                    total: draft.total_price,
                    updated: draft.updated_at,
                  })),
                  summary: [
                    {
                      label: 'Draft total value (KES)',
                      value: {
                        formula: ({ dataStartRow, lastDataRow }) =>
                          `SUM(F${dataStartRow}:F${lastDataRow})`,
                        result: drafts.reduce((sum, draft) => sum + draft.total_price, 0),
                      },
                    },
                  ],
                }}
              />
            </div>
          )}
        </div>
        {draftsLoadError ? (
          <div
            role="alert"
            className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-foreground/70"
          >
            Saved drafts could not be loaded. Check the browser or server error details; if the
            admin quote drafts migration has not been applied, apply it before saving or resuming
            drafts.
          </div>
        ) : draftsLoading ? (
          <div className="flex items-center gap-2 py-2 text-xs text-foreground/45">
            <Loader2 size={13} className="animate-spin" /> Loading saved drafts…
          </div>
        ) : drafts.length === 0 ? (
          <p className="text-xs leading-5 text-foreground/45">
            No saved drafts yet. Add at least one item to a quote, then click{' '}
            <strong className="font-medium text-foreground/65">Save progress</strong> at the top of
            this page. Your draft will appear here so you can resume it later.
          </p>
        ) : (
          <div className="grid gap-2 md:grid-cols-2">
            {drafts.map((draft) => (
              <div
                key={draft.id}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
                style={{ borderColor: gold.border }}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">
                    {draft.customer_name || draft.customer_email || 'Unnamed client'}
                  </p>
                  <p className="mt-1 text-[10px] text-foreground/45">
                    {getQuoteEventName(draft.event_type, draft.service_id, services)} · Updated{' '}
                    {new Intl.DateTimeFormat('en-KE', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(draft.updated_at))}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={editingDraftId === draft.id}
                  onClick={() => router.push(`/admin/quotes?draftId=${draft.id}`)}
                  className="shrink-0 rounded-full border px-3 py-2 text-[9px] font-medium uppercase tracking-wider disabled:cursor-default disabled:opacity-70"
                  style={{ borderColor: gold.border, color: gold.light }}
                >
                  {editingDraftId === draft.id ? 'Resumed' : 'Resume'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {shareableProposal && (
        <section
          className="rounded-xl border p-5"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: gold.light }}>
                Proposal link ready
              </p>
              <h2 className="mt-1 truncate text-sm font-medium text-foreground">
                {shareableProposal.customer_name}
              </h2>
              <p className="mt-1 text-xs text-foreground/50">
                No email was sent. Share this private link before it expires
                {shareableProposal.expires_at
                  ? ` on ${new Date(shareableProposal.expires_at).toLocaleDateString('en-KE')}.`
                  : '.'}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => router.push(`/admin/quotes/${shareableProposal.id}/edit`)}
                className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[9px] font-bold uppercase tracking-widest text-foreground/75"
                style={{ borderColor: gold.border }}
              >
                <Pencil size={13} /> Edit proposal
              </button>
              <a
                href={`/quote/build/${encodeURIComponent(shareableProposal.token)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[9px] font-bold uppercase tracking-widest text-foreground/75"
                style={{ borderColor: gold.border }}
              >
                <ExternalLink size={13} /> View proposal
              </a>
              <button
                type="button"
                onClick={() => void copyProposalLink(shareableProposal.token)}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[9px] font-bold uppercase tracking-widest text-black"
                style={{ background: gold.metallic }}
              >
                <Copy size={13} /> Copy link
              </button>
            </div>
          </div>
        </section>
      )}

      {linkOnlyQuotes.length > 0 && (
        <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Copy size={15} style={{ color: gold.light }} />
              <h2 className="text-sm font-medium text-foreground">Recent link-only proposals</h2>
            </div>
            <AdminDocumentExports
              data={{
                title: 'Link-Only Proposals',
                subtitle: `${linkOnlyQuotes.length} active proposal(s)`,
                filename: 'eventsdistrict-link-only-proposals',
                columns: [
                  { key: 'id', label: 'Quote ID' },
                  { key: 'client', label: 'Client' },
                  { key: 'event', label: 'Event' },
                  {
                    key: 'total',
                    label: 'Total (KES)',
                    numberFormat: '#,##0.00;[Red]-#,##0.00',
                  },
                  { key: 'created', label: 'Created' },
                  { key: 'expires', label: 'Expires' },
                ],
                rows: linkOnlyQuotes.map((quote) => ({
                  id: quote.id,
                  client: quote.customer_name || 'Unnamed client',
                  event: getQuoteEventName(quote.event_type, quote.service_id, services),
                  total: quote.total_price,
                  created: quote.created_at,
                  expires: quote.expires_at || '',
                })),
                summary: [
                  {
                    label: 'Proposal total value (KES)',
                    value: {
                      formula: ({ dataStartRow, lastDataRow }) =>
                        `SUM(D${dataStartRow}:D${lastDataRow})`,
                      result: linkOnlyQuotes.reduce((sum, quote) => sum + quote.total_price, 0),
                    },
                  },
                ],
              }}
            />
          </div>
          <p className="mb-3 text-[10px] text-foreground/45">
            Showing all {linkOnlyQuotes.length} active link-only proposals.
          </p>
          <div className="grid gap-2 md:grid-cols-2">
            {linkOnlyQuotes.map((quote) => (
              <div
                key={quote.id}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
                style={{ borderColor: gold.border }}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">
                    {quote.customer_name || 'Unnamed client'}
                  </p>
                  <p className="mt-1 text-[10px] text-foreground/45">
                    {getQuoteEventName(quote.event_type, quote.service_id, services)} ·{' '}
                    {formatCurrency(quote.total_price)}
                    {quote.expires_at
                      ? ` · Expires ${new Date(quote.expires_at).toLocaleDateString('en-KE')}`
                      : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => router.push(`/admin/quotes/${quote.id}/edit`)}
                    aria-label={`Edit ${quote.customer_name || 'client'} proposal`}
                    className="rounded-full border p-2 text-foreground/60 hover:text-foreground"
                    style={{ borderColor: gold.border }}
                  >
                    <Pencil size={13} />
                  </button>
                  <a
                    href={`/quote/build/${encodeURIComponent(quote.token)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View ${quote.customer_name || 'client'} proposal`}
                    className="rounded-full border p-2 text-foreground/60 hover:text-foreground"
                    style={{ borderColor: gold.border }}
                  >
                    <ExternalLink size={13} />
                  </a>
                  <button
                    type="button"
                    onClick={() => void copyProposalLink(quote.token)}
                    aria-label={`Copy ${quote.customer_name || 'client'} proposal link`}
                    className="rounded-full border p-2 text-foreground/60 hover:text-foreground"
                    style={{ borderColor: gold.border }}
                  >
                    <Copy size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
        <div className="mb-4 flex items-center gap-2">
          <PackageOpen size={15} style={{ color: gold.light }} />
          <h2 className="text-sm font-medium text-foreground">Start from an existing package</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(150px,0.6fr)_auto] sm:items-end">
          <label className="text-xs text-foreground/50">
            Package
            <select
              value={selectedPackageId}
              disabled={packagesLoading || packagesLoadError || packageApplying}
              onChange={(event) => {
                const nextPackageId = event.target.value
                const nextPackage = availablePackageTemplates.find(
                  (template) => template.id === Number(nextPackageId)
                )
                const nextSetups = nextPackage
                  ? [
                      ...new Set(
                        nextPackage.package_items.map((packageItem) => packageItem.setup_type)
                      ),
                    ]
                  : []
                setSelectedPackageId(nextPackageId)
                setPackageSetupType(
                  nextSetups.includes('theater') ? 'theater' : nextSetups[0] || 'theater'
                )
              }}
              className="mt-2 w-full border-b border-foreground/20 bg-background px-1 py-2 text-sm text-foreground outline-none disabled:opacity-50"
            >
              <option value="">
                {packagesLoading ? 'Loading packages…' : 'Choose an existing package'}
              </option>
              {availablePackageTemplates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                  {serviceId === null
                    ? ` · ${services.find((service) => service.id === template.service_id)?.name || 'Service'}`
                    : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-foreground/50">
            Setup
            <select
              value={packageSetupType}
              onChange={(event) => setPackageSetupType(event.target.value)}
              disabled={!selectedPackage || selectedPackageSetups.length < 2 || packageApplying}
              className="mt-2 w-full border-b border-foreground/20 bg-background px-1 py-2 text-sm text-foreground outline-none disabled:opacity-50"
            >
              {selectedPackageSetups.length === 0 ? (
                <option value="theater">Choose a package first</option>
              ) : (
                selectedPackageSetups.map((setup) => (
                  <option key={setup} value={setup}>
                    {setup.charAt(0).toUpperCase() + setup.slice(1)}
                  </option>
                ))
              )}
            </select>
          </label>
          <button
            type="button"
            disabled={
              !selectedPackage ||
              packagesLoading ||
              cart.length > 0 ||
              editingDraftId !== null ||
              pendingDraft !== null ||
              pendingTemplate !== null ||
              packageApplying ||
              !catalogMatchesSelection
            }
            onClick={usePackageTemplate}
            className="inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-[9px] uppercase tracking-wider text-foreground disabled:opacity-40"
            style={{ borderColor: gold.border }}
          >
            <PackageOpen size={13} /> Use package selections
          </button>
        </div>
        {packagesLoadError ? (
          <p role="alert" className="mt-3 text-xs text-foreground/55">
            Active packages could not be loaded. Refresh the page and try again.
          </p>
        ) : !packagesLoading && availablePackageTemplates.length === 0 ? (
          <p className="mt-3 text-xs text-foreground/45">
            No active packages are available for this event type.
          </p>
        ) : (
          <p className="mt-3 text-[10px] leading-5 text-foreground/40">
            The selected setup’s items and included quantities are added at current catalog prices.
            Review and customize the quote items before saving; the package’s flat price is not
            used.
          </p>
        )}
      </section>

      <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <label className="text-xs text-foreground/50">
            Start from a previous quote
            <select
              value={selectedPriorQuoteId}
              onChange={(event) => setSelectedPriorQuoteId(event.target.value)}
              className="mt-2 w-full border-b border-foreground/20 bg-background px-1 py-2 text-sm text-foreground outline-none"
            >
              <option value="">Choose a saved quote</option>
              {priorQuotes.map((quote) => (
                <option key={quote.id} value={quote.id}>
                  {(quote.customer_name || 'Previous client') +
                    ` · ${getQuoteEventName(quote.event_type, quote.service_id, services)} · ${new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(new Date(quote.created_at))} · ${formatCurrency(quote.total_price)}`}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={
              !selectedPriorQuoteId || cart.length > 0 || editingDraftId !== null || packageApplying
            }
            onClick={usePriorQuote}
            className="inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-[9px] uppercase tracking-wider text-foreground disabled:opacity-40"
            style={{ borderColor: gold.border }}
          >
            <Copy size={13} /> Use as starting point
          </button>
        </div>
        <p className="mt-2 text-[10px] leading-5 text-foreground/40">
          Item quantities, setup, transport, and extra services are copied for review. The new
          client’s details, event date, note, consent, and delivery settings are never copied. Items
          use current catalog prices; unavailable items are listed below the quote.
        </p>
      </section>

      {unavailableItemNames.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-foreground/70"
        >
          <p className="font-medium text-amber-500">
            {unavailableItemNames.length} copied item
            {unavailableItemNames.length === 1 ? ' is' : 's are'} no longer available in this
            catalog.
          </p>
          <p className="mt-1">
            {unavailableItemNames.join(', ')}. Add a replacement or remove these from the new quote
            before sending.
          </p>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <h2 className="mb-4 text-sm font-medium text-foreground">Transport</h2>
            <div className="grid gap-3 md:grid-cols-[1fr_170px]">
              <select
                value={transportStatus}
                onChange={(event) =>
                  setTransportStatus(event.target.value as typeof transportStatus)
                }
                className="w-full rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm text-foreground outline-none"
              >
                <option value="not_included">Not included</option>
                <option value="pending">Pending quote</option>
                <option value="quoted">Quoted separately</option>
                <option value="included">Included</option>
              </select>
              <input
                type="number"
                min="0"
                step="100"
                value={transportAmount}
                onChange={(event) =>
                  setTransportAmount(Math.max(0, Number(event.target.value || 0)))
                }
                className="w-full rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm text-foreground outline-none"
              />
            </div>
            <textarea
              value={transportNote}
              onChange={(event) => setTransportNote(event.target.value)}
              placeholder="Venue distance, loading notes, or transport guidance"
              className="mt-3 min-h-20 w-full rounded-lg border border-foreground/15 bg-transparent p-3 text-sm text-foreground outline-none"
            />
          </section>

          <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium text-foreground">Extra services</h2>
                <p className="mt-1 text-xs text-foreground/40">
                  Add setup, set down, accommodation, labour, or any other client-facing charge.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExtraServices((previous) => [...previous, emptyExtraService()])}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-2 text-[10px] uppercase tracking-wider text-foreground/70 hover:bg-foreground/5"
                style={{ borderColor: gold.border }}
              >
                <Plus size={12} /> Add service
              </button>
            </div>
            {extraServices.length > 0 && (
              <div className="mt-4 space-y-3">
                {extraServices.map((service, index) => (
                  <div
                    key={index}
                    className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_90px_130px_auto] sm:items-end"
                    style={{ borderColor: gold.border }}
                  >
                    <label className="text-xs text-foreground/50">
                      Service name
                      <input
                        value={service.name}
                        onChange={(event) => updateExtraService(index, 'name', event.target.value)}
                        placeholder="A-frame tent setup"
                        className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                      />
                    </label>
                    <label className="text-xs text-foreground/50">
                      Quantity
                      <input
                        type="number"
                        min="1"
                        max={MAX_ADMIN_QUOTE_ITEM_QUANTITY}
                        value={service.quantity}
                        onChange={(event) =>
                          updateExtraService(index, 'quantity', event.target.value)
                        }
                        className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                      />
                    </label>
                    <label className="text-xs text-foreground/50">
                      Unit price
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={service.unitPrice}
                        onChange={(event) =>
                          updateExtraService(index, 'unitPrice', event.target.value)
                        }
                        className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                      />
                    </label>
                    <div className="flex items-center justify-between gap-3 sm:block sm:text-right">
                      <span className="text-xs text-foreground/40">
                        {formatCurrency(service.total)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setExtraServices((previous) =>
                            previous.filter((_, serviceIndex) => serviceIndex !== index)
                          )
                        }
                        className="text-foreground/40 hover:text-foreground"
                        title="Remove extra service"
                        aria-label="Remove extra service"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <h2 className="mb-4 text-sm font-medium text-foreground">Client details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-foreground/50">
                Name
                <input
                  required
                  value={client.name}
                  onChange={(event) => setClient({ ...client, name: event.target.value })}
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none focus:border-foreground"
                />
              </label>
              <label className="text-xs text-foreground/50">
                Email
                <input
                  type="email"
                  autoComplete="email"
                  value={client.email}
                  onChange={(event) => {
                    const email = event.target.value
                    setClient({ ...client, email })
                    if (!email.trim()) setMarketingConsent(false)
                  }}
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none focus:border-foreground"
                />
                <span className="mt-1 block text-[10px] text-foreground/40">
                  Optional. If no email or phone is provided, a name-only client profile will be
                  created for this proposal.
                </span>
              </label>
              <label className="text-xs text-foreground/50">
                Phone (optional)
                <input
                  value={client.phone}
                  onChange={(event) => setClient({ ...client, phone: event.target.value })}
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none focus:border-foreground"
                />
              </label>
              {client.email.trim() && (
                <label className="flex items-end gap-2 pb-2 text-xs text-foreground/60">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(event) => setMarketingConsent(event.target.checked)}
                  />{' '}
                  Opt in to newsletter marketing
                </label>
              )}
            </div>
          </section>

          <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <div className="mb-4 grid gap-4 sm:grid-cols-3">
              <label className="text-xs text-foreground/50">
                Event type
                <select
                  value={serviceId ?? 'custom'}
                  disabled={packageApplying}
                  onChange={(event) => {
                    setSelectedPackageId('')
                    setSourcePackageId(null)
                    if (event.target.value === 'custom') {
                      setEventType('')
                      setServiceId(null)
                    } else {
                      setEventType('')
                      setServiceId(Number(event.target.value))
                    }
                    setCategoryId('all')
                  }}
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none"
                >
                  <option value="custom" className="bg-background">
                    Custom event type
                  </option>
                  {services.map((service) => (
                    <option key={service.id} value={service.id} className="bg-background">
                      {service.name}
                    </option>
                  ))}
                </select>
              </label>
              {serviceId === null && (
                <label className="text-xs text-foreground/50">
                  Custom event name
                  <input
                    required
                    maxLength={120}
                    value={eventType}
                    onChange={(event) => setEventType(event.target.value)}
                    placeholder="e.g. Product launch"
                    className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none"
                  />
                </label>
              )}
              <label className="text-xs text-foreground/50">
                Guest count
                <input
                  required
                  type="number"
                  min="1"
                  max={MAX_ADMIN_QUOTE_GUEST_COUNT}
                  value={quoteDetails.guestCount}
                  disabled={packageApplying}
                  onChange={(event) =>
                    setQuoteDetails({ ...quoteDetails, guestCount: event.target.value })
                  }
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none"
                />
              </label>
              <label className="text-xs text-foreground/50">
                Event date
                <input
                  type="date"
                  value={quoteDetails.eventDate}
                  onChange={(event) =>
                    setQuoteDetails({ ...quoteDetails, eventDate: event.target.value })
                  }
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none"
                />
              </label>
            </div>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1">
                <Search
                  size={14}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-foreground/30"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={
                    serviceId === null ? 'Search all service catalogs' : 'Search catalog'
                  }
                  className="w-full border-b border-foreground/20 bg-transparent py-2 pl-8 text-sm text-foreground outline-none"
                />
              </div>
              <select
                value={categoryId}
                onChange={(event) =>
                  setCategoryId(event.target.value === 'all' ? 'all' : Number(event.target.value))
                }
                className="border-b border-foreground/20 bg-transparent px-2 py-2 text-sm text-foreground outline-none"
              >
                <option value="all" className="bg-background">
                  All categories
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id} className="bg-background">
                    {serviceId === null
                      ? `${services.find((service) => service.id === category.service_id)?.name || 'Service'} · ${category.name}`
                      : category.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!catalogMatchesSelection || packageApplying}
                onClick={openQuickAddItem}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-foreground/70 transition-colors hover:bg-foreground/5 disabled:opacity-40"
                style={{ borderColor: gold.border }}
              >
                <Plus size={13} /> Create catalog item
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {filteredItems.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  disabled={packageApplying}
                  onClick={() => void addItem(item)}
                  className="flex items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-foreground/5 disabled:cursor-wait disabled:opacity-50"
                  style={{ borderColor: gold.border }}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-foreground/5"
                      style={{ borderColor: gold.border }}
                    >
                      {item.image_url ? (
                        <img src={item.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <FileText size={16} className="text-foreground/25" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        title={item.name}
                        className="block min-w-0 max-w-[12rem] truncate text-sm text-foreground"
                      >
                        {item.name}
                      </span>
                      <span className="block text-[10px] text-foreground/40">
                        {serviceId === null ? `${item.serviceName} · ` : ''}
                        {item.categoryName} · {item.source_tier}
                      </span>
                    </span>
                  </span>
                  <span
                    className="flex shrink-0 items-center gap-2 text-xs"
                    style={{ color: gold.light }}
                  >
                    {formatCurrency(item.base_price)}
                    <Plus size={14} />
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <h2 className="mb-4 text-sm font-medium text-foreground">Personal touch</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-foreground/50">
                Prepared by
                <input
                  value={quoteDetails.preparedByName}
                  onChange={(event) =>
                    setQuoteDetails({ ...quoteDetails, preparedByName: event.target.value })
                  }
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none"
                />
              </label>
              <label className="text-xs text-foreground/50 sm:col-span-2">
                Client-facing note
                <textarea
                  maxLength={2000}
                  value={quoteDetails.clientNote}
                  onChange={(event) =>
                    setQuoteDetails({ ...quoteDetails, clientNote: event.target.value })
                  }
                  placeholder="A short note that will appear on the email and proposal"
                  className="mt-1 min-h-20 w-full rounded-lg border border-foreground/15 bg-transparent p-3 text-sm text-foreground outline-none focus:border-foreground"
                />
              </label>
            </div>
          </section>

          <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <h2 className="mb-2 text-sm font-medium text-foreground">Floor plan (optional)</h2>
            <p className="mb-4 text-xs leading-5 text-foreground/45">
              Upload a 16:9 landscape image. It will be optimized to fit within 1920 × 1080 pixels
              without cropping.
            </p>
            <ImageUpload
              key={floorPlanUrl || 'no-floor-plan'}
              folder="floor-plans"
              preset="floor-plan"
              existingImage={floorPlanUrl}
              disabled={saving}
              onImageUploaded={setFloorPlanUrl}
              onUploadingChange={setFloorPlanUploading}
            />
          </section>
        </div>

        <aside className="space-y-4">
          <section
            className="rounded-xl border p-5"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-medium text-foreground">Proposal summary</h2>
              <span className="text-lg font-light" style={{ color: gold.light }}>
                {formatCurrency(total)}
              </span>
            </div>
            <div className="space-y-2">
              {hasChangedSystemPrices && (
                <button
                  type="button"
                  onClick={resetAllPricesToSystem}
                  className="mb-2 inline-flex items-center gap-1 text-[9px] uppercase tracking-wider text-foreground/60 hover:text-foreground"
                >
                  <RotateCcw size={12} /> Reset all to current system prices
                </button>
              )}
              {cart.length === 0 ? (
                <p className="py-8 text-center text-sm text-foreground/40">
                  Add catalog items to begin.
                </p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.catalogItemId}
                    className="flex items-start justify-between gap-3 border-b border-foreground/10 pb-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-foreground/5"
                        style={{ borderColor: gold.border }}
                      >
                        {items.find((catalogItem) => catalogItem.id === item.catalogItemId)
                          ?.image_url ? (
                          <img
                            src={
                              items.find((catalogItem) => catalogItem.id === item.catalogItemId)
                                ?.image_url || ''
                            }
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FileText size={14} className="text-foreground/25" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1 overflow-hidden">
                        <p
                          title={item.name}
                          className="min-w-0 max-w-[10rem] truncate text-sm text-foreground"
                        >
                          {item.name}
                        </p>
                        <p className="text-[10px] text-foreground/40">
                          {serviceId === null && item.serviceName ? `${item.serviceName} · ` : ''}
                          {formatCurrency(item.unitPrice)} each
                        </p>
                        {(sourcePricesByItemId[item.catalogItemId] ?? item.sourceSystemPrice) !==
                          undefined &&
                          (sourcePricesByItemId[item.catalogItemId] ?? item.sourceSystemPrice) !==
                            items.find((catalogItem) => catalogItem.id === item.catalogItemId)
                              ?.base_price && (
                            <p className="mt-1 text-[10px] text-amber-500">
                              Previous quote price{' '}
                              {formatCurrency(
                                sourcePricesByItemId[item.catalogItemId] ??
                                  item.sourceSystemPrice ??
                                  0
                              )}{' '}
                              · current{' '}
                              {formatCurrency(
                                items.find((catalogItem) => catalogItem.id === item.catalogItemId)
                                  ?.base_price || 0
                              )}
                            </p>
                          )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          aria-label={`Quantity for ${item.name}`}
                          type="number"
                          min="1"
                          max={MAX_ADMIN_QUOTE_ITEM_QUANTITY}
                          value={item.quantity}
                          onChange={(event) =>
                            updateCartItem(item.catalogItemId, Number(event.target.value))
                          }
                          className="w-14 border-b border-foreground/20 bg-transparent py-1 text-center text-sm text-foreground outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(item.catalogItemId)}
                          title={`Remove ${item.name}`}
                          className="text-foreground/40 hover:text-foreground"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <label className="text-[9px] uppercase tracking-[0.2em] text-foreground/40">
                        Client price
                        <input
                          type="number"
                          min="0"
                          value={priceDrafts[item.catalogItemId] ?? String(item.unitPrice)}
                          onFocus={(event) => {
                            const currentPrice = event.currentTarget.value
                            event.currentTarget.select()
                            setPriceDrafts((previous) => ({
                              ...previous,
                              [item.catalogItemId]: currentPrice,
                            }))
                          }}
                          onChange={(event) =>
                            updateNegotiatedPrice(item.catalogItemId, event.target.value)
                          }
                          onBlur={() => commitNegotiatedPrice(item.catalogItemId)}
                          className="mt-1 w-24 border-b border-foreground/20 bg-transparent py-1 text-right text-[11px] text-foreground outline-none"
                        />
                      </label>
                      {item.unitPrice !==
                        items.find((catalogItem) => catalogItem.id === item.catalogItemId)
                          ?.base_price && (
                        <button
                          type="button"
                          onClick={() => resetItemPriceToSystem(item.catalogItemId)}
                          className="inline-flex items-center gap-1 text-[9px] text-foreground/45 hover:text-foreground"
                          aria-label={`Reset ${item.name} to current system price`}
                        >
                          <RotateCcw size={11} /> Reset
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            {(transportStatus === 'quoted' || transportStatus === 'included') && (
              <div className="mt-3 border-t border-foreground/15 pt-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground/50">Transport</span>
                  <strong style={{ color: gold.light }}>
                    {formatCurrency(effectiveTransportAmount)}
                  </strong>
                </div>
              </div>
            )}
            {extraServices.length > 0 && (
              <div className="mt-3 border-t border-foreground/15 pt-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground/50">Extra services</span>
                  <strong style={{ color: gold.light }}>
                    {formatCurrency(extraServicesTotal)}
                  </strong>
                </div>
              </div>
            )}
            <div className="mt-5 border-t border-foreground/15 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-foreground/50">Total</span>
                <strong style={{ color: gold.light }}>{formatCurrency(total)}</strong>
              </div>
            </div>
          </section>
          {quickAddOpen && (
            <div
              className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
              role="presentation"
              onClick={() => {
                if (!quickAddSaving && !quickAddImageUploading) setQuickAddOpen(false)
              }}
            >
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="quick-add-item-title"
                className="flex h-full w-full flex-col rounded-none border bg-background sm:h-auto sm:max-w-md sm:rounded-2xl"
                style={{ borderColor: gold.border }}
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                  if (
                    event.key === 'Enter' &&
                    (event.target as HTMLElement).tagName !== 'TEXTAREA'
                  ) {
                    event.preventDefault()
                  }
                }}
              >
                <div
                  className="flex shrink-0 items-center justify-between border-b p-4"
                  style={{ borderColor: gold.border }}
                >
                  <div>
                    <h2 id="quick-add-item-title" className="text-lg font-light text-foreground">
                      New Item
                    </h2>
                    <p className="mt-1 text-[10px] text-foreground/40">
                      Saved to{' '}
                      {services.find((service) => service.id === Number(quickItem.service_id))
                        ?.name || 'the selected service'}{' '}
                      catalog and added to this quote.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={quickAddSaving || quickAddImageUploading}
                    onClick={() => setQuickAddOpen(false)}
                    aria-label="Close create catalog item"
                    className="rounded-full p-2 text-foreground/50 hover:bg-foreground/5 disabled:opacity-40"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:max-h-[70vh]">
                  <div>
                    <label className="mb-1 block text-xs text-foreground/50">Service *</label>
                    {serviceId === null ? (
                      <select
                        required
                        value={quickItem.service_id}
                        onChange={(event) =>
                          setQuickItem((previous) => ({
                            ...previous,
                            service_id: event.target.value,
                            category_id: '',
                          }))
                        }
                        className="w-full border-b border-foreground/20 bg-background py-2 text-sm text-foreground outline-none"
                      >
                        <option value="">Choose catalog service</option>
                        {services.map((service) => (
                          <option key={service.id} value={service.id}>
                            {service.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        value={services.find((service) => service.id === serviceId)?.name || ''}
                        readOnly
                        className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground"
                      />
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-foreground/50">Category</label>
                    <select
                      value={quickItem.category_id}
                      onChange={(event) =>
                        setQuickItem((previous) => ({
                          ...previous,
                          category_id: event.target.value,
                        }))
                      }
                      className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none transition-colors focus:border-foreground"
                    >
                      <option value="" className="bg-background">
                        Uncategorised
                      </option>
                      {categories
                        .filter((category) => category.service_id === Number(quickItem.service_id))
                        .map((category) => (
                          <option key={category.id} value={category.id} className="bg-background">
                            {category.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-foreground/50">Item Name *</label>
                    <input
                      autoFocus
                      required
                      maxLength={120}
                      value={quickItem.name}
                      onChange={(event) =>
                        setQuickItem((previous) => ({ ...previous, name: event.target.value }))
                      }
                      className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none transition-colors focus:border-foreground"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-foreground/50">Description</label>
                    <textarea
                      maxLength={1000}
                      rows={2}
                      value={quickItem.description}
                      onChange={(event) =>
                        setQuickItem((previous) => ({
                          ...previous,
                          description: event.target.value,
                        }))
                      }
                      className="w-full resize-none border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none transition-colors focus:border-foreground"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-foreground/50">
                      Base Price (KES) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100000000"
                      step="1"
                      required
                      value={quickItem.base_price}
                      onChange={(event) =>
                        setQuickItem((previous) => ({
                          ...previous,
                          base_price: event.target.value,
                        }))
                      }
                      className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none transition-colors focus:border-foreground"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-foreground/50">Unit Type *</label>
                    <select
                      value={quickItem.unit_type}
                      onChange={(event) =>
                        setQuickItem((previous) => ({
                          ...previous,
                          unit_type: event.target.value as QuickItemForm['unit_type'],
                        }))
                      }
                      className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none transition-colors focus:border-foreground"
                    >
                      {unitTypes.map((unit) => (
                        <option key={unit.value} value={unit.value} className="bg-background">
                          {unit.label}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[10px] text-foreground/40">
                      Price unit: {quickItem.unit_type.replace(/_/g, ' ')}. The quantity rule below
                      decides how many units a quote needs.
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-foreground/50">Source Tier</label>
                    <select
                      value={quickItem.source_tier}
                      onChange={(event) =>
                        setQuickItem((previous) => ({
                          ...previous,
                          source_tier: event.target.value as QuickItemForm['source_tier'],
                        }))
                      }
                      className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none transition-colors focus:border-foreground"
                    >
                      {sourceTiers.map((tier) => (
                        <option key={tier.value} value={tier.value} className="bg-background">
                          {tier.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-foreground/50">Item Image</label>
                    <ImageUpload
                      onImageUploaded={(url) =>
                        setQuickItem((previous) => ({ ...previous, image_url: url }))
                      }
                      onUploadingChange={setQuickAddImageUploading}
                      existingImage={quickItem.image_url}
                      folder="items"
                      preset="card"
                      square
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-foreground/50">Quantity Rule</label>
                    <select
                      value={quickItem.quantity_rule}
                      onChange={(event) =>
                        setQuickItem((previous) => ({
                          ...previous,
                          quantity_rule: event.target.value as QuickItemForm['quantity_rule'],
                        }))
                      }
                      className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none transition-colors focus:border-foreground"
                    >
                      {quantityRules.map((rule) => (
                        <option key={rule.value} value={rule.value} className="bg-background">
                          {rule.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="rounded-lg border p-3" style={{ borderColor: gold.border }}>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40">
                      Pricing rule preview
                    </p>
                    <p className="mt-1 text-sm text-foreground/70">
                      {getItemPricingDescription({
                        base_price: Number(quickItem.base_price) || 0,
                        unit_type: quickItem.unit_type,
                        quantity_rule: quickItem.quantity_rule,
                        max_capacity: Number(quickItem.max_capacity) || 0,
                        default_auto_calculate: quickItem.default_auto_calculate,
                      })}
                    </p>
                  </div>
                  {quickItem.quantity_rule !== 'fixed' && (
                    <label className="flex items-start gap-3 text-xs text-foreground/60">
                      <input
                        type="checkbox"
                        checked={quickItem.default_auto_calculate}
                        onChange={(event) =>
                          setQuickItem((previous) => ({
                            ...previous,
                            default_auto_calculate: event.target.checked,
                          }))
                        }
                        className="mt-0.5 h-4 w-4 accent-amber-500"
                      />
                      <span>
                        Calculate from guest count by default
                        <span className="mt-1 block text-[10px] text-foreground/40">
                          Turn off to use the quantity saved in each package unless that package has
                          an explicit override.
                        </span>
                      </span>
                    </label>
                  )}
                  {quickItem.quantity_rule === 'per_capacity' && (
                    <div>
                      <label className="mb-1 block text-xs text-foreground/50">
                        Max Capacity (guests per item)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="10000"
                        step="1"
                        value={quickItem.max_capacity}
                        onChange={(event) =>
                          setQuickItem((previous) => ({
                            ...previous,
                            max_capacity: event.target.value,
                          }))
                        }
                        placeholder="e.g., 100 for a 100-guest tent"
                        className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none transition-colors focus:border-foreground"
                      />
                      <p className="mt-1 text-[9px] text-foreground/30">
                        Example: 150 guests ÷ 100 capacity = 2 tents needed
                      </p>
                    </div>
                  )}
                  {quickItem.quantity_rule === 'per_table' && (
                    <p className="text-[9px] text-foreground/30">
                      Applies to tables, centerpieces, tablecloths. 9 guests per table.
                    </p>
                  )}
                  {quickItem.quantity_rule === 'per_guest' && (
                    <p className="text-[9px] text-foreground/30">
                      Quantity equals guest count (e.g., 150 guests = 150 chairs).
                    </p>
                  )}
                  {quickItem.quantity_rule === 'fixed' && (
                    <p className="text-[9px] text-foreground/30">
                      Fixed quantity of 1 item (e.g., arch, stage, backdrop).
                    </p>
                  )}
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={quickItem.popular}
                      onChange={(event) =>
                        setQuickItem((previous) => ({
                          ...previous,
                          popular: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-foreground/20 accent-amber-500"
                    />
                    <span className="text-sm text-foreground/60">Mark as Popular</span>
                  </label>
                </div>
                <div
                  className="flex shrink-0 gap-3 border-t p-4"
                  style={{ borderColor: gold.border }}
                >
                  <button
                    type="button"
                    disabled={quickAddSaving || quickAddImageUploading}
                    onClick={() => setQuickAddOpen(false)}
                    className="flex-1 rounded-full border py-2 text-[10px] font-medium uppercase tracking-wider text-foreground/60 disabled:opacity-40"
                    style={{ borderColor: gold.border }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={
                      quickAddSaving ||
                      quickAddImageUploading ||
                      !quickItem.name.trim() ||
                      !quickItem.base_price
                    }
                    onClick={() => void createCatalogItemForQuote()}
                    className="flex-1 rounded-full py-2 text-[10px] font-bold uppercase tracking-wider text-black disabled:opacity-40"
                    style={{ background: gold.metallic }}
                  >
                    {quickAddSaving ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Check size={12} className="mr-1 inline" />
                    )}
                    Save
                  </button>
                </div>
              </section>
            </div>
          )}
          <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <h2 className="mb-3 text-sm font-medium text-foreground">Delivery</h2>
            <div className="space-y-2">
              {AUTOMATION_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${automationProfile === option.value ? 'border-foreground/50' : 'border-foreground/10'}`}
                >
                  <input
                    type="radio"
                    name="automation"
                    value={option.value}
                    checked={automationProfile === option.value}
                    onChange={() => setAutomationProfile(option.value)}
                  />
                  <span>
                    <span className="block text-sm text-foreground">{option.label}</span>
                    <span className="block text-[10px] text-foreground/40">
                      {option.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {!client.email.trim() && (
              <p className="mt-3 text-[10px] leading-5 text-foreground/45">
                Without an email address, no proposal or follow-up emails are sent. The confirmed
                proposal is available as a private link to copy and share.
              </p>
            )}
            <label className="mt-4 flex items-center gap-2 text-xs text-foreground/60">
              <input
                type="checkbox"
                checked={sendNow}
                onChange={(event) => setSendNow(event.target.checked)}
              />
              <Mail size={14} />{' '}
              {client.email.trim() ? 'Send proposal immediately' : 'Create proposal link now'}
            </label>
            <button
              disabled={saving || floorPlanUploading || cart.length === 0}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
              style={{ background: gold.metallic }}
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              {sendNow
                ? client.email.trim()
                  ? 'Save and send proposal'
                  : 'Create proposal link'
                : editingDraftId
                  ? 'Save progress'
                  : 'Save draft'}
            </button>
          </section>
          <div className="flex items-start gap-2 px-1 text-[11px] text-foreground/40">
            <Calendar size={14} className="mt-0.5 shrink-0" /> The client will see their name, event
            date, personal note, and Events District attribution on the private proposal.
          </div>
        </aside>
      </div>
      <ConfirmDialog
        open={showNoEmailConfirmation}
        title="No email address entered"
        description="No proposal or follow-up emails will be sent. Continue to save this proposal and create a private link that you can copy and share? Anyone with the link can view it until it expires in 15 days."
        confirmLabel="Create share link"
        cancelLabel="Go back"
        loading={saving}
        onConfirm={() => void saveQuote(true)}
        onCancel={() => setShowNoEmailConfirmation(false)}
      />
    </form>
  )
}
