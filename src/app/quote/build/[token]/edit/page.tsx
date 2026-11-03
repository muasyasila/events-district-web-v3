'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Eye,
  Loader2,
  Minus,
  Plus,
  Search,
  Send,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { calculateItemQuantity, getItemPriceUnitLabel } from '@/lib/quoteCalculations'
import { clampPublicQuoteItemQuantity, MAX_PUBLIC_QUOTE_ITEM_QUANTITY } from '@/lib/quoteLimits'
import { ItemThumbnail } from '@/components/quote/ItemThumbnail'
import type { CartItem, ExtraService } from '@/types/quote'

interface QuoteData {
  token: string
  customer_name?: string | null
  guest_count?: number
  total_price?: number
  items_snapshot?: CartItem[]
  extra_services?: ExtraService[]
  event_date?: string | null
  client_note?: string | null
  client_edit_status?: 'closed' | 'open' | 'pending_review'
  client_edit_expires_at?: string | null
  service_id?: number | null
  event_type?: string | null
}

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
  description?: string | null
  category_id?: number | null
  category_name?: string
  service_name?: string
}

interface Category {
  id: number
  name: string
  service_id: number
  service_name?: string
}

function getItemImage(item: CatalogItem | CartItem) {
  return 'quantity_rule' in item ? item.image_url || undefined : item.imageUrl || undefined
}

function getItemCategory(item: CatalogItem | CartItem) {
  return 'quantity_rule' in item ? item.category_name : item.categoryName
}

function getItemBasePrice(item: CatalogItem | CartItem) {
  return 'quantity_rule' in item ? item.base_price : item.unitPrice
}

function getItemPriceUnit(item: CatalogItem | CartItem) {
  return 'quantity_rule' in item
    ? getItemPriceUnitLabel(item.quantity_rule, item.unit_type)
    : getItemPriceUnitLabel(item.quantityRule, item.unitType)
}

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

