'use client'

import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Package,
  CirclePlus,
  Tent,
  Sofa,
  Lamp,
  Flower2,
  X,
  Send,
  Mail,
  Calendar,
  CheckCircle2,
  Crown,
  Eye,
  Users,
  Theater,
  Coffee,
  Info,
  AlertCircle,
  Search,
  MessageCircle,
  Flame,
} from 'lucide-react'
import { toast, Toaster } from 'sonner'
import { BuildableItem, CartItem, SavedQuote } from '@/types/quote'
// ─── Add this import for email validation ───
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { BUDGET_CONVERSATION_COPY } from '@/lib/quoteConversationCopy'
// ─── Add this import for table size setting ───
import { getTableSize } from '@/lib/settings'
// ─── Add this import for the no-photo item fallback ───
import { ItemThumbnail } from './ItemThumbnail'
import { AssistedQuoteRequest } from './AssistedQuoteRequest'
import { sortCatalogItemsByCategoryAndName } from '@/lib/catalogOrdering'
import { readCatalogDraft, writeCatalogDraft } from '@/lib/catalogDraft'
import { clampPublicQuoteItemQuantity, MAX_PUBLIC_QUOTE_ITEM_QUANTITY } from '@/lib/quoteLimits'
// ─── Add this import for quote calculations ───
import {
  calculatePackageItem,
  getDisplayQuantity,
  getItemPriceQuantityLabel,
  getItemPriceUnitLabel,
  getQuantityExplanation,
  isAutoCalculated as isItemAutoCalculated,
} from '@/lib/quoteCalculations'

// ─── Gold palette - NOW USES CSS VARIABLES ────────────────────────────────────
const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

// ─── Default Wedding Items (fallback) ─────────────────────────────────────────
const DEFAULT_WEDDING_ITEMS: BuildableItem[] = [
  {
    id: 1,
    name: 'BLine Tent 20x20',
    category: 'tents',
    sourceTier: 'signature',
    basePrice: 45000,
    unitType: 'each',
    popular: true,
    image: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop',
  },
  {
    id: 2,
    name: 'Chiavari Chair',
    category: 'furniture',
    sourceTier: 'signature',
    basePrice: 350,
    unitType: 'per_guest',
    popular: true,
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  },
  {
    id: 3,
    name: 'Tiffany Chair',
    category: 'furniture',
    sourceTier: 'luxury',
    basePrice: 500,
    unitType: 'per_guest',
    popular: false,
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  },
  {
    id: 4,
    name: 'Round Table',
    category: 'furniture',
    sourceTier: 'essential',
    basePrice: 4000,
    unitType: 'each',
    popular: false,
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  },
  {
    id: 5,
    name: 'Fairy Lights',
    category: 'decor',
    sourceTier: 'essential',
    basePrice: 8000,
    unitType: 'each',
    popular: false,
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop',
  },
  {
    id: 6,
    name: 'Centrepiece',
    category: 'florals',
    sourceTier: 'essential',
    basePrice: 2500,
    unitType: 'each',
    popular: false,
    image: 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop',
  },
  {
    id: 7,
    name: 'Floral Arch',
    category: 'florals',
    sourceTier: 'luxury',
    basePrice: 20000,
    unitType: 'each',
    popular: false,
    image: 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop',
  },
]

// ─── Default Wedding Categories (fallback) ────────────────────────────────────
const DEFAULT_WEDDING_CATEGORIES = [
  { id: 'tents', name: 'Tents & Structures', icon: Tent },
  { id: 'furniture', name: 'Furniture', icon: Sofa },
  { id: 'decor', name: 'Decor & Lighting', icon: Lamp },
  { id: 'florals', name: 'Florals', icon: Flower2 },
]

// ─── Tier source badges - NOW USES CSS VARIABLES ──────────────────────────────
const TIER_CONFIG_BY_SOURCE = {
  essential: { label: 'Essential', color: '#9CA3AF', bg: 'rgba(156,163,175,0.15)', icon: null },
  signature: { label: 'Signature', color: '#3B82F6', bg: 'rgba(59,130,246,0.15)', icon: null },
  luxury: { label: 'Luxury', color: 'var(--gold-light)', bg: 'var(--gold-glow)', icon: Crown },
  standalone: { label: 'Add-on', color: '#8B5CF6', bg: 'rgba(139,92,246,0.15)', icon: CirclePlus },
}

// ─── Helper functions with per_capacity support ────────────────────────────────
// NOTE: getItemQuantity is defined inside the component to access tableSize
// The function is moved inside BuildYourOwn component

// Helper to check if an item should be auto-calculated
// UPDATED: Exclude Cake Table and High Table from auto-calculation
function isAutoCalculatedItem(item: BuildableItem | CartItem): boolean {
  if ('isManual' in item && item.isManual) return false
  const quantityRule = 'quantityRule' in item ? item.quantityRule : undefined
  const defaultAutoCalculate =
    'default_auto_calculate' in item
      ? item.default_auto_calculate !== false
      : 'defaultAutoCalculate' in item
        ? item.defaultAutoCalculate !== false
        : true
  return isItemAutoCalculated({
    quantity_rule: quantityRule || (item.unitType === 'per_guest' ? 'per_guest' : 'fixed'),
    default_auto_calculate: defaultAutoCalculate,
  })
}

