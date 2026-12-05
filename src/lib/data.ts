import { supabase } from './supabase'
import type { CartItem, ItemRow } from '@/types/quote'
import type { PortfolioCategory, PortfolioProjectWithDetails } from '@/types/portfolio'
import type { BlogPost } from '@/types/blog'
import {
  calculatePackageTierTotal,
  DEFAULT_PACKAGE_GUEST_COUNT,
  type PackageTierItem,
} from './quoteCalculations'
import { getTableSize } from './settings'

export interface HomepageTestimonial {
  id: number
  name: string
  role: string
  event: string
  avatar: string
  rating: number
  quote: string
  keyWord: string
  category: string
}

export interface HomepageTrustMetric {
  value: string
  label: string
  sub: string
}

export interface HomepageTestimonialsSettings {
  eyebrow: string
  heading: string
  headingAccent: string
  ratingValue: string
  ratingDescription: string
  ctaDescription: string
  ctaLabel: string
  ctaHref: string
  metrics: HomepageTrustMetric[]
}

export interface HomepageTestimonialsData {
  settings: HomepageTestimonialsSettings
  testimonials: HomepageTestimonial[]
}

const DEFAULT_TESTIMONIALS: HomepageTestimonial[] = [
  {
    id: 1,
    name: 'Janet Muthoka',
    role: 'Bride',
    event: 'Garden Wedding · Nairobi',
    avatar: '/images/testimonials/avatar1.webp',
    rating: 5,
    quote:
      "Events District didn't just decorate our venue, they translated our entire love story into a physical space. Every single guest spent the evening asking who designed it.",
    keyWord: 'Love story made physical',
    category: 'Wedding',
  },
  {
    id: 2,
    name: 'Benjamin Otieno',
    role: 'Head of Marketing',
    event: 'Corporate Event · Nairobi',
    avatar: '/images/testimonials/avatar2.webp',
    rating: 5,
    quote:
      "The most seamless gala we've ever hosted. The branding integration was so precise our CEO loved it",
    keyWord: 'High-level production',
    category: 'Corporate',
  },
  {
    id: 3,
    name: 'Ann Wanjau',
    role: 'Private Client',
    event: 'Birthday Extravaganza · Nairobi',
    avatar: '/images/testimonials/avatar3.webp',
    rating: 5,
    quote:
      'I gave them three words: gold, intimate, unforgettable. Their concept was so perfectly aligned with my vision, it left me speechless at the reveal.',
    keyWord: 'Three words. One revelation.',
    category: 'Celebration',
  },
]

const DEFAULT_TESTIMONIAL_SETTINGS: HomepageTestimonialsSettings = {
  eyebrow: 'Client stories',
  heading: 'What clients say',
  headingAccent: 'after.',
  ratingValue: '4.9',
  ratingDescription: 'Based on 150+ verified reviews',
  ctaDescription: 'Ready to become our next success story?',
  ctaLabel: 'Get Your Free Quote',
  ctaHref: '/quote',
  metrics: [
    { value: '150+', label: 'Events delivered', sub: 'across Kenya & beyond' },
    { value: '4.9/5', label: 'Average rating', sub: 'from 150+ reviews' },
    { value: '10+', label: 'Years expertise', sub: 'in luxury décor' },
    { value: '98%', label: 'Satisfaction rate', sub: 'or we make it right' },
  ],
}

