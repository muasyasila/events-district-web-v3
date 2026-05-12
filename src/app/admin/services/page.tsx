'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Edit2, Trash2, X, Check, Eye, EyeOff } from 'lucide-react'

const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  shadow: 'rgba(212, 175, 55, 0.20)',
  glow: 'rgba(212, 175, 55, 0.07)',
  border: 'rgba(212, 175, 55, 0.25)',
}

type Service = {
  id: number
  name: string
  slug: string
  description: string
  has_packages: boolean
  has_build_your_own: boolean
  has_custom_quote: boolean
  display_order: number
  is_active: boolean
  created_at: string
}

export default function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingService, setEditingService] = useState<Service | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    has_packages: false,
    has_build_your_own: true,
    has_custom_quote: true,
    display_order: 0,
    is_active: true
  })

  useEffect(() => {
    fetchServices()
  }, [])

  async function fetchServices() {
    setLoading(true)
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .order('display_order', { ascending: true })
    
    if (!error && data) {
      setServices(data)
    }
    setLoading(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (editingService) {
      const { error } = await supabase
        .from('services')
        .update(formData)
        .eq('id', editingService.id)
      
      if (!error) {
        alert('Service updated successfully')
        setShowModal(false)
        fetchServices()
      } else {
        alert('Error updating service: ' + error.message)
      }
    } else {
      const { error } = await supabase
        .from('services')
        .insert([formData])
      
      if (!error) {
        alert('Service created successfully')
        setShowModal(false)
        fetchServices()
      } else {
        alert('Error creating service: ' + error.message)
      }
    }
  }

  async function toggleActive(service: Service) {
    const { error } = await supabase
      .from('services')
      .update({ is_active: !service.is_active })
      .eq('id', service.id)
    
    if (!error) {
      fetchServices()
    }
  }

  async function deleteService(id: number) {
    if (confirm('Are you sure? This will delete all categories and items under this service.')) {
      const { error } = await supabase
        .from('services')
        .delete()
        .eq('id', id)
      
      if (!error) {
        alert('Service deleted')
        fetchServices()
      } else {
        alert('Error deleting service: ' + error.message)
      }
    }
  }

  function openCreateModal() {
    setEditingService(null)
    setFormData({
      name: '',
      slug: '',
      description: '',
      has_packages: false,
      has_build_your_own: true,
      has_custom_quote: true,
      display_order: services.length,
      is_active: true
    })
    setShowModal(true)
  }

  function openEditModal(service: Service) {
    setEditingService(service)
    setFormData({
      name: service.name,
      slug: service.slug,
      description: service.description || '',
      has_packages: service.has_packages,
      has_build_your_own: service.has_build_your_own,
      has_custom_quote: service.has_custom_quote,
      display_order: service.display_order,
      is_active: service.is_active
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
          <h1 className="text-2xl font-light text-foreground">Services</h1>
          <p className="text-foreground/40 text-sm mt-1">Manage your event services (Wedding, Birthday, etc.)</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
          style={{ background: gold.metallic }}
        >
          <Plus size={14} /> Add Service
        </button>
      </div>

      <div className="grid gap-4">
        {services.map((service) => (
          <div
            key={service.id}
            className="rounded-xl border p-5 flex items-center justify-between"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-light text-foreground">{service.name}</h3>
                <span className={`text-[9px] px-2 py-0.5 rounded-full ${
                  service.is_active ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                }`}>
                  {service.is_active ? 'Active' : 'Inactive'}
                </span>
                {service.has_packages && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">Has Packages</span>
                )}
                {service.has_build_your_own && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-500">Build Your Own</span>
                )}
              </div>
              <p className="text-foreground/40 text-sm mt-1">{service.slug}</p>
              {service.description && (
                <p className="text-foreground/60 text-sm mt-2">{service.description}</p>
              )}
              <p className="text-foreground/30 text-[10px] mt-2">Order: {service.display_order}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => toggleActive(service)}
                className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                title={service.is_active ? 'Disable' : 'Enable'}
              >
                {service.is_active ? <EyeOff size={16} className="text-foreground/40" /> : <Eye size={16} className="text-foreground/40" />}
              </button>
              <button
                onClick={() => openEditModal(service)}
                className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
              >
                <Edit2 size={16} className="text-foreground/40" />
              </button>
              <button
                onClick={() => deleteService(service.id)}
                className="p-2 rounded-full hover:bg-red-500/10 transition-colors"
              >
                <Trash2 size={16} className="text-red-500/60" />
              </button>
            </div>
          </div>
        ))}
      </div>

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
                  {editingService ? 'Edit Service' : 'New Service'}
                </h2>
                <button onClick={() => setShowModal(false)} className="p-1 rounded-full hover:bg-foreground/10">
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                </div>
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Slug *</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                </div>
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors resize-none"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Display Order</label>
                  <input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.has_packages}
                      onChange={(e) => setFormData({ ...formData, has_packages: e.target.checked })}
                      className="w-4 h-4 rounded border-foreground/20 accent-amber-500"
                    />
                    <span className="text-sm text-foreground/60">Has Packages (Wedding only)</span>
                  </label>
                  
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.has_build_your_own}
                      onChange={(e) => setFormData({ ...formData, has_build_your_own: e.target.checked })}
                      className="w-4 h-4 rounded border-foreground/20 accent-amber-500"
                    />
                    <span className="text-sm text-foreground/60">Has Build Your Own</span>
                  </label>
                  
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.has_custom_quote}
                      onChange={(e) => setFormData({ ...formData, has_custom_quote: e.target.checked })}
                      className="w-4 h-4 rounded border-foreground/20 accent-amber-500"
                    />
                    <span className="text-sm text-foreground/60">Has Custom Quote</span>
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