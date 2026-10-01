'use client'

import { useEffect, useState } from 'react'
import {
  Calendar,
  Check,
  FileText,
  Loader2,
  Mail,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { calculateExtraServiceTotal, calculateItemQuantity } from '@/lib/quoteCalculations'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import type { CartItem, ExtraService } from '@/types/quote'

interface Service {
  id: number
  name: string
}

interface Category {
  id: number
  name: string
}

interface CatalogItem {
  id: number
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
}

interface DraftCartItem extends CartItem {
  catalogItemId: number
  categoryName: string
  quantityRule: string
  maxCapacity: number
  defaultAutoCalculate: boolean
}

interface ClientRow {
  id: string
  name: string | null
  email: string
  phone: string | null
  marketing_consent: boolean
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

function emptyExtraService(): ExtraService {
  return { name: '', quantity: 1, unitPrice: 0, total: 0 }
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
    basePrice,
    negotiatedPrice,
    discountAmount: negotiatedPrice ? Math.max(0, basePrice - negotiatedPrice) : 0,
    discountReason: item.discountReason || '',
    imageUrl: item.imageUrl || null,
  }
}

export default function AdminQuotesPage() {
  const searchParams = useSearchParams()
  const requestId = searchParams.get('requestId')
  const [services, setServices] = useState<Service[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<BuilderItem[]>([])
  const [cart, setCart] = useState<DraftCartItem[]>([])
  const [priceDrafts, setPriceDrafts] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<'all' | number>('all')
  const [serviceId, setServiceId] = useState<number | null>(null)
  const [sendNow, setSendNow] = useState(true)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [automationProfile, setAutomationProfile] = useState<AutomationProfile>('assisted')
  const [transportStatus, setTransportStatus] = useState<
    'not_included' | 'pending' | 'quoted' | 'included'
  >('not_included')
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
  const baseTotal = cart.reduce((sum, item) => sum + item.total, 0)
  const effectiveTransportAmount =
    transportStatus === 'quoted' || transportStatus === 'included' ? transportAmount : 0
  const extraServicesTotal = extraServices.reduce((sum, service) => sum + service.total, 0)
  const total = baseTotal + effectiveTransportAmount + extraServicesTotal

  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- load-on-mount helper
    void loadServices()
  }, [])

  useEffect(() => {
    if (serviceId === null) return
    // eslint-disable-next-line react-hooks/immutability -- reload catalog when service changes
    void loadCatalog(serviceId)
  }, [serviceId])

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
      if (request.service_id) setServiceId(request.service_id)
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
      !serviceId ||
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
    setServiceId(data[0].id)
    setLoading(false)
  }

  async function loadCatalog(selectedServiceId: number) {
    const [categoryResult, itemResult] = await Promise.all([
      supabase
        .from('categories')
        .select('id, name')
        .eq('service_id', selectedServiceId)
        .eq('is_active', true)
        .order('display_order'),
      supabase
        .from('items')
        .select(
          'id, name, category_id, base_price, unit_type, source_tier, quantity_rule, max_capacity, default_auto_calculate, description, image_url'
        )
        .eq('service_id', selectedServiceId)
        .eq('is_active', true)
        .order('name'),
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
      }))
    )
    setCart([])
    setCategoryId('all')
  }

  async function addItem(item: BuilderItem) {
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
        categoryName: item.categoryName,
        quantityRule: item.quantity_rule,
        maxCapacity: item.max_capacity,
        defaultAutoCalculate: item.default_auto_calculate,
        basePrice: item.base_price,
        negotiatedPrice: item.base_price,
        discountAmount: 0,
        discountReason: '',
        imageUrl: item.image_url || null,
      },
    ])
  }

  function updateCartItem(itemId: number, quantity: number) {
    const safeQuantity = Math.max(1, Math.min(1000, quantity || 1))
    setCart((previous) =>
      previous.map((item) =>
        item.catalogItemId === itemId
          ? {
              ...item,
              quantity: safeQuantity,
              manualQuantity: safeQuantity,
              isManual: true,
              total: (item.negotiatedPrice ?? item.basePrice ?? item.unitPrice) * safeQuantity,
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
            : { ...service, [field]: Math.max(field === 'quantity' ? 1 : 0, Number(value) || 0) }
        return { ...next, total: calculateExtraServiceTotal(next.quantity, next.unitPrice) }
      })
    )
  }

  async function findOrCreateClient(formattedEmail: string): Promise<ClientRow | null> {
    const { data: existing, error: lookupError } = await supabase
      .from('clients')
      .select('id, name, email, phone, marketing_consent')
      .eq('email', formattedEmail)
      .maybeSingle()
    if (lookupError) throw lookupError

    const values = {
      name: client.name.trim(),
      phone: client.phone.trim() || null,
      marketing_consent: marketingConsent || Boolean(existing?.marketing_consent),
      marketing_consent_at: marketingConsent ? new Date().toISOString() : null,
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
      .insert({ email: formattedEmail, ...values })
      .select('id, name, email, phone, marketing_consent')
      .single()
    if (error) throw error
    return data as ClientRow
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault()
    const emailValidation = validateAndFormatEmail(client.email)
    const guestCount = Number(quoteDetails.guestCount)
    if (!client.name.trim() || !emailValidation.valid || !emailValidation.formattedEmail) {
      toast.error('Enter the client name and a valid email address')
      return
    }
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 500) {
      toast.error('Guest count must be between 1 and 500')
      return
    }
    if (cart.length === 0 || serviceId === null) {
      toast.error('Add at least one item to the quote')
      return
    }
    const savedExtraServices = extraServices
      .filter((service) => service.name.trim())
      .map((service) => ({
        name: service.name.trim(),
        quantity: Math.max(1, Math.min(1000, Math.floor(service.quantity))),
        unitPrice: Math.max(0, service.unitPrice),
        total: calculateExtraServiceTotal(service.quantity, service.unitPrice),
      }))

    setSaving(true)
    try {
      const clientRow = await findOrCreateClient(emailValidation.formattedEmail)
      if (!clientRow) throw new Error('Client could not be created')
      const token = `qt_${crypto.randomUUID()}`
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 15)
      const session = await supabase.auth.getSession()
      const { data: quote, error: quoteError } = await supabase
        .from('quotes')
        .insert({
          token,
          client_id: clientRow.id,
          created_by_type: 'admin',
          created_by_admin_id: session.data.session?.user.id || null,
          source: 'admin_builder',
          customer_name: client.name.trim(),
          customer_email: emailValidation.formattedEmail,
          customer_phone: client.phone.trim() || null,
          service_id: serviceId,
          quote_type: 'build_your_own',
          guest_count: guestCount,
          items_snapshot: cart.map(toSnapshotItem),
          total_price: total,
          transport_status: transportStatus,
          transport_amount: effectiveTransportAmount,
          transport_note: transportNote.trim() || null,
          extra_services: savedExtraServices,
          setup_type: 'theater',
          event_date: quoteDetails.eventDate || null,
          client_note: quoteDetails.clientNote.trim() || null,
          prepared_by_name: quoteDetails.preparedByName.trim() || 'Events District',
          automation_profile: automationProfile,
          automation_status: sendNow ? 'active' : 'paused',
          expires_at: expiresAt.toISOString(),
          status: 'active',
        })
        .select('id, token, expires_at')
        .single()
      if (quoteError || !quote) throw quoteError || new Error('Quote could not be saved')

      await supabase.from('quote_activity').insert({
        quote_id: quote.id,
        client_id: clientRow.id,
        activity_type: 'quote_created',
        metadata: { source: 'admin_builder', automation_profile: automationProfile },
      })

      if (sendNow) {
        const response = await adminFetch('/api/admin/quotes/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            quoteId: quote.id,
            clientId: clientRow.id,
            customerName: client.name.trim(),
            customerEmail: emailValidation.formattedEmail,
            quoteTotal: total,
            expiresAt: expiresAt.toISOString(),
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
            customer_email: emailValidation.formattedEmail,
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
          customer_email: emailValidation.formattedEmail,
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
            status: sendNow ? 'sent' : 'quote_ready',
            contacted_at: new Date().toISOString(),
          })
          .eq('id', assistedRequest.id)
      }

      toast.success(sendNow ? 'Quote saved and sent to the client' : 'Quote saved as a draft')
      setCart([])
      setPriceDrafts({})
      setClient({ name: '', email: '', phone: '' })
      setQuoteDetails({
        guestCount: '50',
        eventDate: '',
        clientNote: '',
        preparedByName: 'Events District',
      })
      setSearch('')
      setCategoryId('all')
      setMarketingConsent(false)
      setSendNow(true)
      setAutomationProfile('assisted')
      setTransportStatus('not_included')
      setTransportAmount(0)
      setTransportNote('')
      setExtraServices([])
      setAssistedRequest(null)
      setPrefilledRequestId(null)
      setServiceId(services[0]?.id || null)
    } catch (error) {
      console.error('[AdminQuotes] Failed to save quote:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to save quote')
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
                  onClick={() => setCart([])}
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
        <div className="flex items-center gap-2 text-xs text-foreground/50">
          <FileText size={15} /> 15-day quote validity
        </div>
      </div>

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
                        max="1000"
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
                  required
                  type="email"
                  value={client.email}
                  onChange={(event) => setClient({ ...client, email: event.target.value })}
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none focus:border-foreground"
                />
              </label>
              <label className="text-xs text-foreground/50">
                Phone
                <input
                  value={client.phone}
                  onChange={(event) => setClient({ ...client, phone: event.target.value })}
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none focus:border-foreground"
                />
              </label>
              <label className="flex items-end gap-2 pb-2 text-xs text-foreground/60">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(event) => setMarketingConsent(event.target.checked)}
                />{' '}
                Opt in to newsletter marketing
              </label>
            </div>
          </section>

          <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <div className="mb-4 grid gap-4 sm:grid-cols-3">
              <label className="text-xs text-foreground/50">
                Event type
                <select
                  value={serviceId || ''}
                  onChange={(event) => setServiceId(Number(event.target.value))}
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent px-1 py-2 text-sm text-foreground outline-none"
                >
                  <option value="" className="bg-background">
                    Select service
                  </option>
                  {services.map((service) => (
                    <option key={service.id} value={service.id} className="bg-background">
                      {service.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-foreground/50">
                Guest count
                <input
                  required
                  type="number"
                  min="1"
                  max="500"
                  value={quoteDetails.guestCount}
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
                  placeholder="Search catalog"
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
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {filteredItems.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => void addItem(item)}
                  className="flex items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-foreground/5"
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
                          {formatCurrency(item.unitPrice)} each
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          aria-label={`Quantity for ${item.name}`}
                          type="number"
                          min="1"
                          max="1000"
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
                          value={
                            priceDrafts[item.catalogItemId] ??
                            String(item.negotiatedPrice ?? item.basePrice ?? item.unitPrice)
                          }
                          onFocus={(event) => {
                            setPriceDrafts((previous) => ({
                              ...previous,
                              [item.catalogItemId]: event.currentTarget.value,
                            }))
                            event.currentTarget.select()
                          }}
                          onChange={(event) =>
                            updateNegotiatedPrice(item.catalogItemId, event.target.value)
                          }
                          onBlur={() => commitNegotiatedPrice(item.catalogItemId)}
                          className="mt-1 w-24 border-b border-foreground/20 bg-transparent py-1 text-right text-[11px] text-foreground outline-none"
                        />
                      </label>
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
            <label className="mt-4 flex items-center gap-2 text-xs text-foreground/60">
              <input
                type="checkbox"
                checked={sendNow}
                onChange={(event) => setSendNow(event.target.checked)}
              />
              <Mail size={14} /> Send proposal immediately
            </label>
            <button
              disabled={saving || cart.length === 0}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
              style={{ background: gold.metallic }}
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              {sendNow ? 'Save and send proposal' : 'Save quote draft'}
            </button>
          </section>
          <div className="flex items-start gap-2 px-1 text-[11px] text-foreground/40">
            <Calendar size={14} className="mt-0.5 shrink-0" /> The client will see their name, event
            date, personal note, and Events District attribution on the private proposal.
          </div>
        </aside>
      </div>
    </form>
  )
}
