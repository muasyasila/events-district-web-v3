'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Search, X } from 'lucide-react'
import { CatalogItemCard, quoteHrefForService } from './CatalogItemCard'
import { CatalogToaster } from './CatalogToaster'
import type { PublicCatalogItem } from '@/lib/data'
import {
  getCatalogBudgetTier,
  getCatalogStyleLabel,
  getCatalogGuestFit,
} from '@/lib/catalogGuidance'

interface CatalogBrowserProps {
  items: PublicCatalogItem[]
  initialServiceSlug?: string
}

const servicePriority: Record<string, number> = {
  wedding: 0,
  birthday: 1,
  graduation: 2,
  picnic: 3,
}

export function CatalogBrowser({ items, initialServiceSlug }: CatalogBrowserProps) {
  const publicItems = useMemo(
    () => items.filter((item) => item.serviceSlug !== 'traditional-ceremony'),
    [items]
  )
  const weddingDefault = publicItems.find((item) => item.serviceSlug === 'wedding')
  const requestedDefault = publicItems.find((item) => item.serviceSlug === initialServiceSlug)
  const [service, setService] = useState(
    requestedDefault?.serviceSlug ||
      weddingDefault?.serviceSlug ||
      publicItems[0]?.serviceSlug ||
      ''
  )
  const [filtersByService, setFiltersByService] = useState<
    Record<
      string,
      {
        search: string
        category: string
        budget: string
        style: string
        guestFit: string
        popular: boolean
      }
    >
  >({})

  const services = useMemo(
    () =>
      [...new Map(publicItems.map((item) => [item.serviceSlug, item.serviceName])).entries()].sort(
        ([leftSlug], [rightSlug]) => {
          const leftPriority = servicePriority[leftSlug] ?? 99
          const rightPriority = servicePriority[rightSlug] ?? 99
          return leftPriority - rightPriority || leftSlug.localeCompare(rightSlug)
        }
      ),
    [publicItems]
  )
  const activeFilters = filtersByService[service] || {
    search: '',
    category: 'all',
    budget: 'all',
    style: 'all',
    guestFit: 'all',
    popular: false,
  }
  const serviceItems = publicItems.filter((item) => item.serviceSlug === service)
  const categories = [...new Set(serviceItems.map((item) => item.categoryName))].sort((a, b) =>
    a.localeCompare(b)
  )
  const filteredItems = serviceItems.filter((item) => {
    const query = activeFilters.search.trim().toLowerCase()
    const matchesBudget =
      activeFilters.budget === 'all' || getCatalogBudgetTier(item) === activeFilters.budget
    const matchesStyle =
      activeFilters.style === 'all' || getCatalogStyleLabel(item) === activeFilters.style
    const matchesGuestFit =
      activeFilters.guestFit === 'all' ||
      (activeFilters.guestFit === 'intimate' && getCatalogGuestFit(item) === 'intimate') ||
      (activeFilters.guestFit === 'large-group' && getCatalogGuestFit(item) === 'large-group') ||
      (activeFilters.guestFit === 'balanced' && getCatalogGuestFit(item) === 'balanced')
    const matchesPopular = !activeFilters.popular || item.popular

    return (
      (activeFilters.category === 'all' || item.categoryName === activeFilters.category) &&
      matchesBudget &&
      matchesStyle &&
      matchesGuestFit &&
      matchesPopular &&
      (!query ||
        `${item.name} ${item.description || ''} ${item.categoryName}`.toLowerCase().includes(query))
    )
  })

  function updateActiveFilters(
    update: Partial<{
      search: string
      category: string
      budget: string
      style: string
      guestFit: string
      popular: boolean
    }>
  ) {
    setFiltersByService((current) => ({
      ...current,
      [service]: { ...activeFilters, ...update },
    }))
  }

  function clearFilters() {
    updateActiveFilters({
      search: '',
      category: 'all',
      budget: 'all',
      style: 'all',
      guestFit: 'all',
      popular: false,
    })
  }

  const hasFilters =
    Boolean(activeFilters.search.trim()) ||
    activeFilters.category !== 'all' ||
    activeFilters.budget !== 'all' ||
    activeFilters.style !== 'all' ||
    activeFilters.guestFit !== 'all' ||
    activeFilters.popular
  const activeServiceName = services.find(([slug]) => slug === service)?.[1]

  return (
    <div>
      <CatalogToaster />
      <div className="mb-5">
        <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-foreground/45">
          Browse one event at a time
        </p>
        <div
          role="group"
          aria-label="Choose an event type"
          className="flex gap-2 overflow-x-auto border-b pb-3"
          style={{ borderColor: 'var(--gold-border)' }}
        >
          {services.map(([slug, name]) => (
            <button
              key={slug}
              type="button"
              aria-pressed={service === slug}
              onClick={() => setService(slug)}
              className={`shrink-0 rounded-full border px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                service === slug
                  ? 'text-black'
                  : 'text-foreground/55 hover:bg-foreground/5 hover:text-foreground'
              }`}
              style={{
                borderColor: 'var(--gold-border)',
                background: service === slug ? 'var(--gold-metallic)' : undefined,
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {activeServiceName && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--gold-light)]">
              Browse this event
            </p>
            <h2 className="mt-1 text-xl font-light text-foreground">
              {activeServiceName} collection
            </h2>
          </div>
          <p className="text-xs text-foreground/45">
            Searching and filtering {activeServiceName.toLowerCase()} items only
          </p>
        </div>
      )}

      <div
        className="grid gap-3 border-y py-5 md:grid-cols-[1.2fr_0.9fr_0.9fr_0.9fr_0.8fr_0.8fr]"
        style={{ borderColor: 'var(--gold-border)' }}
      >
        <label className="relative block">
          <span className="sr-only">Search {activeServiceName || 'event'} items</span>
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/35"
          />
          <input
            value={activeFilters.search}
            onChange={(event) => updateActiveFilters({ search: event.target.value })}
            placeholder={`Search ${activeServiceName || 'event'} items`}
            className="w-full border-b border-foreground/20 bg-transparent py-3 pl-9 pr-9 text-sm text-foreground outline-none placeholder:text-foreground/35 focus:border-foreground"
          />
          {activeFilters.search && (
            <button
              type="button"
              onClick={() => updateActiveFilters({ search: '' })}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-foreground/35 transition-colors hover:bg-foreground/10 hover:text-foreground"
              aria-label="Clear item search"
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </label>
        <label>
          <span className="sr-only">Filter by category</span>
          <select
            value={activeFilters.category}
            onChange={(event) => updateActiveFilters({ category: event.target.value })}
            className="w-full border-b border-foreground/20 bg-background py-3 text-sm text-foreground outline-none"
          >
            <option value="all">All categories</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by budget</span>
          <select
            value={activeFilters.budget}
            onChange={(event) => updateActiveFilters({ budget: event.target.value })}
            className="w-full border-b border-foreground/20 bg-background py-3 text-sm text-foreground outline-none"
          >
            <option value="all">Budget</option>
            <option value="intimate">Intimate</option>
            <option value="mid-range">Balanced</option>
            <option value="statement">Statement</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by style</span>
          <select
            value={activeFilters.style}
            onChange={(event) => updateActiveFilters({ style: event.target.value })}
            className="w-full border-b border-foreground/20 bg-background py-3 text-sm text-foreground outline-none"
          >
            <option value="all">Style</option>
            <option value="statement">Statement</option>
            <option value="table styling">Table styling</option>
            <option value="lighting & lounge">Lighting & lounge</option>
            <option value="details">Details & finishes</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by guest fit</span>
          <select
            value={activeFilters.guestFit}
            onChange={(event) => updateActiveFilters({ guestFit: event.target.value })}
            className="w-full border-b border-foreground/20 bg-background py-3 text-sm text-foreground outline-none"
          >
            <option value="all">Guest fit</option>
            <option value="intimate">Intimate</option>
            <option value="balanced">Balanced</option>
            <option value="large-group">Large group</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by popularity</span>
          <select
            value={activeFilters.popular ? 'popular' : 'all'}
            onChange={(event) => updateActiveFilters({ popular: event.target.value === 'popular' })}
            className="w-full border-b border-foreground/20 bg-background py-3 text-sm text-foreground outline-none"
          >
            <option value="all">All items</option>
            <option value="popular">Popular only</option>
          </select>
        </label>
      </div>

      {hasFilters && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-foreground/45">
            Showing {filteredItems.length} of {serviceItems.length}{' '}
            {activeServiceName?.toLowerCase()} items
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-foreground/60 transition-colors hover:bg-foreground/5 hover:text-foreground"
            style={{ borderColor: 'var(--gold-border)' }}
          >
            <X size={12} /> Clear filters
          </button>
        </div>
      )}

      {filteredItems.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <CatalogItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <p className="text-lg font-light text-foreground">No matching items</p>
          <p className="mt-2 text-sm text-foreground/50">
            Try another search or browse a different event type.
          </p>
        </div>
      )}

      {quoteHrefForService(service) && (
        <div className="mt-10 text-center">
          <Link
            href={quoteHrefForService(service) || '#'}
            className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-black"
            style={{ background: 'var(--gold-metallic)' }}
          >
            Continue building <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </div>
  )
}
