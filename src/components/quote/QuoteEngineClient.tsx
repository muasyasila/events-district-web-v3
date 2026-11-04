'use client'

import React, { useState, useMemo, useRef, useEffect, useCallback, Suspense } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Minus,
  ChevronDown,
  Crown,
  Calculator,
  Users,
  LayoutTemplate,
  ArrowRight,
  Package,
  Theater,
  Coffee,
  Mail,
  Bookmark,
  Calendar,
  CheckCircle2,
  Heart,
  ChevronRight,
  X,
  Send,
  AlertTriangle,
  MessageCircle,
  Phone,
} from 'lucide-react'
import Link from 'next/link'
import { toast, Toaster } from 'sonner'
import { ItemWithImage } from '@/components/quote/ItemWithImage'
import { BuildYourOwn } from '@/components/quote/BuildYourOwn'
import {
  BuildableItem,
  CartItem,
  ServiceCategory,
  CategoryRow,
  ItemRow,
  PackageWithItems,
} from '@/types/quote'
import { supabase } from '@/lib/supabase'
import { UrgencyBar } from '@/components/ui/UrgencyBar'
import { ScarcityBadge } from '@/components/ui/ScarcityBadge'
import { useSearchParams } from 'next/navigation'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { BUDGET_CONVERSATION_COPY } from '@/lib/quoteConversationCopy'
import { getTableSize } from '@/lib/settings' // ← ADDED: Import table size setting
import {
  incrementRealActiveUsers,
  decrementRealActiveUsers,
  addRealBooking,
  getMonthPlusOne,
} from '@/lib/urgency'
import { sortCatalogItemsByCategoryAndName } from '@/lib/catalogOrdering'
import {
  buildPackageCustomizationCart,
  calculatePackageItem,
  calculatePackageTierTotal,
  DEFAULT_PACKAGE_GUEST_COUNT,
  type PackageTierItem,
} from '@/lib/quoteCalculations'

// ─── Gold palette - NOW USES CSS VARIABLES ────────────────────────────────────
const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

// ─── Types ────────────────────────────────────────────────────────────────────
type SetupType = 'theater' | 'restaurant'
type TierType = 'essential' | 'signature' | 'luxury'
type QuoteServiceSlug = 'wedding' | 'birthday' | 'graduation' | 'picnic' | 'traditional-ceremony'
type CustomQuoteEventType = QuoteServiceSlug | 'corporate' | 'other'

const QUOTE_SERVICE_LABELS: Record<QuoteServiceSlug, string> = {
  wedding: 'Wedding',
  birthday: 'Birthday',
  graduation: 'Graduation',
  picnic: 'Picnic',
  'traditional-ceremony': 'Traditional Ceremony',
}

interface InventoryItem {
  id: number
  name: string
  category: string
  categoryOrder: number
  basePrice: number
  unitType: string
  image?: string
  description?: string
  sourceTier: string
  quantityRule: string
  maxCapacity: number
  default_auto_calculate?: boolean
  // ─── ADDED: Manual override fields ──────────────────────────────────────
  isManualOverride?: boolean
  manualQuantity?: number
  // ─── ADDED: Package quantity included ────────────────────────────────────
  quantityIncluded?: number
}

// ─── Tier configs ──────────────────────────────────────────────────────────
const TIER_CONFIG = {
  essential: {
    label: 'Essential',
    badge: 'Beautifully curated',
    tagline: "Everything you need, nothing you don't.",
    valueNote:
      'A complete, camera-ready ceremony setup, priced for exactly what your day needs, not a scaled-down version of a bigger package.',
    bg: 'linear-gradient(135deg, #4B5563 0%, #9CA3AF 50%, #4B5563 100%)',
    border: 'rgba(156, 163, 175, 0.30)',
    text: '#F9FAFB',
    sub: 'rgba(249,250,251,0.55)',
    glow: 'rgba(156,163,175,0.10)',
    includes: [
      'Ceremony arch & florals',
      'Aisle styling',
      'Welcome signage',
      'Candle installations',
    ],
  },
  signature: {
    label: 'Signature',
    badge: 'Most chosen',
    tagline: 'The package 60% of our couples choose.',
    valueNote:
      "The reception backdrop and floral ceiling installation carry your ceremony's design into the reception, so the whole day reads as one composed event instead of two separate setups.",
    bg: 'linear-gradient(135deg, #1E3A5F 0%, #2563EB 50%, #1E3A5F 100%)',
    border: 'rgba(59, 130, 246, 0.45)',
    text: '#DBEAFE',
    sub: 'rgba(219,234,254,0.60)',
    glow: 'rgba(59,130,246,0.18)',
    includes: [
      'Everything in Essential',
      'Centrepiece upgrades',
      'Reception backdrop',
      'Floral ceiling installation',
      'Gold accents throughout',
    ],
  },
  luxury: {
    label: 'Luxury',
    badge: 'The full experience',
    tagline: 'The event people talk about for years.',
    valueNote:
      'A dedicated day-of coordinator means you never have to solve problems on event day, plus the full venue transformation that makes the event unmistakably yours.',
    bg: 'var(--gold-metallic)',
    border: 'var(--gold-border)',
    text: '#1a1400',
    sub: 'rgba(26,20,0,0.60)',
    glow: 'var(--gold-glow)',
    includes: [
      'Everything in Signature',
      'Custom lighting design',
      'Champagne wall',
      'Photo booth setup',
      'Day-of coordinator',
      'Full venue transformation',
    ],
  },
} as const

// ─── UPDATED: Helper function with per_capacity support ────────────────────────────────
// EXCLUDES Cake Table and High Table from per_table calculation
function getScaledQuantity(
  pax: number,
  itemName: string,
  item?: InventoryItem,
  tableSize: number = 9
): number {
  // ─── 1. CHECK MANUAL OVERRIDE FIRST ──────────────────────────────────────
  if (item?.isManualOverride && item?.manualQuantity !== undefined && item.manualQuantity > 0) {
    return item.manualQuantity
  }

  // ─── 2. CHECK QUANTITY RULE ──────────────────────────────────────────────
  const rule = item?.quantityRule || 'fixed'

  if (rule === 'per_guest') {
    return pax
  }
  if (rule === 'per_table') {
    return Math.ceil(pax / tableSize)
  }
  if (rule === 'per_capacity') {
    const maxCap = item?.maxCapacity || 0
    if (maxCap > 0) {
      return Math.ceil(pax / maxCap)
    }
    // If per_capacity but no maxCapacity, use quantityIncluded
    return item?.quantityIncluded || 1
  }
  if (rule === 'fixed') {
    // ─── For fixed items, use the quantity from the package ──────────────
    return item?.quantityIncluded || 1
  }

  // ─── 3. FALLBACK ──────────────────────────────────────────────────────────
  // If no rule matches, return the quantity from the package
  return item?.quantityIncluded || 1
}

// ─── Animated price counter ───────────────────────────────────────────────────
function AnimatedPrice({ value, className = '' }: { value: number; className?: string }) {
  const [displayed, setDisplayed] = useState(value)
  const prevRef = useRef(value)

  useEffect(() => {
    if (value === prevRef.current) return
    const start = prevRef.current
    const end = value
    const dur = 600
    const startTs = performance.now()

    const step = (ts: number) => {
      const p = Math.min((ts - startTs) / dur, 1)
      const ease = 1 - Math.pow(1 - p, 3)
      setDisplayed(Math.round(start + (end - start) * ease))
      if (p < 1) requestAnimationFrame(step)
      else prevRef.current = end
    }
    requestAnimationFrame(step)
  }, [value])

  return <span className={className}>{displayed.toLocaleString()}</span>
}