export default function ClientQuoteEditPage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string
  const goldTheme = useGold()
  const [quote, setQuote] = useState<QuoteData | null>(null)
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<CartItem[]>([])
  const [guestCount, setGuestCount] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [clientNote, setClientNote] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<'all' | number>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedItem, setExpandedItem] = useState<CatalogItem | CartItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const reviewTotal = items.reduce((sum, item) => sum + item.total, 0)
  const savedTotal = quote?.total_price || 0
  const priceDifference = reviewTotal - savedTotal

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase.rpc('get_quote_by_token', { p_token: token }).single()
      if (error || !data) {
        toast.error('This quote could not be loaded')
        setLoading(false)
        return
      }
      const baseQuote = data as QuoteData
      const { data: editState, error: editError } = await supabase.rpc('get_quote_edit_state', {
        p_token: token,
      })
      if (editError || editState?.client_edit_status !== 'open') {
        toast.error('Client editing is not currently open for this quote')
        router.replace(`/quote/build/${token}`)
        return
      }
      const serviceId = Number(editState.service_id ?? baseQuote.service_id ?? 0)
      const itemQuery = supabase
        .from('items')
        .select(
          'id, service_id, name, base_price, unit_type, source_tier, quantity_rule, max_capacity, default_auto_calculate, image_url, description, category_id'
        )
        .eq('is_active', true)
      const categoryQuery = supabase
        .from('categories')
        .select('id, name, service_id')
        .eq('is_active', true)
      const [catalogResult, categoryResult, serviceResult] = await Promise.all([
        (serviceId ? itemQuery.eq('service_id', serviceId) : itemQuery).order('name'),
        (serviceId ? categoryQuery.eq('service_id', serviceId) : categoryQuery).order(
          'display_order'
        ),
        supabase.from('services').select('id, name').eq('is_active', true),
      ])
      if (catalogResult.error || categoryResult.error || serviceResult.error) {
        toast.error('The current catalog could not be loaded')
        setLoading(false)
        return
      }
      const serviceNames = new Map(
        (serviceResult.data || []).map((service) => [service.id, service.name])
      )
      const categoryRows = ((categoryResult.data || []) as Category[]).map((category) => ({
        ...category,
        service_name: serviceNames.get(category.service_id) || 'Service',
      }))
      const categoryNames = new Map(categoryRows.map((category) => [category.id, category.name]))
      const currentCatalog = ((catalogResult.data || []) as CatalogItem[]).map((item) => ({
        ...item,
        category_name: categoryNames.get(item.category_id || 0) || 'Uncategorised',
        service_name: serviceNames.get(item.service_id) || 'Service',
      }))
      const catalogById = new Map(currentCatalog.map((item) => [item.id, item]))
      const savedItems = (baseQuote.items_snapshot || []).map((savedItem) => {
        const current = catalogById.get(savedItem.itemId)
        const unitPrice = current?.base_price ?? savedItem.unitPrice
        return {
          ...savedItem,
          name: current?.name || savedItem.name,
          unitPrice,
          total: unitPrice * savedItem.quantity,
          imageUrl: current?.image_url || savedItem.imageUrl || null,
          categoryName: current?.category_name || savedItem.categoryName || 'Uncategorised',
          serviceName: current?.service_name || savedItem.serviceName,
          description: current?.description || savedItem.description || null,
          basePrice: current?.base_price ?? savedItem.basePrice ?? savedItem.unitPrice,
        }
      })
      setQuote({ ...baseQuote, ...editState })
      setCatalog(currentCatalog)
      setCategories(categoryRows)
      setItems(savedItems)
      setGuestCount(String(baseQuote.guest_count || 1))
      setEventDate(baseQuote.event_date || '')
      setClientNote(baseQuote.client_note || '')
      setLoading(false)
    }
    if (token) void load()
  }, [router, token])

  function updateQuantity(itemId: number, value: string) {
    const quantity = clampPublicQuoteItemQuantity(Number(value) || 1)
    setItems((previous) =>
      previous.map((item) =>
        item.itemId === itemId
          ? {
              ...item,
              quantity,
              manualQuantity: quantity,
              isManual: true,
              total: item.unitPrice * quantity,
            }
          : item
      )
    )
  }

  async function addItem(item: CatalogItem) {
    if (items.some((selected) => selected.itemId === item.id)) return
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
        categoryName: item.category_name || 'Uncategorised',
        basePrice: item.base_price,
        imageUrl: item.image_url || null,
      },
    ])
  }

  const availableCatalog = catalog.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category_id === selectedCategory
    const search = searchTerm.trim().toLowerCase()
    const matchesSearch =
      !search ||
      item.name.toLowerCase().includes(search) ||
      item.description?.toLowerCase().includes(search) ||
      item.category_name?.toLowerCase().includes(search)
    return (
      matchesCategory && matchesSearch && !items.some((selected) => selected.itemId === item.id)
    )
  })

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!quote || items.length === 0) return
    if (
      !Number.isInteger(Number(guestCount)) ||
      Number(guestCount) < 1 ||
      Number(guestCount) > 500
    ) {
      toast.error('Guest count must be between 1 and 500')
      return
    }
    setSubmitting(true)
    const { error } = await supabase.rpc('submit_client_quote_revision', {
      p_token: token,
      p_items_snapshot: items,
      p_extra_services: quote.extra_services || [],
      p_guest_count: Number(guestCount),
      p_event_date: eventDate || null,
      p_client_note: clientNote.trim() || null,
    })
    setSubmitting(false)
    if (error) {
      toast.error(
        error.message === 'Client editing is not open'
          ? error.message
          : 'We could not submit your changes'
      )
      return
    }
    toast.success('Your requested changes are now under review')
    router.push(`/quote/build/${token}`)
  }

  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin" style={{ color: goldTheme.colors.light }} />
      </div>
    )
  if (!quote) return null

  return (
    <form onSubmit={submit} className="min-h-screen bg-background">
      <div className="h-px w-full" style={{ background: gold.metallic }} />
      <div className="mx-auto max-w-6xl px-4 py-12">
        <Link
          href={`/quote/build/${token}`}
          className="mb-8 inline-flex items-center gap-2 text-xs text-foreground/50"
        >
          <ArrowLeft size={13} /> Back to your plan
        </Link>
        <div className="mb-8">
          <p
            className="text-[10px] uppercase tracking-[0.3em]"
            style={{ color: goldTheme.colors.light }}
          >
            Shape your plan
          </p>
          <h1 className="mt-2 text-3xl font-light leading-tight text-foreground sm:text-4xl">
            Make the changes you would like us to review.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-foreground/60">
            This is a request for review, not an automatic price change. We will check the current
            catalog, confirm the updated total with you, and send a new version only after approval.
          </p>
          {quote.event_type && (
            <p className="mt-3 text-xs text-foreground/45">Event type: {quote.event_type}</p>
          )}
          {quote.client_edit_expires_at && (
            <p className="mt-3 text-xs text-foreground/50">
              This editing window closes {new Date(quote.client_edit_expires_at).toLocaleString()}.
            </p>
          )}
        </div>
        <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section
            className="min-w-0 rounded-xl border p-4 sm:p-5"
            style={{ borderColor: gold.border }}
          >
            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-foreground/50">
                Guests
                <input
                  required
                  type="number"
                  min="1"
                  max="500"
                  value={guestCount}
                  onChange={(event) => setGuestCount(event.target.value)}
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                />
              </label>
              <label className="text-xs text-foreground/50">
                Event date
                <input
                  type="date"
                  value={eventDate}
                  onChange={(event) => setEventDate(event.target.value)}
                  className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                />
              </label>
            </div>
            <label className="mb-5 block text-xs text-foreground/50">
              Note for Events District
              <textarea
                value={clientNote}
                onChange={(event) => setClientNote(event.target.value)}
                rows={3}
                className="mt-1 w-full rounded-lg border border-foreground/20 bg-transparent p-3 text-sm text-foreground outline-none"
              />
            </label>
            <div
              className="mb-4 flex items-center justify-between border-b pb-3"
              style={{ borderColor: gold.border }}
            >
              <div className="flex items-center gap-2">
                <ShoppingCart size={15} className="text-foreground/50" />
                <h2 className="text-sm font-medium text-foreground">Your plan</h2>
              </div>
              <span className="text-[10px] text-foreground/40">{items.length} items</span>
            </div>
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.itemId}
                  className="flex flex-col gap-3 rounded-xl border p-3"
                  style={{ borderColor: gold.border }}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => setExpandedItem(item)}
                      className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg"
                      aria-label={`View details for ${item.name}`}
                    >
                      <ItemThumbnail
                        src={item.imageUrl || undefined}
                        alt={item.name}
                        category={item.categoryName}
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity hover:opacity-100">
                        <Eye size={14} className="text-white" />
                      </span>
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-[10px] uppercase tracking-[0.14em] text-foreground/40">
                        {quote.service_id == null && item.serviceName
                          ? `${item.serviceName} · `
                          : ''}
                        {item.categoryName || 'Uncategorised'} · {item.sourceTier}
                      </p>
                      <p title={item.name} className="mt-1 break-words text-sm text-foreground">
                        {item.name}
                      </p>
                      <p className="break-words text-xs text-foreground/45">
                        KES {item.unitPrice.toLocaleString()} per {getItemPriceUnit(item)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((previous) =>
                          previous.filter((selected) => selected.itemId !== item.itemId)
                        )
                      }
                      className="shrink-0 text-foreground/35 hover:text-danger"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div
                    className="flex items-center justify-between gap-3 border-t pt-3"
                    style={{ borderColor: gold.border }}
                  >
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.itemId, String(item.quantity - 1))}
                        className="flex h-7 w-7 items-center justify-center rounded-full border"
                        style={{ borderColor: gold.border }}
                        aria-label={`Decrease ${item.name} quantity`}
                      >
                        <Minus size={12} />
                      </button>
                      <input
                        aria-label={`Quantity for ${item.name}`}
                        type="number"
                        min="1"
                        max={MAX_PUBLIC_QUOTE_ITEM_QUANTITY}
                        value={item.quantity}
                        onChange={(event) => updateQuantity(item.itemId, event.target.value)}
                        className="w-12 border-b border-foreground/20 bg-transparent py-1 text-center text-sm text-foreground outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.itemId, String(item.quantity + 1))}
                        disabled={item.quantity >= MAX_PUBLIC_QUOTE_ITEM_QUANTITY}
                        className="flex h-7 w-7 items-center justify-center rounded-full border"
                        style={{ borderColor: gold.border }}
                        aria-label={`Increase ${item.name} quantity`}
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <span
                      className="shrink-0 text-right text-sm font-medium"
                      style={{ color: gold.light }}
                    >
                      KES {item.total.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <aside
            className="min-w-0 rounded-xl border p-4 sm:p-5"
            style={{ borderColor: gold.border }}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-foreground">Add something else</h2>
              <span className="text-[10px] text-foreground/40">Current catalog</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-foreground/50">
              Continue from your original plan. The team will confirm the final price after review.
            </p>
            <div className="relative mt-4">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
              />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search items"
                className="w-full rounded-lg border bg-transparent py-2 pl-9 pr-3 text-xs text-foreground outline-none"
                style={{ borderColor: gold.border }}
              />
            </div>
            <div className="mt-4 border-y py-3" style={{ borderColor: gold.border }}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/60">
                  Browse by category
                </p>
                <span className="text-[10px] text-foreground/40">Tap to filter</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="min-h-10 rounded-lg border px-2 py-2 text-left text-[10px] font-medium uppercase leading-tight tracking-wider transition-colors"
                  style={{
                    borderColor: selectedCategory === 'all' ? gold.light : gold.border,
                    color: selectedCategory === 'all' ? gold.light : 'var(--foreground)',
                    background: selectedCategory === 'all' ? gold.glow : 'transparent',
                  }}
                >
                  All items
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setSelectedCategory(category.id)}
                    className="min-h-10 rounded-lg border px-2 py-2 text-left text-[10px] font-medium leading-tight tracking-wide transition-colors"
                    style={{
                      borderColor: selectedCategory === category.id ? gold.light : gold.border,
                      color: selectedCategory === category.id ? gold.light : 'var(--foreground)',
                      background: selectedCategory === category.id ? gold.glow : 'transparent',
                    }}
                  >
                    <span className="line-clamp-2">
                      {quote.service_id == null
                        ? `${category.service_name} · ${category.name}`
                        : category.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 max-h-[430px] space-y-2 overflow-y-auto">
              {availableCatalog.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => void addItem(item)}
                  className="flex w-full items-center gap-3 rounded-lg border p-2 text-left transition-colors hover:bg-foreground/5"
                  style={{ borderColor: gold.border }}
                >
                  <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                    <ItemThumbnail
                      src={item.image_url || undefined}
                      alt={item.name}
                      category={item.category_name}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      title={item.name}
                      className="block break-words text-xs leading-tight text-foreground"
                    >
                      {item.name}
                    </span>
                    <span className="mt-1 block break-words text-[10px] leading-tight text-foreground/40">
                      {quote.service_id == null ? `${item.service_name || 'Service'} · ` : ''}
                      {item.category_name} · KES {item.base_price.toLocaleString()} per{' '}
                      {getItemPriceUnit(item)}
                    </span>
                  </span>
                  <Plus size={14} className="shrink-0" style={{ color: gold.light }} />
                </button>
              ))}
              {availableCatalog.length === 0 && (
                <p className="py-6 text-center text-xs text-foreground/40">No matching items.</p>
              )}
            </div>
            <div className="mt-5 border-t pt-4" style={{ borderColor: gold.border }}>
              <div className="flex items-center justify-between text-xs text-foreground/50">
                <span>Current saved total</span>
                <span>{savedTotal ? `KES ${savedTotal.toLocaleString()}` : 'To be confirmed'}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm text-foreground/70">Requested total</span>
                <span className="text-xl font-light" style={{ color: gold.light }}>
                  KES {reviewTotal.toLocaleString()}
                </span>
              </div>
              {priceDifference !== 0 && (
                <p className="mt-2 text-[10px] text-foreground/45">
                  Difference from saved quote: {priceDifference > 0 ? '+' : ''}KES{' '}
                  {priceDifference.toLocaleString()}
                </p>
              )}
            </div>
            <button
              disabled={submitting || items.length === 0}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
              style={{ background: gold.metallic }}
            >
              {submitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}{' '}
              Submit changes for review
            </button>
          </aside>
        </div>
      </div>
      {expandedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setExpandedItem(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border bg-background"
            style={{ borderColor: gold.border }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative aspect-[4/3]">
              <ItemThumbnail
                src={getItemImage(expandedItem)}
                alt={expandedItem.name}
                category={getItemCategory(expandedItem)}
              />
              <button
                type="button"
                onClick={() => setExpandedItem(null)}
                className="absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white"
                aria-label="Close item details"
              >
                <X size={15} />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/40">
                {getItemCategory(expandedItem)}
              </p>
              <h2 className="text-xl font-light text-foreground">{expandedItem.name}</h2>
              {'description' in expandedItem && expandedItem.description && (
                <p className="text-sm leading-6 text-foreground/60">{expandedItem.description}</p>
              )}
              <div
                className="flex items-center justify-between border-t pt-3 text-sm"
                style={{ borderColor: gold.border }}
              >
                <span className="text-foreground/50">Price</span>
                <span style={{ color: gold.light }}>
                  KES {getItemBasePrice(expandedItem).toLocaleString()} per{' '}
                  {getItemPriceUnit(expandedItem)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  )
}
