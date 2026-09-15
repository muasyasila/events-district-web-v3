// src/lib/settings.ts

import { supabase } from './supabase'

// ─── Cache ──────────────────────────────────────────────────────────────────────
let cache: Record<string, string | number | boolean> = {}
let cacheExpiry: Record<string, number> = {}
const CACHE_TTL = 60000 // 1 minute cache

// ─── Get a single setting ─────────────────────────────────────────────────────
export async function getSetting(key: string): Promise<string | null> {
  // Check cache first
  if (cache[key] && cacheExpiry[key] > Date.now()) {
    return cache[key] as string
  }

  const { data, error } = await supabase
    .from('settings')
    .select('value')
    .eq('key', key)
    .maybeSingle()

  if (error) {
    console.error(`[Settings] Error fetching ${key}:`, error)
    return null
  }

  // Update cache
  cache[key] = data?.value || null
  cacheExpiry[key] = Date.now() + CACHE_TTL

  return data?.value || null
}

// ─── Get table size (with default fallback) ──────────────────────────────────
export async function getTableSize(): Promise<number> {
  const value = await getSetting('table_size')
  const parsed = parseInt(value || '9', 10)
  // Guard against a bad stored value (0, negative, non-numeric) turning every
  // per-table quote into Infinity/NaN.
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 9
}

// ─── Get max guests ────────────────────────────────────────────────────────────
export async function getMaxGuests(): Promise<number> {
  const value = await getSetting('max_guests')
  return parseInt(value || '500', 10)
}

// ─── Get quote validity days ──────────────────────────────────────────────────
export async function getQuoteValidityDays(): Promise<number> {
  const value = await getSetting('quote_validity_days')
  return parseInt(value || '15', 10)
}

// ─── Get guest increment (slider step) ────────────────────────────────────────
export async function getGuestIncrement(): Promise<number> {
  const value = await getSetting('guest_increment')
  return parseInt(value || '50', 10)
}

// Settings that quote math divides by - must never be saved as 0/negative/non-numeric.
const POSITIVE_INTEGER_KEYS = new Set([
  'table_size',
  'max_guests',
  'quote_validity_days',
  'guest_increment',
])

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message)
  }
  return fallback
}

// ─── Update a setting ──────────────────────────────────────────────────────────
export async function updateSetting(
  key: string,
  value: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (POSITIVE_INTEGER_KEYS.has(key)) {
      const parsed = parseInt(value, 10)
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return { success: false, error: `${key} must be a positive number` }
      }
    }

    const { error } = await supabase.from('settings').upsert({
      key: key,
      value: value,
      updated_at: new Date().toISOString(),
    })

    if (error) throw error

    // Clear cache for this key
    delete cache[key]
    delete cacheExpiry[key]

    return { success: true }
  } catch (error) {
    console.error(`[Settings] Error updating ${key}:`, error)
    return { success: false, error: toErrorMessage(error, 'Failed to update setting') }
  }
}

// ─── Update multiple settings ─────────────────────────────────────────────────
export async function updateSettings(
  settings: Record<string, string>
): Promise<{ success: boolean; errors?: Array<{ key: string; error: string | undefined }> }> {
  const errors: Array<{ key: string; error: string | undefined }> = []

  for (const [key, value] of Object.entries(settings)) {
    const result = await updateSetting(key, value)
    if (!result.success) {
      errors.push({ key, error: result.error })
    }
  }

  return { success: errors.length === 0, errors: errors.length > 0 ? errors : undefined }
}

// ─── Get all settings ──────────────────────────────────────────────────────────
export async function getAllSettings(): Promise<Record<string, string>> {
  const { data, error } = await supabase.from('settings').select('*')

  if (error) {
    console.error('[Settings] Error fetching all settings:', error)
    return {}
  }

  const result: Record<string, string> = {}
  data?.forEach((item) => {
    result[item.key] = item.value
  })

  return result
}

// ─── Clear cache ──────────────────────────────────────────────────────────────
export function clearSettingsCache() {
  cache = {}
  cacheExpiry = {}
}
