import { supabase } from './supabase'
import type { CartItem, ItemRow } from '@/types/quote'

// Raw `items` row joined with its parent category name, as returned by
// getItemsForService()'s select() below.
type ItemWithCategoryRow = ItemRow & { categories?: { id: number; name: string } | null }

// Fetch all services
export async function getServices() {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })

  if (error) throw error
  return data
}

// Fetch categories for a specific service
export async function getCategoriesForService(serviceId: number) {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('service_id', serviceId)
    .eq('is_active', true)
    .order('display_order', { ascending: true })

  if (error) throw error
  return data
}

// Fetch items for Build Your Own mode (by service)
export async function getItemsForService(serviceId: number) {
  const { data, error } = await supabase
    .from('items')
    .select(
      `
      *,
      categories (
        id,
        name
      )
    `
    )
    .eq('service_id', serviceId)
    .eq('is_active', true)

  if (error) throw error

  // Transform to match BuildableItem interface
  return (data as ItemWithCategoryRow[]).map((item) => ({
    id: item.id,
    name: item.name,
    category: item.categories?.name?.toLowerCase().replace(/\s+/g, '_') || 'decor',
    sourceTier: item.source_tier as 'essential' | 'signature' | 'luxury' | 'standalone',
    basePrice: item.base_price,
    unitType: item.unit_type as 'each' | 'per_guest' | 'set',
    image: item.image_url,
    popular: item.popular,
  }))
}

// Fetch packages for Wedding (service_id = 1)
export async function getPackagesForWedding() {
  const { data, error } = await supabase
    .from('packages')
    .select(
      `
      *,
      package_items (
        quantity_included,
        items (
          id,
          name,
          base_price,
          unit_type,
          image_url
        )
      )
    `
    )
    .eq('service_id', 1)
    .eq('is_active', true)
    .order('display_order', { ascending: true })

  if (error) throw error
  return data
}

// Save a quote to database
export async function saveQuote(quoteData: {
  token: string
  customer_name?: string
  customer_email: string
  customer_phone?: string
  service_id: number
  package_id?: number
  quote_type: string
  guest_count: number
  items_snapshot: CartItem[]
  total_price: number
  expires_at: string
}) {
  const { data, error } = await supabase
    .rpc('create_quote', {
      p_data: {
        token: quoteData.token,
        customer_name: quoteData.customer_name || null,
        customer_email: quoteData.customer_email,
        customer_phone: quoteData.customer_phone || null,
        service_id: quoteData.service_id,
        package_id: quoteData.package_id || null,
        quote_type: quoteData.quote_type,
        guest_count: quoteData.guest_count,
        items_snapshot: quoteData.items_snapshot,
        total_price: quoteData.total_price,
        setup_type: 'theater',
        expires_at: quoteData.expires_at,
      },
    })
    .single()

  if (error) throw error
  return data
}

// Save a custom quote request
export async function saveCustomQuoteRequest(requestData: {
  service_id?: number
  service_name_other?: string
  customer_name: string
  customer_email: string
  customer_phone?: string
  event_type?: string
  event_date?: string
  guest_count?: number
  budget_range?: string
  message?: string
}) {
  const { data, error } = await supabase
    .from('custom_quote_requests')
    .insert([requestData])
    .select()
    .single()

  if (error) throw error
  return data
}

// Get a quote by token (for private link) — via a SECURITY DEFINER RPC so an
// anonymous caller can only ever fetch the one quote whose token they have,
// not the quotes table at large.
export async function getQuoteByToken(token: string) {
  const { data, error } = await supabase.rpc('get_quote_by_token', { p_token: token }).single()

  if (error) throw error
  return data
}
