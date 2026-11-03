'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { Download, Plus, Package as PackageIcon, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { buildCatalogDuplicateName } from '@/lib/catalogDuplicateNames'
import { getTableSize } from '@/lib/settings'
import { type CatalogAuditEntry, type CatalogPriceHistory } from '@/lib/catalogAuditHistory'
import {
  calculatePackageTierTotal,
  DEFAULT_PACKAGE_GUEST_COUNT,
  isScalableQuantityRule,
  type PackageTierItem,
} from '@/lib/quoteCalculations'
import { EmptyState } from '@/components/admin/EmptyState'
import { Pagination } from '@/components/admin/Pagination'
import { ItemCard } from './_components/ItemCard'
import { ItemsTable } from './_components/ItemsTable'
import { ItemFormModal } from './_components/ItemFormModal'
import { ItemDetailsModal } from './_components/ItemDetailsModal'
import { ItemsSkeleton } from './_components/ItemsSkeleton'
import { ImportItemsPanel } from './_components/ImportItemsPanel'
import { AdminDocumentExports } from '@/components/admin/AdminDocumentExports'
import type { AdminDocumentData } from '@/lib/adminDocumentExport'
import {
  Category,
  enrichItem,
  EnrichedItem,
  Item,
  ItemFormData,
  Package,
  PackageItem,
  PackageImpactPreview,
  Service,
} from './_components/types'

const PAGE_SIZE = 20