export async function getHomepageTestimonials(): Promise<HomepageTestimonialsData> {
  const [testimonialsResult, settingsResult] = await Promise.all([
    supabase
      .from('homepage_testimonials')
      .select('*')
      .eq('is_published', true)
      .order('display_order', { ascending: true }),
    supabase.from('homepage_testimonial_settings').select('*').eq('id', 1).maybeSingle(),
  ])

  if (testimonialsResult.error) throw testimonialsResult.error
  if (settingsResult.error) throw settingsResult.error

  const settingsRow = settingsResult.data
  const settings: HomepageTestimonialsSettings = settingsRow
    ? {
        eyebrow: settingsRow.eyebrow || DEFAULT_TESTIMONIAL_SETTINGS.eyebrow,
        heading: settingsRow.heading || DEFAULT_TESTIMONIAL_SETTINGS.heading,
        headingAccent: settingsRow.heading_accent || DEFAULT_TESTIMONIAL_SETTINGS.headingAccent,
        ratingValue: settingsRow.rating_value || DEFAULT_TESTIMONIAL_SETTINGS.ratingValue,
        ratingDescription:
          settingsRow.rating_description || DEFAULT_TESTIMONIAL_SETTINGS.ratingDescription,
        ctaDescription: settingsRow.cta_description || DEFAULT_TESTIMONIAL_SETTINGS.ctaDescription,
        ctaLabel: settingsRow.cta_label || DEFAULT_TESTIMONIAL_SETTINGS.ctaLabel,
        ctaHref: settingsRow.cta_href || DEFAULT_TESTIMONIAL_SETTINGS.ctaHref,
        metrics:
          Array.isArray(settingsRow.metrics) && settingsRow.metrics.length
            ? settingsRow.metrics
            : DEFAULT_TESTIMONIAL_SETTINGS.metrics,
      }
    : DEFAULT_TESTIMONIAL_SETTINGS

  const testimonials = (testimonialsResult.data || []).map((row) => ({
    id: row.id,
    name: row.name,
    role: row.role,
    event: row.event,
    avatar: row.avatar_url,
    rating: row.rating,
    quote: row.quote,
    keyWord: row.key_word,
    category: row.category,
  }))

  return {
    settings,
    testimonials: testimonials.length ? testimonials : DEFAULT_TESTIMONIALS,
  }
}

// Raw `items` row joined with its parent category name, as returned by
// getItemsForService()'s select() below.
type ItemWithCategoryRow = ItemRow & { categories?: { id: number; name: string } | null }

export interface PublicCatalogItem {
  id: number
  serviceId: number
  serviceSlug: string
  serviceName: string
  categoryId: number
  categoryName: string
  name: string
  description: string | null
  imageUrl: string | null
  basePrice: number
  unitType: string
  quantityRule: string
  maxCapacity: number
  sourceTier: string
  popular: boolean
}

interface CatalogServiceRow {
  id: number
  slug: string
  name: string
  is_active: boolean
}

interface CatalogCategoryRow {
  id: number
  service_id: number
  name: string
  is_active: boolean
  display_order: number | null
}

interface CatalogItemRow {
  id: number
  service_id: number
  category_id: number
  name: string
  description: string | null
  image_url: string | null
  base_price: number
  unit_type: string
  quantity_rule: string | null
  max_capacity: number | null
  source_tier: string
  popular: boolean | null
  is_active: boolean
}

async function getPublicCatalogRows(): Promise<PublicCatalogItem[]> {
  const [
    { data: services, error: servicesError },
    { data: categories, error: categoriesError },
    { data: items, error: itemsError },
  ] = await Promise.all([
    supabase.from('services').select('id, slug, name, is_active').eq('is_active', true),
    supabase
      .from('categories')
      .select('id, service_id, name, is_active, display_order')
      .eq('is_active', true),
    supabase
      .from('items')
      .select(
        'id, service_id, category_id, name, description, image_url, base_price, unit_type, quantity_rule, max_capacity, source_tier, popular, is_active'
      )
      .eq('is_active', true),
  ])

  if (servicesError) throw servicesError
  if (categoriesError) throw categoriesError
  if (itemsError) throw itemsError

  const serviceById = new Map(
    (services as CatalogServiceRow[]).map((service) => [service.id, service])
  )
  const categoryById = new Map(
    (categories as CatalogCategoryRow[]).map((category) => [category.id, category])
  )

  return (items as CatalogItemRow[])
    .map((item) => {
      const service = serviceById.get(item.service_id)
      const category = categoryById.get(item.category_id)
      if (!service || !category) return null

      return {
        id: item.id,
        serviceId: service.id,
        serviceSlug: service.slug,
        serviceName: service.name,
        categoryId: category.id,
        categoryName: category.name,
        name: item.name,
        description: item.description,
        imageUrl: item.image_url,
        basePrice: item.base_price,
        unitType: item.unit_type,
        quantityRule: item.quantity_rule || 'fixed',
        maxCapacity: item.max_capacity || 0,
        sourceTier: item.source_tier,
        popular: item.popular === true,
      } satisfies PublicCatalogItem
    })
    .filter((item): item is PublicCatalogItem => Boolean(item))
    .sort(
      (left, right) =>
        left.serviceName.localeCompare(right.serviceName, 'en') ||
        left.categoryName.localeCompare(right.categoryName, 'en') ||
        left.name.localeCompare(right.name, 'en') ||
        left.id - right.id
    )
}

