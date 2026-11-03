'use client'

import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronUp, Download, Loader2, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { buildCatalogImportNames } from '@/lib/catalogImportNames'

interface Service {
  id: number
  name: string
}

interface Category {
  id: number
  service_id: number
  name: string
  icon: string | null
  display_order: number
  is_active: boolean
}

interface CatalogItem {
  id: number
  service_id: number
  category_id: number
  name: string
  description: string | null
  base_price: number
  unit_type: string
  source_tier: string
  image_url: string | null
  popular: boolean
  is_active: boolean
  quantity_rule: string
  max_capacity: number | null
  default_auto_calculate: boolean | null
}

type DifferenceField =
  | 'description'
  | 'base_price'
  | 'unit_type'
  | 'source_tier'
  | 'image_url'
  | 'popular'
  | 'is_active'
  | 'quantity_rule'
  | 'max_capacity'
  | 'default_auto_calculate'

interface Comparison {
  source: CatalogItem
  importName: string
  categoryName: string
  destination: CatalogItem | null
  hasDifferences: boolean
  missingCategory: boolean
}

interface ImportResult {
  added_count: number
  updated_count: number
  skipped_count: number
  category_count: number
}

interface ImportItemsPanelProps {
  open: boolean
  sourceService: Service
  destinationService: Service
  onClose: () => void
  onImported: () => void
}

const fieldLabels: Record<DifferenceField, string> = {
  description: 'Description',
  base_price: 'Price',
  unit_type: 'Unit type',
  source_tier: 'Tier',
  image_url: 'Image',
  popular: 'Popular flag',
  is_active: 'Active status',
  quantity_rule: 'Quantity rule',
  max_capacity: 'Capacity',
  default_auto_calculate: 'Auto-calculate quantity',
}

const comparableFields: DifferenceField[] = [
  'description',
  'base_price',
  'unit_type',
  'source_tier',
  'image_url',
  'popular',
  'is_active',
  'quantity_rule',
  'max_capacity',
  'default_auto_calculate',
]

function normalize(value: string | null | undefined) {
  return (value || '').trim().replace(/\s+/g, ' ').toLowerCase()
}

function displayValue(field: DifferenceField, value: unknown) {
  if (field === 'base_price' && typeof value === 'number') return `KES ${value.toLocaleString()}`
  if (field === 'image_url') return value ? 'Present' : 'Missing'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (value === null || value === undefined || value === '') return 'Empty'
  return String(value)
}

function isDifferent(source: CatalogItem, destination: CatalogItem, field: DifferenceField) {
  return displayValue(field, source[field]) !== displayValue(field, destination[field])
}

