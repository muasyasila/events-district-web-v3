'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { getAllSettings, updateSetting } from '@/lib/settings'
import { toast } from 'sonner'
import {
  Users,
  Calendar,
  ArrowRight,
  Save,
  RefreshCw,
  Settings as SettingsIcon,
  Zap,
  FlaskConical,
  Lightbulb,
} from 'lucide-react'

const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  border: 'rgba(212, 175, 55, 0.25)',
  glow: 'rgba(212, 175, 55, 0.07)',
}

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState({
    table_size: '9',
    max_guests: '500',
    quote_validity_days: '15',
    guest_increment: '50',
  })
  const [originalSettings, setOriginalSettings] = useState(settings)

  useEffect(() => {
    fetchSettings()
  }, [])

  async function fetchSettings() {
    setLoading(true)
    const data = await getAllSettings()

    const newSettings = {
      table_size: data.table_size || '9',
      max_guests: data.max_guests || '500',
      quote_validity_days: data.quote_validity_days || '15',
      guest_increment: data.guest_increment || '50',
    }

    setSettings(newSettings)
    setOriginalSettings(newSettings)
    setLoading(false)
  }

  async function handleSave() {
    setSaving(true)

    const results = await Promise.allSettled([
      updateSetting('table_size', settings.table_size),
      updateSetting('max_guests', settings.max_guests),
      updateSetting('quote_validity_days', settings.quote_validity_days),
      updateSetting('guest_increment', settings.guest_increment),
    ])

    const failures = results.filter((r) => r.status === 'rejected' || !r.value.success)

    if (failures.length === 0) {
      toast.success('Settings saved successfully!')
      setOriginalSettings(settings)
    } else {
      const firstError = failures
        .map((r) => (r.status === 'fulfilled' ? r.value.error : r.reason))
        .find(Boolean)
      toast.error(firstError ? firstError : 'Failed to save some settings')
    }

    setSaving(false)
  }

  const hasChanges = JSON.stringify(settings) !== JSON.stringify(originalSettings)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      {/* ─── HEADER ─── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-light text-foreground">Settings</h1>
          <p className="text-foreground/40 text-sm mt-1">Configure your event system settings</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchSettings}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
            style={{ borderColor: gold.border }}
          >
            <RefreshCw size={12} /> Reset
          </button>
          <button
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-50"
            style={{ background: gold.metallic }}
          >
            {saving ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8 }}
                className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full"
              />
            ) : (
              <>
                <Save size={14} /> Save Settings
              </>
            )}
          </button>
        </div>
      </div>

      {/* ─── SETTINGS CARDS ─── */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Table Size */}
        <div
          className="rounded-xl border p-6"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: gold.metallic }}
            >
              <SettingsIcon size={16} className="text-black" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-foreground">Guests Per Table</h3>
              <p className="text-xs text-foreground/40">Number of guests per table</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <input
              type="number"
              min="1"
              max="20"
              value={settings.table_size}
              onChange={(e) => setSettings({ ...settings, table_size: e.target.value })}
              className="w-24 bg-transparent border-b border-foreground/20 py-2 text-2xl text-foreground text-center focus:outline-none focus:border-foreground transition-colors"
            />
            <span className="text-sm text-foreground/60">guests per table</span>
          </div>

          <p className="text-xs text-foreground/30 mt-3">
            Example: 150 guests ÷ {settings.table_size} ={' '}
            {Math.ceil(150 / parseInt(settings.table_size || '9'))} tables
          </p>
        </div>

        {/* Max Guests */}
        <div
          className="rounded-xl border p-6"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: gold.metallic }}
            >
              <Users size={16} className="text-black" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-foreground">Maximum Guests</h3>
              <p className="text-xs text-foreground/40">Largest number of guests allowed</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <input
              type="number"
              min="50"
              max="2000"
              step="50"
              value={settings.max_guests}
              onChange={(e) => setSettings({ ...settings, max_guests: e.target.value })}
              className="w-24 bg-transparent border-b border-foreground/20 py-2 text-2xl text-foreground text-center focus:outline-none focus:border-foreground transition-colors"
            />
            <span className="text-sm text-foreground/60">max guests</span>
          </div>
        </div>

        {/* Quote Validity */}
        <div
          className="rounded-xl border p-6"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: gold.metallic }}
            >
              <Calendar size={16} className="text-black" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-foreground">Quote Validity</h3>
              <p className="text-xs text-foreground/40">Days before quote expires</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <input
              type="number"
              min="1"
              max="90"
              value={settings.quote_validity_days}
              onChange={(e) => setSettings({ ...settings, quote_validity_days: e.target.value })}
              className="w-24 bg-transparent border-b border-foreground/20 py-2 text-2xl text-foreground text-center focus:outline-none focus:border-foreground transition-colors"
            />
            <span className="text-sm text-foreground/60">days</span>
          </div>

          <p className="text-xs text-foreground/30 mt-3">
            Quote expires after {settings.quote_validity_days} days
          </p>
        </div>

        {/* Guest Increment */}
        <div
          className="rounded-xl border p-6"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: gold.metallic }}
            >
              <ArrowRight size={16} className="text-black" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-foreground">Guest Increment</h3>
              <p className="text-xs text-foreground/40">Step size for guest count slider</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <input
              type="number"
              min="10"
              max="100"
              step="10"
              value={settings.guest_increment}
              onChange={(e) => setSettings({ ...settings, guest_increment: e.target.value })}
              className="w-24 bg-transparent border-b border-foreground/20 py-2 text-2xl text-foreground text-center focus:outline-none focus:border-foreground transition-colors"
            />
            <span className="text-sm text-foreground/60">guests per step</span>
          </div>

          <p className="text-xs text-foreground/30 mt-3">
            Slider moves in increments of {settings.guest_increment} guests
          </p>
        </div>
      </div>

      {/* ─── SAVE INDICATOR ─── */}
      {hasChanges && (
        <div
          className="mt-6 p-4 rounded-xl border"
          style={{ borderColor: 'rgba(212,175,55,0.3)', background: 'rgba(212,175,55,0.05)' }}
        >
          <p className="text-sm text-foreground/60">
            <Zap size={14} className="inline mr-1" aria-hidden="true" />
            You have unsaved changes. Click the Save Settings button to apply them.
          </p>
        </div>
      )}

      {/* ─── TEST SECTION ─── */}
      <div
        className="mt-8 rounded-xl border p-6"
        style={{ borderColor: gold.border, background: gold.glow }}
      >
        <h3 className="flex items-center gap-2 text-sm font-medium text-foreground mb-3">
          <FlaskConical size={15} aria-hidden="true" />
          Test Your Settings
        </h3>
        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-foreground/40">
              Table Size:{' '}
              <span className="text-foreground font-medium">{settings.table_size} guests</span>
            </p>
            <p className="text-foreground/40">
              Max Guests:{' '}
              <span className="text-foreground font-medium">{settings.max_guests} guests</span>
            </p>
          </div>
          <div>
            <p className="text-foreground/40">
              Quote Validity:{' '}
              <span className="text-foreground font-medium">
                {settings.quote_validity_days} days
              </span>
            </p>
            <p className="text-foreground/40">
              Guest Increment:{' '}
              <span className="text-foreground font-medium">{settings.guest_increment} guests</span>
            </p>
          </div>
        </div>
        <div className="mt-4 p-3 rounded-lg border" style={{ borderColor: gold.border }}>
          <p className="text-xs text-foreground/30">
            <Lightbulb size={13} className="inline mr-1" aria-hidden="true" />
            Example: {settings.guest_increment} guests x {settings.table_size} ={' '}
            {Math.ceil(parseInt(settings.guest_increment) / parseInt(settings.table_size))} tables
            needed for {settings.guest_increment} guests
          </p>
        </div>
      </div>
    </div>
  )
}
