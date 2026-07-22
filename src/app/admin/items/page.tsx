'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Edit2, Trash2, X, Check, Eye, EyeOff, Package as PackageIcon, Search, Filter } from 'lucide-react'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { toast, Toaster } from 'sonner'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

type Service = {
  id: number
  name: string
}

type Category = {
  id: number
  name: string
}

type Package = {
  id: number
  name: string
  description: string
  base_price: number
  is_active: boolean
}

type Item = {
  id: number
  service_id: number
  category_id: number
  name: string
  description: string
  base_price: number
  unit_type: string
  source_tier: string
  image_url: string
  popular: boolean
  is_active: boolean
  quantity_rule: string
  max_capacity: number
}

type PackageItem = {
  package_id: number
  item_id: number
  quantity_included: number
  setup_type: string
}

const unitTypes = [
  { value: 'each', label: 'Each (per item)' },
  { value: 'per_guest', label: 'Per Guest' },
  { value: 'set', label: 'Set' },
]

const sourceTiers = [
  { value: 'essential', label: 'Essential' },
  { value: 'signature', label: 'Signature' },
  { value: 'luxury', label: 'Luxury' },
  { value: 'standalone', label: 'Standalone (Add-on)' },
]

const quantityRules = [
  { value: 'fixed', label: 'Fixed (1 item, e.g., Arch, Stage)' },
  { value: 'per_guest', label: 'Per Guest (e.g., Chairs, Plates)' },
  { value: 'per_table', label: 'Per Table (e.g., Centerpieces, Tablecloths)' },
  { value: 'per_capacity', label: 'Per Capacity (e.g., Tents, Marquees)' },
]