// Warning Modal Component
function WarningModal({
  isOpen,
  onClose,
  title,
  message,
  onAction,
  actionLabel,
}: {
  isOpen: boolean
  onClose: () => void
  title: string
  message: React.ReactNode
  onAction?: () => void
  actionLabel?: string
}) {
  if (!isOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="relative w-full max-w-md bg-background rounded-2xl overflow-hidden border"
        style={{ borderColor: gold.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-px w-full" style={{ background: gold.metallic }} />
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle size={20} style={{ color: gold.light }} />
              <h3 className="text-lg font-light text-foreground">{title}</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-foreground/10 transition-colors"
            >
              <X size={16} className="text-foreground/50" />
            </button>
          </div>
          <div className="text-foreground/60 text-sm mb-6">{message}</div>
          <div className="flex gap-3">
            {onAction && actionLabel && (
              <button
                onClick={() => {
                  onAction()
                  onClose()
                }}
                className="flex-1 py-2.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
                style={{ background: gold.metallic }}
              >
                {actionLabel}
              </button>
            )}
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-full text-[10px] uppercase tracking-widest font-medium border"
              style={{ borderColor: gold.border }}
            >
              Got it
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Image Modal Component ───────────────────────────────────────────────────
function ImageModal({
  imageUrl,
  category,
  itemName,
  description,
  price,
  unitPrice,
  quantity,
  quantityRule,
  unitType,
  onClose,
}: {
  imageUrl?: string
  category?: string
  itemName: string
  description?: string
  price: number
  unitPrice: number
  quantity: number
  quantityRule?: string
  unitType?: string
  onClose: () => void
}) {
  const priceUnit = getItemPriceUnitLabel(quantityRule, unitType)
  const quantityLabel = getItemPriceQuantityLabel(quantity, quantityRule, unitType)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="flex max-h-[calc(100dvh-2rem)] w-[min(20rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-background"
        style={{ borderColor: 'rgba(212,175,55,0.3)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-square max-h-[15rem] w-full shrink-0 overflow-hidden bg-foreground/5">
          <ItemThumbnail
            src={imageUrl}
            category={category}
            alt={itemName}
            className="h-full w-full object-contain"
            iconClassName="w-1/4 h-1/4"
          />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors"
          >
            <X size={16} className="text-white" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto p-4">
          <h3 className="mb-2 text-lg font-light">{itemName}</h3>
          {description && (
            <p className="mb-3 text-sm leading-relaxed text-foreground/60">{description}</p>
          )}
          <div className="rounded-lg border p-3" style={{ borderColor: 'var(--gold-border)' }}>
            <p className="text-[9px] uppercase tracking-[0.2em] text-foreground/45">
              Price calculation
            </p>
            <p className="mt-2 text-sm text-foreground/70">
              KES {unitPrice.toLocaleString()} per {priceUnit} × {quantityLabel}
            </p>
            <p className="mt-1 text-base font-medium" style={{ color: 'var(--gold-light)' }}>
              = KES {price.toLocaleString()}
            </p>
          </div>
          <button
            onClick={onClose}
            className="mt-3 w-full rounded-full border border-foreground/20 py-2 text-xs text-foreground/60 transition-colors hover:text-foreground"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Component Props ─────────────────────────────────────────────────────────
interface BuildYourOwnProps {
  guestCount: number
  onGuestCountChange: (count: number) => void
  onClose?: () => void
  serviceItems?: BuildableItem[]
  serviceCategories?: Array<{
    id: string
    name: string
    icon: React.ComponentType<{ size?: number }>
    displayOrder?: number
  }>
  serviceName?: string
  serviceId?: number
  setupType?: string
  onSetupTypeChange?: (type: 'theater' | 'restaurant') => void
  initialCart?: CartItem[]
  packageId?: number | null
  packageName?: string | null
  lockSetupType?: boolean
  minGuestCount?: number
  maxGuestCount?: number
  guestCountStep?: number
}

// ─── Main Component ──────────────────────────────────────────────────────────
export function BuildYourOwn({
  guestCount,
  onGuestCountChange,
  onClose,
  serviceItems = DEFAULT_WEDDING_ITEMS,
  serviceCategories = DEFAULT_WEDDING_CATEGORIES,
  serviceName = 'Wedding',
  serviceId = 1,
  setupType = 'theater',
  onSetupTypeChange,
  initialCart = [],
  packageId = null,
  packageName = null,
  lockSetupType = false,
  minGuestCount = 20,
  maxGuestCount = 500,
  guestCountStep = 50,
}: BuildYourOwnProps) {
  const [cart, setCart] = useState<CartItem[]>(() => initialCart)
  const draftHydratedRef = useRef(false)
  const skipDraftWriteRef = useRef(false)
  const [selectedCategory, setSelectedCategory] = useState(serviceCategories[0]?.id || 'tents')
  const orderedCategories = useMemo(
    () =>
      [...serviceCategories].sort(
        (left, right) =>
          (left.displayOrder ?? Number.MAX_SAFE_INTEGER) -
            (right.displayOrder ?? Number.MAX_SAFE_INTEGER) ||
          left.name.localeCompare(right.name, 'en')
      ),
    [serviceCategories]
  )
  const categoryOrderById = useMemo(
    () =>
      new Map(
        orderedCategories.map((category, index) => [
          category.id,
          category.displayOrder ?? index + 1,
        ])
      ),
    [orderedCategories]
  )
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [showWarningModal, setShowWarningModal] = useState(false)
  const [warningData, setWarningData] = useState<{
    title: string
    message: React.ReactNode
    onAction?: () => void
    actionLabel?: string
  } | null>(null)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [sending, setSending] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [sentQuoteTotal, setSentQuoteTotal] = useState<number | null>(null)
  const [expandedImage, setExpandedImage] = useState<{
    url?: string
    category?: string
    name: string
    description?: string
    price: number
    unitPrice: number
    quantity: number
    quantityRule?: string
    unitType?: string
  } | null>(null)

  // ─── Table Size State (Dynamic from database) ──────────────────────────────
  const [tableSize, setTableSize] = useState(9) // ← ADDED: State for table size

  useEffect(() => {
    if (packageId !== null || initialCart.length > 0) {
      draftHydratedRef.current = true
      return
    }

    const draft = readCatalogDraft(serviceId)
    const draftItems = serviceItems.filter((item) => draft.itemIds.includes(item.id))
    skipDraftWriteRef.current = true
    if (draftItems.length > 0) {
      // Draft hydration is the external-storage synchronization this effect owns.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCart(
        draftItems.map((item) => {
          const quantity = getItemQuantity(item, guestCount)
          return {
            itemId: item.id,
            name: item.name,
            quantity,
            manualQuantity: quantity,
            isManual: false,
            unitPrice: item.basePrice,
            total: item.basePrice * quantity,
            sourceTier: item.sourceTier,
            unitType: item.unitType,
            imageUrl: item.image || null,
            quantityRule: item.quantityRule || 'fixed',
            maxCapacity: item.maxCapacity || 0,
            defaultAutoCalculate: item.default_auto_calculate !== false,
          }
        })
      )
    }
    draftHydratedRef.current = true
  }, [guestCount, initialCart, packageId, serviceId, serviceItems])

  useEffect(() => {
    if (!draftHydratedRef.current || packageId !== null) return
    if (skipDraftWriteRef.current) {
      skipDraftWriteRef.current = false
      return
    }
    writeCatalogDraft(
      serviceId,
      cart.map((item) => item.itemId),
      { serviceSlug: serviceName.toLowerCase().replaceAll(' ', '-'), serviceName },
      cart.map((item) => ({
        itemId: item.itemId,
        name: item.name,
        categoryName: item.categoryName || 'Event styling',
        imageUrl: item.imageUrl || null,
        basePrice: item.basePrice ?? item.unitPrice,
        unitType: item.unitType,
        quantityRule: item.quantityRule || 'fixed',
      }))
    )
  }, [cart, packageId, serviceId, serviceName])

  // ─── Search State ──────────────────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('')

  // ─── Fetch table size from database on mount ────────────────────────────────
  useEffect(() => {
    async function fetchTableSize() {
      try {
        const size = await getTableSize()
        if (size) {
          setTableSize(size)
          console.log(`[BuildYourOwn] Table size set to ${size} guests per table`)
        }
      } catch (error) {
        console.error('Error fetching table size:', error)
        // Fallback to default 9
        setTableSize(9)
      }
    }
    fetchTableSize()
  }, [])

  // ─── Universal Filtered Items with Search ─────────────────────────────────
  const filteredItems = useMemo(() => {
    const categoryItems = sortCatalogItemsByCategoryAndName(
      serviceItems.map((item) => ({
        ...item,
        categoryOrder: categoryOrderById.get(item.category) ?? Number.MAX_SAFE_INTEGER,
      }))
    )
    if (!searchTerm.trim()) {
      return categoryItems.filter((item) => item.category === selectedCategory)
    }

    const searchLower = searchTerm.toLowerCase().trim()
    // Search ALL items across ALL categories, not just the selected one
    return categoryItems.filter(
      (item) =>
        item.name.toLowerCase().includes(searchLower) ||
        (item.description && item.description.toLowerCase().includes(searchLower)) ||
        item.category.toLowerCase().includes(searchLower) ||
        item.sourceTier.toLowerCase().includes(searchLower)
    )
  }, [serviceItems, selectedCategory, searchTerm, categoryOrderById])

  // ─── Search results count for the selected category ──────────────────────
  const categorySearchResults = useMemo(() => {
    if (!searchTerm.trim()) return 0
    return serviceItems.filter(
      (item) =>
        item.category === selectedCategory &&
        (item.name.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
          (item.description &&
            item.description.toLowerCase().includes(searchTerm.toLowerCase().trim())) ||
          item.category.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
          item.sourceTier.toLowerCase().includes(searchTerm.toLowerCase().trim()))
    ).length
  }, [serviceItems, selectedCategory, searchTerm])

  // ─── Check if search has results in any category ─────────────────────────
  const totalSearchResults = useMemo(() => {
    if (!searchTerm.trim()) return 0
    const searchLower = searchTerm.toLowerCase().trim()
    return serviceItems.filter(
      (item) =>
        item.name.toLowerCase().includes(searchLower) ||
        (item.description && item.description.toLowerCase().includes(searchLower)) ||
        item.category.toLowerCase().includes(searchLower) ||
        item.sourceTier.toLowerCase().includes(searchLower)
    ).length
  }, [serviceItems, searchTerm])

  // ─── UPDATED: getItemQuantity with dynamic tableSize ──────────────────────
  function getItemQuantity(item: BuildableItem, guestCount: number): number {
    return calculatePackageItem(
      {
        basePrice: item.basePrice,
        quantityRule: item.quantityRule || 'fixed',
        maxCapacity: item.maxCapacity || 0,
        quantityIncluded: item.quantityIncluded || 1,
        isManualOverride: item.isManualOverride || false,
        manualQuantity: item.manualQuantity || item.quantityIncluded || 1,
        defaultAutoCalculate: item.default_auto_calculate !== false,
      },
      guestCount,
      tableSize
    ).quantity
  }

  // ─── UPDATED: getAutoCalculationExplanation with dynamic tableSize ────────
  function getAutoCalculationExplanation(
    itemName: string,
    guestCount: number,
    quantity: number,
    originalItem?: BuildableItem
  ): string {
    return getQuantityExplanation(quantity, false, undefined, {
      name: originalItem?.name || itemName,
      quantity_rule: originalItem?.quantityRule || 'fixed',
      max_capacity: originalItem?.maxCapacity || 0,
    })
  }

  // Local setup type state
  const [localSetupType, setLocalSetupType] = useState<'theater' | 'restaurant'>(
    setupType as 'theater' | 'restaurant'
  )

  // Handle setup type change
  const handleSetupTypeChange = (newType: 'theater' | 'restaurant') => {
    setLocalSetupType(newType)
    if (onSetupTypeChange) {
      onSetupTypeChange(newType)
    }
  }

  // Add item to cart
  const addToCart = useCallback(
    (item: BuildableItem) => {
      const quantity = getItemQuantity(item, guestCount)
      const existingIndex = cart.findIndex((c) => c.itemId === item.id)

      if (existingIndex < 0 && packageId !== null) {
        const packageSeed = initialCart.find((cartItem) => cartItem.itemId === item.id)
        if (packageSeed) {
          setCart([...cart, packageSeed])
          toast.success(`Restored ${item.name} from ${packageName || 'the package'}`)
          return
        }
      }

      if (existingIndex >= 0) {
        const updated = [...cart]
        updated[existingIndex].quantity = clampPublicQuoteItemQuantity(
          updated[existingIndex].quantity + quantity
        )
        updated[existingIndex].total =
          updated[existingIndex].unitPrice * updated[existingIndex].quantity
        setCart(updated)
      } else {
        setCart([
          ...cart,
          {
            itemId: item.id,
            name: item.name,
            quantity: quantity,
            manualQuantity: quantity, // ← NEW: Initialize manualQuantity
            isManual: false, // ← NEW: Initialize isManual
            unitPrice: item.basePrice,
            total: item.basePrice * quantity,
            sourceTier: item.sourceTier,
            unitType: item.unitType,
            imageUrl: item.image || null,
            quantityRule: item.quantityRule || 'fixed',
            maxCapacity: item.maxCapacity || 0,
            defaultAutoCalculate: item.default_auto_calculate !== false,
          },
        ])
      }
      toast.success(`Added ${item.name} to your build`)
    },
    [cart, guestCount, initialCart, packageId, packageName]
  )

  // Remove item from cart
  const removeFromCart = useCallback(
    (itemId: number) => {
      setCart(cart.filter((c) => c.itemId !== itemId))
      toast.info('Item removed')
    },
    [cart]
  )

  // Update quantity with warning modal instead of toast
  const updateQuantity = useCallback(
    (itemId: number, newQuantity: number, cartItem: CartItem) => {
      if (cartItem.packageManagedQuantity) return
      // Find the original item to get its properties
      const originalItem = serviceItems.find((i) => i.id === itemId)
      if (!originalItem) return

      // Check if this item should be auto-calculated
      const isAutoCalculated = isAutoCalculatedItem(originalItem)

      // Calculate the correct quantity for this guest count
      const correctQuantity = getItemQuantity(originalItem, guestCount)

      // If it's an auto-calculated item and user is trying to change it
      if (isAutoCalculated && newQuantity !== correctQuantity) {
        const explanation = getAutoCalculationExplanation(
          cartItem.name,
          guestCount,
          correctQuantity,
          originalItem
        )

        setWarningData({
          title: `${cartItem.name}`,
          message: (
            <div className="space-y-2">
              <p>{explanation}</p>
              <p className="text-foreground/50 text-xs">Quantity cannot be manually adjusted.</p>
              <p className="text-foreground/50 text-xs">
                Adjust the guest count above to change this quantity automatically.
              </p>
            </div>
          ),
          actionLabel: 'Got it',
          onAction: () => {},
        })
        setShowWarningModal(true)
        return
      }

      // For non-auto-calculated items, allow normal changes
      if (newQuantity <= 0) {
        removeFromCart(itemId)
        return
      }
      const safeQuantity = clampPublicQuoteItemQuantity(newQuantity)
      setCart(
        cart.map((c) => {
          if (c.itemId === itemId) {
            return {
              ...c,
              quantity: safeQuantity,
              manualQuantity: safeQuantity,
              isManual: true, // ← NEW: Set isManual to true
              total: c.unitPrice * safeQuantity,
            }
          }
          return c
        })
      )
    },
    [cart, guestCount, removeFromCart, serviceItems]
  )

  // When guest count changes, update all auto-calculated items in cart.
  // Adjusted during render (React's documented pattern for syncing state to a
  // changed prop) rather than in an effect, since cart holds the derived
  // quantity/total and can't just be recomputed at read time.
  const [prevGuestCount, setPrevGuestCount] = useState(guestCount)
  if (guestCount !== prevGuestCount) {
    setPrevGuestCount(guestCount)

    const updatedCart = cart.map((cartItem) => {
      const originalItem = serviceItems.find((i) => i.id === cartItem.itemId)
      if (originalItem && isAutoCalculatedItem(cartItem) && !cartItem.isManual) {
        const quantitySource: BuildableItem = {
          ...originalItem,
          quantityIncluded: cartItem.quantityIncluded,
          default_auto_calculate:
            cartItem.defaultAutoCalculate ?? originalItem.default_auto_calculate,
        }
        const newQuantity = getItemQuantity(quantitySource, guestCount)
        if (cartItem.quantity !== newQuantity) {
          return {
            ...cartItem,
            quantity: newQuantity,
            manualQuantity: newQuantity,
            total: cartItem.unitPrice * newQuantity,
          }
        }
      }
      return cartItem
    })
    const hasChanges = updatedCart.some((item, i) => item !== cart[i])

    if (hasChanges) {
      setCart(updatedCart)
      // Show modal notification instead of toast
      setWarningData({
        title: 'Guest Count Updated',
        message: (
          <div className="space-y-2">
            <p>
              Guest count updated to <strong>{guestCount}</strong> guests.
            </p>
            <p>
              Auto-calculated items (chairs, tables, tents, centrepieces) have been updated
              automatically.
            </p>
            <p className="text-foreground/50 text-xs">
              Review your cart below to confirm quantities.
            </p>
          </div>
        ),
        actionLabel: 'Review Cart',
        onAction: () => {
          document.getElementById('cart-section')?.scrollIntoView({ behavior: 'smooth' })
        },
      })
      setShowWarningModal(true)
    }
  }

  // Calculate total
  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.total, 0)
  }, [cart])

  const grandTotal = cartTotal

  // Generate unique token for saved quote
  const generateToken = () => {
    return 'qt_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10)
  }

  // Save quote to localStorage and generate private link
  const saveQuote = useCallback(
    async (customerEmail: string, customerName: string) => {
      const token = generateToken()
      const quoteData: SavedQuote = {
        id: token,
        token: token,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        customerEmail: customerEmail,
        customerName: customerName,
        items: cart,
        guestCount: guestCount,
        total: grandTotal,
        viewedCount: 0,
        pdfDownloaded: false,
      }

      const savedQuotes = JSON.parse(localStorage.getItem('savedBuildQuotes') || '[]')
      savedQuotes.push(quoteData)
      localStorage.setItem('savedBuildQuotes', JSON.stringify(savedQuotes))

      const privateLink = `${window.location.origin}/quote/build/${token}`

      return { token, privateLink, quoteData }
    },
    [cart, grandTotal, guestCount]
  )

  // Handle email send - Now saves to database with setup_type
  const handleSendQuote = async (e: React.FormEvent) => {
    e.preventDefault()

    // ─── Validate email before submitting ──────────────────────────────────────
    const emailValidation = validateAndFormatEmail(email)
    if (!emailValidation.valid || !emailValidation.formattedEmail) {
      toast.error(emailValidation.error || 'Please enter a valid email address')
      return
    }

    // Use the formatted email - now guaranteed to be defined
    const formattedEmail = emailValidation.formattedEmail

    setSending(true)
    try {
      const token = generateToken()
      const expiresAt = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString()

      // Save the selected package context so the server can validate package-linked quantities.
      const response = await fetch('/api/save-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: token,
          customer_name: name,
          customer_email: formattedEmail,
          customer_phone: null,
          service_id: serviceId,
          package_id: packageId,
          quote_type: 'build_your_own',
          guest_count: guestCount,
          items_snapshot: cart,
          total_price: grandTotal,
          expires_at: expiresAt,
          setup_type: localSetupType,
          transport: {
            status: 'not_included',
            amount: 0,
            note: '',
          },
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save quote')
      }

      const savedResponse = (await response.json()) as {
        quote?: { token?: string; expires_at?: string }
        email_sent?: boolean
      }
      const savedToken = savedResponse.quote?.token || token
      const savedExpiry = savedResponse.quote?.expires_at || expiresAt

      if (!savedResponse.email_sent) {
        toast.error(
          'Your quote was saved, but the email could not be sent. Your cart is still here; please contact us before submitting again.'
        )
        return
      }

      setSentQuoteTotal(grandTotal)
      setCart([])
      if (packageId === null) writeCatalogDraft(serviceId, [])

      try {
        const quoteData: SavedQuote = {
          id: savedToken,
          token: savedToken,
          createdAt: new Date().toISOString(),
          expiresAt: savedExpiry,
          customerEmail: formattedEmail,
          customerName: name,
          items: cart,
          guestCount: guestCount,
          total: grandTotal,
          viewedCount: 0,
          pdfDownloaded: false,
        }

        const savedQuotes = JSON.parse(localStorage.getItem('savedBuildQuotes') || '[]')
        savedQuotes.push(quoteData)
        localStorage.setItem('savedBuildQuotes', JSON.stringify(savedQuotes))
      } catch (error) {
        console.error('Error saving quote backup to local storage:', error)
      }

      setShowSuccess(true)
      toast.success(`Quote saved! Check your email for the details.`)
    } catch (error) {
      console.error('Error saving quote:', error)
      toast.error('Failed to save quote. Please try again.')
    } finally {
      setSending(false)
    }
  }

  // Reset and close
  const resetAndClose = () => {
    setCart([])
    setShowEmailModal(false)
    setShowSuccess(false)
    setSentQuoteTotal(null)
    setEmail('')
    setName('')
    setSearchTerm('')
    setSelectedCategory(serviceCategories[0]?.id || 'tents')
    setLocalSetupType(setupType as 'theater' | 'restaurant')
    if (onClose) onClose()
  }

  // Guest count adjustment handlers
  const increaseGuests = () => {
    onGuestCountChange(Math.min(maxGuestCount, guestCount + guestCountStep))
  }

  const decreaseGuests = () => {
    onGuestCountChange(Math.max(minGuestCount, guestCount - guestCountStep))
  }

  // Get image URL for an item, if it has one
  const getImageForItem = (itemName: string): string | undefined => {
    return serviceItems.find((i) => i.name === itemName)?.image
  }

  return (
    <div className="w-full max-w-full overflow-hidden">
      <Toaster position="top-center" richColors />

      {/* Warning Modal */}
      <AnimatePresence>
        {showWarningModal && warningData && (
          <WarningModal
            isOpen={showWarningModal}
            onClose={() => {
              setShowWarningModal(false)
              setWarningData(null)
            }}
            title={warningData.title}
            message={warningData.message}
            onAction={warningData.onAction}
            actionLabel={warningData.actionLabel}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <div
        className="mb-6 rounded-xl border p-4"
        style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.04)' }}
      >
        <div
          className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em]"
          style={{ color: gold.light }}
        >
          <Info size={12} /> Transport policy
        </div>
        <p className="mt-2 text-sm leading-6 text-foreground/60">
          Transport is not included in self-service quotes. After the venue and delivery details are
          confirmed, our team will prepare a separate transport quote.
        </p>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b"
        style={{ borderColor: gold.border }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: gold.metallic }}
          >
            <Package size={14} className="text-black" />
          </div>
          <div>
            <h3 className="text-lg font-light text-foreground">Build Your {serviceName} Package</h3>
            <p className="text-[10px] text-foreground/40">
              Select items from our {serviceName.toLowerCase()} collection
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-foreground/10 transition-colors flex-shrink-0"
          >
            <X size={16} className="text-foreground/50" />
          </button>
        )}
      </div>
      {packageName && (
        <div
          className="mb-4 rounded-lg border p-3 text-sm text-foreground/60"
          style={{ borderColor: gold.border }}
        >
          Customizing <strong className="text-foreground">{packageName}</strong>. Included items for
          this setup are preloaded; add or remove items below.
        </div>
      )}

      {/* Guest count control */}
      <div
        className="mb-4 p-4 rounded-xl border w-full overflow-hidden"
        style={{ borderColor: gold.border, background: gold.glow }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users size={14} className="text-foreground/40 flex-shrink-0" />
            <span className="text-sm text-foreground/60">Guest Count:</span>
            <span className="text-lg font-light" style={{ color: gold.light }}>
              {guestCount}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={decreaseGuests}
              aria-label="Decrease guest count"
              disabled={guestCount <= minGuestCount}
              className="w-8 h-8 rounded-full flex items-center justify-center border transition-all hover:border-amber-500/40 flex-shrink-0"
              style={{ borderColor: gold.border }}
            >
              <Minus size={14} className="text-foreground/60" />
            </button>
            <button
              onClick={increaseGuests}
              aria-label="Increase guest count"
              disabled={guestCount >= maxGuestCount}
              className="w-8 h-8 rounded-full flex items-center justify-center border transition-all hover:border-amber-500/40 flex-shrink-0"
              style={{ borderColor: gold.border }}
            >
              <Plus size={14} className="text-foreground/60" />
            </button>
          </div>
        </div>
        <p className="text-[9px] text-foreground/30 mt-2">
          Adjust guest count to update per-guest item quantities
        </p>
      </div>

      {lockSetupType ? (
        <div className="mb-6 flex items-center gap-2 text-xs text-foreground/50">
          {localSetupType === 'theater' ? <Theater size={14} /> : <Coffee size={14} />}
          Setup locked to {localSetupType === 'theater' ? 'Theater' : 'Restaurant'} for this
          package.
        </div>
      ) : (
        /* Setup Type Selector - Theater vs Restaurant - RESPONSIVE */
        <div className="mb-6 w-full overflow-hidden">
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => handleSetupTypeChange('theater')}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-xs sm:text-sm font-medium transition-all w-full ${
                localSetupType === 'theater' ? 'text-black' : 'text-foreground/40 border'
              }`}
              style={
                localSetupType === 'theater'
                  ? { background: gold.metallic }
                  : { borderColor: gold.border }
              }
            >
              <Theater size={16} className="flex-shrink-0" />
              <span> Theater Style</span>
              <span className="text-[8px] hidden sm:inline opacity-60">Rows facing forward</span>
            </button>
            <button
              onClick={() => handleSetupTypeChange('restaurant')}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-xs sm:text-sm font-medium transition-all w-full ${
                localSetupType === 'restaurant' ? 'text-black' : 'text-foreground/40 border'
              }`}
              style={
                localSetupType === 'restaurant'
                  ? { background: gold.metallic }
                  : { borderColor: gold.border }
              }
            >
              <Coffee size={16} className="flex-shrink-0" />
              <span> Restaurant Style</span>
              <span className="text-[8px] hidden sm:inline opacity-60">Tables for dining</span>
            </button>
          </div>
          <p className="text-[9px] text-foreground/30 text-center mt-2">
            {localSetupType === 'theater'
              ? 'Theater setup: Chairs only arranged in rows'
              : 'Restaurant setup: Tables with chairs for dining'}
          </p>
        </div>
      )}

      {/* ─── SEARCH BAR - Centered and Compact ─── */}
      <div className="mb-4 max-w-md mx-auto w-full">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
          />
          <input
            type="text"
            placeholder="Search all items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent border-b border-foreground/20 py-2 pl-9 pr-8 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-foreground/30 hover:text-foreground/60 transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>
        {searchTerm && (
          <p className="text-[9px] text-foreground/30 text-center mt-1">
            Found {totalSearchResults} item{totalSearchResults !== 1 ? 's' : ''} across all
            categories
            {selectedCategory &&
              ` (${categorySearchResults} in "${serviceCategories.find((c) => c.id === selectedCategory)?.name || selectedCategory}")`}
          </p>
        )}
      </div>

      {/* ─── MAIN GRID - FULLY RESPONSIVE ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6 w-full overflow-hidden">
        {/* Left: Categories - visible grid on small and medium screens, sidebar on large screens */}
        <div className="lg:col-span-1">
          <div className="flex items-center justify-between mb-2 lg:mb-3">
            <p className="text-[10px] uppercase tracking-wider text-foreground/40">
              Browse categories
            </p>
            <span className="text-[9px] text-foreground/30 lg:hidden">
              {serviceCategories.length} available
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:flex lg:flex-col gap-2 lg:gap-1 pb-1 lg:pb-0">
            {orderedCategories.map((cat, categoryIndex) => {
              const isActive = selectedCategory === cat.id
              const CategoryIcon = cat.icon
              // Count items in this category (or search results in this category)
              const countInCategory = searchTerm
                ? serviceItems.filter(
                    (item) =>
                      item.category === cat.id &&
                      (item.name.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
                        (item.description &&
                          item.description
                            .toLowerCase()
                            .includes(searchTerm.toLowerCase().trim())) ||
                        item.category.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
                        item.sourceTier.toLowerCase().includes(searchTerm.toLowerCase().trim()))
                  ).length
                : serviceItems.filter((item) => item.category === cat.id).length

              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id)
                    setSearchTerm('')
                  }}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-left transition-all duration-200 min-w-0 w-full ${
                    isActive ? 'bg-foreground/10 border' : 'hover:bg-foreground/5'
                  }`}
                  style={isActive ? { borderColor: gold.border, background: gold.glow } : {}}
                >
                  <span
                    className={`shrink-0 ${isActive ? 'text-foreground' : 'text-foreground/40'}`}
                  >
                    <CategoryIcon size={14} />
                  </span>
                  <span
                    className={`text-xs font-medium flex-1 ${isActive ? 'text-foreground' : 'text-foreground/60'}`}
                  >
                    {categoryIndex + 1}. {cat.name}
                  </span>
                  <span className="text-[9px] text-foreground/30">{countInCategory}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Center: Items Grid - RESPONSIVE */}
        <div className="lg:col-span-2">
          <div className="grid gap-3 max-h-[500px] overflow-y-auto pr-1 lg:pr-2">
            {filteredItems.length === 0 ? (
              <div className="text-center py-12 col-span-full">
                <Package size={32} className="mx-auto text-foreground/20 mb-2" />
                <p className="text-sm text-foreground/40">No items found</p>
                {searchTerm && (
                  <p className="text-xs text-foreground/30 mt-1">
                    Try adjusting your search term or browse a different category
                  </p>
                )}
              </div>
            ) : (
              filteredItems.map((item) => {
                const tierConfig =
                  TIER_CONFIG_BY_SOURCE[item.sourceTier as keyof typeof TIER_CONFIG_BY_SOURCE] ||
                  TIER_CONFIG_BY_SOURCE.standalone
                const isInCart = cart.some((c) => c.itemId === item.id)
                const quantity = getItemQuantity(item, guestCount)
                const totalPrice = item.basePrice * quantity

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 rounded-xl border transition-all hover:border-amber-500/30 gap-3 sm:gap-2 w-full overflow-hidden"
                    style={{
                      borderColor: isInCart ? gold.light : gold.border,
                      background: gold.glow,
                    }}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0 w-full sm:w-auto">
                      {/* Thumbnail */}
                      <div
                        className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 cursor-pointer group"
                        onClick={() =>
                          setExpandedImage({
                            url: item.image,
                            category: item.category,
                            name: item.name,
                            description: item.description,
                            price: totalPrice,
                            unitPrice: item.basePrice,
                            quantity,
                            quantityRule: item.quantityRule,
                            unitType: item.unitType,
                          })
                        }
                      >
                        <ItemThumbnail
                          src={item.image}
                          category={item.category}
                          alt={item.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                          iconClassName="w-1/2 h-1/2"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Eye size={14} className="text-white" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-medium text-foreground truncate">
                            {item.name}
                          </span>
                          {item.sourceTier !== 'standalone' && (
                            <span
                              className="text-[8px] px-2 py-0.5 rounded-full font-medium flex-shrink-0"
                              style={{ background: tierConfig.bg, color: tierConfig.color }}
                            >
                              {tierConfig.label}
                            </span>
                          )}
                          {item.popular && (
                            <span
                              className="text-[8px] px-2 py-0.5 rounded-full font-medium flex-shrink-0"
                              style={{ background: gold.light + '20', color: gold.light }}
                            >
                              <span className="inline-flex items-center gap-1">
                                <Flame size={10} aria-hidden="true" />
                                Popular
                              </span>
                            </span>
                          )}
                          {isAutoCalculatedItem(item) && (
                            <span
                              className="text-[8px] px-2 py-0.5 rounded-full font-medium flex-shrink-0"
                              style={{ background: gold.glow, color: gold.light }}
                            >
                              Auto
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-foreground/40 truncate">
                          KES {item.basePrice.toLocaleString()} per{' '}
                          {getItemPriceUnitLabel(item.quantityRule, item.unitType)}
                        </p>
                        <p className="text-[9px] text-foreground/30 mt-0.5 truncate">
                          Qty:{' '}
                          {getItemPriceQuantityLabel(quantity, item.quantityRule, item.unitType)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 flex-shrink-0 w-full sm:w-auto justify-between sm:justify-start">
                      <p
                        className="text-sm font-medium whitespace-nowrap"
                        style={{ color: gold.light }}
                      >
                        KES {totalPrice.toLocaleString()}
                      </p>
                      <button
                        onClick={() => addToCart(item)}
                        disabled={isInCart}
                        className={`px-3 py-1 rounded-full text-[9px] uppercase tracking-wider font-bold transition-all whitespace-nowrap ${
                          isInCart
                            ? 'bg-foreground/10 text-foreground/30 cursor-not-allowed'
                            : 'text-black hover:scale-105'
                        }`}
                        style={!isInCart ? { background: gold.metallic } : {}}
                      >
                        {isInCart ? 'Added' : 'Add'}
                      </button>
                    </div>
                  </motion.div>
                )
              })
            )}
          </div>
        </div>

        {/* Right: Cart - RESPONSIVE - REMOVED LIVE TICKER */}
        <div className="lg:col-span-1">
          <div
            id="cart-section"
            className="rounded-xl border p-4 sticky top-24 w-full overflow-hidden"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <div
              className="flex items-center gap-2 mb-4 pb-3 border-b w-full"
              style={{ borderColor: gold.border }}
            >
              <ShoppingCart size={14} className="text-foreground/50 flex-shrink-0" />
              <span className="text-xs font-medium text-foreground">Your Build</span>
              <span className="text-[10px] text-foreground/40 ml-auto flex-shrink-0">
                {cart.length} items
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-8 w-full">
                <Package size={32} className="mx-auto text-foreground/20 mb-2" />
                <p className="text-xs text-foreground/40">No items added yet</p>
                <p className="text-[10px] text-foreground/30">
                  Click &ldquo;Add&rdquo; on items you want
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-3 max-h-[300px] overflow-y-auto mb-4 pr-1 w-full overflow-x-hidden">
                  {cart.map((item) => {
                    const tierConfig =
                      TIER_CONFIG_BY_SOURCE[
                        item.sourceTier as keyof typeof TIER_CONFIG_BY_SOURCE
                      ] || TIER_CONFIG_BY_SOURCE.standalone
                    const itemImage = getImageForItem(item.name)
                    const originalItem = serviceItems.find((i) => i.id === item.itemId)
                    const followsItemRule = isAutoCalculatedItem(item)
                    const quantityIsLocked = followsItemRule || Boolean(item.packageManagedQuantity)
                    const correctQuantity =
                      followsItemRule && originalItem
                        ? getItemQuantity(originalItem, guestCount)
                        : item.quantity
                    const isCorrect = correctQuantity === item.quantity

                    // ─── Calculate display quantity ────────────────────────────
                    const displayQuantity = getDisplayQuantity(
                      item.quantity,
                      item.isManual || false,
                      item.manualQuantity
                    )

                    // ─── Check if auto-calculated ──────────────────────────────
                    const quantityModeLabel = item.isManual
                      ? item.packageManagedQuantity
                        ? 'package override'
                        : 'manually set'
                      : followsItemRule
                        ? `based on ${guestCount} guests`
                        : 'package quantity'

                    return (
                      <div
                        key={item.itemId}
                        className="flex flex-col gap-2 pb-3 border-b border-foreground/10 w-full overflow-hidden"
                      >
                        <div className="flex items-start gap-2 w-full min-w-0">
                          <div
                            className="relative w-10 h-10 rounded-md overflow-hidden flex-shrink-0 cursor-pointer group"
                            onClick={() =>
                              setExpandedImage({
                                url: itemImage,
                                category: originalItem?.category,
                                name: item.name,
                                description: originalItem?.description,
                                price: item.total,
                                unitPrice: item.unitPrice,
                                quantity: item.quantity,
                                quantityRule: item.quantityRule,
                                unitType: item.unitType,
                              })
                            }
                          >
                            <ItemThumbnail
                              src={itemImage}
                              category={originalItem?.category}
                              alt={item.name}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                              iconClassName="w-1/2 h-1/2"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye size={10} className="text-white" />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 w-full">
                            <div className="flex flex-col w-full">
                              <div className="flex flex-wrap items-start justify-between gap-1 w-full">
                                <div className="flex items-center gap-1 flex-wrap flex-1 min-w-0">
                                  <span className="text-xs text-foreground font-medium break-words">
                                    {item.name}
                                  </span>
                                  {followsItemRule && (
                                    <div className="relative group/tooltip inline-flex flex-shrink-0">
                                      <Info size={10} className="text-foreground/30 cursor-help" />
                                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded text-[9px] whitespace-nowrap bg-black/80 text-white opacity-0 group-hover/tooltip:opacity-100 transition-opacity pointer-events-none z-50">
                                        {getAutoCalculationExplanation(
                                          item.name,
                                          guestCount,
                                          correctQuantity,
                                          originalItem
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  {item.sourceTier !== 'standalone' && (
                                    <span
                                      className="text-[8px] px-1.5 py-0.5 rounded-full"
                                      style={{ background: tierConfig.bg, color: tierConfig.color }}
                                    >
                                      {tierConfig.label}
                                    </span>
                                  )}
                                  <button
                                    onClick={() => removeFromCart(item.itemId)}
                                    className="text-foreground/30 hover:text-red-500 transition-colors flex-shrink-0"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pl-12 w-full min-w-0">
                          <div className="flex items-center gap-1 flex-wrap min-w-0">
                            {quantityIsLocked ? (
                              <div className="flex items-center gap-1 flex-wrap min-w-0">
                                <span className="text-xs text-foreground/60">
                                  {displayQuantity}
                                </span>
                                <span className="text-[8px] text-foreground/30 italic whitespace-nowrap">
                                  ({quantityModeLabel})
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() =>
                                    updateQuantity(item.itemId, item.quantity - 1, item)
                                  }
                                  className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-foreground/10 transition-colors flex-shrink-0"
                                >
                                  <Minus size={10} className="text-foreground/50" />
                                </button>
                                <span className="text-xs text-foreground/60 min-w-[20px] text-center">
                                  {displayQuantity}
                                </span>
                                <button
                                  onClick={() =>
                                    updateQuantity(item.itemId, item.quantity + 1, item)
                                  }
                                  disabled={item.quantity >= MAX_PUBLIC_QUOTE_ITEM_QUANTITY}
                                  aria-label={`Increase ${item.name} quantity`}
                                  className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-foreground/10 transition-colors flex-shrink-0"
                                >
                                  <Plus size={10} className="text-foreground/50" />
                                </button>
                              </div>
                            )}
                          </div>
                          <p
                            className="text-xs font-medium whitespace-nowrap flex-shrink-0"
                            style={{ color: gold.light }}
                          >
                            {item.total.toLocaleString()}
                          </p>
                        </div>

                        {followsItemRule && !isCorrect && (
                          <div className="text-[9px] text-amber-500/80 pl-12 mt-1 w-full">
                            Should be {correctQuantity} for {guestCount} guests.
                            <button
                              onClick={() => {
                                if (originalItem) {
                                  const newQuantity = getItemQuantity(originalItem, guestCount)
                                  setCart(
                                    cart.map((c) => {
                                      if (c.itemId === item.itemId) {
                                        return {
                                          ...c,
                                          quantity: newQuantity,
                                          manualQuantity: newQuantity,
                                          isManual: false,
                                          total: c.unitPrice * newQuantity,
                                        }
                                      }
                                      return c
                                    })
                                  )
                                  setWarningData({
                                    title: 'Quantity Updated',
                                    message: `${item.name} updated to ${newQuantity} for ${guestCount} guests.`,
                                    actionLabel: 'Got it',
                                    onAction: () => {},
                                  })
                                  setShowWarningModal(true)
                                }
                              }}
                              className="underline ml-1 hover:text-amber-600 transition-colors"
                            >
                              Update now
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                <div className="pt-3 border-t w-full" style={{ borderColor: gold.border }}>
                  <div className="flex justify-between items-center mb-4 w-full">
                    <span className="text-sm text-foreground/60">Total</span>
                    <span
                      className="text-lg font-light whitespace-nowrap"
                      style={{ color: gold.light }}
                    >
                      {cartTotal.toLocaleString()}
                    </span>
                  </div>
                  <p className="mb-4 text-xs leading-5 text-foreground/50">
                    {BUDGET_CONVERSATION_COPY}
                  </p>
                  <button
                    onClick={() => setShowEmailModal(true)}
                    className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
                    style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
                  >
                    Email Me This Quote
                  </button>
                  <div
                    className="mt-4 rounded-2xl border p-4 text-left"
                    style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.04)' }}
                  >
                    <p
                      className="text-[10px] uppercase tracking-[0.25em]"
                      style={{ color: gold.light }}
                    >
                      Need help?
                    </p>
                    <p className="mt-2 text-sm font-light text-foreground">
                      Let our team build the first version for you.
                    </p>
                    <p className="mt-2 text-xs leading-5 text-foreground/55">
                      We can review what you&apos;ve selected and create a quote around your plan.
                    </p>
                    <div className="mt-4">
                      <AssistedQuoteRequest
                        eventType={serviceName}
                        serviceId={serviceId}
                        guestCount={guestCount}
                        requestedItems={cart}
                        buttonLabel="Request a custom quote"
                        compact
                        emphasis="strong"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Image Expand Modal */}
      <AnimatePresence>
        {expandedImage && (
          <ImageModal
            imageUrl={expandedImage.url}
            category={expandedImage.category}
            itemName={expandedImage.name}
            description={expandedImage.description}
            price={expandedImage.price}
            unitPrice={expandedImage.unitPrice}
            quantity={expandedImage.quantity}
            quantityRule={expandedImage.quantityRule}
            unitType={expandedImage.unitType}
            onClose={() => setExpandedImage(null)}
          />
        )}
      </AnimatePresence>

      {/* Email Modal */}
      <AnimatePresence>
        {showEmailModal && !showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowEmailModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl overflow-hidden bg-background border"
              style={{ borderColor: gold.border }}
            >
              <div className="h-px w-full" style={{ background: gold.metallic }} />
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p
                      className="text-[9px] uppercase tracking-[0.3em] mb-1"
                      style={{ color: gold.light }}
                    >
                      Save Your Build
                    </p>
                    <h3 className="text-lg font-light text-foreground">
                      Get your private quote link
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowEmailModal(false)}
                    className="p-1 rounded-full hover:bg-foreground/10"
                  >
                    <X size={16} className="text-foreground/50" />
                  </button>
                </div>

                <form onSubmit={handleSendQuote} className="space-y-4">
                  <input
                    type="text"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                  <input
                    type="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    required
                  />

                  <div className="bg-foreground/5 rounded-xl p-3">
                    <p className="text-[10px] text-foreground/40 mb-1">Quote Summary</p>
                    <div className="flex justify-between text-sm">
                      <span>{cart.length} items</span>
                      <span style={{ color: gold.light }}>KES {cartTotal.toLocaleString()}</span>
                    </div>
                    <p className="flex items-center gap-1 text-[9px] text-foreground/30 mt-2">
                      <CheckCircle2 size={11} aria-hidden="true" />
                      Private link sent to your email
                    </p>
                    <p className="flex items-center gap-1 text-[9px] text-foreground/30">
                      <CheckCircle2 size={11} aria-hidden="true" />
                      Valid for 15 days
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black disabled:opacity-50"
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
                        <Send size={12} /> Send Me This Quote & Get Private Link
                      </>
                    )}
                  </button>
                </form>

                <p className="text-[9px] text-foreground/30 text-center mt-4">
                  We&apos;ll email you a private link to view, edit, or share your quote.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Modal */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl overflow-hidden bg-background border text-center"
              style={{ borderColor: gold.border }}
            >
              <div className="h-px w-full" style={{ background: gold.metallic }} />
              <div className="p-6 relative">
                <button
                  onClick={resetAndClose}
                  aria-label="Close"
                  className="absolute top-4 right-4 w-8 h-8 rounded-full border flex items-center justify-center hover:bg-foreground/5 transition-colors"
                  style={{ borderColor: gold.border }}
                >
                  <X size={13} className="text-foreground/50" />
                </button>
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                  style={{ background: gold.glow }}
                >
                  <CheckCircle2 size={32} style={{ color: gold.light }} />
                </div>
                <h3 className="text-xl font-light text-foreground mb-2">Quote Saved!</h3>
                <p className="text-sm text-foreground/60 mb-1">
                  We&apos;ve sent your quote to <span className="text-foreground">{email}</span>
                </p>
                <p className="text-xs text-foreground/40 mb-5">
                  Check your inbox to view, edit, or share it. Valid for 15 days.
                </p>
                <a
                  href={`https://wa.me/254768842000?text=${encodeURIComponent(
                    `Hi Events District! I just saved a Build Your Own quote worth KES ${(sentQuoteTotal ?? cartTotal).toLocaleString()} and would like to talk through the details.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-white mb-3"
                  style={{ background: '#25D366' }}
                >
                  <MessageCircle size={14} /> Chat With Us on WhatsApp
                </a>
                <button
                  onClick={resetAndClose}
                  className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
                  style={{ background: gold.metallic }}
                >
                  Continue Exploring
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