export function ImportItemsPanel({
  open,
  sourceService,
  destinationService,
  onClose,
  onImported,
}: ImportItemsPanelProps) {
  const gold = useGold()
  const [comparisons, setComparisons] = useState<Comparison[]>([])
  const [selectedItems, setSelectedItems] = useState<Record<number, boolean>>({})
  const [updateFields, setUpdateFields] = useState<Record<number, DifferenceField[]>>({})
  const [expandedItems, setExpandedItems] = useState<Record<number, boolean>>({})
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const loadComparison = useCallback(async () => {
    setSearchTerm('')
    setLoading(true)
    const [
      { data: sourceCategories, error: sourceCategoryError },
      { data: destinationCategories, error: destinationCategoryError },
      { data: sourceItems, error: sourceItemError },
      { data: destinationItems, error: destinationItemError },
      { data: existingItemMappings, error: mappingError },
    ] = await Promise.all([
      supabase
        .from('categories')
        .select('*')
        .eq('service_id', sourceService.id)
        .order('display_order'),
      supabase
        .from('categories')
        .select('*')
        .eq('service_id', destinationService.id)
        .order('display_order'),
      supabase.from('items').select('*').eq('service_id', sourceService.id).order('name'),
      supabase.from('items').select('*').eq('service_id', destinationService.id).order('name'),
      supabase
        .from('catalog_item_import_map')
        .select('source_item_id, destination_item_id')
        .eq('source_service_id', sourceService.id)
        .eq('destination_service_id', destinationService.id),
    ])

    if (mappingError) {
      toast.error('Apply the catalog mapping migration before importing items')
      setLoading(false)
      return
    }

    if (
      sourceCategoryError ||
      destinationCategoryError ||
      sourceItemError ||
      destinationItemError
    ) {
      toast.error('Unable to compare the two catalogs')
      setLoading(false)
      return
    }

    const sourceCategoryRows = (sourceCategories || []) as Category[]
    const destinationCategoryRows = (destinationCategories || []) as Category[]
    const sourceItemRows = (sourceItems || []) as CatalogItem[]
    const destinationItemRows = (destinationItems || []) as CatalogItem[]
    const destinationCategoryByName = new Map(
      destinationCategoryRows.map((category) => [normalize(category.name), category])
    )
    const mappedDestinationIds = new Map(
      (existingItemMappings || []).map((mapping) => [
        mapping.source_item_id,
        mapping.destination_item_id,
      ])
    )
    const destinationItemsById = new Map(destinationItemRows.map((item) => [item.id, item]))
    const importNames = buildCatalogImportNames(sourceItemRows, destinationItemRows)
    const destinationItemsByKey = new Map(
      destinationItemRows.map((item) => [
        `${normalize(item.name)}::${normalize(item.source_tier)}`,
        item,
      ])
    )

    const nextComparisons = sourceItemRows.map((item) => {
      const sourceCategory = sourceCategoryRows.find((category) => category.id === item.category_id)
      const categoryName = sourceCategory?.name || 'Uncategorized'
      const destinationCategory = destinationCategoryByName.get(normalize(categoryName))
      const importName = importNames.get(item.id) || item.name
      const mappedDestinationId = mappedDestinationIds.get(item.id)
      const destination = mappedDestinationId
        ? destinationItemsById.get(mappedDestinationId) || null
        : destinationItemsByKey.get(`${normalize(importName)}::${normalize(item.source_tier)}`) ||
          null
      const hasDifferences = destination
        ? comparableFields.some((field) => isDifferent(item, destination, field))
        : false

      return {
        source: item,
        importName,
        categoryName,
        destination,
        hasDifferences,
        missingCategory: !destinationCategory,
      }
    })

    setComparisons(nextComparisons)
    setSelectedItems(
      Object.fromEntries(
        nextComparisons.map((comparison) => [comparison.source.id, !comparison.destination])
      )
    )
    setUpdateFields({})
    setExpandedItems({})
    setLoading(false)
  }, [destinationService.id, sourceService.id])

  useEffect(() => {
    if (!open) return
    // The panel must refresh its remote comparison when opened or when the direction changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadComparison()
  }, [loadComparison, open])

  function toggleField(itemId: number, field: DifferenceField) {
    setUpdateFields((current) => {
      const fields = current[itemId] || []
      const nextFields = fields.includes(field)
        ? fields.filter((value) => value !== field)
        : [...fields, field]
      return { ...current, [itemId]: nextFields }
    })
    setSelectedItems((current) => ({ ...current, [itemId]: true }))
  }

  function toggleItem(itemId: number) {
    setSelectedItems((current) => ({ ...current, [itemId]: !current[itemId] }))
  }

  function toggleCategory(categoryName: string, checked: boolean) {
    setSelectedItems((current) => {
      const next = { ...current }
      filteredComparisons
        .filter((comparison) => comparison.categoryName === categoryName && !comparison.destination)
        .forEach((comparison) => {
          next[comparison.source.id] = checked
        })
      return next
    })
  }

  function selectAllNewItems() {
    setSelectedItems((current) => {
      const next = { ...current }
      comparisons.forEach((comparison) => {
        if (!comparison.destination) next[comparison.source.id] = true
      })
      return next
    })
  }

  function deselectAllItems() {
    setSelectedItems({})
    setUpdateFields({})
  }

  async function handleImport() {
    const selections = comparisons
      .filter((comparison) => selectedItems[comparison.source.id])
      .map((comparison) => ({
        source_item_id: comparison.source.id,
        destination_name: comparison.importName,
        update_fields: updateFields[comparison.source.id] || [],
      }))
      .filter((selection) => {
        const comparison = comparisons.find((row) => row.source.id === selection.source_item_id)
        return Boolean(
          comparison && (!comparison.destination || selection.update_fields.length > 0)
        )
      })

    if (selections.length === 0) {
      toast.error('Select a new item or choose fields to update')
      return
    }

    setImporting(true)
    const { data, error } = await supabase.rpc('import_catalog_items', {
      p_source_service_id: sourceService.id,
      p_destination_service_id: destinationService.id,
      p_selections: selections,
    })

    if (error) {
      toast.error(error.message || 'Import failed')
      setImporting(false)
      return
    }

    const result = data as ImportResult
    toast.success(
      `${result.added_count} added, ${result.updated_count} updated, ${result.skipped_count} skipped`
    )
    setImporting(false)
    onImported()
    onClose()
  }

  const normalizedSearchTerm = searchTerm.trim().toLowerCase()
  const filteredComparisons = normalizedSearchTerm
    ? comparisons.filter((comparison) =>
        [
          comparison.importName,
          comparison.source.name,
          comparison.source.description || '',
          comparison.categoryName,
          comparison.source.source_tier,
        ].some((value) => value.toLowerCase().includes(normalizedSearchTerm))
      )
    : comparisons
  const categories = [...new Set(filteredComparisons.map((comparison) => comparison.categoryName))]
  const newItemCount = comparisons.filter((comparison) => !comparison.destination).length
  const selectedCount = comparisons.filter(
    (comparison) =>
      selectedItems[comparison.source.id] &&
      (!comparison.destination || (updateFields[comparison.source.id] || []).length > 0)
  ).length
  const changedCount = comparisons.filter((comparison) => comparison.hasDifferences).length

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/60" onClick={onClose}>
      <aside
        className="absolute right-0 top-0 h-full w-full max-w-xl overflow-y-auto bg-background border-l p-5 sm:p-6"
        style={{ borderColor: gold.colors.border }}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-4 border-b pb-4"
          style={{ borderColor: gold.colors.border }}
        >
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-foreground/40">
              Catalog importer
            </p>
            <h2 className="text-xl font-light mt-1">
              {sourceService.name}{' '}
              <ArrowRight size={16} className="inline mx-1 text-foreground/40" />{' '}
              {destinationService.name}
            </h2>
            <p className="text-xs text-foreground/50 mt-2">
              New items are added. Existing items are never changed unless you select individual
              fields.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-foreground/10"
            aria-label="Close importer"
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-foreground/50">
            <Loader2 size={18} className="animate-spin mr-2" /> Comparing catalogs...
          </div>
        ) : (
          <div className="py-5 space-y-5">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
              />
              <input
                type="search"
                aria-label="Search imported items"
                placeholder="Search items, categories, or descriptions..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full rounded-full border bg-transparent py-2 pl-10 pr-10 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:ring-1"
                style={{ borderColor: gold.colors.border }}
              />
              {searchTerm && (
                <button
                  type="button"
                  aria-label="Clear item search"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-foreground/40 hover:text-foreground"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[10px] text-foreground/40">
                Bulk actions apply across all categories, regardless of search.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={selectAllNewItems}
                  disabled={importing || newItemCount === 0}
                  className="rounded-full border px-3 py-2 text-[9px] font-medium uppercase tracking-wider disabled:opacity-40"
                  style={{ borderColor: gold.colors.border }}
                >
                  Select new all
                </button>
                <button
                  type="button"
                  onClick={deselectAllItems}
                  disabled={importing || selectedCount === 0}
                  className="rounded-full border px-3 py-2 text-[9px] font-medium uppercase tracking-wider disabled:opacity-40"
                  style={{ borderColor: gold.colors.border }}
                >
                  Deselect all
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-foreground/50">
              <span>
                {filteredComparisons.length === comparisons.length
                  ? `${comparisons.length} source items`
                  : `${filteredComparisons.length} of ${comparisons.length} items shown`}{' '}
                · {changedCount} with differences
              </span>
              <span>{selectedCount} selected</span>
            </div>

            {categories.map((categoryName) => {
              const categoryComparisons = filteredComparisons.filter(
                (comparison) => comparison.categoryName === categoryName
              )
              const importable = categoryComparisons.filter((comparison) => !comparison.destination)
              const allSelected =
                importable.length > 0 &&
                importable.every((comparison) => selectedItems[comparison.source.id])

              return (
                <section
                  key={categoryName}
                  className="border rounded-xl overflow-hidden"
                  style={{ borderColor: gold.colors.border }}
                >
                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ background: gold.colors.glow }}
                  >
                    <div>
                      <h3 className="text-sm text-foreground">{categoryName}</h3>
                      {categoryComparisons.some((comparison) => comparison.missingCategory) && (
                        <p className="text-[10px] text-foreground/40 mt-1">
                          Category will be created
                        </p>
                      )}
                    </div>
                    {importable.length > 0 && (
                      <label className="text-[10px] text-foreground/50 flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={(event) => toggleCategory(categoryName, event.target.checked)}
                        />
                        Select new
                      </label>
                    )}
                  </div>

                  <div className="divide-y" style={{ borderColor: gold.colors.border }}>
                    {categoryComparisons.map((comparison) => {
                      const itemId = comparison.source.id
                      const fields = updateFields[itemId] || []
                      const expanded = expandedItems[itemId]
                      const status = !comparison.destination
                        ? 'New'
                        : comparison.hasDifferences
                          ? 'Different'
                          : 'Same'

                      return (
                        <div key={itemId} className="p-4">
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedItems[itemId])}
                              disabled={
                                Boolean(comparison.destination) && !comparison.hasDifferences
                              }
                              onChange={() => toggleItem(itemId)}
                              className="mt-1"
                            />
                            {comparison.source.image_url ? (
                              <img
                                src={comparison.source.image_url}
                                alt=""
                                className="w-10 h-10 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-foreground/5" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm truncate">{comparison.importName}</p>
                                <span
                                  className={`text-[9px] px-2 py-0.5 rounded-full ${status === 'New' ? 'bg-green-500/15 text-green-500' : status === 'Different' ? 'bg-amber-500/15 text-amber-500' : 'bg-foreground/10 text-foreground/40'}`}
                                >
                                  {status}
                                </span>
                              </div>
                              {comparison.destination && comparison.hasDifferences && (
                                <button
                                  onClick={() =>
                                    setExpandedItems((current) => ({
                                      ...current,
                                      [itemId]: !expanded,
                                    }))
                                  }
                                  className="text-[10px] text-foreground/50 mt-1 flex items-center gap-1"
                                >
                                  {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}{' '}
                                  Review differences
                                </button>
                              )}
                              {!comparison.destination && (
                                <p className="text-[10px] text-foreground/40 mt-1">
                                  KES {comparison.source.base_price.toLocaleString()}
                                </p>
                              )}
                            </div>
                          </div>

                          {expanded && comparison.destination && (
                            <div className="mt-3 ml-7 space-y-2">
                              {comparableFields
                                .filter((field) =>
                                  isDifferent(comparison.source, comparison.destination!, field)
                                )
                                .map((field) => (
                                  <label
                                    key={field}
                                    className="flex items-start gap-2 text-[10px] text-foreground/60"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={fields.includes(field)}
                                      onChange={() => toggleField(itemId, field)}
                                      className="mt-0.5"
                                    />
                                    <span className="flex-1">
                                      <strong className="font-medium text-foreground/80">
                                        {fieldLabels[field]}
                                      </strong>
                                      <br />
                                      Source: {displayValue(field, comparison.source[field])} ·
                                      Destination:{' '}
                                      {displayValue(field, comparison.destination?.[field])}
                                    </span>
                                  </label>
                                ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}

            {filteredComparisons.length === 0 && (
              <p className="text-center py-12 text-sm text-foreground/50">
                {comparisons.length === 0
                  ? 'No source items found.'
                  : 'No items match your search.'}
              </p>
            )}
          </div>
        )}

        <div
          className="sticky bottom-0 bg-background pt-4 border-t"
          style={{ borderColor: gold.colors.border }}
        >
          <button
            onClick={handleImport}
            disabled={loading || importing || selectedCount === 0}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-40"
            style={gold.getMetallicStyle()}
          >
            {importing ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {importing ? 'Importing...' : `Import ${selectedCount} selected`}
          </button>
        </div>
      </aside>
    </div>
  )
}