export async function getPublicCatalogItems(options?: {
  serviceSlug?: string
  popularOnly?: boolean
  limit?: number
}): Promise<PublicCatalogItem[]> {
  const rows = await getPublicCatalogRows()
  const filtered = rows.filter(
    (item) =>
      (!options?.serviceSlug || item.serviceSlug === options.serviceSlug) &&
      (!options?.popularOnly || item.popular)
  )
  return typeof options?.limit === 'number' ? filtered.slice(0, options.limit) : filtered
}

export async function getPublicCatalogItemById(id: number): Promise<PublicCatalogItem | null> {
  const rows = await getPublicCatalogRows()
  return rows.find((item) => item.id === id) || null
}

export async function getPublicCatalogItemPageData(id: number): Promise<{
  item: PublicCatalogItem | null
  relatedItems: PublicCatalogItem[]
}> {
  const rows = await getPublicCatalogRows()
  const item = rows.find((candidate) => candidate.id === id) || null
  if (!item) return { item: null, relatedItems: [] }

  const relatedItems = rows
    .filter((candidate) => candidate.serviceId === item.serviceId && candidate.id !== item.id)
    .sort(
      (left, right) =>
        Number(right.categoryId === item.categoryId) -
          Number(left.categoryId === item.categoryId) ||
        Number(right.popular) - Number(left.popular) ||
        left.name.localeCompare(right.name, 'en')
    )
    .slice(0, 4)

  return { item, relatedItems }
}

export async function getRelatedPublicCatalogItems(
  item: PublicCatalogItem,
  limit = 4
): Promise<PublicCatalogItem[]> {
  const rows = await getPublicCatalogRows()
  return rows
    .filter((candidate) => candidate.serviceId === item.serviceId && candidate.id !== item.id)
    .sort(
      (left, right) =>
        Number(right.categoryId === item.categoryId) -
          Number(left.categoryId === item.categoryId) ||
        Number(right.popular) - Number(left.popular) ||
        left.name.localeCompare(right.name, 'en')
    )
    .slice(0, limit)
}

export interface HeroImageOverrides {
  slot: number
  tagline: string
  title: string
  subtitle: string
  description: string
  ctaText: string
  ctaLink: string
  secondaryCta: string
  secondaryLink: string
  tertiaryCta: string
  tertiaryLink: string
  features: Array<{ label: string; description: string }>
  stats: Array<{ value: string; label: string }>
  desktopImage: string
  mobileImage: string
  altText: string
}

export async function getHeroImageOverrides(): Promise<HeroImageOverrides[]> {
  const { data, error } = await supabase
    .from('site_hero_slides')
    .select(
      'slot, tagline, title, subtitle, description, cta_text, cta_link, secondary_cta, secondary_link, tertiary_cta, tertiary_link, features, stats, desktop_image_url, mobile_image_url, alt_text'
    )
    .order('slot', { ascending: true })

  if (error) throw error

  return (data || []).map((slide) => ({
    slot: slide.slot,
    tagline: slide.tagline,
    title: slide.title,
    subtitle: slide.subtitle,
    description: slide.description,
    ctaText: slide.cta_text,
    ctaLink: slide.cta_link,
    secondaryCta: slide.secondary_cta,
    secondaryLink: slide.secondary_link,
    tertiaryCta: slide.tertiary_cta,
    tertiaryLink: slide.tertiary_link,
    features: slide.features,
    stats: slide.stats,
    desktopImage: slide.desktop_image_url,
    mobileImage: slide.mobile_image_url,
    altText: slide.alt_text,
  }))
}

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

export interface MarketingServiceCategory {
  id: number
  slug: string
  name: string
  short_name: string
  tagline: string
  image_url: string | null
  image_alt: string
  display_order: number
}

export interface MarketingService {
  id: number
  category_id: number
  slug: string
  name: string
  short_description: string
  full_description: string
  image_url: string | null
  image_alt: string
  tags: string[]
  related_services: string[]
  quote_href: string | null
  quote_cta: string | null
  has_packages: boolean
  has_build_your_own: boolean
  has_custom_quote: boolean
  is_pinned: boolean
  display_order: number
  category: MarketingServiceCategory
}

interface MarketingServiceRow extends Omit<MarketingService, 'category'> {
  marketing_service_categories: MarketingServiceCategory | null
}