export default function AdminItemsPage() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()

  const [items, setItems] = useState<Item[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [packages, setPackages] = useState<Package[]>([])
  const [packageItems, setPackageItems] = useState<PackageItem[]>([])
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null)
  const [importSourceServiceId, setImportSourceServiceId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showImportPanel, setShowImportPanel] = useState(false)
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [duplicatingItemId, setDuplicatingItemId] = useState<number | null>(null)
  const [viewingItem, setViewingItem] = useState<EnrichedItem | null>(null)
  const [itemHistory, setItemHistory] = useState<CatalogAuditEntry[]>([])
  const [itemHistoryLoading, setItemHistoryLoading] = useState(false)
  const itemHistoryRequestRef = useRef(0)
  const duplicateItemInProgressRef = useRef(false)
  const [priceHistoryByItem, setPriceHistoryByItem] = useState<Record<number, CatalogPriceHistory>>(
    {}
  )
  const [page, setPage] = useState(1)
  const [tableSize, setTableSize] = useState(9)

  // ─── Search and Filter States ──────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterTier, setFilterTier] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterPackage, setFilterPackage] = useState('all')

  const [formData, setFormData] = useState<ItemFormData>({
    service_id: 1,
    category_id: 0,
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

  // ─── Filtered Items ──────────────────────────────────────────────────────────
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesCategory =
      filterCategory === 'all' ||
      (filterCategory === 'uncategorised' && item.category_id === null) ||
      item.category_id === parseInt(filterCategory)
    const matchesTier = filterTier === 'all' || item.source_tier === filterTier
    const matchesStatus =
      filterStatus === 'all' ||
      (filterStatus === 'active' && item.is_active) ||
      (filterStatus === 'inactive' && !item.is_active)

    let matchesPackage = true
    if (filterPackage !== 'all') {
      const packageId = parseInt(filterPackage)
      matchesPackage = packageItems.some(
        (pi) => pi.item_id === item.id && pi.package_id === packageId
      )
    }

    return matchesSearch && matchesCategory && matchesTier && matchesStatus && matchesPackage
  })

  const enrichedItems = filteredItems.map((item) => ({
    ...enrichItem(item, categories, packages, packageItems),
    latestPriceChange: priceHistoryByItem[item.id] || null,
  }))
  const itemExportData: AdminDocumentData = {
    title: `${services.find((service) => service.id === selectedServiceId)?.name || 'Events District'} Item Catalog`,
    subtitle: `Filtered catalog items | ${filteredItems.length} record(s) | All prices in KES`,
    filename: `eventsdistrict-items-${selectedServiceId || 'catalog'}-${new Date().toISOString().slice(0, 10)}`,
    columns: [
      { key: 'name', label: 'Item', width: 2 },
      { key: 'category', label: 'Category' },
      { key: 'service', label: 'Service' },
      { key: 'price', label: 'Base price (KES)', numberFormat: '#,##0.00' },
      { key: 'unit', label: 'Unit' },
      { key: 'tier', label: 'Tier' },
      { key: 'quantityRule', label: 'Quantity rule' },
      { key: 'maxCapacity', label: 'Capacity' },
      { key: 'status', label: 'Status' },
      { key: 'packages', label: 'Packages', width: 2 },
    ],
    rows: filteredItems.map((item) => ({
      name: item.name,
      category:
        categories.find((category) => category.id === item.category_id)?.name || 'Uncategorised',
      service: services.find((service) => service.id === item.service_id)?.name || 'Unknown',
      price: item.base_price,
      unit: item.unit_type,
      tier: item.source_tier,
      quantityRule: item.quantity_rule || 'fixed',
      maxCapacity: item.max_capacity || '',
      status: item.is_active ? 'Active' : 'Inactive',
      packages:
        packageItems
          .filter((packageItem) => packageItem.item_id === item.id)
          .map(
            (packageItem) => packages.find((record) => record.id === packageItem.package_id)?.name
          )
          .filter(Boolean)
          .join(', ') || 'None',
    })),
    footnote: 'Prices reflect current catalog values and do not include event-specific quantities.',
  }
  const pagedItems = enrichedItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const hasActiveFilters = Boolean(
    searchTerm ||
    filterCategory !== 'all' ||
    filterTier !== 'all' ||
    filterStatus !== 'all' ||
    filterPackage !== 'all'
  )
  const selectedService = services.find((service) => service.id === selectedServiceId)
  const importSourceServices = selectedService
    ? services.filter((service) => service.id !== selectedService.id)
    : []
  const importSourceService =
    importSourceServices.find((service) => service.id === importSourceServiceId) ||
    importSourceServices[0] ||
    null
  const packageImpacts: PackageImpactPreview[] = []

  if (editingItem) {
    const affectedEntries = packageItems.filter(
      (packageItem) => packageItem.item_id === editingItem.id
    )
    const affectedKeys = new Set(
      affectedEntries.map((entry) => `${entry.package_id}:${entry.setup_type}`)
    )
    for (const key of affectedKeys) {
      const [packageIdValue, setupType] = key.split(':')
      const packageId = Number(packageIdValue)
      const packageRecord = packages.find((candidate) => candidate.id === packageId)
      if (!packageRecord) continue
      const setupItems = packageItems.filter(
        (entry) => entry.package_id === packageId && entry.setup_type === setupType
      )
      const totalFor = (useProposedItem: boolean) => {
        const calculations: PackageTierItem[] = setupItems.flatMap((packageItem) => {
          const catalogItem = items.find((candidate) => candidate.id === packageItem.item_id)
          if (!catalogItem) return []
          const isChangedItem = catalogItem.id === editingItem.id && useProposedItem
          const price = isChangedItem ? formData.base_price : catalogItem.base_price
          const quantityRule = isChangedItem
            ? formData.quantity_rule || 'fixed'
            : catalogItem.quantity_rule || 'fixed'
          const maxCapacity = isChangedItem ? formData.max_capacity : catalogItem.max_capacity || 0
          return [
            {
              basePrice: price,
              quantityRule,
              maxCapacity,
              quantityIncluded: packageItem.quantity_included || 1,
              isManualOverride:
                isScalableQuantityRule(quantityRule) && Boolean(packageItem.is_manual_override),
              manualQuantity: packageItem.manual_quantity || packageItem.quantity_included || 1,
              defaultAutoCalculate: catalogItem.default_auto_calculate !== false,
            },
          ]
        })
        return calculatePackageTierTotal(calculations, DEFAULT_PACKAGE_GUEST_COUNT, tableSize)
      }
      packageImpacts.push({
        packageName: packageRecord.name,
        setupType,
        currentTotal: totalFor(false),
        proposedTotal: totalFor(true),
        quantityRuleChanged:
          formData.quantity_rule !== (editingItem.quantity_rule || 'fixed') ||
          formData.max_capacity !== (editingItem.max_capacity || 0),
      })
    }
  }

  useEffect(() => {
    // Reset pagination when the visible item set changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1)
  }, [searchTerm, filterCategory, filterTier, filterStatus, filterPackage, selectedServiceId])

  useEffect(() => {
    fetchServices()
    getTableSize().then((configuredSize) => {
      if (configuredSize > 0) setTableSize(configuredSize)
    })
  }, [])

  useEffect(() => {
    if (selectedServiceId) {
      fetchCategories()
      fetchItems()
      fetchPackages()
      fetchPackageItems()
    }
  }, [selectedServiceId])

  async function fetchServices() {
    const { data, error } = await supabase
      .from('services')
      .select('id, name')
      .eq('is_active', true)
      .order('display_order')

    if (!error && data && data.length > 0) {
      setServices(data)
      setSelectedServiceId(data[0].id)
    }
    setLoading(false)
  }

  async function fetchCategories() {
    if (!selectedServiceId) return
    const { data, error } = await supabase
      .from('categories')
      .select('id, name')
      .eq('service_id', selectedServiceId)
      .eq('is_active', true)
      .order('display_order')

    if (!error && data) {
      setCategories(data)
    }
  }

  async function fetchItems() {
    if (!selectedServiceId) return
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('service_id', selectedServiceId)
      .order('id', { ascending: false })

    if (!error && data) {
      setItems(data)
      const itemIds = data.map((item) => item.id)
      if (itemIds.length === 0) {
        setPriceHistoryByItem({})
        return
      }

      const { data: historyData, error: historyError } = await supabase.rpc(
        'get_latest_catalog_price_history',
        {
          p_resource_type: 'items',
          p_record_ids: itemIds,
        }
      )
      if (historyError) {
        toast.error('Unable to load item price history')
        setPriceHistoryByItem({})
        return
      }

      setPriceHistoryByItem(
        Object.fromEntries(
          ((historyData || []) as CatalogPriceHistory[]).map((entry) => [entry.record_id, entry])
        )
      )
    }
  }

  async function openItemDetails(item: EnrichedItem) {
    const requestId = ++itemHistoryRequestRef.current
    setViewingItem(item)
    setItemHistory([])
    setItemHistoryLoading(true)
    const { data, error } = await supabase.rpc('get_catalog_audit_history', {
      p_record_type: 'item',
      p_record_id: item.id,
    })

    if (requestId !== itemHistoryRequestRef.current) return

    if (error) {
      toast.error('Unable to load item change history')
    } else {
      setItemHistory((data || []) as CatalogAuditEntry[])
    }
    setItemHistoryLoading(false)
  }

  async function fetchPackages() {
    if (!selectedServiceId) return
    const { data, error } = await supabase
      .from('packages')
      .select('id, name, description, base_price, is_active')
      .eq('service_id', selectedServiceId)
      .eq('is_active', true)
      .order('display_order')

    if (!error && data) {
      setPackages(data)
    }
  }

  async function fetchPackageItems() {
    if (!selectedServiceId) return
    const { data, error } = await supabase
      .from('package_items')
      .select(
        'package_id, item_id, quantity_included, setup_type, is_manual_override, manual_quantity'
      )

    if (!error && data) {
      setPackageItems(data)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (editingItem) {
      const { error } = await supabase.from('items').update(formData).eq('id', editingItem.id)

      if (!error) {
        toast.success('Item updated successfully')
        setShowModal(false)
        fetchItems()
      } else {
        toast.error('Error updating item: ' + error.message)
      }
    } else {
      const { error } = await supabase.from('items').insert([formData])

      if (!error) {
        toast.success('Item created successfully')
        setShowModal(false)
        fetchItems()
      } else {
        toast.error('Error creating item: ' + error.message)
      }
    }
  }

  async function toggleActive(item: Item) {
    const { error } = await supabase
      .from('items')
      .update({ is_active: !item.is_active })
      .eq('id', item.id)

    if (!error) {
      toast.success(`Item ${!item.is_active ? 'activated' : 'deactivated'}`)
      fetchItems()
    }
  }

  async function duplicateItem(item: Item) {
    if (duplicateItemInProgressRef.current) return

    duplicateItemInProgressRef.current = true
    setDuplicatingItemId(item.id)

    try {
      const { data: existingItems, error: nameQueryError } = await supabase
        .from('items')
        .select('name')
        .eq('service_id', item.service_id)

      if (nameQueryError || !existingItems) {
        toast.error(
          nameQueryError
            ? `Could not check existing item names: ${nameQueryError.message}`
            : 'Could not check existing item names'
        )
        return
      }

      const duplicate: ItemFormData = {
        service_id: item.service_id,
        category_id: item.category_id,
        name: buildCatalogDuplicateName(
          item.name,
          existingItems.map((existingItem) => existingItem.name)
        ),
        description: item.description || '',
        base_price: item.base_price,
        unit_type: item.unit_type,
        source_tier: item.source_tier,
        image_url: item.image_url || '',
        popular: item.popular,
        is_active: item.is_active,
        quantity_rule: item.quantity_rule || 'fixed',
        max_capacity: item.max_capacity || 0,
        default_auto_calculate: item.default_auto_calculate !== false,
      }
      const { error: insertError } = await supabase.from('items').insert([duplicate])

      if (insertError) {
        toast.error(`Could not duplicate item: ${insertError.message}`)
        return
      }

      toast.success(`Item duplicated as "${duplicate.name}"`)
      setPage(1)
      await fetchItems()
    } finally {
      duplicateItemInProgressRef.current = false
      setDuplicatingItemId(null)
    }
  }

  async function deleteItem(item: Item) {
    const confirmed = await confirm({
      title: 'Delete item?',
      description: 'This will remove the item from packages and quotes.',
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('items').delete().eq('id', item.id)

    if (!error) {
      toast.success('Item deleted')
      fetchItems()
    } else {
      toast.error('Error deleting item: ' + error.message)
    }
  }

  function openCreateModal() {
    setEditingItem(null)
    setFormData({
      service_id: selectedServiceId || 1,
      category_id: categories[0]?.id || null,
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
    setShowModal(true)
  }

  function openEditModal(item: Item) {
    setEditingItem(item)
    setFormData({
      service_id: item.service_id,
      category_id: item.category_id,
      name: item.name,
      description: item.description || '',
      base_price: item.base_price,
      unit_type: item.unit_type,
      source_tier: item.source_tier,
      image_url: item.image_url || '',
      popular: item.popular,
      is_active: item.is_active,
      quantity_rule: item.quantity_rule || 'fixed',
      max_capacity: item.max_capacity || 0,
      default_auto_calculate: item.default_auto_calculate !== false,
    })
    setShowModal(true)
  }

  function clearFilters() {
    setSearchTerm('')
    setFilterCategory('all')
    setFilterTier('all')
    setFilterStatus('all')
    setFilterPackage('all')
  }

  if (loading) {
    return <ItemsSkeleton />
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-light text-foreground">Items</h1>
          <p className="text-foreground/40 text-sm mt-1">Manage inventory items for each service</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          {importSourceServices.length > 0 && importSourceService && (
            <div className="flex gap-2">
              <select
                aria-label="Import catalog from service"
                value={importSourceService.id}
                onChange={(event) => setImportSourceServiceId(Number(event.target.value))}
                className="min-w-0 rounded-full border bg-transparent px-3 py-2 text-xs text-foreground"
                style={{ borderColor: gold.colors.border }}
              >
                {importSourceServices.map((service) => (
                  <option key={service.id} value={service.id} className="bg-background">
                    From {service.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowImportPanel(true)}
                className="flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-wider"
                style={{ borderColor: gold.colors.border }}
              >
                <Download size={14} /> Import Items
              </button>
            </div>
          )}
          <AdminDocumentExports data={itemExportData} />
          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black shrink-0"
            style={gold.getMetallicStyle()}
          >
            <Plus size={14} /> Add Item
          </button>
        </div>
      </div>

      {/* Service Selector */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {services.map((service) => (
          <button
            key={service.id}
            onClick={() => setSelectedServiceId(service.id)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
              selectedServiceId === service.id
                ? 'text-black'
                : 'text-foreground/40 hover:text-foreground'
            }`}
            style={selectedServiceId === service.id ? gold.getMetallicStyle() : undefined}
          >
            {service.name}
          </button>
        ))}
      </div>

      {/* ─── SEARCH AND FILTERS ─── */}
      <div className="space-y-3 mb-6">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
          />
          <input
            type="text"
            placeholder="Search items by name or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent border-b border-foreground/20 py-2 pl-10 pr-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-transparent border-b border-foreground/20 py-2 px-2 sm:px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
          >
            <option value="all">All Categories</option>
            <option value="uncategorised">Uncategorised</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={filterTier}
            onChange={(e) => setFilterTier(e.target.value)}
            className="bg-transparent border-b border-foreground/20 py-2 px-2 sm:px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
          >
            <option value="all">All Tiers</option>
            <option value="essential">Essential</option>
            <option value="signature">Signature</option>
            <option value="luxury">Luxury</option>
            <option value="standalone">Standalone</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-transparent border-b border-foreground/20 py-2 px-2 sm:px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={filterPackage}
            onChange={(e) => setFilterPackage(e.target.value)}
            className="bg-transparent border-b border-foreground/20 py-2 px-2 sm:px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
          >
            <option value="all">All Packages</option>
            {packages.map((pkg) => (
              <option key={pkg.id} value={pkg.id}>
                {pkg.name}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="col-span-2 sm:col-span-1 px-3 py-2 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.colors.border }}
            >
              <X size={12} className="inline mr-1" /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* ─── RESULTS COUNT ─── */}
      <p className="text-xs text-foreground/40 mb-4">
        Found {filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''}
        {searchTerm && ` matching "${searchTerm}"`}
        {filterPackage !== 'all' &&
          ` in ${packages.find((p) => p.id === parseInt(filterPackage))?.name || 'selected package'}`}
      </p>

      {enrichedItems.length === 0 ? (
        <EmptyState
          icon={PackageIcon}
          title={hasActiveFilters ? 'No items found' : 'No items yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search or filters'
              : 'Add your first item to get started'
          }
          action={
            !hasActiveFilters && (
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                style={gold.getMetallicStyle()}
              >
                <Plus size={14} /> Add Item
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="grid gap-4 lg:hidden">
            {pagedItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                duplicatingItemId={duplicatingItemId}
                onToggleActive={toggleActive}
                onDuplicate={duplicateItem}
                onEdit={openEditModal}
                onDelete={deleteItem}
                onView={openItemDetails}
              />
            ))}
          </div>
          <ItemsTable
            items={pagedItems}
            duplicatingItemId={duplicatingItemId}
            onToggleActive={toggleActive}
            onDuplicate={duplicateItem}
            onEdit={openEditModal}
            onDelete={deleteItem}
            onView={openItemDetails}
          />

          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={enrichedItems.length}
            onPageChange={setPage}
          />
        </>
      )}

      <ItemFormModal
        open={showModal}
        editingItem={editingItem}
        formData={formData}
        setFormData={setFormData}
        services={services}
        categories={categories}
        packageImpacts={packageImpacts}
        onSubmit={handleSubmit}
        onClose={() => setShowModal(false)}
      />

      <ItemDetailsModal
        item={viewingItem}
        history={itemHistory}
        historyLoading={itemHistoryLoading}
        onClose={() => setViewingItem(null)}
        onEdit={(item) => {
          setViewingItem(null)
          openEditModal(item)
        }}
      />

      {importSourceService && selectedService && (
        <ImportItemsPanel
          open={showImportPanel}
          sourceService={importSourceService}
          destinationService={selectedService}
          onClose={() => setShowImportPanel(false)}
          onImported={fetchItems}
        />
      )}

      {dialog}
    </div>
  )
}
