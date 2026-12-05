'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Edit2, Trash2, X, Check, Eye, EyeOff } from 'lucide-react'
import { AdminDocumentExports } from '@/components/admin/AdminDocumentExports'
import { IconPicker } from '@/components/admin/IconPicker'
import { getPortfolioIcon, PORTFOLIO_ICON_MAP } from '@/lib/portfolioIcons'
import type { AdminDocumentData } from '@/lib/adminDocumentExport'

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
  service_id: number
  name: string
  icon: string
  display_order: number
  is_active: boolean
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [formData, setFormData] = useState({
    service_id: 1,
    name: '',
    icon: 'Camera',
    display_order: 0,
    is_active: true,
  })

  useEffect(() => {
    fetchServices()
  }, [])

  useEffect(() => {
    if (selectedServiceId) {
      fetchCategories()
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
      .select('*')
      .eq('service_id', selectedServiceId)
      .order('display_order')

    if (!error && data) {
      setCategories(data)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (editingCategory) {
      const { error } = await supabase
        .from('categories')
        .update(formData)
        .eq('id', editingCategory.id)

      if (!error) {
        alert('Category updated successfully')
        setShowModal(false)
        fetchCategories()
      } else {
        alert('Error updating category: ' + error.message)
      }
    } else {
      const { error } = await supabase.from('categories').insert([formData])

      if (!error) {
        alert('Category created successfully')
        setShowModal(false)
        fetchCategories()
      } else {
        alert('Error creating category: ' + error.message)
      }
    }
  }

  async function toggleActive(category: Category) {
    const { error } = await supabase
      .from('categories')
      .update({ is_active: !category.is_active })
      .eq('id', category.id)

    if (!error) {
      fetchCategories()
    }
  }

  async function deleteCategory(id: number) {
    if (confirm('Are you sure? Items in this category will be kept as Uncategorised.')) {
      const { error } = await supabase.from('categories').delete().eq('id', id)

      if (!error) {
        alert('Category deleted')
        fetchCategories()
      } else {
        alert('Error deleting category: ' + error.message)
      }
    }
  }

  const selectedService = services.find((service) => service.id === selectedServiceId)
  const categoryExportData: AdminDocumentData = {
    title: `${selectedService?.name || 'Service'} Categories`,
    subtitle: `Categories for ${selectedService?.name || 'the selected service'}`,
    filename: `eventsdistrict-categories-${selectedServiceId || 'service'}-${new Date().toISOString().slice(0, 10)}`,
    columns: [
      { key: 'name', label: 'Category', width: 2 },
      { key: 'icon', label: 'Icon' },
      { key: 'order', label: 'Display order' },
      { key: 'status', label: 'Status' },
    ],
    rows: categories.map((category) => ({
      name: category.name,
      icon: PORTFOLIO_ICON_MAP[category.icon] ? category.icon : 'Camera',
      order: category.display_order,
      status: category.is_active ? 'Active' : 'Inactive',
    })),
  }

  function openCreateModal() {
    setEditingCategory(null)
    setFormData({
      service_id: selectedServiceId || 1,
      name: '',
      icon: 'Camera',
      display_order: categories.length,
      is_active: true,
    })
    setShowModal(true)
  }

  function openEditModal(category: Category) {
    setEditingCategory(category)
    setFormData({
      service_id: category.service_id,
      name: category.name,
      icon: PORTFOLIO_ICON_MAP[category.icon] ? category.icon : 'Camera',
      display_order: category.display_order,
      is_active: category.is_active,
    })
    setShowModal(true)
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-light text-foreground">Categories</h1>
          <p className="text-foreground/40 text-sm mt-1">Manage categories for each service</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminDocumentExports data={categoryExportData} />
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
            style={{ background: gold.metallic }}
          >
            <Plus size={14} /> Add Category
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
            style={selectedServiceId === service.id ? { background: gold.metallic } : {}}
          >
            {service.name}
          </button>
        ))}
      </div>

      <div className="grid gap-4">
        {categories.map((category) => {
          const CategoryIcon = getPortfolioIcon(category.icon)
          return (
            <div
              key={category.id}
              className="rounded-xl border p-5 flex items-center justify-between"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <CategoryIcon size={22} className="text-foreground/60" aria-hidden="true" />
                  <h3 className="text-lg font-light text-foreground">{category.name}</h3>
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded-full ${
                      category.is_active
                        ? 'bg-green-500/20 text-green-500'
                        : 'bg-red-500/20 text-red-500'
                    }`}
                  >
                    {category.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-foreground/30 text-[10px] mt-2">
                  Order: {category.display_order}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleActive(category)}
                  className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                >
                  {category.is_active ? (
                    <EyeOff size={16} className="text-foreground/40" />
                  ) : (
                    <Eye size={16} className="text-foreground/40" />
                  )}
                </button>
                <button
                  onClick={() => openEditModal(category)}
                  className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                >
                  <Edit2 size={16} className="text-foreground/40" />
                </button>
                <button
                  onClick={() => deleteCategory(category.id)}
                  className="p-2 rounded-full hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 size={16} className="text-red-500/60" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {categories.length === 0 && (
        <div className="text-center py-12">
          <p className="text-foreground/40">
            No categories yet. Click &quot;Add Category&quot; to create one.
          </p>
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
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="border-b p-4 flex items-center justify-between"
                style={{ borderColor: gold.border }}
              >
                <h2 className="text-lg font-light text-foreground">
                  {editingCategory ? 'Edit Category' : 'New Category'}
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
                  <label className="text-xs text-foreground/50 mb-1 block">Service</label>
                  <select
                    value={formData.service_id}
                    onChange={(e) =>
                      setFormData({ ...formData, service_id: parseInt(e.target.value) })
                    }
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  >
                    {services.map((service) => (
                      <option key={service.id} value={service.id} className="bg-background">
                        {service.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Category Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-2 block">Icon</label>
                  <IconPicker
                    value={formData.icon}
                    onChange={(icon) => setFormData({ ...formData, icon })}
                  />
                </div>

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