// ─── Guest count slider ───────────────────────────────────────────────────────
function GuestSlider({ pax, onChange }: { pax: number; onChange: (v: number) => void }) {
  const min = 50,
    max = 500
  const pct = ((pax - min) / (max - min)) * 100

  return (
    <div>
      <div className="flex items-end gap-2 mb-4">
        <span
          className="text-5xl font-light tabular-nums bg-clip-text text-transparent"
          style={{ backgroundImage: gold.metallic, WebkitBackgroundClip: 'text' }}
        >
          {pax}
        </span>
        <span className="text-foreground/45 text-sm mb-2">guests</span>
      </div>
      <div className="relative mb-4">
        <input
          type="range"
          min={min}
          max={max}
          step={50}
          value={pax}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-1.5 appearance-none rounded-full cursor-pointer"
          style={{
            background: `linear-gradient(to right, ${gold.light} 0%, ${gold.light} ${pct}%, rgba(212,175,55,0.15) ${pct}%, rgba(212,175,55,0.15) 100%)`,
          }}
        />
        <style>{`
          input[type=range]::-webkit-slider-thumb {
            -webkit-appearance: none;
            width: 22px; height: 22px;
            border-radius: 50%;
            background: linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%);
            cursor: pointer;
            box-shadow: 0 0 12px rgba(212,175,55,0.5);
          }
        `}</style>
      </div>
      <div className="flex flex-wrap gap-2">
        {[50, 100, 150, 200, 250, 300, 400, 500].map((v) => (
          <button
            key={v}
            onClick={() => onChange(v)}
            className="px-3 py-1.5 rounded-full text-xs border transition-all duration-200 font-medium"
            style={{
              borderColor: pax === v ? gold.light : gold.border,
              background: pax === v ? gold.metallic : 'transparent',
              color: pax === v ? 'black' : undefined,
            }}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Props Interface ─────────────────────────────────────────────────────────
interface QuoteEngineClientProps {
  serviceSlug?: QuoteServiceSlug
}

// ─── Main QuoteEngineClient Component ─────────────────────────────────────────
export function QuoteEngineClient({ serviceSlug = 'wedding' }: QuoteEngineClientProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
        </div>
      }
    >
      <QuoteEngineClientInner serviceSlug={serviceSlug} />
    </Suspense>
  )
}

function QuoteEngineClientInner({ serviceSlug = 'wedding' }: QuoteEngineClientProps) {
  const serviceName = QUOTE_SERVICE_LABELS[serviceSlug]
  const searchParams = useSearchParams()
  const tierParam = searchParams.get('tier')
  const requestedTier: TierType =
    tierParam === 'essential' || tierParam === 'signature' || tierParam === 'luxury'
      ? tierParam
      : 'essential'

  // Mode switcher state - initialized from the `build`/`mode` query params
  const [mode, setMode] = useState<'packages' | 'build'>(() => {
    const buildParam = searchParams.get('build')
    const modeParam = searchParams.get('mode')
    return buildParam === 'true' || modeParam === 'build' ? 'build' : 'packages'
  })

  const [pax, setPax] = useState(DEFAULT_PACKAGE_GUEST_COUNT)
  const [setup, setSetup] = useState<SetupType>('theater')
  const [expandedTiers, setExpandedTiers] = useState<TierType[]>([])
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({})
  const [selectedTier, setSelectedTier] = useState<TierType | null>(requestedTier)
  const [packageBuildContext, setPackageBuildContext] = useState<{
    packageId: number
    packageName: string
    items: CartItem[]
  } | null>(null)

  // ─── Table Size State (Dynamic from database) ──────────────────────────────
  const [tableSize, setTableSize] = useState(9) // ← ADDED: State for table size

  // ─── Modal States ────────────────────────────────────────────────────────────
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [showConsultModal, setShowConsultModal] = useState(false)
  const [emailAddr, setEmailAddr] = useState('')
  const [emailName, setEmailName] = useState('')
  const [consultName, setConsultName] = useState('')
  const [consultEmail, setConsultEmail] = useState('')
  const [consultPhone, setConsultPhone] = useState('')
  const [consultMessage, setConsultMessage] = useState('')
  const [sending, setSending] = useState(false)

  // ─── ADDED: Email validation state ────────────────────────────────────────────
  const [emailError, setEmailError] = useState('') // ← ADDED

  const [showCustomQuoteForm, setShowCustomQuoteForm] = useState(false)
  const [customQuoteData, setCustomQuoteData] = useState<{
    name: string
    email: string
    phone: string
    eventType: CustomQuoteEventType
    eventDate: string
    guests: number
    message: string
  }>({
    name: '',
    email: '',
    phone: '',
    eventType: serviceSlug,
    eventDate: '',
    guests: pax,
    message: '',
  })
  const [customQuoteSending, setCustomQuoteSending] = useState(false)

  // Database states
  const [loading, setLoading] = useState(true)
  const [serviceId, setServiceId] = useState<number | null>(null)
  const [buildItems, setBuildItems] = useState<BuildableItem[]>([])
  const [buildCategories, setBuildCategories] = useState<ServiceCategory[]>([])
  const [packagesList, setPackagesList] = useState<PackageWithItems[]>([])
  // ─── FIX: Changed from Record<string, string> to Record<number, string> ───
  const [categoryNamesMap, setCategoryNamesMap] = useState<Record<number, string>>({})
  const [categoryOrderMap, setCategoryOrderMap] = useState<Record<number, number>>({})

  const heroRef = useRef<HTMLDivElement>(null)
  const [showSticky, setShowSticky] = useState(false)

  // ─── ADDED: Fetch table size from database on mount ────────────────────────────
  useEffect(() => {
    async function fetchTableSize() {
      try {
        const size = await getTableSize()
        if (size) {
          setTableSize(size)
          console.log(`📊 Table size set to: ${size} guests per table`)
        }
      } catch (error) {
        console.error('Error fetching table size:', error)
        // Fallback to default 9
        setTableSize(9)
      }
    }
    fetchTableSize()
  }, [])

  // ─── UPDATED: getItemTotalCost with dynamic tableSize AND manual override ──────
  const getItemTotalCost = useCallback(
    (item: InventoryItem, pax: number): number => {
      return calculatePackageItem(
        {
          basePrice: item.basePrice,
          quantityRule: item.quantityRule,
          maxCapacity: item.maxCapacity,
          quantityIncluded: item.quantityIncluded || 1,
          isManualOverride: item.isManualOverride || false,
          manualQuantity: item.manualQuantity || item.quantityIncluded || 1,
          defaultAutoCalculate: item.default_auto_calculate,
        },
        pax,
        tableSize
      ).lineTotal
    },
    [tableSize]
  ) // ← Added tableSize as dependency

  useEffect(() => {
    const onScroll = () => {
      if (!heroRef.current) return
      setShowSticky(heroRef.current.getBoundingClientRect().bottom < 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  // ─── Track real users ──────────────────────────────────────────────────────
  useEffect(() => {
    // When user visits the page, increment real user count
    incrementRealActiveUsers()

    // Clean up when user leaves
    return () => {
      decrementRealActiveUsers()
    }
  }, [])

  // ─── When a real booking happens ──────────────────────────────────────────
  // Call this when a user actually completes a booking:
  const handleRealBooking = (packageName: string, location: string) => {
    addRealBooking(packageName, location, getMonthPlusOne())
  }

  // Fetch the selected service's catalog and package tiers from Supabase.
  useEffect(() => {
    async function fetchQuoteData() {
      try {
        const { data: serviceData, error: serviceError } = await supabase
          .from('services')
          .select('id')
          .eq('slug', serviceSlug)
          .eq('is_active', true)
          .single()

        if (serviceError) throw serviceError
        setServiceId(serviceData.id)

        // These three reads are independent once the service ID is known.
        const [
          { data: categoriesData, error: categoriesError },
          { data: itemsData, error: itemsError },
          { data: packagesData, error: packagesError },
        ] = await Promise.all([
          supabase
            .from('categories')
            .select('*')
            .eq('service_id', serviceData.id)
            .eq('is_active', true)
            .order('display_order', { ascending: true }),
          supabase.from('items').select('*').eq('service_id', serviceData.id).eq('is_active', true),
          supabase
            .from('packages')
            .select(
              `
              id,
              name,
              base_price,
              source_tier,
              description,
              package_items (
                quantity_included,
                setup_type,
                is_manual_override,
                manual_quantity,
                items (
                  id,
                  name,
                  base_price,
                  unit_type,
                  image_url,
                  description,
                  source_tier,
                  quantity_rule,
                  max_capacity,
                  default_auto_calculate,
                  category_id,
                  is_active
                )
              )
            `
            )
            .eq('service_id', serviceData.id)
            .eq('is_active', true)
            .order('display_order', { ascending: true }),
        ])

        if (categoriesError) throw categoriesError
        if (itemsError) throw itemsError
        if (packagesError) throw packagesError

        // ─── FIX: Build category name map - map category_id to category name ──
        const catNameMap: Record<number, string> = {}
        const catOrderMap: Record<number, number> = {}
        ;(categoriesData as CategoryRow[]).forEach((cat) => {
          catNameMap[cat.id] = cat.name // ← Map ID to name
          catOrderMap[cat.id] = cat.display_order ?? Object.keys(catOrderMap).length
        })
        setCategoryNamesMap(catNameMap)
        setCategoryOrderMap(catOrderMap)

        // Map categories for Build Your Own
        const mappedCategories: ServiceCategory[] = (categoriesData as CategoryRow[]).map(
          (cat, index) => ({
            id: cat.name.toLowerCase().replace(/\s+/g, '_'),
            name: cat.name,
            icon: Theater,
            displayOrder: cat.display_order ?? index,
          })
        )
        setBuildCategories(mappedCategories)

        // Map category names to items
        const categoryIdToName: Record<number, string> = {}
        ;(categoriesData as CategoryRow[]).forEach((cat) => {
          categoryIdToName[cat.id] = cat.name.toLowerCase().replace(/\s+/g, '_')
        })

        const mappedItems: BuildableItem[] = (itemsData as ItemRow[]).map((item) => ({
          id: item.id,
          name: item.name,
          category: categoryIdToName[item.category_id] || 'uncategorized',
          sourceTier: item.source_tier as 'essential' | 'signature' | 'luxury' | 'standalone',
          basePrice: item.base_price,
          unitType: item.unit_type as 'each' | 'per_guest' | 'set',
          image: item.image_url,
          description: item.description,
          popular: item.popular,
          quantityRule: item.quantity_rule,
          maxCapacity: item.max_capacity,
          default_auto_calculate: item.default_auto_calculate !== false,
        }))
        setBuildItems(mappedItems)

        // This query's select() doesn't name every column PackageWithItems
        // declares (unlike src/lib/data.ts's getPackagesForWedding, which
        // does `select('*')`), so the fetched shape doesn't structurally
        // overlap enough for a direct `as` - go through `unknown` first,
        // which is the standard TS escape hatch for exactly this case.
        setPackagesList((packagesData || []) as unknown as PackageWithItems[])
        setLoading(false)
      } catch (error) {
        console.error(`Error fetching ${serviceSlug} quote data:`, error)
        toast.error(`Failed to load ${serviceName.toLowerCase()} data`)
        setLoading(false)
      }
    }

    fetchQuoteData()
  }, [serviceName, serviceSlug])

  // ─── UPDATED: Helper to get items for selected tier WITH manual overrides ──────
  const getItemsForTier = useCallback(
    (tier: TierType): InventoryItem[] => {
      const selectedPackage = packagesList.find((p) => p.source_tier === tier)
      if (!selectedPackage) return []

      const items: InventoryItem[] = []

      if (selectedPackage.package_items && Array.isArray(selectedPackage.package_items)) {
        selectedPackage.package_items.forEach((pi) => {
          // Filter by current setup type (theater or restaurant)
          if (pi.setup_type === setup && pi.items?.is_active) {
            const item = pi.items
            // ─── FIX: Get the actual category name using category_id ────────────
            const categoryName = categoryNamesMap[item.category_id] || 'Uncategorized'

            items.push({
              id: item.id,
              name: item.name,
              category: categoryName, // ← USE ACTUAL CATEGORY
              categoryOrder: categoryOrderMap[item.category_id] ?? Number.MAX_SAFE_INTEGER,
              basePrice: item.base_price,
              unitType: item.unit_type,
              image: item.image_url || undefined,
              description: item.description || undefined,
              sourceTier: item.source_tier,
              quantityRule: item.quantity_rule || 'fixed',
              maxCapacity: item.max_capacity || 0,
              default_auto_calculate: item.default_auto_calculate !== false,
              // ─── ADDED: Manual override data from package_items ──────────────
              isManualOverride: pi.is_manual_override || false,
              manualQuantity: pi.manual_quantity || pi.quantity_included || 1,
              // ─── ADDED: Package quantity included ────────────────────────────
              quantityIncluded: pi.quantity_included || 1,
            })
          }
        })
      }

      return sortCatalogItemsByCategoryAndName(items)
    },
    [packagesList, setup, categoryNamesMap, categoryOrderMap]
  ) // ← Added categoryNamesMap as dependency

  const getTierTotal = useCallback(
    (tier: TierType): number => {
      const selectedPackage = packagesList.find((pkg) => pkg.source_tier === tier)
      if (!selectedPackage) return 0
      const items = getItemsForTier(tier).map<PackageTierItem>((item) => ({
        basePrice: item.basePrice,
        quantityRule: item.quantityRule,
        maxCapacity: item.maxCapacity,
        quantityIncluded: item.quantityIncluded || 1,
        isManualOverride: item.isManualOverride || false,
        manualQuantity: item.manualQuantity || item.quantityIncluded || 1,
        defaultAutoCalculate: item.default_auto_calculate,
      }))
      return calculatePackageTierTotal(items, pax, tableSize)
    },
    [getItemsForTier, packagesList, pax, tableSize]
  )

  function getPackageCartItems(tier: TierType) {
    return buildPackageCustomizationCart(
      getItemsForTier(tier).map((item) => ({
        id: item.id,
        name: item.name,
        sourceTier: item.sourceTier,
        unitType: item.unitType,
        categoryName: item.category,
        description: item.description,
        imageUrl: item.image || null,
        basePrice: item.basePrice,
        quantityRule: item.quantityRule,
        maxCapacity: item.maxCapacity,
        quantityIncluded: item.quantityIncluded || 1,
        isManualOverride: item.isManualOverride || false,
        manualQuantity: item.manualQuantity || item.quantityIncluded || 1,
        defaultAutoCalculate: item.default_auto_calculate !== false,
      })),
      pax,
      tableSize
    )
  }

  function startPackageCustomization(tier: TierType) {
    const packageRecord = packagesList.find((pkg) => pkg.source_tier === tier)
    if (!packageRecord) {
      toast.error('This package is not available to customize')
      return
    }
    const seededItems = getPackageCartItems(tier)
    setSelectedTier(tier)
    setPackageBuildContext({
      packageId: packageRecord.id,
      packageName: packageRecord.name,
      items: seededItems,
    })
    setMode('build')
  }

  function startBuildYourOwnFromScratch() {
    setPackageBuildContext(null)
    setMode('build')
  }

  const getGroupedItems = useCallback(
    (tier: TierType): Record<string, InventoryItem[]> => {
      const items = getItemsForTier(tier)
      const grouped: Record<string, InventoryItem[]> = {}

      items.forEach((item) => {
        if (!grouped[item.category]) {
          grouped[item.category] = []
        }
        grouped[item.category].push(item)
      })

      return grouped
    },
    [getItemsForTier]
  )

  const toggleCategory = (tier: TierType, cat: string) => {
    setExpandedCategories((prev) => ({ ...prev, [`${tier}-${cat}`]: !prev[`${tier}-${cat}`] }))
  }

  const isCatExpanded = (tier: TierType, cat: string) => !!expandedCategories[`${tier}-${cat}`]

  function getCategoryOrdinal(categoryName: string): number {
    const ordered = [...buildCategories].sort(
      (left, right) =>
        (left.displayOrder ?? Number.MAX_SAFE_INTEGER) -
        (right.displayOrder ?? Number.MAX_SAFE_INTEGER)
    )
    const index = ordered.findIndex((category) => category.name === categoryName)
    return index >= 0 ? index + 1 : ordered.length + 1
  }

  // ─── Send Quote to Email (UPDATED WITH VALIDATION) ──────────────────────────
  const sendQuoteToEmail = async () => {
    // ─── Validate email before sending ───
    if (!selectedTier) {
      toast.error('Please select a package first')
      return
    }
    if (!emailAddr) {
      toast.error('Please enter your email')
      return
    }

    // ─── REAL-TIME VALIDATION ───
    const emailValidation = validateAndFormatEmail(emailAddr)
    if (!emailValidation.valid) {
      toast.error(emailValidation.error || 'Please enter a valid email address')
      return
    }

    const formattedEmail = emailValidation.formattedEmail
    const selectedPackage = packagesList.find((pkg) => pkg.source_tier === selectedTier)
    const itemsSnapshot = getPackageCartItems(selectedTier)
    if (!selectedPackage || itemsSnapshot.length === 0 || serviceId === null) {
      toast.error('This package is not ready to quote yet')
      return
    }

    setSending(true)

    try {
      const response = await fetch('/api/save-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: `qt_${crypto.randomUUID()}`,
          customer_name: emailName || 'there',
          customer_email: formattedEmail,
          customer_phone: null,
          service_id: serviceId,
          package_id: selectedPackage.id,
          quote_type: 'build_your_own',
          guest_count: pax,
          items_snapshot: itemsSnapshot,
          expires_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
          setup_type: setup,
        }),
      })

      if (!response.ok) throw new Error('Failed to save quote')
      const savedResponse = (await response.json()) as { email_sent?: boolean }
      if (!savedResponse.email_sent) {
        toast.error(
          'Your quote was saved, but the email could not be sent. Please try again later.'
        )
      } else {
        toast.success('Quote saved. Check your email for the private link.')
        setShowEmailModal(false)
        setEmailAddr('')
        setEmailName('')
        setEmailError('')
      }
    } catch (error) {
      console.error('Error saving package quote:', error)
      toast.error('Failed to save quote. Please try again.')
    }

    setSending(false)
  }

  // ─── Send Consultation Request (UPDATED WITH VALIDATION) ─────────────────────
  const sendConsultationRequest = async () => {
    if (!selectedTier) {
      toast.error('Please select a package first')
      return
    }
    if (!consultName || !consultEmail || !consultPhone) {
      toast.error('Please fill in your name, email, and phone number')
      return
    }

    // ─── VALIDATE CONSULTATION EMAIL ───
    const emailValidation = validateAndFormatEmail(consultEmail)
    if (!emailValidation.valid) {
      toast.error(emailValidation.error || 'Please enter a valid email address')
      return
    }

    const formattedEmail = emailValidation.formattedEmail

    setSending(true)

    try {
      const tierConfig = TIER_CONFIG[selectedTier]
      const total = getTierTotal(selectedTier)

      const response = await fetch('/api/consultation/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: consultName,
          email: formattedEmail, // ← Using formatted email
          phone: consultPhone,
          tier: selectedTier,
          tierLabel: tierConfig.label,
          total: total,
          guests: pax,
          setup: setup,
          message: consultMessage || '',
          source: `${serviceSlug.replace(/-/g, '_')}_quote_engine`,
        }),
      })

      const result = await response.json()

      if (result.success) {
        toast.success(`✅ Consultation request sent! We'll contact you within 24 hours.`)
        setShowConsultModal(false)
        setConsultName('')
        setConsultEmail('')
        setConsultPhone('')
        setConsultMessage('')
      } else {
        toast.error('Failed to send consultation request. Please try again.')
      }
    } catch (error) {
      console.error('Error sending consultation:', error)
      toast.error('Failed to send consultation request. Please try again.')
    }

    setSending(false)
  }

  // Updated handleCustomQuoteSubmit - Now saves to database via API
  const handleCustomQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customQuoteData.name || !customQuoteData.email || !customQuoteData.phone) {
      toast.error('Please fill in your name, email, and phone number')
      return
    }

    // ─── VALIDATE CUSTOM QUOTE EMAIL ───
    const emailValidation = validateAndFormatEmail(customQuoteData.email)
    if (!emailValidation.valid) {
      toast.error(emailValidation.error || 'Please enter a valid email address')
      return
    }

    const formattedEmail = emailValidation.formattedEmail

    setCustomQuoteSending(true)

    try {
      const response = await fetch('/api/save-custom-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customQuoteData.name,
          customer_email: formattedEmail, // ← Using formatted email
          customer_phone: customQuoteData.phone,
          service_id: serviceId,
          event_type: customQuoteData.eventType,
          event_date: customQuoteData.eventDate || null,
          guest_count: customQuoteData.guests,
          message: customQuoteData.message,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save request')
      }

      toast.success(`Custom quote request sent! We'll respond within 24 hours.`)
      setShowCustomQuoteForm(false)
      setCustomQuoteData({
        name: '',
        email: '',
        phone: '',
        eventType: serviceSlug,
        eventDate: '',
        guests: pax,
        message: '',
      })
    } catch (error) {
      console.error('Error saving custom quote:', error)
      toast.error('Failed to send request. Please try again.')
    } finally {
      setCustomQuoteSending(false)
    }
  }

  const activeTotal = selectedTier ? getTierTotal(selectedTier) : 0

  const getTierButtonStyle = (tier: TierType, isSelected: boolean) => {
    const colors = {
      essential: {
        bg: 'linear-gradient(135deg, #4B5563 0%, #9CA3AF 100%)',
        border: '#9CA3AF',
        text: '#F9FAFB',
      },
      signature: {
        bg: 'linear-gradient(135deg, #1E3A5F 0%, #2563EB 100%)',
        border: '#3B82F6',
        text: '#DBEAFE',
      },
      luxury: { bg: 'var(--gold-metallic)', border: 'var(--gold-light)', text: '#1a1400' },
    }
    const color = colors[tier]
    return {
      borderColor: isSelected ? color.border : gold.border,
      background: isSelected ? color.bg : 'rgba(255,255,255,0.02)',
      color: isSelected ? color.text : undefined,
    }
  }

  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().split('T')[0]

  const tiers: TierType[] = ['essential', 'signature', 'luxury']

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Toaster position="top-center" richColors />
      <div className="h-px w-full" style={{ background: gold.metallic }} />

      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div
          className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full"
          style={{ background: `radial-gradient(circle, ${gold.glow} 0%, transparent 70%)` }}
        />
      </div>

      {/* HERO */}
      <div ref={heroRef} className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-16 md:pt-24 pb-12">
        <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr] md:gap-10 items-center">
          <motion.div
            className="min-w-0"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1] }}
          >
            <div className="flex items-center gap-3 mb-5">
              <span
                className="text-[9px] uppercase tracking-[0.35em]"
                style={{ color: gold.light }}
              >
                {serviceName} Quote Engine
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-light leading-[1.05] text-foreground mb-5">
              Your {serviceName.toLowerCase()}.{' '}
              <span
                className="italic bg-clip-text text-transparent"
                style={{ backgroundImage: gold.metallic, WebkitBackgroundClip: 'text' }}
              >
                Priced honestly.
              </span>
            </h1>
            <p className="text-base text-foreground/55 leading-relaxed mb-7 max-w-md">
              Build a plan around your event and see its estimate update as you choose. The price is
              a starting point for a conversation about your budget, priorities, and event scope.
            </p>
            <div className="flex flex-wrap gap-5">
              {[
                { icon: <CheckCircle2 size={13} />, text: 'Transparent pricing' },
                { icon: <CheckCircle2 size={13} />, text: 'No hidden fees' },
                { icon: <CheckCircle2 size={13} />, text: 'Start planning in minutes' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2" style={{ color: gold.light }}>
                  {item.icon}
                  <span className="text-xs text-foreground/55">{item.text}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="relative"
          >
            <div
              className="rounded-2xl p-7 border"
              style={{
                borderColor: gold.border,
                background: gold.glow,
                boxShadow: `0 20px 60px ${gold.shadow}`,
              }}
            >
              <p
                className="text-[9px] uppercase tracking-[0.3em] mb-4"
                style={{ color: gold.light }}
              >
                Live package comparison
              </p>
              <div className="space-y-3">
                {tiers.map((tier) => {
                  const cfg = TIER_CONFIG[tier]
                  const total = getTierTotal(tier)
                  const isSelected = selectedTier === tier
                  const buttonStyle = getTierButtonStyle(tier, isSelected)
                  return (
                    <motion.button
                      key={tier}
                      onClick={() => setSelectedTier(tier)}
                      whileHover={{ x: 3 }}
                      className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl border transition-all duration-200"
                      style={{
                        borderColor: buttonStyle.borderColor,
                        background: buttonStyle.background,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ background: isSelected ? buttonStyle.borderColor : cfg.border }}
                        />
                        <span
                          className="text-xs font-medium uppercase tracking-wider"
                          style={{ color: buttonStyle.color }}
                        >
                          {cfg.label}
                        </span>
                        {tier === 'signature' && (
                          <span
                            className="text-[8px] px-2 py-0.5 rounded-full font-bold"
                            style={{
                              background: isSelected ? 'rgba(0,0,0,0.15)' : gold.glow,
                              color: isSelected ? 'black' : gold.light,
                              border: `1px solid ${isSelected ? 'rgba(0,0,0,0.1)' : gold.border}`,
                            }}
                          >
                            Most Chosen
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <div
                          className="text-sm font-bold tabular-nums"
                          style={{ color: buttonStyle.color }}
                        >
                          KES <AnimatedPrice value={total} />
                        </div>
                        <div
                          className="text-[9px]"
                          style={{
                            color: isSelected ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.35)',
                          }}
                        >
                          {pax} guests
                        </div>
                      </div>
                    </motion.button>
                  )
                })}
              </div>
              <div className="mt-5 pt-4 border-t" style={{ borderColor: gold.border }}>
                <p className="text-[9px] text-foreground/35 text-center">
                  Prices update live as you adjust guest count below
                </p>
                <p className="mt-2 text-center text-xs leading-5 text-foreground/55">
                  {BUDGET_CONVERSATION_COPY}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* <UrgencyBar /> */}

      {/* CONFIGURATOR CONTROLS */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-10 pt-6">
        <div
          className="rounded-2xl border p-6 md:p-8"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="grid md:grid-cols-2 gap-8 md:gap-12">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: gold.metallic }}
                >
                  <Users size={15} style={{ color: '#1a1400' }} />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Guest Count</p>
                  <p className="text-[10px] text-foreground/40">
                    Prices update instantly as you move the slider
                  </p>
                </div>
              </div>
              <GuestSlider pax={pax} onChange={setPax} />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: gold.metallic }}
                >
                  <LayoutTemplate size={15} style={{ color: '#1a1400' }} />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Seating Style</p>
                  <p className="text-[10px] text-foreground/40">
                    Different setups include different item inventories
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    key: 'theater' as SetupType,
                    icon: <Theater size={20} />,
                    label: 'Theater Style',
                    sub: 'Rows facing forward · Ceremonies & presentations',
                  },
                  {
                    key: 'restaurant' as SetupType,
                    icon: <Coffee size={20} />,
                    label: 'Restaurant Style',
                    sub: 'Tables for dining · Receptions & social gatherings',
                  },
                ].map((opt) => {
                  const isActive = setup === opt.key
                  return (
                    <button
                      key={opt.key}
                      onClick={() => setSetup(opt.key)}
                      className="relative group p-4 rounded-xl border text-left transition-all duration-250"
                      style={{
                        borderColor: isActive ? gold.light : gold.border,
                        background: isActive ? gold.metallic : 'transparent',
                      }}
                    >
                      <div className={`mb-2 ${isActive ? 'text-black' : 'text-foreground/50'}`}>
                        {opt.icon}
                      </div>
                      <p
                        className={`text-xs font-bold uppercase tracking-wider mb-1 ${isActive ? 'text-black' : 'text-foreground'}`}
                      >
                        {opt.label}
                      </p>
                      <p
                        className={`text-[10px] leading-snug ${isActive ? 'text-black/55' : 'text-foreground/40'}`}
                      >
                        {opt.sub}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── ENHANCED MODE SWITCHER - GOLD TOGGLE SELECTOR ─── */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8">
        <div className="flex items-center justify-center">
          <div
            className="relative flex p-1 rounded-full border transition-all duration-300 bg-background/50 backdrop-blur-sm"
            style={{
              borderColor: gold.border,
              boxShadow: `inset 0 0 30px ${gold.glow}, 0 0 20px ${gold.glow}`,
            }}
          >
            {/* ─── Gold Sliding Background ─── */}
            <motion.div
              className="absolute top-1 bottom-1 rounded-full transition-all duration-500 ease-in-out"
              style={{
                background: gold.metallic,
                boxShadow: `0 4px 30px ${gold.shadow}, inset 0 1px 0 rgba(255,255,255,0.3)`,
                width: 'calc(50% - 4px)',
                left: mode === 'packages' ? '4px' : 'calc(50% + 2px)',
              }}
              layoutId="goldSlider"
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            />

            {/* ─── Browse Packages Button ─── */}
            <button
              onClick={() => setMode('packages')}
              className={`relative z-10 flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium transition-all duration-300 min-w-[160px] ${
                mode === 'packages' ? 'text-black' : 'text-foreground/50 hover:text-foreground'
              }`}
            >
              <span>📦</span>
              <span>Browse Packages</span>
            </button>

            {/* ─── Build Your Own Button ─── */}
            <button
              onClick={startBuildYourOwnFromScratch}
              className={`relative z-10 flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium transition-all duration-300 min-w-[160px] ${
                mode === 'build' ? 'text-black' : 'text-foreground/50 hover:text-foreground'
              }`}
            >
              <span>🔨</span>
              <span>Build Your Own</span>
            </button>
          </div>
        </div>

        {/* ─── Subtle Helper Text ─── */}
        <p className="text-center text-[10px] text-foreground/30 mt-3 tracking-wider">
          {mode === 'packages'
            ? 'Choose from our curated tiered packages'
            : 'Select individual items to build your custom package'}
        </p>
      </div>

      {/* CONDITIONAL RENDERING - Packages Mode */}
      {mode === 'packages' ? (
        <>
          {/* TIER CARDS */}
          <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-16">
            {selectedTier && activeTotal > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                aria-labelledby="quote-summary-heading"
                className="mb-8 rounded-2xl border p-4 md:p-5"
                style={{ borderColor: gold.border, background: gold.glow }}
              >
                <div className="mb-4">
                  <p
                    className="text-[9px] uppercase tracking-[0.3em]"
                    style={{ color: gold.light }}
                  >
                    Quote summary
                  </p>
                  <h2
                    id="quote-summary-heading"
                    className="mt-1 text-lg font-light text-foreground md:text-xl"
                  >
                    Your current selection
                  </h2>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      label: 'Per guest',
                      value: `KES ${Math.round(activeTotal / pax).toLocaleString()}`,
                    },
                    {
                      label: `Per table (${tableSize} guests)`,
                      value: `KES ${Math.round((activeTotal / pax) * tableSize).toLocaleString()}`,
                    },
                    { label: 'Selected package', value: TIER_CONFIG[selectedTier].label },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border p-4"
                      style={{ borderColor: gold.border, background: gold.glow }}
                    >
                      <p className="text-[9px] uppercase tracking-wider text-foreground/45">
                        {stat.label}
                      </p>
                      <p className="mt-1 text-lg font-medium" style={{ color: gold.light }}>
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.section>
            )}

            <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span
                    className="text-[9px] uppercase tracking-[0.35em]"
                    style={{ color: gold.light }}
                  >
                    Choose your package
                  </span>
                </div>
                <h2 className="text-2xl md:text-3xl font-light text-foreground">
                  Three tiers.{' '}
                  <span className="italic" style={{ color: gold.light }}>
                    One perfect fit.
                  </span>
                </h2>
              </div>
              <p className="text-sm text-foreground/45 max-w-xs leading-relaxed">
                Click any tier to expand the full itemised breakdown. Prices update live with your
                guest count.
              </p>
            </div>

            <div className="grid lg:grid-cols-3 gap-5 md:gap-6 items-start">
              {tiers.map((tier, tidx) => {
                const cfg = TIER_CONFIG[tier]
                const total = getTierTotal(tier)
                const isOpen = expandedTiers.includes(tier)
                const isSelected = selectedTier === tier
                const isLuxury = tier === 'luxury'
                const groupedItems = getGroupedItems(tier)

                return (
                  <motion.div
                    key={tier}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: tidx * 0.1 }}
                    className="relative flex flex-col"
                  >
                    {tier === 'signature' && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-10">
                        <div
                          className="px-4 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest text-black"
                          style={{
                            background: gold.metallic,
                            boxShadow: `0 4px 16px ${gold.shadow}`,
                          }}
                        >
                          Most Chosen
                        </div>
                      </div>
                    )}
                    <div
                      className="flex flex-col flex-1 rounded-2xl overflow-hidden border transition-all duration-300 cursor-pointer"
                      style={{
                        borderColor: isSelected ? gold.light : cfg.border,
                        boxShadow: isSelected
                          ? `0 8px 40px ${gold.shadow}`
                          : isLuxury
                            ? `0 4px 24px ${cfg.glow}`
                            : 'none',
                      }}
                      onClick={() => setSelectedTier(tier)}
                    >
                      <div className="relative p-6 md:p-7" style={{ background: cfg.bg }}>
                        {isLuxury && (
                          <div
                            className="absolute inset-0 opacity-30 pointer-events-none"
                            style={{
                              background:
                                'linear-gradient(135deg, transparent 30%, rgba(255,255,255,0.2) 50%, transparent 70%)',
                            }}
                          />
                        )}
                        <div className="relative z-10">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <p
                                className="text-[8px] uppercase tracking-[0.3em] font-medium mb-1"
                                style={{ color: cfg.sub }}
                              >
                                {cfg.badge}
                              </p>
                              <h3
                                className="text-lg font-bold uppercase tracking-wider"
                                style={{ color: cfg.text }}
                              >
                                {cfg.label}
                              </h3>
                            </div>
                            {isLuxury && (
                              <Crown size={18} style={{ color: cfg.text, opacity: 0.7 }} />
                            )}
                          </div>

                          <div className="mb-3">
                            <div className="flex items-baseline gap-1" style={{ color: cfg.text }}>
                              <span className="text-xs opacity-60">KES</span>
                              <span className="text-4xl font-light tabular-nums">
                                <AnimatedPrice value={total} />
                              </span>
                            </div>
                            <p className="text-[10px] mt-1" style={{ color: cfg.sub }}>
                              for {pax} guests · {setup} setup
                            </p>
                            <ScarcityBadge tier={tier} />
                          </div>
                          <p className="text-xs leading-relaxed" style={{ color: cfg.sub }}>
                            {cfg.tagline}
                          </p>
                        </div>
                      </div>
                      <div
                        className="px-6 py-4 border-b"
                        style={{ borderColor: cfg.border, background: `${cfg.glow}` }}
                      >
                        <p className="text-[11px] leading-relaxed text-foreground/60 mb-4">
                          {cfg.valueNote}
                        </p>
                        <p className="text-[9px] uppercase tracking-[0.3em] mb-3 text-foreground/40">
                          Includes
                        </p>
                        <div className="space-y-2">
                          {cfg.includes.map((item, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <CheckCircle2
                                size={11}
                                style={{ color: gold.light, flexShrink: 0 }}
                              />
                              <span className="text-xs text-foreground/65">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div
                        className="px-6 py-4 flex flex-col gap-2.5"
                        style={{ background: gold.glow }}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedTier(tier)
                          }}
                          className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold transition-all duration-200"
                          style={{
                            background: isSelected ? gold.metallic : 'transparent',
                            color: isSelected ? 'black' : undefined,
                            border: `1px solid ${isSelected ? gold.light : gold.border}`,
                            boxShadow: isSelected ? `0 4px 16px ${gold.shadow}` : 'none',
                          }}
                        >
                          {isSelected ? 'Selected' : 'Select Package'}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            if (expandedTiers.includes(tier)) {
                              setExpandedTiers(expandedTiers.filter((t) => t !== tier))
                            } else {
                              setExpandedTiers([...expandedTiers, tier])
                            }
                          }}
                          className="w-full py-2.5 rounded-full text-[10px] uppercase tracking-widest font-medium border flex items-center justify-center gap-2 transition-all duration-200 hover:bg-foreground/5"
                          style={{ borderColor: gold.border }}
                        >
                          {isOpen ? (
                            <>
                              <Minus size={11} /> Hide Details
                            </>
                          ) : (
                            <>
                              <Plus size={11} /> View Full Breakdown
                            </>
                          )}
                        </button>
                        <button
                          onClick={(event) => {
                            event.stopPropagation()
                            startPackageCustomization(tier)
                          }}
                          className="w-full py-2.5 rounded-full text-[10px] uppercase tracking-widest font-medium border flex items-center justify-center gap-2 transition-all duration-200 hover:bg-foreground/5"
                          style={{ borderColor: gold.border }}
                        >
                          <Package size={12} /> Customize this package
                        </button>
                      </div>
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.4 }}
                            className="overflow-hidden border-t"
                            style={{ borderColor: gold.border }}
                          >
                            <div className="px-5 py-5 space-y-3">
                              {Object.entries(groupedItems).map(([cat, items]) => {
                                const catTotal = items.reduce(
                                  (s, item) => s + getItemTotalCost(item, pax),
                                  0
                                )
                                const isExpanded = isCatExpanded(tier, cat)
                                // ─── Fix: Use category name from map or fallback ───
                                const displayCatName = cat
                                const categoryOrdinal = getCategoryOrdinal(displayCatName)
                                return (
                                  <div
                                    key={cat}
                                    className="rounded-xl border overflow-hidden"
                                    style={{ borderColor: gold.border }}
                                  >
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        toggleCategory(tier, cat)
                                      }}
                                      className="w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-foreground/3"
                                      style={{ background: gold.glow }}
                                    >
                                      <div>
                                        <p className="text-[9px] uppercase tracking-wider text-foreground/35">
                                          {categoryOrdinal}. {displayCatName}
                                        </p>
                                        <p className="text-xs font-medium text-foreground mt-0.5">
                                          KES {catTotal.toLocaleString()}
                                        </p>
                                      </div>
                                      <motion.div animate={{ rotate: isExpanded ? 180 : 0 }}>
                                        <ChevronDown size={13} className="text-foreground/40" />
                                      </motion.div>
                                    </button>
                                    <AnimatePresence>
                                      {isExpanded && (
                                        <motion.div
                                          initial={{ height: 0 }}
                                          animate={{ height: 'auto' }}
                                          exit={{ height: 0 }}
                                          transition={{ duration: 0.25 }}
                                          className="overflow-hidden"
                                        >
                                          <div
                                            className="px-3 py-3 space-y-2 border-t"
                                            style={{ borderColor: gold.border }}
                                          >
                                            {items.map((item) => {
                                              const scaledQty = getScaledQuantity(
                                                pax,
                                                item.name,
                                                item,
                                                tableSize
                                              )
                                              const itemTotal = getItemTotalCost(item, pax)
                                              return (
                                                <ItemWithImage
                                                  key={item.id}
                                                  name={item.name}
                                                  quantity={scaledQty}
                                                  price={itemTotal}
                                                  category={cat}
                                                  imageUrl={item.image}
                                                  description={item.description}
                                                  basePrice={item.basePrice}
                                                  guestCount={pax}
                                                  quantityRule={item.quantityRule}
                                                  unitType={item.unitType}
                                                  isFixed={item.quantityRule === 'fixed'}
                                                />
                                              )
                                            })}
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                )
                              })}

                              {/* ─── ALWAYS VISIBLE BUTTONS ─── */}
                              <div
                                className="flex gap-2 pt-4 mt-2 border-t"
                                style={{ borderColor: gold.border }}
                              >
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedTier(tier)
                                    setShowEmailModal(true)
                                  }}
                                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-[10px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                                  style={{ borderColor: gold.border }}
                                >
                                  <Mail size={12} /> Email Quote
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedTier(tier)
                                    setShowConsultModal(true)
                                  }}
                                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-[10px] uppercase tracking-wider text-black font-bold"
                                  style={{
                                    background: gold.metallic,
                                    boxShadow: `0 4px 16px ${gold.shadow}`,
                                  }}
                                >
                                  <Calendar size={12} /> Book Consultation
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )
              })}
            </div>

            {/* TRANSPORT DISCLAIMER */}
            <div className="mt-6">
              <div
                className="rounded-xl p-4 flex items-center gap-3 border"
                style={{
                  borderColor: 'rgba(239, 68, 68, 0.3)',
                  background: 'rgba(239, 68, 68, 0.08)',
                }}
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(239, 68, 68, 0.15)' }}
                >
                  <AlertTriangle size={16} className="text-red-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-red-600 dark:text-red-400">
                    Transport not included
                  </p>
                  <p className="text-xs text-red-600/70 dark:text-red-400/70">
                    The prices above cover decor, setup, and styling only. Transport of materials to
                    your venue is calculated separately after consultation based on your location.
                    Contact us for a complete quote including delivery.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* CUSTOM QUOTE SECTION - WITH BUILD YOUR OWN BUTTON ADDED */}
          <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-16 md:py-20">
            <div className="flex flex-col md:flex-row gap-6 justify-center">
              {/* Request Custom Quote Button */}
              <button
                onClick={() => setShowCustomQuoteForm(true)}
                className="inline-flex items-center justify-center gap-3 px-8 py-4 border rounded-2xl text-foreground transition-all duration-300 hover:scale-105 group"
                style={{ borderColor: gold.border, background: gold.glow }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: gold.metallic }}
                >
                  <Calendar size={18} className="text-black" />
                </div>
                <div className="text-left">
                  <p className="text-xs uppercase tracking-wider text-foreground/50">
                    Need something unique?
                  </p>
                  <p className="text-base font-semibold group-hover:text-amber-400 transition-colors">
                    Request a Custom Quote
                  </p>
                  <p className="text-[10px] text-foreground/35">
                    Tell us your vision, we&apos;ll build it for you
                  </p>
                </div>
                <ArrowRight
                  size={16}
                  className="text-foreground/40 group-hover:translate-x-1 transition-transform"
                />
              </button>

              {/* Build Your Own Package Button - Added next to Request Custom Quote */}
              <button
                onClick={startBuildYourOwnFromScratch}
                className="inline-flex items-center justify-center gap-3 px-8 py-4 border rounded-2xl text-foreground transition-all duration-300 hover:scale-105 group"
                style={{ borderColor: gold.border, background: gold.glow }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: gold.metallic }}
                >
                  <Package size={18} className="text-black" />
                </div>
                <div className="text-left">
                  <p className="text-xs uppercase tracking-wider text-foreground/50">
                    Build from scratch
                  </p>
                  <p className="text-base font-semibold group-hover:text-amber-400 transition-colors">
                    Build Your Own Package
                  </p>
                  <p className="text-[10px] text-foreground/35">
                    Select individual items that match your vision
                  </p>
                </div>
                <ChevronRight
                  size={16}
                  className="text-foreground/40 group-hover:translate-x-1 transition-transform"
                />
              </button>
            </div>
          </div>

          {/* QUOTE ACTIONS + CTA */}
          <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-16 md:py-20">
            <div className="grid lg:grid-cols-2 gap-8">
              <div
                className="rounded-2xl border p-7 flex flex-col justify-between"
                style={{ borderColor: gold.border, background: gold.glow }}
              >
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <span
                      className="text-[9px] uppercase tracking-[0.35em]"
                      style={{ color: gold.light }}
                    >
                      Not quite right?
                    </span>
                  </div>
                  <h3 className="text-xl font-light text-foreground mb-3">
                    Build a custom package.
                  </h3>
                  <p className="text-sm text-foreground/55 leading-relaxed mb-6">
                    These tiers are starting points. Tell us your budget and what matters most;
                    together we can discuss swapping, removing, or adding elements to shape the
                    plan.
                  </p>
                  <div className="space-y-2.5 mb-6">
                    {[
                      'Swap any item for an equivalent',
                      "Remove elements you don't need",
                      'Add items not in the standard packages',
                      'Combine elements from different tiers',
                    ].map((p, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <CheckCircle2 size={12} style={{ color: gold.light, flexShrink: 0 }} />
                        <span className="text-xs text-foreground/60">{p}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => setShowCustomQuoteForm(true)}
                  className="block w-full py-3 text-center text-[10px] uppercase tracking-widest font-bold rounded-full text-foreground border transition-all hover:border-amber-500/40"
                  style={{ borderColor: gold.border }}
                >
                  Request Custom Quote
                </button>
              </div>
              <div
                className="rounded-2xl border p-7 flex flex-col justify-between relative overflow-hidden"
                style={{ borderColor: gold.border }}
              >
                <div
                  className="absolute inset-0"
                  style={{ background: `linear-gradient(135deg, #1a1400 0%, #2d2200 100%)` }}
                />
                <div
                  className="absolute inset-0 opacity-20"
                  style={{ background: gold.metallic }}
                />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <span
                      className="text-[9px] uppercase tracking-[0.35em]"
                      style={{ color: gold.light }}
                    >
                      Ready to book?
                    </span>
                  </div>
                  {selectedTier ? (
                    <>
                      <h3 className="text-xl font-light mb-1" style={{ color: '#FFF2A8' }}>
                        {TIER_CONFIG[selectedTier].label} Package
                      </h3>
                      <div className="flex items-baseline gap-2 mb-3">
                        <span className="text-xs opacity-60 text-white">KES</span>
                        <span className="text-4xl font-light tabular-nums text-white">
                          <AnimatedPrice value={activeTotal} />
                        </span>
                      </div>
                      <p className="text-sm mb-6" style={{ color: 'rgba(255,242,168,0.55)' }}>
                        {pax} guests · {setup} setup · Prices confirmed at consultation
                      </p>
                    </>
                  ) : (
                    <>
                      <h3 className="text-xl font-light mb-3" style={{ color: '#FFF2A8' }}>
                        Select a package above
                      </h3>
                      <p className="text-sm mb-6" style={{ color: 'rgba(255,242,168,0.55)' }}>
                        Choose Essential, Signature, or Luxury to see your total and proceed to
                        booking.
                      </p>
                    </>
                  )}
                  <div className="space-y-3">
                    <button
                      onClick={() => {
                        if (selectedTier) {
                          setShowConsultModal(true)
                        } else {
                          toast.error('Please select a package first')
                        }
                      }}
                      className="block w-full py-3.5 text-center text-[10px] uppercase tracking-widest font-bold rounded-full text-black"
                      style={{
                        background: gold.metallic,
                        boxShadow: `0 6px 24px rgba(212,175,55,0.4)`,
                      }}
                    >
                      Book Consultation
                    </button>
                    <button
                      onClick={() => {
                        if (selectedTier) {
                          setShowEmailModal(true)
                        } else {
                          toast.error('Please select a package first')
                        }
                      }}
                      className="block w-full py-3 text-center text-[10px] uppercase tracking-widest font-medium rounded-full border text-white transition-all hover:bg-white/5"
                      style={{ borderColor: 'rgba(212,175,55,0.35)' }}
                    >
                      Email Quote to Myself
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-6 md:gap-10">
              {[
                'No deposit required to book a consultation',
                'Final price confirmed in writing before any commitment',
                'Full refund if you cancel 30+ days before your event',
              ].map((t) => (
                <p key={t} className="text-[10px] text-foreground/30 uppercase tracking-wider">
                  {t}
                </p>
              ))}
            </div>
          </div>
        </>
      ) : (
        /* BUILD YOUR OWN MODE */
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-16">
          <BuildYourOwn
            guestCount={pax}
            onGuestCountChange={setPax}
            onClose={() => setMode('packages')}
            serviceItems={buildItems}
            serviceCategories={buildCategories}
            serviceName={serviceName}
            serviceId={serviceId || undefined}
            setupType={setup}
            initialCart={packageBuildContext?.items || []}
            packageId={packageBuildContext?.packageId || null}
            packageName={packageBuildContext?.packageName || null}
            lockSetupType={Boolean(packageBuildContext)}
          />
        </div>
      )}

      {/* ─── EMAIL QUOTE MODAL (UPDATED WITH VALIDATION) ─── */}
      <AnimatePresence>
        {showEmailModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowEmailModal(false)}
          >
            <motion.div
              initial={{ y: 40, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 40, scale: 0.97 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[85vh] flex flex-col rounded-2xl overflow-hidden bg-background border"
              style={{ borderColor: gold.border }}
            >
              <div className="h-px w-full flex-shrink-0" style={{ background: gold.metallic }} />
              <div className="p-6 md:p-8 flex-1 min-h-0 overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p
                      className="text-[9px] uppercase tracking-[0.3em] mb-1"
                      style={{ color: gold.light }}
                    >
                      {selectedTier ? TIER_CONFIG[selectedTier].label : 'Your'} Package
                    </p>
                    <h3 className="text-lg font-light text-foreground">Email Your Quote</h3>
                  </div>
                  <button
                    onClick={() => setShowEmailModal(false)}
                    className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-foreground/5 transition-colors"
                    style={{ borderColor: gold.border }}
                  >
                    <X size={13} className="text-foreground/50" />
                  </button>
                </div>

                {/* ─── SHOW SELECTED PACKAGE ─── */}
                <div className="mb-4">
                  <p className="text-[9px] uppercase tracking-[0.3em] mb-3 text-foreground/40">
                    Selected Package
                  </p>
                  <div className="bg-foreground/5 rounded-xl p-3 text-center">
                    <p className="font-medium text-foreground">
                      {selectedTier ? TIER_CONFIG[selectedTier].label : 'None'}
                    </p>
                    <p className="text-xs text-foreground/40">
                      KES {activeTotal.toLocaleString()} · {pax} guests · {setup} setup
                    </p>
                  </div>
                </div>

                {/* ─── NAME INPUT ─── */}
                <div className="mb-3">
                  <p className="text-[9px] uppercase tracking-[0.3em] mb-2 text-foreground/40">
                    Your Name *
                  </p>
                  <input
                    type="text"
                    required
                    placeholder="Your full name"
                    value={emailName}
                    onChange={(e) => setEmailName(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                  />
                </div>

                {/* ─── EMAIL INPUT WITH VALIDATION ─── */}
                <div className="mb-5">
                  <p className="text-[9px] uppercase tracking-[0.3em] mb-2 text-foreground/40">
                    Your Email *
                  </p>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={emailAddr}
                    onChange={(e) => {
                      const value = e.target.value
                      setEmailAddr(value)

                      // ─── Real-time validation ───
                      if (value.length > 0) {
                        const validation = validateAndFormatEmail(value)
                        if (!validation.valid) {
                          setEmailError(validation.error || 'Invalid email')
                        } else {
                          setEmailError('')
                        }
                      } else {
                        setEmailError('')
                      }
                    }}
                    className={`w-full bg-transparent border-b py-2.5 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none transition-colors ${
                      emailError
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-foreground/20 focus:border-foreground'
                    }`}
                  />
                  {emailError && <p className="text-red-500 text-xs mt-1">{emailError}</p>}
                </div>

                <button
                  onClick={sendQuoteToEmail}
                  disabled={!selectedTier || !emailAddr || !!emailError || sending}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black disabled:opacity-40"
                  style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
                >
                  {sending ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 0.8 }}
                      className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full"
                    />
                  ) : (
                    <>
                      <Send size={12} /> Send Me This Quote
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── CONSULTATION MODAL (UPDATED WITH VALIDATION) ─── */}
      <AnimatePresence>
        {showConsultModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowConsultModal(false)}
          >
            <motion.div
              initial={{ y: 40, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 40, scale: 0.97 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[95vh] flex flex-col rounded-2xl overflow-hidden bg-background border"
              style={{ borderColor: gold.border }}
            >
              <div className="h-px w-full flex-shrink-0" style={{ background: gold.metallic }} />
              <div className="p-5 md:p-6 flex-1 min-h-0 overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p
                      className="text-[9px] uppercase tracking-[0.3em] mb-1"
                      style={{ color: gold.light }}
                    >
                      {selectedTier ? TIER_CONFIG[selectedTier].label : 'Your'} Package
                    </p>
                    <h3 className="text-lg font-light text-foreground">Book a Consultation</h3>
                  </div>
                  <button
                    onClick={() => setShowConsultModal(false)}
                    className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-foreground/5 transition-colors"
                    style={{ borderColor: gold.border }}
                  >
                    <X size={13} className="text-foreground/50" />
                  </button>
                </div>

                {/* ─── SHOW SELECTED PACKAGE ─── */}
                <div className="mb-3">
                  <div className="bg-foreground/5 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                    <p className="font-medium text-foreground text-sm">
                      {selectedTier ? TIER_CONFIG[selectedTier].label : 'None'}
                    </p>
                    <p className="text-xs text-foreground/40 whitespace-nowrap">
                      KES {activeTotal.toLocaleString()} · {pax} guests · {setup} setup
                    </p>
                  </div>
                </div>

                {/* ─── NAME + PHONE INPUTS ─── */}
                <div className="grid grid-cols-2 gap-3 mb-2.5">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.3em] mb-1.5 text-foreground/40">
                      Your Name *
                    </p>
                    <input
                      type="text"
                      required
                      placeholder="Full name"
                      value={consultName}
                      onChange={(e) => setConsultName(e.target.value)}
                      className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    />
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.3em] mb-1.5 text-foreground/40">
                      Phone *
                    </p>
                    <input
                      type="tel"
                      required
                      placeholder="+254 768 842 000"
                      value={consultPhone}
                      onChange={(e) => setConsultPhone(e.target.value)}
                      className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    />
                  </div>
                </div>

                {/* ─── EMAIL INPUT WITH VALIDATION ─── */}
                <div className="mb-2.5">
                  <p className="text-[9px] uppercase tracking-[0.3em] mb-1.5 text-foreground/40">
                    Your Email *
                  </p>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={consultEmail}
                    onChange={(e) => {
                      const value = e.target.value
                      setConsultEmail(value)
                    }}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                  />
                </div>

                {/* ─── MESSAGE INPUT ─── */}
                <div className="mb-4">
                  <p className="text-[9px] uppercase tracking-[0.3em] mb-1.5 text-foreground/40">
                    Message <span className="text-foreground/30 text-[8px]">(optional)</span>
                  </p>
                  <textarea
                    rows={2}
                    placeholder="Any specific questions or requirements?"
                    value={consultMessage}
                    onChange={(e) => setConsultMessage(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors resize-none"
                  />
                </div>

                <button
                  onClick={sendConsultationRequest}
                  disabled={!selectedTier || !consultName || !consultEmail || sending}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black disabled:opacity-40"
                  style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
                >
                  {sending ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 0.8 }}
                      className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full"
                    />
                  ) : (
                    <>
                      <Calendar size={12} /> Request Consultation
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CUSTOM QUOTE REQUEST MODAL */}
      <AnimatePresence>
        {showCustomQuoteForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowCustomQuoteForm(false)}
          >
            <motion.div
              initial={{ y: 20, scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 20, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm max-h-[85vh] flex flex-col rounded-xl overflow-hidden bg-background border shadow-xl"
              style={{ borderColor: gold.border }}
            >
              <div className="h-0.5 w-full flex-shrink-0" style={{ background: gold.metallic }} />
              <div className="p-5 flex-1 min-h-0 overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p
                      className="text-[8px] uppercase tracking-[0.3em] mb-0.5"
                      style={{ color: gold.light }}
                    >
                      Custom Quote
                    </p>
                    <h3 className="text-base font-light text-foreground">Tell us your vision</h3>
                  </div>
                  <button
                    onClick={() => setShowCustomQuoteForm(false)}
                    className="w-6 h-6 rounded-full border flex items-center justify-center hover:bg-foreground/5 transition-colors"
                    style={{ borderColor: gold.border }}
                  >
                    <X size={11} className="text-foreground/50" />
                  </button>
                </div>
                <form onSubmit={handleCustomQuoteSubmit} className="space-y-3">
                  <input
                    type="text"
                    placeholder="Your name *"
                    value={customQuoteData.name}
                    onChange={(e) => setCustomQuoteData((d) => ({ ...d, name: e.target.value }))}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email address *"
                    value={customQuoteData.email}
                    onChange={(e) => setCustomQuoteData((d) => ({ ...d, email: e.target.value }))}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                  <input
                    type="tel"
                    placeholder="Phone *"
                    required
                    value={customQuoteData.phone}
                    onChange={(e) => setCustomQuoteData((d) => ({ ...d, phone: e.target.value }))}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                  />

                  <div className="relative">
                    <select
                      value={customQuoteData.eventType}
                      onChange={(e) =>
                        setCustomQuoteData((d) => ({
                          ...d,
                          eventType: e.target.value as CustomQuoteEventType,
                        }))
                      }
                      className="w-full bg-background border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors appearance-none cursor-pointer"
                      style={{ background: 'transparent' }}
                    >
                      <option value={serviceSlug} className="bg-background text-foreground">
                        {serviceName}
                      </option>
                      <option value="birthday" className="bg-background text-foreground">
                        Birthday Party
                      </option>
                      <option value="graduation" className="bg-background text-foreground">
                        Graduation
                      </option>
                      <option value="corporate" className="bg-background text-foreground">
                        Corporate Event
                      </option>
                      <option value="picnic" className="bg-background text-foreground">
                        Luxury Picnic
                      </option>
                      <option value="other" className="bg-background text-foreground">
                        Other
                      </option>
                    </select>
                    <ChevronDown
                      size={12}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none"
                    />
                  </div>

                  <div className="relative">
                    <input
                      type="date"
                      min={minDate}
                      value={customQuoteData.eventDate}
                      onChange={(e) =>
                        setCustomQuoteData((d) => ({ ...d, eventDate: e.target.value }))
                      }
                      className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-calendar-picker-indicator]:hover:opacity-100"
                    />
                    <Calendar
                      size={12}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none"
                    />
                  </div>

                  <div className="relative">
                    <input
                      type="number"
                      placeholder="Number of guests"
                      value={customQuoteData.guests === 0 ? '' : customQuoteData.guests}
                      onChange={(e) => {
                        const val = e.target.value
                        setCustomQuoteData((d) => ({
                          ...d,
                          guests: val === '' ? 0 : Number(val),
                        }))
                      }}
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCustomQuoteData((d) => ({
                            ...d,
                            guests: Math.max(0, (d.guests || 0) + 10),
                          }))
                        }
                        className="w-5 h-3 flex items-center justify-center hover:bg-foreground/10 rounded-sm transition-colors"
                      >
                        <Plus size={10} className="text-foreground/40" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCustomQuoteData((d) => ({
                            ...d,
                            guests: Math.max(0, (d.guests || 0) - 10),
                          }))
                        }
                        className="w-5 h-3 flex items-center justify-center hover:bg-foreground/10 rounded-sm transition-colors"
                      >
                        <Minus size={10} className="text-foreground/40" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Colors, theme, must-haves, budget..."
                    value={customQuoteData.message}
                    onChange={(e) => setCustomQuoteData((d) => ({ ...d, message: e.target.value }))}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors resize-none"
                  />

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowCustomQuoteForm(false)}
                      className="flex-1 py-2 rounded-full text-[9px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
                      style={{ borderColor: gold.border }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={customQuoteSending}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-[9px] uppercase tracking-wider font-bold text-black disabled:opacity-50"
                      style={{ background: gold.metallic, boxShadow: `0 4px 12px ${gold.shadow}` }}
                    >
                      {customQuoteSending ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 0.8 }}
                          className="w-3 h-3 border-2 border-black/20 border-t-black rounded-full"
                        />
                      ) : (
                        <>
                          <Send size={10} /> Send Request
                        </>
                      )}
                    </button>
                  </div>
                </form>
                <div
                  className="flex items-center justify-center gap-3 mt-4 pt-2 border-t"
                  style={{ borderColor: gold.border }}
                >
                  <a
                    href="https://wa.me/+254768842000"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[8px] uppercase tracking-wider"
                    style={{ color: gold.light }}
                  >
                    <MessageCircle size={9} /> WhatsApp
                  </a>
                  <span className="text-foreground/20">•</span>
                  <a
                    href="tel:++254768842000"
                    className="flex items-center gap-1 text-[8px] uppercase tracking-wider"
                    style={{ color: gold.light }}
                  >
                    <Phone size={9} /> Call Us
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STICKY BOOKING BAR */}
      <AnimatePresence>
        {showSticky && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed bottom-0 left-0 right-0 z-50 border-t backdrop-blur-xl"
            style={{ borderColor: gold.border, background: 'rgba(10,10,10,0.92)' }}
          >
            <div className="h-px w-full" style={{ background: gold.metallic }} />
            <div className="max-w-6xl mx-auto px-4 md:px-6 py-3.5 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                <div className="hidden sm:flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full animate-pulse"
                    style={{ background: gold.light }}
                  />
                  <span className="text-[9px] uppercase tracking-wider text-white/40">
                    Live pricing
                  </span>
                </div>
                {selectedTier ? (
                  <>
                    <div className="h-4 w-px bg-white/10" />
                    <div>
                      <span className="text-xs font-medium text-white">
                        {TIER_CONFIG[selectedTier].label} Package
                      </span>
                      <span className="text-white/40 mx-2">·</span>
                      <span className="text-xs" style={{ color: gold.light }}>
                        KES <AnimatedPrice value={activeTotal} />
                      </span>
                      <span className="text-white/40 mx-2">·</span>
                      <span className="text-xs text-white/40">{pax} guests</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="h-4 w-px bg-white/10" />
                    <span className="text-xs text-white/40">Select a package to proceed</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => {
                    if (selectedTier) {
                      setShowEmailModal(true)
                    } else {
                      toast.error('Please select a package first')
                    }
                  }}
                  className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-white/5 text-white/60"
                  style={{ borderColor: 'rgba(212,175,55,0.25)' }}
                >
                  <Mail size={10} /> Email
                </button>
                <button
                  onClick={() => {
                    if (selectedTier) {
                      setShowConsultModal(true)
                    } else {
                      toast.error('Please select a package first')
                    }
                  }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
                  style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
                >
                  Book Consultation <ArrowRight size={11} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {showSticky && <div className="h-20" />}
    </div>
  )
}
