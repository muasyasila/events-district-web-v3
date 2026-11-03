'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { getTableSize } from '@/lib/settings'
import {
  calculatePackageItem,
  calculatePackageTierTotal,
  DEFAULT_PACKAGE_GUEST_COUNT,
  isScalableQuantityRule,
  type PackageTierItem,
} from '@/lib/quoteCalculations'
import { ItemThumbnail } from '@/components/quote/ItemThumbnail'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Package as PackageIcon,
  Layers,
  Theater,
  Coffee,
  Eye,
  Search,
  FileText,
  Wrench,
  Copy,
} from 'lucide-react'
import { adminFetch } from '@/lib/adminFetch'
import { toast } from 'sonner'
import { CatalogAuditTimeline } from '@/components/admin/CatalogAuditTimeline'
import { AdminDocumentExports } from '@/components/admin/AdminDocumentExports'
import type { AdminDocumentData } from '@/lib/adminDocumentExport'
import {
  formatCatalogPrice,
  formatNairobiDateTime,
  type CatalogAuditEntry,
  type CatalogPriceHistory,
} from '@/lib/catalogAuditHistory'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

type Package = {
  id: number
  name: string
  description: string
  display_order: number
  is_active: boolean
  source_tier: string | null
  latestPriceChange?: CatalogPriceHistory | null
}

type Service = { id: number; name: string }

const WEDDING_PACKAGE_TIERS = new Set(['essential', 'signature', 'luxury'])
const TIERED_PACKAGE_SERVICES = new Set([
  'wedding',
  'traditional ceremony',
  'traditional ceremonies',
])
const REFERENCE_GUEST_COUNT = DEFAULT_PACKAGE_GUEST_COUNT

const sourceTiers = [
  { value: '', label: 'None (not tier-linked)' },
  { value: 'essential', label: 'Essential' },
  { value: 'signature', label: 'Signature' },
  { value: 'luxury', label: 'Luxury' },
]

type Item = {
  id: number
  name: string
  base_price: number
  image_url: string
  category?: string
  category_id?: number
  source_tier?: string
  quantity_rule?: string
  max_capacity?: number
  default_auto_calculate?: boolean
  is_active: boolean
}

type Category = {
  id: number
  name: string
  service_id: number
}

type PackageItem = {
  package_id: number
  item_id: number
  quantity_included: number
  setup_type: string
  is_manual_override?: boolean
  manual_quantity?: number
}

type CatalogItemLocation = {
  id: number
  name: string
  service_id: number
  service_name: string | null
  is_active: boolean
}

type MissingPackageItemGroup = {
  itemId: number
  setupType: string
  rows: PackageItem[]
}

