// src/app/api/quote-calculate/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { calculatePackageItem, isScalableQuantityRule } from '@/lib/quoteCalculations'
import { getTableSize } from '@/lib/settings'

export async function POST(request: Request) {
  try {
    const { packageId, guestCount, setupType } = await request.json()

    // ─── Validate required fields ──────────────────────────────────────────
    if (
      !Number.isInteger(packageId) ||
      packageId < 1 ||
      !Number.isInteger(guestCount) ||
      guestCount < 1 ||
      guestCount > 500 ||
      !['theater', 'restaurant'].includes(setupType)
    ) {
      return NextResponse.json(
        {
          error: 'Missing required fields: packageId, guestCount, setupType',
        },
        { status: 400 }
      )
    }

    const { data: packageRecord, error: packageError } = await supabase
      .from('packages')
      .select('id, is_active')
      .eq('id', packageId)
      .eq('is_active', true)
      .single()

    if (packageError || !packageRecord) {
      return NextResponse.json({ error: 'Package is not available' }, { status: 404 })
    }

    // ─── Fetch package items with item details ─────────────────────────────
    const { data: packageItems, error } = await supabase
      .from('package_items')
      .select(
        `
        id,
        quantity_included,
        setup_type,
        is_manual_override,
        manual_quantity,
        items (
          id,
          name,
          base_price,
          unit_type,
          quantity_rule,
          max_capacity,
          default_auto_calculate,
          is_active
        )
      `
      )
      .eq('package_id', packageId)
      .eq('setup_type', setupType)

    if (error) {
      console.error('[QuoteCalculate] Error fetching package items:', error)
      return NextResponse.json({ error: 'Failed to calculate quote' }, { status: 500 })
    }

    const activePackageItems = (packageItems || []).filter((packageItem) => {
      const itemData =
        packageItem.items && Array.isArray(packageItem.items)
          ? packageItem.items[0]
          : packageItem.items
      return itemData?.is_active === true
    })

    if (activePackageItems.length === 0) {
      return NextResponse.json({
        success: true,
        items: [],
        total: 0,
        message: 'No active items found for this package',
      })
    }

    const configuredTableSize = await getTableSize()
    const tableSize = configuredTableSize > 0 ? configuredTableSize : 9
    const tableCount = Math.ceil(guestCount / tableSize)

    // ─── Calculate quantities for each item ────────────────────────────────
    const calculatedItems = await Promise.all(
      activePackageItems.map(async (packageItem) => {
        // ─── Extract item data ──────────────────────────────────────────────
        // The items field is an array, so we need to access the first element
        const itemData =
          packageItem.items && Array.isArray(packageItem.items)
            ? packageItem.items[0]
            : packageItem.items

        // If no item data, return a fallback
        if (!itemData) {
          return {
            id: packageItem.id,
            item_id: 0,
            name: 'Unknown Item',
            quantity: 1,
            unit_price: 0,
            total_price: 0,
            unit_type: 'each',
            setup_type: packageItem.setup_type,
            is_manual_override: packageItem.is_manual_override || false,
            manual_quantity: packageItem.manual_quantity || null,
          }
        }

        const quantityRule = itemData.quantity_rule || 'fixed'
        const calculation = calculatePackageItem(
          {
            basePrice: itemData.base_price,
            quantityRule,
            maxCapacity: itemData.max_capacity || 0,
            quantityIncluded: packageItem.quantity_included || 1,
            isManualOverride:
              isScalableQuantityRule(quantityRule) && (packageItem.is_manual_override || false),
            manualQuantity: packageItem.manual_quantity || packageItem.quantity_included || 1,
            defaultAutoCalculate: itemData.default_auto_calculate !== false,
          },
          guestCount,
          tableSize
        )
        const { quantity } = calculation

        return {
          id: packageItem.id,
          item_id: itemData.id,
          name: itemData.name,
          quantity: quantity,
          unit_price: itemData.base_price,
          total_price: calculation.lineTotal,
          unit_type: itemData.unit_type,
          setup_type: packageItem.setup_type,
          is_manual_override:
            isScalableQuantityRule(quantityRule) && (packageItem.is_manual_override || false),
          manual_quantity:
            isScalableQuantityRule(quantityRule) && packageItem.is_manual_override
              ? packageItem.manual_quantity || null
              : null,
        }
      })
    )

    const total = calculatedItems.reduce((sum, item) => sum + item.total_price, 0)

    return NextResponse.json({
      success: true,
      items: calculatedItems,
      total: total,
      pricingModel: 'sum_of_package_items',
      guestCount: guestCount,
      tableCount: tableCount,
      tableSize: tableSize,
    })
  } catch (error) {
    console.error('[QuoteCalculate] Quote calculation error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to calculate quote',
      },
      { status: 500 }
    )
  }
}