export default function AdminItemsPage() {
  const [items, setItems] = useState<Item[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [packages, setPackages] = useState<Package[]>([])
  const [packageItems, setPackageItems] = useState<PackageItem[]>([])
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  
  // ─── Search and Filter States ──────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterTier, setFilterTier] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterPackage, setFilterPackage] = useState('all') // ← NEW: Package filter
  
  const [formData, setFormData] = useState({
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
    max_capacity: 0
  })

  // ─── Filtered Items ──────────────────────────────────────────────────────────
  const filteredItems = items.filter(item => {
    // Search by name or description
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()))
    
    // Filter by category
    const matchesCategory = filterCategory === 'all' || item.category_id === parseInt(filterCategory)
    
    // Filter by tier
    const matchesTier = filterTier === 'all' || item.source_tier === filterTier
    
    // Filter by status
    const matchesStatus = filterStatus === 'all' || 
                         (filterStatus === 'active' && item.is_active) ||
                         (filterStatus === 'inactive' && !item.is_active)
    
    // ─── NEW: Filter by package ──────────────────────────────────────────────
    let matchesPackage = true
    if (filterPackage !== 'all') {
      // Check if this item is in the selected package
      const packageId = parseInt(filterPackage)
      matchesPackage = packageItems.some(pi => pi.item_id === item.id && pi.package_id === packageId)
    }
    
    return matchesSearch && matchesCategory && matchesTier && matchesStatus && matchesPackage
  })

  useEffect(() => {
    fetchServices()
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
    }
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
      .select('package_id, item_id, quantity_included, setup_type')
    
    if (!error && data) {
      setPackageItems(data)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (editingItem) {
      const { error } = await supabase
        .from('items')
        .update(formData)
        .eq('id', editingItem.id)
      
      if (!error) {
        toast.success('Item updated successfully')
        setShowModal(false)
        fetchItems()
      } else {
        toast.error('Error updating item: ' + error.message)
      }
    } else {
      const { error } = await supabase
        .from('items')
        .insert([formData])
      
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

  async function deleteItem(id: number) {
    if (confirm('Are you sure? This will remove the item from packages and quotes.')) {
      const { error } = await supabase
        .from('items')
        .delete()
        .eq('id', id)
      
      if (!error) {
        toast.success('Item deleted')
        fetchItems()
      } else {
        toast.error('Error deleting item: ' + error.message)
      }
    }
  }

  function openCreateModal() {
    setEditingItem(null)
    setFormData({
      service_id: selectedServiceId || 1,
      category_id: categories[0]?.id || 0,
      name: '',
      description: '',
      base_price: 0,
      unit_type: 'each',
      source_tier: 'standalone',
      image_url: '',
      popular: false,
      is_active: true,
      quantity_rule: 'fixed',
      max_capacity: 0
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
      max_capacity: item.max_capacity || 0
    })
    setShowModal(true)
  }

  // ─── Clear Filters ──────────────────────────────────────────────────────────
  function clearFilters() {
    setSearchTerm('')
    setFilterCategory('all')
    setFilterTier('all')
    setFilterStatus('all')
    setFilterPackage('all')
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
      <Toaster position="top-center" richColors />
      
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-light text-foreground">Items</h1>
          <p className="text-foreground/40 text-sm mt-1">Manage inventory items for each service</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
          style={{ background: gold.metallic }}
        >
          <Plus size={14} /> Add Item
        </button>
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
            style={selectedServiceId === service.id ? { background: gold.metallic } : {}}
          >
            {service.name}
          </button>
        ))}
      </div>

      {/* ─── SEARCH AND FILTERS ─── */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex-1 min-w-[200px] relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30" />
          <input
            type="text"
            placeholder="Search items by name or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent border-b border-foreground/20 py-2 pl-10 pr-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
          />
        </div>
        
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
        >
          <option value="all">All Categories</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
        
        <select
          value={filterTier}
          onChange={(e) => setFilterTier(e.target.value)}
          className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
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
          className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        {/* ─── NEW: Package Filter ─── */}
        <select
          value={filterPackage}
          onChange={(e) => setFilterPackage(e.target.value)}
          className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
        >
          <option value="all">All Packages</option>
          {packages.map(pkg => (
            <option key={pkg.id} value={pkg.id}>{pkg.name}</option>
          ))}
        </select>
        
        {(searchTerm || filterCategory !== 'all' || filterTier !== 'all' || filterStatus !== 'all' || filterPackage !== 'all') && (
          <button
            onClick={clearFilters}
            className="px-3 py-2 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
            style={{ borderColor: gold.border }}
          >
            <X size={12} className="inline mr-1" /> Clear Filters
          </button>
        )}
      </div>

      {/* ─── RESULTS COUNT ─── */}
      <p className="text-xs text-foreground/40 mb-4">
        Found {filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''}
        {searchTerm && ` matching "${searchTerm}"`}
        {filterPackage !== 'all' && ` in ${packages.find(p => p.id === parseInt(filterPackage))?.name || 'selected package'}`}
      </p>

      <div className="grid gap-4">
        {filteredItems.map((item) => {
          const category = categories.find(c => c.id === item.category_id)
          const tierLabel = sourceTiers.find(t => t.value === item.source_tier)?.label || item.source_tier
          const unitLabel = unitTypes.find(u => u.value === item.unit_type)?.label || item.unit_type
          const ruleLabel = quantityRules.find(r => r.value === item.quantity_rule)?.label || item.quantity_rule
          
          // ─── Check which packages this item belongs to ──────────────────────
          const itemPackages = packageItems
            .filter(pi => pi.item_id === item.id)
            .map(pi => packages.find(p => p.id === pi.package_id))
            .filter(Boolean)
          
          return (
            <div
              key={item.id}
              className="rounded-xl border p-5"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-lg font-light text-foreground">{item.name}</h3>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full ${
                      item.is_active ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                    }`}>
                      {item.is_active ? 'Active' : 'Inactive'}
                    </span>
                    {item.popular && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-500">🔥 Popular</span>
                    )}
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">{tierLabel}</span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-500">{unitLabel}</span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500">{ruleLabel}</span>
                  </div>
                  <p className="text-foreground/40 text-xs mt-1">Category: {category?.name || 'Unknown'}</p>
                  {item.description && (
                    <p className="text-foreground/60 text-sm mt-2">{item.description}</p>
                  )}
                  <div className="flex items-center gap-4 mt-2 flex-wrap">
                    <p className="text-sm font-medium" style={{ color: gold.light }}>KES {item.base_price.toLocaleString()}</p>
                    {item.quantity_rule === 'per_capacity' && item.max_capacity > 0 && (
                      <p className="text-xs text-foreground/40">Max Capacity: {item.max_capacity} guests</p>
                    )}
                    {item.image_url && (
                      <img src={item.image_url} alt={item.name} className="w-8 h-8 rounded object-cover" />
                    )}
                  </div>
                  
                  {/* ─── Show which packages this item is in ──────────────────── */}
                  {itemPackages.length > 0 && (
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <PackageIcon size={12} className="text-foreground/30" />
                      <span className="text-[9px] text-foreground/30">In:</span>
                      {itemPackages.map((pkg, idx) => (
                        <span key={pkg!.id} className="text-[9px] px-2 py-0.5 rounded-full bg-foreground/5 text-foreground/40 border border-foreground/10">
                          {pkg!.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleActive(item)}
                    className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                    title={item.is_active ? 'Deactivate' : 'Activate'}
                  >
                    {item.is_active ? <EyeOff size={16} className="text-foreground/40" /> : <Eye size={16} className="text-foreground/40" />}
                  </button>
                  <button
                    onClick={() => openEditModal(item)}
                    className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                    title="Edit"
                  >
                    <Edit2 size={16} className="text-foreground/40" />
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="p-2 rounded-full hover:bg-red-500/10 transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={16} className="text-red-500/60" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12">
          <PackageIcon size={32} className="mx-auto text-foreground/20 mb-3" />
          <p className="text-sm text-foreground/40">No items found</p>
          {(searchTerm || filterCategory !== 'all' || filterTier !== 'all' || filterStatus !== 'all' || filterPackage !== 'all') && (
            <p className="text-xs text-foreground/30 mt-1">
              Try adjusting your search or filters
            </p>
          )}
        </div>
      )}

      {/* Modal */}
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
              onClick={e => e.stopPropagation()}
            >
              <div className="border-b p-4 flex items-center justify-between" style={{ borderColor: gold.border }}>
                <h2 className="text-lg font-light text-foreground">
                  {editingItem ? 'Edit Item' : 'New Item'}
                </h2>
                <button onClick={() => setShowModal(false)} className="p-1 rounded-full hover:bg-foreground/10">
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Service *</label>
                  <select
                    value={formData.service_id}
                    onChange={(e) => setFormData({ ...formData, service_id: parseInt(e.target.value) })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  >
                    {services.map((service) => (
                      <option key={service.id} value={service.id} className="bg-background">{service.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Category *</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: parseInt(e.target.value) })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    required
                  >
                    <option value={0} className="bg-background">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id} className="bg-background">{category.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Item Name *</label>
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
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Base Price (KES) *</label>
                  <input
                    type="number"
                    value={formData.base_price}
                    onChange={(e) => setFormData({ ...formData, base_price: parseInt(e.target.value) })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                </div>
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Unit Type *</label>
                  <select
                    value={formData.unit_type}
                    onChange={(e) => setFormData({ ...formData, unit_type: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  >
                    {unitTypes.map((unit) => (
                      <option key={unit.value} value={unit.value} className="bg-background">{unit.label}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Source Tier</label>
                  <select
                    value={formData.source_tier}
                    onChange={(e) => setFormData({ ...formData, source_tier: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  >
                    {sourceTiers.map((tier) => (
                      <option key={tier.value} value={tier.value} className="bg-background">{tier.label}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Item Image</label>
                  <ImageUpload
                    onImageUploaded={(url) => setFormData({ ...formData, image_url: url })}
                    existingImage={formData.image_url}
                    folder="items"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Quantity Rule</label>
                  <select
                    value={formData.quantity_rule}
                    onChange={(e) => setFormData({ ...formData, quantity_rule: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  >
                    {quantityRules.map((rule) => (
                      <option key={rule.value} value={rule.value} className="bg-background">{rule.label}</option>
                    ))}
                  </select>
                </div>
                
                {formData.quantity_rule === 'per_capacity' && (
                  <div>
                    <label className="text-xs text-foreground/50 mb-1 block">Max Capacity (guests per item)</label>
                    <input
                      type="number"
                      value={formData.max_capacity}
                      onChange={(e) => setFormData({ ...formData, max_capacity: parseInt(e.target.value) || 0 })}
                      placeholder="e.g., 100 for a 100-guest tent"
                      className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    />
                    <p className="text-[9px] text-foreground/30 mt-1">
                      Example: 150 guests ÷ 100 capacity = 2 tents needed
                    </p>
                  </div>
                )}
                
                {formData.quantity_rule === 'per_table' && (
                  <div>
                    <p className="text-[9px] text-foreground/30 mt-1">
                      Applies to tables, centerpieces, tablecloths. 9 guests per table.
                    </p>
                  </div>
                )}
                
                {formData.quantity_rule === 'per_guest' && (
                  <div>
                    <p className="text-[9px] text-foreground/30 mt-1">
                      Quantity equals guest count (e.g., 150 guests = 150 chairs).
                    </p>
                  </div>
                )}
                
                {formData.quantity_rule === 'fixed' && (
                  <div>
                    <p className="text-[9px] text-foreground/30 mt-1">
                      Fixed quantity of 1 item (e.g., arch, stage, backdrop).
                    </p>
                  </div>
                )}
                
                <div className="space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.popular}
                      onChange={(e) => setFormData({ ...formData, popular: e.target.checked })}
                      className="w-4 h-4 rounded border-foreground/20 accent-amber-500"
                    />
                    <span className="text-sm text-foreground/60">Mark as Popular</span>
                  </label>
                </div>
                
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
                    className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <Check size={12} className="inline mr-1" /> Save
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}