// Image Modal Component
function ImageModal({
  imageUrl,
  itemName,
  onClose,
}: {
  imageUrl: string
  itemName: string
  onClose: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="max-w-2xl w-full bg-background rounded-2xl overflow-hidden border"
        style={{ borderColor: 'rgba(212,175,55,0.3)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <img src={imageUrl} alt={itemName} className="w-full h-80 object-cover" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors"
          >
            <X size={16} className="text-white" />
          </button>
        </div>
        <div className="p-6">
          <h3 className="text-xl font-light mb-2">{itemName}</h3>
          <button
            onClick={onClose}
            className="mt-4 w-full py-2 rounded-full text-sm border border-foreground/20 text-foreground/60 hover:text-foreground transition-colors"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function AdminPackagesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null)
  const [packages, setPackages] = useState<Package[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [packageItems, setPackageItems] = useState<PackageItem[]>([])
  const [allPackageItems, setAllPackageItems] = useState<PackageItem[]>([]) // ← NEW: Store all package items across all packages
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showItemsModal, setShowItemsModal] = useState(false)
  const [showEditItemModal, setShowEditItemModal] = useState(false)
  const [savingPackage, setSavingPackage] = useState(false)
  const [editingPackage, setEditingPackage] = useState<Package | null>(null)
  const [editingPackageItem, setEditingPackageItem] = useState<PackageItem | null>(null)
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(null)
  const [selectedSetupType, setSelectedSetupType] = useState<'theater' | 'restaurant'>('theater')
  const [editQuantity, setEditQuantity] = useState<number>(0)
  const [editIsManual, setEditIsManual] = useState<boolean>(false)
  const [editSetupType, setEditSetupType] = useState<string>('theater')
  const [addQuantities, setAddQuantities] = useState<Record<number, number>>({})
  const [expandedImage, setExpandedImage] = useState<{ url: string; name: string } | null>(null)
  const [tableSize, setTableSize] = useState(9)
  const [previewGuestCount, setPreviewGuestCount] = useState(DEFAULT_PACKAGE_GUEST_COUNT)
  const [exporting, setExporting] = useState(false)
  const [importingPackages, setImportingPackages] = useState(false)
  const [packageImportSourceId, setPackageImportSourceId] = useState<number | null>(null)
  const [packageHistory, setPackageHistory] = useState<CatalogAuditEntry[]>([])
  const [packageHistoryLoading, setPackageHistoryLoading] = useState(false)
  const [catalogItemLocations, setCatalogItemLocations] = useState<
    Record<number, CatalogItemLocation>
  >({})
  const [catalogItemLookupError, setCatalogItemLookupError] = useState(false)

  // ─── Search and Filter States ──────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('')
  const [includedItemsSearchTerm, setIncludedItemsSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterPackage, setFilterPackage] = useState('all') // ← Package filter for items list

  // ─── Refs for scrolling ──────────────────────────────────────────────────────
  const itemsContainerRef = useRef<HTMLDivElement>(null)
  const theaterItemsRef = useRef<HTMLDivElement>(null)
  const restaurantItemsRef = useRef<HTMLDivElement>(null)
  const packageHistoryRequestRef = useRef(0)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    display_order: 0,
    is_active: true,
    source_tier: '' as string | null,
  })
  const editingItemRecord = editingPackageItem
    ? items.find((item) => item.id === editingPackageItem.item_id)
    : undefined
  const isEditingFixedRuleItem = Boolean(
    editingPackageItem && !isScalableQuantityRule(editingItemRecord?.quantity_rule)
  )

  // ─── Filtered Items ──────────────────────────────────────────────────────────
  const filteredItems = items.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory =
      filterCategory === 'all' || item.category_id === parseInt(filterCategory)

    // ─── Check if item is in the selected package (for package filter) ────
    let matchesPackage = true
    if (filterPackage !== 'all') {
      const packageId = parseInt(filterPackage)
      // Check if this item is in the selected package for ANY setup type
      matchesPackage = allPackageItems.some(
        (pi) => pi.item_id === item.id && pi.package_id === packageId
      )
    }

    // ─── EXCLUDE items already in the CURRENT package for this setup type ───
    const alreadyAdded = packageItems.some(
      (pi) => pi.item_id === item.id && pi.setup_type === selectedSetupType
    )

    return matchesSearch && matchesCategory && matchesPackage && !alreadyAdded && item.is_active
  })

  const normalizedIncludedSearch = includedItemsSearchTerm.trim().toLowerCase()
  const getCatalogItemMeta = (itemId: number) => items.find((candidate) => candidate.id === itemId)
  const formatQuantityRule = (rule?: string) => {
    if (!rule) return 'fixed'
    return rule.replace(/_/g, ' ')
  }
  const filteredPackageItems = packageItems.filter((packageItem) => {
    if (!normalizedIncludedSearch) return true
    const item = items.find((candidate) => candidate.id === packageItem.item_id)
    const categoryName =
      categories.find((category) => category.id === item?.category_id)?.name || ''
    return `${item?.name || 'Unknown'} ${categoryName}`
      .toLowerCase()
      .includes(normalizedIncludedSearch)
  })
  const theaterPackageItems = filteredPackageItems.filter((item) => item.setup_type === 'theater')
  const restaurantPackageItems = filteredPackageItems.filter(
    (item) => item.setup_type === 'restaurant'
  )
  const packageItemsWithMissingCatalog = packageItems.filter(
    (packageItem) => !items.some((item) => item.id === packageItem.item_id)
  )
  const missingPackageItemGroups = new Map<string, MissingPackageItemGroup>()
  for (const packageItem of packageItemsWithMissingCatalog) {
    const key = `${packageItem.item_id}:${packageItem.setup_type}`
    const group = missingPackageItemGroups.get(key)
    if (group) {
      group.rows.push(packageItem)
    } else {
      missingPackageItemGroups.set(key, {
        itemId: packageItem.item_id,
        setupType: packageItem.setup_type,
        rows: [packageItem],
      })
    }
  }
  const inactivePackageItems = packageItems.filter((packageItem) =>
    items.some((item) => item.id === packageItem.item_id && !item.is_active)
  )
  const packageItemKeyCounts = new Map<string, number>()
  for (const packageItem of packageItems) {
    const key = `${packageItem.item_id}:${packageItem.setup_type}`
    packageItemKeyCounts.set(key, (packageItemKeyCounts.get(key) || 0) + 1)
  }
  const duplicatePackageItems = [...packageItemKeyCounts.entries()].filter(([, count]) => count > 1)
  const selectedService = services.find((service) => service.id === selectedServiceId)
  const packageExportData: AdminDocumentData = {
    title: `${selectedService?.name || 'Event'} Package Catalog`,
    subtitle: `Included selections for ${selectedService?.name || 'the selected service'} | Formula-based line totals in KES`,
    filename: `eventsdistrict-packages-${selectedServiceId || 'catalog'}-${new Date().toISOString().slice(0, 10)}`,
    columns: [
      { key: 'package', label: 'Package', width: 1.6 },
      { key: 'setup', label: 'Setup' },
      { key: 'item', label: 'Included item', width: 1.8 },
      { key: 'quantity', label: 'Qty' },
      { key: 'unitPrice', label: 'Unit price (KES)', numberFormat: '#,##0.00' },
      {
        key: 'lineTotal',
        label: 'Line total (KES)',
        numberFormat: '#,##0.00',
      },
    ],
    rows: packages.flatMap((packageRecord) => {
      const selections = allPackageItems.filter(
        (packageItem) => packageItem.package_id === packageRecord.id
      )
      return selections.map((selection) => {
        const catalogItem = items.find((item) => item.id === selection.item_id)
        const quantity = selection.is_manual_override
          ? selection.manual_quantity || selection.quantity_included
          : selection.quantity_included
        const unitPrice = catalogItem?.base_price || 0
        return {
          package: packageRecord.name,
          setup: selection.setup_type.replace(/_/g, ' '),
          item: catalogItem?.name || `Unavailable item #${selection.item_id}`,
          quantity,
          unitPrice,
          lineTotal: {
            formula: ({ rowNumber }) => `D${rowNumber}*E${rowNumber}`,
            result: quantity * unitPrice,
          },
        }
      })
    }),
    footnote:
      'Line totals are Excel formulas using each package selection quantity and the current catalog unit price. Guest-count scaling is not applied in this catalog export.',
  }
  const availableImportSources = services.filter((service) => service.id !== selectedServiceId)
  const importSourceService =
    availableImportSources.find((service) => service.id === packageImportSourceId) ||
    availableImportSources[0]
  const selectedServiceHasTiers = TIERED_PACKAGE_SERVICES.has(
    selectedService?.name.toLowerCase() || ''
  )
  const tierCounts = new Map<string, number>()
  for (const packageRecord of packages) {
    if (packageRecord.is_active && packageRecord.source_tier) {
      tierCounts.set(
        packageRecord.source_tier,
        (tierCounts.get(packageRecord.source_tier) || 0) + 1
      )
    }
  }

  useEffect(() => {
    void fetchServices()
    getTableSize().then((size) => {
      if (size > 0) setTableSize(size)
    })
  }, [])

  useEffect(() => {
    if (!selectedServiceId) return
    fetchPackages()
    fetchItems()
    fetchCategories()
    fetchAllPackageItems()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload service-scoped catalog when service selection changes
  }, [selectedServiceId])

  function selectService(serviceId: number) {
    if (serviceId === selectedServiceId) return
    setLoading(true)
    setPackages([])
    setItems([])
    setCategories([])
    setPackageItems([])
    setAllPackageItems([])
    setSelectedServiceId(serviceId)
  }

  async function fetchServices() {
    const { data, error } = await supabase
      .from('services')
      .select('id, name')
      .eq('is_active', true)
      .order('display_order')
    if (error || !data?.length) {
      toast.error('Unable to load services')
      setLoading(false)
      return
    }
    const activeServices = data as Service[]
    setServices(activeServices)
    setSelectedServiceId(
      activeServices.find((service) => service.name.toLowerCase() === 'wedding')?.id ||
        activeServices[0].id
    )
  }

  async function fetchPackages() {
    const { data, error } = await supabase
      .from('packages')
      .select('id, name, description, display_order, is_active, source_tier')
      .eq('service_id', selectedServiceId)
      .order('display_order')

    if (error || !data) {
      toast.error('Unable to load packages')
      setLoading(false)
      return
    }

    const packageIds = data.map((pkg) => pkg.id)
    if (packageIds.length === 0) {
      setPackages([])
      setLoading(false)
      return
    }

    const { data: historyData, error: historyError } = await supabase.rpc(
      'get_latest_catalog_price_history',
      {
        p_resource_type: 'packages',
        p_record_ids: packageIds,
      }
    )
    if (historyError) {
      toast.error('Unable to load package price history')
      setPackages(data)
      setLoading(false)
      return
    }

    const historyByPackage = Object.fromEntries(
      ((historyData || []) as CatalogPriceHistory[]).map((entry) => [entry.record_id, entry])
    )
    setPackages(
      data.map((pkg) => ({
        ...pkg,
        latestPriceChange: historyByPackage[pkg.id] || null,
      }))
    )
    setLoading(false)
  }

  async function importPackages() {
    if (!importSourceService || !selectedServiceId || !selectedService) return
    setImportingPackages(true)
    try {
      const { data, error } = await supabase.rpc('import_catalog_packages', {
        p_source_service_id: importSourceService.id,
        p_destination_service_id: selectedServiceId,
      })
      if (error) throw error

      const result = data as { packages_added?: number; setup_items_added?: number }
      const message = `${result.packages_added || 0} packages and ${result.setup_items_added || 0} setup items imported`
      if ((result.packages_added || 0) === 0 && (result.setup_items_added || 0) === 0) {
        toast.info(message)
      } else {
        toast.success(message)
      }
      await Promise.all([fetchPackages(), fetchAllPackageItems()])
    } catch (error) {
      console.error('[AdminPackages] Package import failed:', error)
      toast.error(
        error instanceof Error
          ? error.message
          : `Import ${importSourceService.name} catalog items first, then try importing packages again.`
      )
    } finally {
      setImportingPackages(false)
    }
  }

  async function fetchItems() {
    const { data, error } = await supabase
      .from('items')
      .select(
        'id, name, base_price, image_url, category_id, source_tier, quantity_rule, max_capacity, default_auto_calculate, is_active'
      )
      .eq('service_id', selectedServiceId)

    if (!error && data) {
      setItems(data)
    }
  }

  async function fetchCategories() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('service_id', selectedServiceId)
      .eq('is_active', true)
      .order('display_order')

    if (!error && data) {
      setCategories(data)
    }
  }

  // ← NEW: Fetch all package items across all packages
  async function fetchAllPackageItems() {
    const { data, error } = await supabase.from('package_items').select('*')

    if (!error && data) {
      setAllPackageItems(data)
    }
  }

  async function fetchPackageItems(packageId: number) {
    setCatalogItemLocations({})
    setCatalogItemLookupError(false)
    const { data, error } = await supabase
      .from('package_items')
      .select('*')
      .eq('package_id', packageId)

    if (error) {
      toast.error('Unable to load package items')
      setPackageItems([])
      return
    }

    const rows = data || []
    setPackageItems(rows)
    const itemIds = [...new Set(rows.map((row) => row.item_id))]
    if (itemIds.length === 0) return

    const { data: catalogItems, error: catalogError } = await supabase
      .from('items')
      .select('id, name, service_id, is_active')
      .in('id', itemIds)

    if (catalogError) {
      toast.error('Unable to check where package items are currently listed')
      setCatalogItemLookupError(true)
      return
    }

    const serviceIds = [...new Set((catalogItems || []).map((item) => item.service_id))]
    const { data: catalogServices, error: servicesError } =
      serviceIds.length > 0
        ? await supabase.from('services').select('id, name').in('id', serviceIds)
        : { data: [], error: null }

    if (servicesError) {
      toast.error('Unable to load service names for package item references')
      setCatalogItemLookupError(true)
    }

    const serviceNames = new Map(
      (catalogServices || []).map((service) => [service.id, service.name])
    )
    const locations: Record<number, CatalogItemLocation> = {}
    for (const item of catalogItems || []) {
      locations[item.id] = {
        ...item,
        service_name: serviceNames.get(item.service_id) || null,
      }
    }
    setCatalogItemLocations(locations)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedServiceId) return
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    const manageAfterCreate = submitter?.value === 'manage'
    const payload = {
      ...formData,
      source_tier: selectedServiceHasTiers ? formData.source_tier || null : null,
    }

    if (editingPackage && payload.is_active) {
      const { data: includedRows, error: includedError } = await supabase
        .from('package_items')
        .select('item_id')
        .eq('package_id', editingPackage.id)
      if (includedError || !includedRows?.length) {
        toast.error('Add at least one package item before activating this package')
        return
      }
      if (selectedServiceHasTiers && !payload.source_tier) {
        toast.error('Assign a package tier before activating this package')
        return
      }
      if (payload.source_tier) {
        const { data: tierMatches, error: tierError } = await supabase
          .from('packages')
          .select('id')
          .eq('service_id', selectedServiceId)
          .eq('is_active', true)
          .eq('source_tier', payload.source_tier)
          .neq('id', editingPackage.id)
        if (tierError || tierMatches?.length) {
          toast.error('Another active package already uses this tier')
          return
        }
      }
      setSavingPackage(true)
      const { error } = await supabase.from('packages').update(payload).eq('id', editingPackage.id)

      if (!error) {
        toast.success('Package updated')
        setShowModal(false)
        await fetchPackages()
      } else {
        toast.error(`Could not update package: ${error.message}`)
      }
      setSavingPackage(false)
    } else {
      if (formData.is_active) {
        toast.info('New packages are saved as drafts. Add items, then activate the package.')
      }
      setSavingPackage(true)
      const { data, error } = await supabase
        .from('packages')
        .insert([{ ...payload, is_active: false, base_price: 0, service_id: selectedServiceId }])
        .select('id')
        .single()

      if (!error) {
        toast.success('Package draft created')
        setShowModal(false)
        await fetchPackages()
        if (manageAfterCreate && data?.id) openItemsModal(data.id)
      } else {
        toast.error(`Could not create package: ${error.message}`)
      }
      setSavingPackage(false)
    }
  }

  async function copySetupItems(sourceSetup: 'theater' | 'restaurant') {
    if (!selectedPackageId) return
    const targetSetup = sourceSetup === 'theater' ? 'restaurant' : 'theater'
    const sourceRows = packageItems.filter((row) => row.setup_type === sourceSetup)
    if (sourceRows.length === 0) {
      toast.error(`No ${sourceSetup} items are available to copy`)
      return
    }

    const existingTargetIds = new Set(
      packageItems.filter((row) => row.setup_type === targetSetup).map((row) => row.item_id)
    )
    const rowsToInsert = sourceRows
      .filter((row) => !existingTargetIds.has(row.item_id))
      .map((row) => ({
        package_id: selectedPackageId,
        item_id: row.item_id,
        quantity_included: row.quantity_included,
        setup_type: targetSetup,
        is_manual_override: row.is_manual_override || false,
        manual_quantity: row.manual_quantity || null,
      }))

    if (!rowsToInsert.length) {
      toast.info(`All ${sourceSetup} items already exist in ${targetSetup}`)
      return
    }
    if (
      !confirm(
        `Copy ${rowsToInsert.length} missing item(s) from ${sourceSetup} to ${targetSetup}? Existing ${targetSetup} quantities will not be changed.`
      )
    ) {
      return
    }

    const { error } = await supabase.from('package_items').insert(rowsToInsert)
    if (error) {
      toast.error('Could not copy setup items')
      return
    }
    toast.success(`Copied ${rowsToInsert.length} item(s) to ${targetSetup}`)
    await Promise.all([fetchPackageItems(selectedPackageId), fetchAllPackageItems()])
  }

  async function deletePackage(id: number) {
    if (confirm('Are you sure? This will remove all items from this package.')) {
      const { error } = await supabase.from('packages').delete().eq('id', id)

      if (!error) {
        alert('Package deleted')
        fetchPackages()
      } else {
        alert('Error deleting package: ' + error.message)
      }
    }
  }

  async function duplicatePackage(packageRecord: Package) {
    const { data: duplicate, error: packageError } = await supabase
      .from('packages')
      .insert([
        {
          service_id: selectedServiceId,
          name: `${packageRecord.name} Copy`,
          description: packageRecord.description,
          display_order: packages.length,
          is_active: false,
          source_tier: null,
          base_price: 0,
        },
      ])
      .select('id')
      .single()

    if (packageError || !duplicate) {
      toast.error('Could not duplicate package')
      return
    }

    const { data: originalRows, error: rowsLoadError } = await supabase
      .from('package_items')
      .select('item_id, quantity_included, setup_type, is_manual_override, manual_quantity')
      .eq('package_id', packageRecord.id)
    if (rowsLoadError) {
      await supabase.from('packages').delete().eq('id', duplicate.id)
      toast.error('Could not load the package items to copy')
      return
    }

    const rowsToCopy = (originalRows || []).map((row) => ({
      package_id: duplicate.id,
      item_id: row.item_id,
      quantity_included: row.quantity_included,
      setup_type: row.setup_type,
      is_manual_override: row.is_manual_override || false,
      manual_quantity: row.manual_quantity || null,
    }))

    if (rowsToCopy.length > 0) {
      const { error: rowsError } = await supabase.from('package_items').insert(rowsToCopy)
      if (rowsError) {
        await supabase.from('packages').delete().eq('id', duplicate.id)
        toast.error('Package copy could not include its items; no copy was kept')
        return
      }
    }

    toast.success('Package duplicated as an inactive draft')
    await Promise.all([fetchPackages(), fetchAllPackageItems()])
  }

  async function addItemToPackage(itemId: number, quantity: number, setupType: string) {
    const safeQuantity = Math.max(1, Math.floor(quantity) || 1)
    const { error } = await supabase.from('package_items').insert([
      {
        package_id: selectedPackageId,
        item_id: itemId,
        quantity_included: safeQuantity,
        setup_type: setupType,
        is_manual_override: false,
        manual_quantity: safeQuantity,
      },
    ])

    if (!error) {
      toast.success('Item added to package')
      setAddQuantities((current) => ({ ...current, [itemId]: 1 }))
      await Promise.all([fetchPackageItems(selectedPackageId!), fetchAllPackageItems()])
    } else {
      toast.error(`Error adding item: ${error.message}`)
    }
  }

  async function updatePackageItem(
    itemId: number,
    quantity: number,
    isManual: boolean,
    setupType: string
  ) {
    const catalogItem = items.find((item) => item.id === itemId)
    const manualOverrideEnabled =
      isManual && Boolean(catalogItem && isScalableQuantityRule(catalogItem.quantity_rule))
    const { error } = await supabase
      .from('package_items')
      .update({
        quantity_included: quantity,
        is_manual_override: manualOverrideEnabled,
        manual_quantity: manualOverrideEnabled ? quantity : null,
        setup_type: setupType,
      })
      .eq('package_id', selectedPackageId)
      .eq('item_id', itemId)
      .eq('setup_type', editingPackageItem?.setup_type)

    if (!error) {
      alert('Item updated successfully')
      setShowEditItemModal(false)
      fetchPackageItems(selectedPackageId!)
      fetchAllPackageItems() // ← Refresh all package items
    } else {
      alert('Error updating item: ' + error.message)
    }
  }

  async function removeItemFromPackage(itemId: number, setupType: string) {
    if (confirm('Remove this item from the package?')) {
      const { error } = await supabase
        .from('package_items')
        .delete()
        .eq('package_id', selectedPackageId)
        .eq('item_id', itemId)
        .eq('setup_type', setupType)

      if (!error) {
        alert('Item removed from package')
        fetchPackageItems(selectedPackageId!)
        fetchAllPackageItems() // ← Refresh all package items
      } else {
        alert('Error removing item: ' + error.message)
      }
    }
  }

  function openCreateModal() {
    setEditingPackage(null)
    setFormData({
      name: '',
      description: '',
      display_order: packages.length,
      is_active: false,
      source_tier: '',
    })
    setShowModal(true)
  }

  function openEditModal(pkg: Package) {
    setEditingPackage(pkg)
    setFormData({
      name: pkg.name,
      description: pkg.description || '',
      display_order: pkg.display_order,
      is_active: pkg.is_active,
      source_tier: pkg.source_tier || '',
    })
    setShowModal(true)
  }

  function openItemsModal(packageId: number) {
    setSelectedPackageId(packageId)
    setPackageItems([])
    setCatalogItemLocations({})
    setCatalogItemLookupError(false)
    setPackageHistory([])
    setPackageHistoryLoading(true)
    void loadPackageHistory(packageId)
    setSearchTerm('')
    setIncludedItemsSearchTerm('')
    setFilterCategory('all')
    setFilterPackage('all')
    void fetchPackageItems(packageId)
    setShowItemsModal(true)
  }

  async function loadPackageHistory(packageId: number) {
    const requestId = ++packageHistoryRequestRef.current
    const { data, error } = await supabase.rpc('get_catalog_audit_history', {
      p_record_type: 'package',
      p_record_id: packageId,
    })

    if (requestId !== packageHistoryRequestRef.current) return

    if (error) {
      toast.error('Unable to load package change history')
      setPackageHistory([])
    } else {
      setPackageHistory((data || []) as CatalogAuditEntry[])
    }
    setPackageHistoryLoading(false)
  }

  function openEditItemModal(item: PackageItem) {
    const catalogItem = items.find((candidate) => candidate.id === item.item_id)
    setEditingPackageItem(item)
    setEditQuantity(item.quantity_included || 1)
    setEditIsManual(
      isScalableQuantityRule(catalogItem?.quantity_rule) && Boolean(item.is_manual_override)
    )
    setEditSetupType(item.setup_type || 'theater')
    setShowEditItemModal(true)
  }

  // ─── Clear Filters ──────────────────────────────────────────────────────────
  function clearFilters() {
    setSearchTerm('')
    setFilterCategory('all')
    setFilterPackage('all')
  }

  function getPackageItemCalculation(packageItem: PackageItem, guestCount = previewGuestCount) {
    const item = items.find((candidate) => candidate.id === packageItem.item_id)
    if (!item) return null
    const quantityRule = item.quantity_rule || 'fixed'
    return calculatePackageItem(
      {
        basePrice: item.base_price,
        quantityRule,
        maxCapacity: item.max_capacity || 0,
        quantityIncluded: packageItem.quantity_included || 1,
        isManualOverride:
          isScalableQuantityRule(quantityRule) && Boolean(packageItem.is_manual_override),
        manualQuantity: packageItem.manual_quantity || packageItem.quantity_included || 1,
        defaultAutoCalculate: item.default_auto_calculate !== false,
      },
      guestCount,
      tableSize
    )
  }

  function getPackageTotal(
    packageId: number,
    setupType: 'theater' | 'restaurant',
    guestCount = previewGuestCount
  ): number {
    const packageTierItems: PackageTierItem[] = allPackageItems
      .filter(
        (packageItem) =>
          packageItem.package_id === packageId && packageItem.setup_type === setupType
      )
      .flatMap((packageItem) => {
        const item = items.find((candidate) => candidate.id === packageItem.item_id)
        if (!item) return []
        return [
          {
            basePrice: item.base_price,
            quantityRule: item.quantity_rule || 'fixed',
            maxCapacity: item.max_capacity || 0,
            quantityIncluded: packageItem.quantity_included || 1,
            isManualOverride:
              isScalableQuantityRule(item.quantity_rule) &&
              (packageItem.is_manual_override || false),
            manualQuantity: packageItem.manual_quantity || packageItem.quantity_included || 1,
            defaultAutoCalculate: item.default_auto_calculate !== false,
          },
        ]
      })
    return calculatePackageTierTotal(packageTierItems, guestCount, tableSize)
  }

  async function exportPackagesPdf(options?: {
    serviceId?: number
    packageId?: number
    setupType?: 'theater' | 'restaurant'
    guestCount?: number
  }) {
    setExporting(true)
    try {
      const params = new URLSearchParams()
      params.set('serviceId', String(options?.serviceId || selectedServiceId || 1))
      if (options?.packageId) params.set('packageId', String(options.packageId))
      if (options?.setupType) params.set('setupType', options.setupType)
      if (options?.guestCount) params.set('guestCount', String(options.guestCount))
      const query = params.toString()
      const response = await adminFetch(`/api/admin/packages/export${query ? `?${query}` : ''}`)
      if (!response.ok) throw new Error('Export failed')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = options?.packageId
        ? `eventsdistrict-package-${options.packageId}-${options.setupType || 'all'}-${options.guestCount || DEFAULT_PACKAGE_GUEST_COUNT}-guests.pdf`
        : `eventsdistrict-packages-${new Date().toISOString().slice(0, 10)}.pdf`
      link.click()
      URL.revokeObjectURL(url)
      toast.success('Packages PDF downloaded')
    } catch {
      toast.error('Could not download the packages PDF')
    } finally {
      setExporting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-light text-foreground">Packages</h1>
          <p className="text-foreground/40 text-sm mt-1">
            Manage {selectedService?.name || 'event'} packages and included items
          </p>
          {availableImportSources.length > 0 && (
            <p className="mt-2 text-xs text-foreground/45">
              Package transfers copy missing packages and setup items only. Import the source
              service&apos;s catalog items first; existing package prices and contents are not
              overwritten.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {availableImportSources.length > 0 && importSourceService && (
            <>
              <label className="sr-only" htmlFor="package-import-source">
                Package source service
              </label>
              <select
                id="package-import-source"
                value={importSourceService.id}
                onChange={(event) => setPackageImportSourceId(Number(event.target.value))}
                className="max-w-40 rounded-full border bg-background px-3 py-2 text-[10px] text-foreground/70"
                style={{ borderColor: gold.border }}
              >
                {availableImportSources.map((service) => (
                  <option key={service.id} value={service.id}>
                    From: {service.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void importPackages()}
                disabled={importingPackages}
                className="flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-wider disabled:opacity-50"
                style={{ borderColor: gold.border }}
              >
                <Copy size={14} />
                {importingPackages ? 'Importing...' : 'Import Packages'}
              </button>
            </>
          )}
          <button
            onClick={() => exportPackagesPdf({ serviceId: selectedServiceId || undefined })}
            disabled={exporting}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border disabled:opacity-50"
            style={{ borderColor: gold.border }}
          >
            <FileText size={14} /> {exporting ? 'Preparing PDF...' : 'Download PDF'}
          </button>
          <AdminDocumentExports data={packageExportData} formats={['xlsx']} />
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
            style={{ background: gold.metallic }}
          >
            <Plus size={14} /> Add Package
          </button>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {services.map((service) => (
          <button
            key={service.id}
            type="button"
            onClick={() => selectService(service.id)}
            className={`rounded-full border px-4 py-2 text-xs transition-colors ${selectedServiceId === service.id ? 'text-black' : 'text-foreground/50 hover:text-foreground'}`}
            style={
              selectedServiceId === service.id
                ? { background: gold.metallic, borderColor: gold.light }
                : { borderColor: gold.border }
            }
          >
            {service.name}
          </button>
        ))}
      </div>

      <div className="grid gap-4">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="rounded-xl border p-5"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-light text-foreground">{pkg.name}</h3>
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded-full ${
                      pkg.is_active
                        ? 'bg-green-500/20 text-green-500'
                        : 'bg-red-500/20 text-red-500'
                    }`}
                  >
                    {pkg.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                {pkg.description && (
                  <p className="text-foreground/60 text-sm mt-2">{pkg.description}</p>
                )}
                {pkg.latestPriceChange && (
                  <p className="mt-2 text-[10px] text-foreground/40">
                    {pkg.latestPriceChange.action === 'update'
                      ? 'Last base-price change'
                      : 'Base price recorded'}{' '}
                    {formatCatalogPrice(pkg.latestPriceChange.previous_price)} →{' '}
                    {formatCatalogPrice(pkg.latestPriceChange.current_price)} ·{' '}
                    {formatNairobiDateTime(pkg.latestPriceChange.created_at)} EAT
                  </p>
                )}
                <div className="mt-3 grid grid-cols-2 gap-3 max-w-md">
                  {(['theater', 'restaurant'] as const).map((setupType) => (
                    <div key={setupType}>
                      <p className="text-[9px] uppercase tracking-wider text-foreground/40">
                        {setupType} · {REFERENCE_GUEST_COUNT} guests
                      </p>
                      <p className="text-sm font-medium" style={{ color: gold.light }}>
                        KES {getPackageTotal(pkg.id, setupType).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
                {selectedServiceHasTiers &&
                (!pkg.source_tier || !WEDDING_PACKAGE_TIERS.has(pkg.source_tier)) ? (
                  <p className="text-[10px] text-amber-500/80 mt-2">
                    Assign Essential, Signature, or Luxury to show this package in the quote
                    builder.
                  </p>
                ) : null}
                {selectedServiceHasTiers &&
                  pkg.source_tier &&
                  (tierCounts.get(pkg.source_tier) || 0) > 1 && (
                    <p className="text-[10px] text-amber-500/80 mt-2">
                      Another package uses the {pkg.source_tier} tier. The quote builder expects one
                      package per tier.
                    </p>
                  )}
                <p className="text-foreground/30 text-[10px] mt-1">Order: {pkg.display_order}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openItemsModal(pkg.id)}
                  className="px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/10"
                  style={{ borderColor: gold.border }}
                >
                  <Layers size={12} className="inline mr-1" /> Manage Items
                </button>
                <button
                  type="button"
                  onClick={() => duplicatePackage(pkg)}
                  className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                  title="Duplicate package as an inactive draft"
                >
                  <Copy size={15} className="text-foreground/40" />
                </button>
                <button
                  onClick={() => openEditModal(pkg)}
                  className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                >
                  <Edit2 size={16} className="text-foreground/40" />
                </button>
                <button
                  onClick={() => deletePackage(pkg.id)}
                  className="p-2 rounded-full hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 size={16} className="text-red-500/60" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {packages.length === 0 && (
        <div className="text-center py-12">
          <p className="text-foreground/40">
            No packages yet. Click &quot;Add Package&quot; to create one.
          </p>
        </div>
      )}

      {/* Package Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="border-b p-4 flex items-center justify-between"
                style={{ borderColor: gold.border }}
              >
                <h2 className="text-lg font-light text-foreground">
                  {editingPackage ? 'Edit Package' : 'New Package'}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-1 rounded-full hover:bg-foreground/10"
                >
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Package Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={2}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors resize-none"
                  />
                </div>

                {selectedServiceHasTiers && (
                  <div>
                    <label className="text-xs text-foreground/50 mb-1 block">Package Tier</label>
                    <select
                      value={formData.source_tier || ''}
                      onChange={(e) => setFormData({ ...formData, source_tier: e.target.value })}
                      className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    >
                      {sourceTiers.map((tier) => (
                        <option key={tier.value} value={tier.value} className="bg-background">
                          {tier.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[9px] text-foreground/30 mt-1">
                      Identifies this package as Essential, Signature, or Luxury in the wedding
                      quote builder.
                    </p>
                  </div>
                )}

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Display Order</label>
                  <input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) =>
                      setFormData({ ...formData, display_order: parseInt(e.target.value) })
                    }
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                </div>

                <label className="flex items-center gap-3 text-sm text-foreground/70">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    disabled={!editingPackage}
                    onChange={(event) =>
                      setFormData({ ...formData, is_active: event.target.checked })
                    }
                    className="h-4 w-4 accent-amber-500 disabled:opacity-40"
                  />
                  {editingPackage
                    ? 'Active and available to customers'
                    : 'Draft (activate after adding items)'}
                </label>
                {!editingPackage && (
                  <p className="text-[10px] text-foreground/40">
                    New packages start as drafts. Add and review their items before activating.
                  </p>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border"
                    style={{ borderColor: gold.border }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    name="action"
                    value="save"
                    disabled={savingPackage}
                    className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-50"
                    style={{ background: gold.metallic }}
                  >
                    <Check size={12} className="inline mr-1" />{' '}
                    {savingPackage ? 'Saving...' : 'Save'}
                  </button>
                  {!editingPackage && (
                    <button
                      type="submit"
                      name="action"
                      value="manage"
                      disabled={savingPackage}
                      className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-50"
                      style={{ background: gold.metallic }}
                    >
                      Save & Manage Items
                    </button>
                  )}
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manage Items Modal with Scrollable Content */}
      <AnimatePresence>
        {showItemsModal && selectedPackageId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowItemsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-3xl rounded-2xl bg-background border flex flex-col max-h-[90vh]"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Fixed Header */}
              <div
                className="border-b p-4 flex items-center justify-between flex-shrink-0"
                style={{ borderColor: gold.border }}
              >
                <div>
                  <h2 className="text-lg font-light text-foreground">Manage Package Items</h2>
                  <p className="text-xs text-foreground/40">
                    {packages.find((p) => p.id === selectedPackageId)?.name || 'Package'}
                  </p>
                </div>
                <button
                  onClick={() => setShowItemsModal(false)}
                  className="p-1 rounded-full hover:bg-foreground/10"
                >
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="p-5 overflow-y-auto flex-1" ref={itemsContainerRef}>
                <section className="mb-6 border-b pb-5" style={{ borderColor: gold.border }}>
                  <h3 className="mb-3 text-sm font-medium text-foreground">
                    Package price and contents history
                  </h3>
                  <CatalogAuditTimeline
                    key={`${selectedPackageId}-${packageHistory.length}`}
                    entries={packageHistory}
                    loading={packageHistoryLoading}
                    itemNames={new Map(items.map((item) => [item.id, item.name] as const))}
                  />
                </section>

                {/* Setup Type Selector for adding items */}
                <div className="mb-6 flex-shrink-0">
                  <h3 className="text-sm font-medium text-foreground mb-3">
                    Select Setup Type for New Items
                  </h3>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSetupType('theater')
                        setSearchTerm('')
                        setFilterCategory('all')
                        setFilterPackage('all')
                      }}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all ${
                        selectedSetupType === 'theater' ? 'text-black' : 'text-foreground/40 border'
                      }`}
                      style={
                        selectedSetupType === 'theater'
                          ? { background: gold.metallic }
                          : { borderColor: gold.border }
                      }
                    >
                      <Theater size={14} /> Theater Style
                      <span className="text-[8px] opacity-60">
                        ({packageItems.filter((pi) => pi.setup_type === 'theater').length})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSetupType('restaurant')
                        setSearchTerm('')
                        setFilterCategory('all')
                        setFilterPackage('all')
                      }}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all ${
                        selectedSetupType === 'restaurant'
                          ? 'text-black'
                          : 'text-foreground/40 border'
                      }`}
                      style={
                        selectedSetupType === 'restaurant'
                          ? { background: gold.metallic }
                          : { borderColor: gold.border }
                      }
                    >
                      <Coffee size={14} /> Restaurant Style
                      <span className="text-[8px] opacity-60">
                        ({packageItems.filter((pi) => pi.setup_type === 'restaurant').length})
                      </span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => copySetupItems(selectedSetupType)}
                    className="mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[9px] uppercase tracking-wider text-foreground/60 hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                    title="Add missing items to the other setup without changing existing quantities"
                  >
                    <Copy size={12} /> Copy {selectedSetupType} items to{' '}
                    {selectedSetupType === 'theater' ? 'restaurant' : 'theater'}
                  </button>
                </div>

                {/* ─── SEARCH AND FILTERS ─── */}
                <div className="flex flex-wrap items-center gap-3 mb-4 flex-shrink-0">
                  <div className="flex-1 min-w-[150px] relative">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
                    />
                    <input
                      type="text"
                      placeholder="Search items by name..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-transparent border-b border-foreground/20 py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    />
                  </div>

                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  {/* ─── Package Filter ─── */}
                  <select
                    value={filterPackage}
                    onChange={(e) => setFilterPackage(e.target.value)}
                    className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  >
                    <option value="all">All Packages</option>
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name}
                      </option>
                    ))}
                  </select>

                  {(searchTerm || filterCategory !== 'all' || filterPackage !== 'all') && (
                    <button
                      onClick={clearFilters}
                      className="px-3 py-2 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5 whitespace-nowrap"
                      style={{ borderColor: gold.border }}
                    >
                      <X size={12} className="inline mr-1" /> Clear
                    </button>
                  )}
                </div>

                {/* ─── RESULTS COUNT ─── */}
                <p className="text-xs text-foreground/40 mb-3 flex-shrink-0">
                  {filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''} available
                  {searchTerm && ` matching "${searchTerm}"`}
                  {filterPackage !== 'all' &&
                    ` in ${packages.find((p) => p.id === parseInt(filterPackage))?.name || 'selected package'}`}
                </p>

                {/* Add Item Section with Images */}
                <div className="mb-8">
                  <h3 className="text-sm font-medium text-foreground mb-3">
                    Add Item to Package (
                    {selectedSetupType === 'theater' ? 'Theater' : 'Restaurant'})
                  </h3>
                  <div
                    className="grid gap-3 max-h-60 overflow-y-auto pr-2"
                    style={{ scrollbarWidth: 'thin' }}
                  >
                    {filteredItems.map((item) => {
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-3 rounded-lg border flex-shrink-0"
                          style={{ borderColor: gold.border }}
                        >
                          <div className="flex items-center gap-3">
                            {/* Item Thumbnail with click to expand */}
                            <div
                              className={`relative w-12 h-12 rounded-lg overflow-hidden group flex-shrink-0 ${item.image_url ? 'cursor-pointer' : ''}`}
                              onClick={() =>
                                item.image_url &&
                                setExpandedImage({ url: item.image_url, name: item.name })
                              }
                            >
                              <ItemThumbnail
                                src={item.image_url}
                                alt={item.name}
                                category={
                                  categories.find((category) => category.id === item.category_id)
                                    ?.name
                                }
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                                iconClassName="w-6 h-6"
                              />
                              {item.image_url && (
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <Eye size={14} className="text-white" />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="text-sm text-foreground">{item.name}</p>
                              <p className="text-xs text-foreground/40">
                                KES {item.base_price.toLocaleString()} ·{' '}
                                {item.source_tier || 'Standard'}
                              </p>
                              <p className="text-[10px] text-foreground/35">
                                {item.quantity_rule === 'fixed'
                                  ? 'This exact quantity is included in the package.'
                                  : item.default_auto_calculate === false
                                    ? `Uses this package quantity; automatic ${item.quantity_rule?.replace(/_/g, ' ')} calculation is off.`
                                    : item.quantity_rule === 'per_capacity' && !item.max_capacity
                                      ? 'Capacity is not set, so this package quantity is used.'
                                      : `Final quantity follows ${item.quantity_rule?.replace(/_/g, ' ')}; this is its saved package quantity.`}
                              </p>
                            </div>
                          </div>
                          <label className="flex shrink-0 flex-col gap-1 text-[9px] text-foreground/50">
                            Quantity in package
                            <input
                              type="number"
                              min="1"
                              step="1"
                              aria-label={`Quantity in package for ${item.name}`}
                              value={addQuantities[item.id] ?? 1}
                              onChange={(event) =>
                                setAddQuantities((current) => ({
                                  ...current,
                                  [item.id]: Math.max(1, Number(event.target.value) || 1),
                                }))
                              }
                              className="w-20 border-b border-foreground/20 bg-transparent px-1 py-1 text-center text-xs text-foreground"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              addItemToPackage(
                                item.id,
                                addQuantities[item.id] ?? 1,
                                selectedSetupType
                              )
                            }
                            className="px-3 py-1 rounded-full text-[9px] uppercase tracking-wider font-bold text-black flex-shrink-0"
                            style={{ background: gold.metallic }}
                          >
                            Add
                          </button>
                        </div>
                      )
                    })}
                  </div>
                  {filteredItems.length === 0 && (
                    <div className="text-center py-8">
                      <PackageIcon size={24} className="mx-auto text-foreground/20 mb-2" />
                      <p className="text-foreground/40 text-sm">
                        {searchTerm || filterCategory !== 'all' || filterPackage !== 'all'
                          ? 'No items match your filters'
                          : 'All items already added to this setup'}
                      </p>
                      {(searchTerm || filterCategory !== 'all' || filterPackage !== 'all') && (
                        <button
                          onClick={clearFilters}
                          className="text-xs text-foreground/30 underline mt-1 hover:text-foreground/60 transition-colors"
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Current Items by Setup Type with Images */}
                <div>
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-medium text-foreground">Package Preview</h3>
                      <p className="text-[10px] text-foreground/40 mt-1">
                        Live item quantities and totals for each setup.
                      </p>
                    </div>
                    <label className="text-xs text-foreground/50">
                      Preview guests
                      <input
                        type="number"
                        min="1"
                        max="500"
                        value={previewGuestCount}
                        onChange={(event) =>
                          setPreviewGuestCount(
                            Math.max(1, Math.min(500, Number(event.target.value) || 1))
                          )
                        }
                        className="ml-2 w-24 bg-transparent border-b border-foreground/20 px-2 py-1 text-sm text-foreground focus:outline-none focus:border-foreground"
                      />
                    </label>
                  </div>
                  <div
                    className="mb-5 grid grid-cols-2 gap-3 rounded-lg border p-3"
                    style={{ borderColor: gold.border }}
                  >
                    {(['theater', 'restaurant'] as const).map((setupType) => (
                      <div key={setupType}>
                        <p className="text-[9px] uppercase tracking-wider text-foreground/40">
                          {setupType} total
                        </p>
                        <p className="text-base font-medium" style={{ color: gold.light }}>
                          KES{' '}
                          {getPackageTotal(
                            selectedPackageId,
                            setupType,
                            previewGuestCount
                          ).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mb-5 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        selectedPackageId &&
                        exportPackagesPdf({
                          serviceId: selectedServiceId || undefined,
                          packageId: selectedPackageId,
                          setupType: selectedSetupType,
                          guestCount: previewGuestCount,
                        })
                      }
                      disabled={exporting || !selectedPackageId}
                      className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[9px] uppercase tracking-wider disabled:opacity-50"
                      style={{ borderColor: gold.border }}
                    >
                      <FileText size={13} />
                      {exporting ? 'Preparing PDF...' : `Export ${selectedSetupType} setup`}
                    </button>
                  </div>
                  {(packageItemsWithMissingCatalog.length > 0 ||
                    inactivePackageItems.length > 0 ||
                    duplicatePackageItems.length > 0) && (
                    <div className="mb-5 space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-600">
                      {packageItemsWithMissingCatalog.length > 0 && (
                        <div className="space-y-3">
                          <p>
                            {packageItemsWithMissingCatalog.length} package row(s) reference item
                            IDs that are not in the {selectedService?.name || 'selected'} service
                            catalog. Review the exact references below.
                          </p>
                          <div className="space-y-2">
                            {[...missingPackageItemGroups.values()].map((group) => {
                              const location = catalogItemLocations[group.itemId]
                              const quantityList = [
                                ...new Set(group.rows.map((row) => row.quantity_included)),
                              ].join(', ')
                              const setupLabel =
                                group.setupType === 'theater'
                                  ? 'Theater Style'
                                  : group.setupType === 'restaurant'
                                    ? 'Restaurant Style'
                                    : group.setupType

                              return (
                                <div
                                  key={`${group.itemId}-${group.setupType}`}
                                  className="rounded-lg border border-amber-500/20 bg-background/50 p-3"
                                >
                                  <p className="font-medium text-foreground/80">
                                    {packages.find((pkg) => pkg.id === selectedPackageId)?.name ||
                                      'Selected package'}
                                  </p>
                                  <p className="mt-1 text-foreground/65">
                                    Item ID {group.itemId} · {setupLabel} · Quantity {quantityList}
                                    {group.rows.length > 1
                                      ? ` · ${group.rows.length} matching rows`
                                      : ''}
                                  </p>
                                  {location && location.service_id !== selectedServiceId ? (
                                    <p className="mt-1 text-foreground/55">
                                      Currently listed as “{location.name}” in{' '}
                                      {location.service_name || `service ID ${location.service_id}`}
                                      {location.is_active ? ' (active).' : ' (inactive).'}
                                    </p>
                                  ) : location ? (
                                    <p className="mt-1 text-foreground/55">
                                      This item exists in the selected service catalog (
                                      {location.is_active ? 'active' : 'inactive'}), but the current
                                      item list did not resolve it. Refresh the package screen
                                      before changing this reference.
                                    </p>
                                  ) : catalogItemLookupError ? (
                                    <p className="mt-1 text-foreground/55">
                                      Its current catalog location could not be confirmed. Retry
                                      after the lookup error is resolved; this reference may have
                                      been deleted or moved.
                                    </p>
                                  ) : (
                                    <p className="mt-1 text-foreground/55">
                                      No catalog item currently uses this ID; it may have been
                                      deleted.
                                    </p>
                                  )}
                                  <p className="mt-2 text-foreground/55">
                                    To repair it, add an active item for{' '}
                                    {selectedService?.name || 'this service'} in the same setup
                                    below, then remove this stale reference. If the item is no
                                    longer needed, remove the reference only.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeItemFromPackage(group.itemId, group.setupType)
                                    }
                                    className="mt-2 rounded-full border border-red-500/30 px-3 py-1 text-[9px] uppercase tracking-wider text-red-500 hover:bg-red-500/10"
                                  >
                                    Remove{' '}
                                    {group.rows.length > 1
                                      ? `${group.rows.length} references`
                                      : 'reference'}
                                  </button>
                                </div>
                              )
                            })}
                          </div>
                          <p className="text-[10px] text-foreground/45">
                            Create or reactivate catalog items in{' '}
                            <a className="underline underline-offset-2" href="/admin/items">
                              Manage Items
                            </a>
                            . You can add an active replacement from this package modal.
                          </p>
                        </div>
                      )}
                      {inactivePackageItems.length > 0 && (
                        <p>
                          {inactivePackageItems.length} included item(s) are inactive and are
                          unavailable to customers. Reactivate, replace, or remove them.
                        </p>
                      )}
                      {duplicatePackageItems.length > 0 && (
                        <p>
                          {duplicatePackageItems.length} item/setup combination(s) appear more than
                          once. Check these rows to avoid duplicate package charges.
                        </p>
                      )}
                    </div>
                  )}
                  <div className="relative mb-4">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
                    />
                    <input
                      type="search"
                      placeholder="Search included items in both setups..."
                      value={includedItemsSearchTerm}
                      onChange={(event) => setIncludedItemsSearchTerm(event.target.value)}
                      className="w-full bg-transparent border-b border-foreground/20 py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                      aria-label="Search included items in theater and restaurant setups"
                    />
                  </div>

                  {/* Theater Items */}
                  <div className="mb-6" ref={theaterItemsRef}>
                    <div className="flex items-center gap-2 mb-3">
                      <Theater size={14} className="text-foreground/60" />
                      <h4 className="text-xs font-medium text-foreground/80">Theater Style</h4>
                      <span className="text-[9px] text-foreground/30 ml-auto">
                        {theaterPackageItems.length} items
                      </span>
                    </div>
                    {theaterPackageItems.length === 0 ? (
                      <p className="text-foreground/40 text-sm pl-6">
                        {includedItemsSearchTerm
                          ? 'No theater items match this search.'
                          : 'No theater items yet.'}
                      </p>
                    ) : (
                      <div
                        className="space-y-2 pl-6 max-h-48 overflow-y-auto pr-2"
                        style={{ scrollbarWidth: 'thin' }}
                      >
                        {theaterPackageItems.map((pi) => {
                          const item = getCatalogItemMeta(pi.item_id)
                          const calculation = getPackageItemCalculation(pi)
                          const isFixedRule = !isScalableQuantityRule(item?.quantity_rule)
                          const manualOverrideActive = Boolean(
                            !isFixedRule && pi.is_manual_override
                          )
                          return (
                            <div
                              key={`theater-${pi.item_id}`}
                              className="flex items-center justify-between p-3 rounded-lg border flex-shrink-0"
                              style={{ borderColor: gold.border }}
                            >
                              <div className="flex items-center gap-3">
                                {/* Item Thumbnail with click to expand */}
                                <div
                                  className={`relative w-12 h-12 rounded-lg overflow-hidden group flex-shrink-0 ${item?.image_url ? 'cursor-pointer' : ''}`}
                                  onClick={() =>
                                    item?.image_url &&
                                    setExpandedImage({ url: item.image_url, name: item.name })
                                  }
                                >
                                  <ItemThumbnail
                                    src={item?.image_url}
                                    alt={item?.name || 'Item'}
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                                    category={
                                      categories.find(
                                        (category) => category.id === item?.category_id
                                      )?.name
                                    }
                                    iconClassName="w-6 h-6"
                                  />
                                  {item?.image_url && (
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                      <Eye size={14} className="text-white" />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <p className="text-sm text-foreground">
                                    {item?.name || 'Unknown'}
                                  </p>
                                  <p className="text-[10px] text-foreground/40">
                                    Base: KES {item?.base_price?.toLocaleString() ?? '0'} · Rule:{' '}
                                    {formatQuantityRule(item?.quantity_rule)}
                                    {item?.max_capacity ? ` · Capacity ${item.max_capacity}` : ''}
                                    {item?.default_auto_calculate === false
                                      ? ' · Auto-calc off'
                                      : ''}
                                  </p>
                                  <p className="text-xs text-foreground/50">
                                    Qty {calculation?.quantity ?? pi.quantity_included} · KES{' '}
                                    {(calculation?.lineTotal ?? 0).toLocaleString()}
                                  </p>
                                  <span
                                    className={`inline-flex items-center gap-1 text-[9px] ${manualOverrideActive ? 'text-amber-500/90' : 'text-foreground/35'}`}
                                  >
                                    {manualOverrideActive && <Wrench size={10} />}
                                    {calculation?.explanation ||
                                      (isFixedRule ? 'Fixed package quantity' : 'Item unavailable')}
                                  </span>
                                </div>
                              </div>
                              <div className="flex gap-2 flex-shrink-0">
                                <button
                                  onClick={() => openEditItemModal(pi)}
                                  className="px-3 py-1 rounded-full text-[9px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/10"
                                  style={{ borderColor: gold.border }}
                                >
                                  <Edit2 size={10} className="inline mr-1" /> Edit
                                </button>
                                <button
                                  onClick={() => removeItemFromPackage(pi.item_id, pi.setup_type)}
                                  className="px-3 py-1 rounded-full text-[9px] uppercase tracking-wider font-medium border text-red-500 border-red-500/30 hover:bg-red-500/10"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* Restaurant Items */}
                  <div ref={restaurantItemsRef}>
                    <div className="flex items-center gap-2 mb-3">
                      <Coffee size={14} className="text-foreground/60" />
                      <h4 className="text-xs font-medium text-foreground/80">Restaurant Style</h4>
                      <span className="text-[9px] text-foreground/30 ml-auto">
                        {restaurantPackageItems.length} items
                      </span>
                    </div>
                    {restaurantPackageItems.length === 0 ? (
                      <p className="text-foreground/40 text-sm pl-6">
                        {includedItemsSearchTerm
                          ? 'No restaurant items match this search.'
                          : 'No restaurant items yet.'}
                      </p>
                    ) : (
                      <div
                        className="space-y-2 pl-6 max-h-48 overflow-y-auto pr-2"
                        style={{ scrollbarWidth: 'thin' }}
                      >
                        {restaurantPackageItems.map((pi) => {
                          const item = getCatalogItemMeta(pi.item_id)
                          const calculation = getPackageItemCalculation(pi)
                          const isFixedRule = !isScalableQuantityRule(item?.quantity_rule)
                          const manualOverrideActive = Boolean(
                            !isFixedRule && pi.is_manual_override
                          )
                          return (
                            <div
                              key={`restaurant-${pi.item_id}`}
                              className="flex items-center justify-between p-3 rounded-lg border flex-shrink-0"
                              style={{ borderColor: gold.border }}
                            >
                              <div className="flex items-center gap-3">
                                {/* Item Thumbnail with click to expand */}
                                <div
                                  className={`relative w-12 h-12 rounded-lg overflow-hidden group flex-shrink-0 ${item?.image_url ? 'cursor-pointer' : ''}`}
                                  onClick={() =>
                                    item?.image_url &&
                                    setExpandedImage({ url: item.image_url, name: item.name })
                                  }
                                >
                                  <ItemThumbnail
                                    src={item?.image_url}
                                    alt={item?.name || 'Item'}
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                                    category={
                                      categories.find(
                                        (category) => category.id === item?.category_id
                                      )?.name
                                    }
                                    iconClassName="w-6 h-6"
                                  />
                                  {item?.image_url && (
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                      <Eye size={14} className="text-white" />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <p className="text-sm text-foreground">
                                    {item?.name || 'Unknown'}
                                  </p>
                                  <p className="text-[10px] text-foreground/40">
                                    Base: KES {item?.base_price?.toLocaleString() ?? '0'} · Rule:{' '}
                                    {formatQuantityRule(item?.quantity_rule)}
                                    {item?.max_capacity ? ` · Capacity ${item.max_capacity}` : ''}
                                    {item?.default_auto_calculate === false
                                      ? ' · Auto-calc off'
                                      : ''}
                                  </p>
                                  <p className="text-xs text-foreground/50">
                                    Qty {calculation?.quantity ?? pi.quantity_included} · KES{' '}
                                    {(calculation?.lineTotal ?? 0).toLocaleString()}
                                  </p>
                                  <span
                                    className={`inline-flex items-center gap-1 text-[9px] ${manualOverrideActive ? 'text-amber-500/90' : 'text-foreground/35'}`}
                                  >
                                    {manualOverrideActive && <Wrench size={10} />}
                                    {calculation?.explanation ||
                                      (isFixedRule ? 'Fixed package quantity' : 'Item unavailable')}
                                  </span>
                                </div>
                              </div>
                              <div className="flex gap-2 flex-shrink-0">
                                <button
                                  onClick={() => openEditItemModal(pi)}
                                  className="px-3 py-1 rounded-full text-[9px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/10"
                                  style={{ borderColor: gold.border }}
                                >
                                  <Edit2 size={10} className="inline mr-1" /> Edit
                                </button>
                                <button
                                  onClick={() => removeItemFromPackage(pi.item_id, pi.setup_type)}
                                  className="px-3 py-1 rounded-full text-[9px] uppercase tracking-wider font-medium border text-red-500 border-red-500/30 hover:bg-red-500/10"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Enhanced Edit Item Quantity Modal with Manual Override */}
      <AnimatePresence>
        {showEditItemModal && editingPackageItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowEditItemModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="border-b p-4 flex items-center justify-between"
                style={{ borderColor: gold.border }}
              >
                <h2 className="text-lg font-light text-foreground">Edit Item Quantity</h2>
                <button
                  onClick={() => setShowEditItemModal(false)}
                  className="p-1 rounded-full hover:bg-foreground/10"
                >
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>

              <div className="p-6">
                <h3 className="text-lg font-light mb-4">Edit Item Quantity</h3>

                <div className="space-y-4">
                  {/* ─── Item Info ─── */}
                  <div className="rounded-lg border p-3" style={{ borderColor: gold.border }}>
                    <p className="text-sm text-foreground font-medium">
                      {items.find((i) => i.id === editingPackageItem.item_id)?.name || 'Unknown'}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[10px] text-foreground/60">
                      <div>
                        <span className="block text-foreground/40 uppercase tracking-wider">
                          Base price
                        </span>
                        <span>KES {editingItemRecord?.base_price?.toLocaleString() ?? '0'}</span>
                      </div>
                      <div>
                        <span className="block text-foreground/40 uppercase tracking-wider">
                          Rule
                        </span>
                        <span>{formatQuantityRule(editingItemRecord?.quantity_rule)}</span>
                      </div>
                      <div>
                        <span className="block text-foreground/40 uppercase tracking-wider">
                          Capacity
                        </span>
                        <span>{editingItemRecord?.max_capacity || 0}</span>
                      </div>
                      <div>
                        <span className="block text-foreground/40 uppercase tracking-wider">
                          Auto-calc
                        </span>
                        <span>
                          {editingItemRecord?.default_auto_calculate === false ? 'Off' : 'On'}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-[10px] text-foreground/40">
                      {isEditingFixedRuleItem
                        ? 'Fixed quantity'
                        : editingItemRecord?.quantity_rule
                          ? 'Auto-calculated'
                          : 'Fixed quantity'}
                    </p>
                  </div>

                  {!isEditingFixedRuleItem && (
                    <div>
                      <label className="text-xs text-foreground/50 block mb-2">Quantity Mode</label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditIsManual(false)}
                          aria-pressed={!editIsManual}
                          className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                            !editIsManual ? 'text-black' : 'text-foreground/40 border'
                          }`}
                          style={
                            !editIsManual
                              ? { background: gold.metallic }
                              : { borderColor: gold.border }
                          }
                        >
                          {editingItemRecord?.default_auto_calculate === false
                            ? 'Use Package Quantity'
                            : 'Use Item Rule'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditIsManual(true)}
                          aria-pressed={editIsManual}
                          className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                            editIsManual ? 'text-black' : 'text-foreground/40 border'
                          }`}
                          style={
                            editIsManual
                              ? { background: gold.metallic }
                              : { borderColor: gold.border }
                          }
                        >
                          Manual Override
                        </button>
                      </div>
                      <p className="text-[10px] text-foreground/40 mt-2">
                        {editIsManual
                          ? 'The package will always use the quantity entered below, regardless of guest count.'
                          : editingItemRecord?.default_auto_calculate === false
                            ? 'Automatic calculation is disabled for this catalog item; the saved package quantity is used.'
                            : 'The item rule recalculates quantity from guest count and capacity.'}
                      </p>
                    </div>
                  )}

                  {(isEditingFixedRuleItem || editIsManual) && (
                    <div>
                      <label className="text-xs text-foreground/50 block mb-2">
                        {isEditingFixedRuleItem ? 'Fixed Package Quantity' : 'Override Quantity'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={editQuantity}
                        onChange={(e) => setEditQuantity(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                      />
                      {isEditingFixedRuleItem && (
                        <p className="text-[10px] text-foreground/40 mt-2">
                          This quantity is used as-is and does not scale with guest count.
                        </p>
                      )}
                    </div>
                  )}

                  {/* ─── Setup Type ─── */}
                  <div>
                    <label className="text-xs text-foreground/50 block mb-2">Setup Type</label>
                    <select
                      value={editSetupType}
                      onChange={(e) => setEditSetupType(e.target.value)}
                      className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    >
                      <option value="theater">Theater</option>
                      <option value="restaurant">Restaurant</option>
                    </select>
                  </div>

                  {/* ─── Actions ─── */}
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => setShowEditItemModal(false)}
                      className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border"
                      style={{ borderColor: gold.border }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() =>
                        updatePackageItem(
                          editingPackageItem.item_id,
                          isEditingFixedRuleItem || editIsManual
                            ? editQuantity
                            : editingPackageItem.quantity_included || 1,
                          editIsManual,
                          editSetupType
                        )
                      }
                      className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                      style={{ background: gold.metallic }}
                    >
                      <Check size={12} className="inline mr-1" /> Save
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image Expand Modal */}
      <AnimatePresence>
        {expandedImage && (
          <ImageModal
            imageUrl={expandedImage.url}
            itemName={expandedImage.name}
            onClose={() => setExpandedImage(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