export async function getMarketingServices(): Promise<MarketingService[]> {
  const { data, error } = await supabase
    .from('marketing_services')
    .select('*, marketing_service_categories (*)')
    .eq('is_published', true)
    .order('is_pinned', { ascending: false })
    .order('display_order', { ascending: true })

  if (error) throw error

  return ((data || []) as unknown as MarketingServiceRow[])
    .filter((service) => service.marketing_service_categories)
    .map((service) => ({
      ...service,
      category: service.marketing_service_categories as MarketingServiceCategory,
    }))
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
    quantityRule: item.quantity_rule || 'fixed',
    maxCapacity: item.max_capacity ?? 0,
    default_auto_calculate: item.default_auto_calculate !== false,
  }))
}

export async function getQuoteBuilderCatalogBySlug(slug: string) {
  const { data: slugService, error: serviceError } = await supabase
    .from('services')
    .select('id, name')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (serviceError) throw serviceError
  let service = slugService
  if (!service && slug === 'traditional-ceremony') {
    const { data: namedService, error: nameError } = await supabase
      .from('services')
      .select('id, name')
      .in('name', ['Traditional Ceremony', 'Traditional Ceremonies'])
      .eq('is_active', true)
      .maybeSingle()
    if (nameError) throw nameError
    service = namedService
  }
  if (!service) return null

  const [categories, items] = await Promise.all([
    getCategoriesForService(service.id),
    getItemsForService(service.id),
  ])

  return {
    serviceId: service.id,
    serviceName: service.name,
    categories,
    items,
  }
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

// Raw row shapes returned by getWeddingPackageTierPricing()'s nested select().
interface TierPricingItemRow {
  id: number
  base_price: number
  unit_type: string
  quantity_rule: string | null
  max_capacity: number | null
  default_auto_calculate: boolean | null
}
interface TierPricingPackageItemRow {
  quantity_included: number | null
  setup_type: string
  is_manual_override: boolean | null
  manual_quantity: number | null
  items: TierPricingItemRow | null
}
interface TierPricingPackageRow {
  id: number
  name: string
  base_price: number
  source_tier: 'essential' | 'signature' | 'luxury' | null
  package_items: TierPricingPackageItemRow[] | null
}

export interface WeddingTierPricing {
  essential: number
  signature: number
  luxury: number
}

// Read the authoritative package prices used by the wedding quote builder.
export async function getWeddingPackageTierPricing(
  pax = DEFAULT_PACKAGE_GUEST_COUNT,
  setup: 'theater' | 'restaurant' = 'theater'
): Promise<WeddingTierPricing> {
  const { data: serviceData, error: serviceError } = await supabase
    .from('services')
    .select('id')
    .eq('slug', 'wedding')
    .single()

  if (serviceError) throw serviceError

  const { data: packagesData, error: packagesError } = await supabase
    .from('packages')
    .select(
      `
      id,
      name,
      base_price,
      source_tier,
      package_items (
        quantity_included,
        setup_type,
        is_manual_override,
        manual_quantity,
        items (
          id,
          base_price,
          unit_type,
          quantity_rule,
          max_capacity,
          default_auto_calculate
        )
      )
    `
    )
    .eq('service_id', serviceData.id)
    .eq('is_active', true)

  if (packagesError) throw packagesError

  const packages = (packagesData || []) as unknown as TierPricingPackageRow[]
  const tableSize = await getTableSize()

  const result: WeddingTierPricing = { essential: 0, signature: 0, luxury: 0 }

  for (const tier of Object.keys(result) as Array<keyof WeddingTierPricing>) {
    const pkg = packages.find((p) => p.source_tier === tier)
    if (!pkg || !pkg.package_items) continue
    const items: PackageTierItem[] = pkg.package_items
      .filter((packageItem) => packageItem.setup_type === setup && packageItem.items)
      .map((packageItem) => ({
        basePrice: packageItem.items!.base_price,
        quantityRule: packageItem.items!.quantity_rule || 'fixed',
        maxCapacity: packageItem.items!.max_capacity || 0,
        quantityIncluded: packageItem.quantity_included || 1,
        isManualOverride: packageItem.is_manual_override || false,
        manualQuantity: packageItem.manual_quantity || packageItem.quantity_included || 1,
        defaultAutoCalculate: packageItem.items!.default_auto_calculate !== false,
      }))
    result[tier] = calculatePackageTierTotal(items, pax, tableSize)
  }

  return result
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
  // No `.select()` after insert: the anon role's SELECT policy on this table
  // is admin-gated, so reading the just-inserted row back would fail RLS even
  // though the INSERT itself is allowed.
  const { error } = await supabase.from('custom_quote_requests').insert([requestData])

  if (error) throw error
}

// Get a quote by token (for private link) - via a SECURITY DEFINER RPC so an
// anonymous caller can only ever fetch the one quote whose token they have,
// not the quotes table at large.
export async function getQuoteByToken(token: string) {
  const { data, error } = await supabase.rpc('get_quote_by_token', { p_token: token }).single()

  if (error) throw error
  return data
}

// Fetch active portfolio categories, for the public portfolio page's filter tabs.
export async function getPortfolioCategories(): Promise<PortfolioCategory[]> {
  const { data, error } = await supabase
    .from('portfolio_categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })

  if (error) throw error
  return data
}

// Raw row shape returned by getPortfolioProjects()'s nested select() below.
interface PortfolioProjectRow {
  id: number
  category_id: number | null
  title: string
  location: string | null
  guest_count: number | null
  event_date_label: string | null
  description: string | null
  highlights: string[]
  hero_image_url: string | null
  display_order: number
  is_published: boolean
  created_at: string
  updated_at: string
  portfolio_categories: { id: number; name: string; icon: string } | null
  portfolio_images: { image_url: string; display_order: number }[] | null
}

function mapPortfolioProjectRow(row: PortfolioProjectRow): PortfolioProjectWithDetails {
  return {
    id: row.id,
    category_id: row.category_id,
    title: row.title,
    location: row.location,
    guest_count: row.guest_count,
    event_date_label: row.event_date_label,
    description: row.description,
    highlights: row.highlights || [],
    hero_image_url: row.hero_image_url,
    display_order: row.display_order,
    is_published: row.is_published,
    created_at: row.created_at,
    updated_at: row.updated_at,
    category: row.portfolio_categories,
    images: (row.portfolio_images || [])
      .slice()
      .sort((a, b) => a.display_order - b.display_order)
      .map((img) => img.image_url),
  }
}

// Fetch published portfolio projects with their category and ordered
// gallery images, for the public portfolio page.
function getPortfolioProjectQuery() {
  return supabase
    .from('portfolio_projects')
    .select(
      `
      *,
      portfolio_categories ( id, name, icon ),
      portfolio_images ( image_url, display_order )
    `
    )
    .eq('is_published', true)
}

export async function getPortfolioProjects(): Promise<PortfolioProjectWithDetails[]> {
  const { data, error } = await getPortfolioProjectQuery().order('display_order', {
    ascending: true,
  })

  if (error) throw error

  return (data as unknown as PortfolioProjectRow[]).map(mapPortfolioProjectRow)
}

export async function getPortfolioProjectById(
  id: number
): Promise<PortfolioProjectWithDetails | null> {
  if (!Number.isInteger(id) || id < 1) return null

  const { data, error } = await getPortfolioProjectQuery().eq('id', id).maybeSingle()

  if (error) throw error

  return data ? mapPortfolioProjectRow(data as unknown as PortfolioProjectRow) : null
}

// Fetch published blog posts for the public /blog listing. A post can be
// `status: 'published'` with a future `published_at` (scheduled) - excluded
// here via the `lte` filter until its date actually arrives, with no
// separate cron: the same query just stops excluding it once `now()` passes it.
//
// Order: the pinned post (at most one, enforced by a partial unique index -
// see add-blog-engagement-columns.sql) always leads, then whatever manual
// order the admin set via drag-reorder in /admin/blog (`sort_order`, nulls
// last so posts created before that feature shipped don't vanish to the
// bottom), then most-recent-first as the final tiebreak.
export async function getBlogPosts(tag?: string): Promise<BlogPost[]> {
  let query = supabase
    .from('blog_posts')
    .select('*')
    .eq('status', 'published')
    .lte('published_at', new Date().toISOString())
    .order('is_pinned', { ascending: false })
    .order('sort_order', { ascending: true, nullsFirst: false })
    .order('published_at', { ascending: false })

  if (tag) {
    query = query.contains('tags', [tag])
  }

  const { data, error } = await query
  if (error) throw error
  return data
}

// Fetch a single published post by slug, for /blog/[slug]. Returns null
// (not a thrown error) when the slug doesn't match a published post, so the
// page can render a real 404 rather than an error boundary.
export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .lte('published_at', new Date().toISOString())
    .maybeSingle()

  if (error) throw error
  return data
}

// Fire-and-forget view counter, called from the post page. Never thrown to
// the caller - a failed view increment shouldn't break the page render.
export async function incrementBlogPostView(slug: string): Promise<void> {
  const { error } = await supabase.rpc('increment_blog_post_view', { p_slug: slug })
  if (error) console.error('[Blog] Failed to increment view count:', error)
}
