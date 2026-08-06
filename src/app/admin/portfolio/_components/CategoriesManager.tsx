'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  ChevronsUp,
  ChevronsDown,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { IconPicker } from '@/components/admin/IconPicker'
import { EmptyState } from '@/components/admin/EmptyState'
import { Layers } from 'lucide-react'
import { getPortfolioIcon } from '@/lib/portfolioIcons'
import { reorderArray } from '@/lib/reorderArray'
import type { PortfolioCategory } from '@/types/portfolio'

interface CategoriesManagerProps {
  categories: PortfolioCategory[]
  onChanged: () => void
}

type CategoryFormData = {
  name: string
  icon: string
  display_order: number
  is_active: boolean
}

const EMPTY_FORM: CategoryFormData = {
  name: '',
  icon: 'Sparkles',
  display_order: 0,
  is_active: true,
}

export function CategoriesManager({ categories, onChanged }: CategoriesManagerProps) {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<PortfolioCategory | null>(null)
  const [formData, setFormData] = useState<CategoryFormData>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [order, setOrder] = useState<PortfolioCategory[]>(() =>
    categories.slice().sort((a, b) => a.display_order - b.display_order)
  )
  const [prevCategories, setPrevCategories] = useState(categories)
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  if (categories !== prevCategories) {
    setPrevCategories(categories)
    setOrder(categories.slice().sort((a, b) => a.display_order - b.display_order))
  }

  async function persistOrder(next: PortfolioCategory[]) {
    setOrder(next)
    const results = await Promise.all(
      next.map((category, index) =>
        supabase.from('portfolio_categories').update({ display_order: index }).eq('id', category.id)
      )
    )
    const failed = results.find((r) => r.error)
    if (failed?.error) {
      toast.error(`Error saving order: ${failed.error.message}`)
    }
    onChanged()
  }

  function handleDrop(targetIndex: number) {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null)
      return
    }
    persistOrder(reorderArray(order, dragIndex, targetIndex))
    setDragIndex(null)
  }

  function moveToTop(index: number) {
    persistOrder(reorderArray(order, index, 0))
  }

  function moveToBottom(index: number) {
    persistOrder(reorderArray(order, index, order.length - 1))
  }

  function openCreate() {
    setEditing(null)
    setFormData({ ...EMPTY_FORM, display_order: categories.length })
    setShowModal(true)
  }

  function openEdit(category: PortfolioCategory) {
    setEditing(category)
    setFormData({
      name: category.name,
      icon: category.icon,
      display_order: category.display_order,
      is_active: category.is_active,
    })
    setShowModal(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const { error } = editing
      ? await supabase.from('portfolio_categories').update(formData).eq('id', editing.id)
      : await supabase.from('portfolio_categories').insert([formData])

    setSaving(false)

    if (error) {
      toast.error(`Error saving category: ${error.message}`)
      return
    }

    toast.success(editing ? 'Category updated' : 'Category created')
    setShowModal(false)
    onChanged()
  }

  async function toggleActive(category: PortfolioCategory) {
    const { error } = await supabase
      .from('portfolio_categories')
      .update({ is_active: !category.is_active })
      .eq('id', category.id)

    if (error) {
      toast.error(`Error updating category: ${error.message}`)
      return
    }
    onChanged()
  }

  async function handleDelete(category: PortfolioCategory) {
    const confirmed = await confirm({
      title: 'Delete category?',
      description: 'Projects using this category will keep their data but show no category.',
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('portfolio_categories').delete().eq('id', category.id)

    if (error) {
      toast.error(`Error deleting category: ${error.message}`)
      return
    }
    toast.success('Category deleted')
    onChanged()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-foreground/40">
          Categories power the filter tabs on the public portfolio page.
        </p>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black shrink-0"
          style={gold.getMetallicStyle()}
        >
          <Plus size={14} /> Add Category
        </button>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No categories yet"
          description="Add your first category to get started"
        />
      ) : (
        <div className="grid gap-3">
          {order.map((category, index) => {
            const Icon = getPortfolioIcon(category.icon)
            return (
              <div
                key={category.id}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(index)}
                onDragEnd={() => setDragIndex(null)}
                className={`rounded-xl border p-4 flex items-center justify-between transition-opacity ${
                  dragIndex === index ? 'opacity-40' : 'opacity-100'
                }`}
                style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="cursor-grab active:cursor-grabbing text-foreground/30 shrink-0"
                    aria-label="Drag to reorder"
                  >
                    <GripVertical size={16} />
                  </span>
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                    style={gold.getMetallicStyle()}
                  >
                    <Icon size={16} className="text-black" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-foreground">{category.name}</h3>
                    <span
                      className={`text-[9px] px-2 py-0.5 rounded-full ${
                        category.is_active
                          ? 'bg-green-500/20 text-green-500'
                          : 'bg-danger/20 text-danger'
                      }`}
                    >
                      {category.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => moveToTop(index)}
                    disabled={index === 0}
                    className="p-2 rounded-full hover:bg-foreground/10 disabled:opacity-30 transition-colors"
                    aria-label="Move to top"
                  >
                    <ChevronsUp size={16} className="text-foreground/40" />
                  </button>
                  <button
                    onClick={() => moveToBottom(index)}
                    disabled={index === order.length - 1}
                    className="p-2 rounded-full hover:bg-foreground/10 disabled:opacity-30 transition-colors"
                    aria-label="Move to bottom"
                  >
                    <ChevronsDown size={16} className="text-foreground/40" />
                  </button>
                  <button
                    onClick={() => toggleActive(category)}
                    className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                    aria-label={category.is_active ? 'Deactivate' : 'Activate'}
                  >
                    {category.is_active ? (
                      <EyeOff size={16} className="text-foreground/40" />
                    ) : (
                      <Eye size={16} className="text-foreground/40" />
                    )}
                  </button>
                  <button
                    onClick={() => openEdit(category)}
                    className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                    aria-label="Edit"
                  >
                    <Edit2 size={16} className="text-foreground/40" />
                  </button>
                  <button
                    onClick={() => handleDelete(category)}
                    className="p-2 rounded-full hover:bg-danger/10 transition-colors"
                    aria-label="Delete"
                  >
                    <Trash2 size={16} className="text-danger/70" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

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
              className="w-full max-w-md rounded-2xl bg-background border max-h-[90vh] overflow-y-auto"
              style={{ borderColor: gold.colors.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="border-b p-4 flex items-center justify-between sticky top-0 bg-background"
                style={{ borderColor: gold.colors.border }}
              >
                <h2 className="text-lg font-light text-foreground">
                  {editing ? 'Edit Category' : 'New Category'}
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
                      setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })
                    }
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border"
                    style={{ borderColor: gold.colors.border }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-60"
                    style={gold.getMetallicStyle()}
                  >
                    <Check size={12} className="inline mr-1" /> Save
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {dialog}
    </div>
  )
}
