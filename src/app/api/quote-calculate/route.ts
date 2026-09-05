// src/app/api/quote-calculate/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { calculateItemQuantity } from '@/lib/quoteCalculations'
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
          default_auto_calculate
        )
      `
      )
      .eq('package_id', packageId)
      .eq('setup_type', setupType)

    if (error) {
      console.error('[QuoteCalculate] Error fetching package items:', error)
      return NextResponse.json({ error: 'Failed to calculate quote' }, { status: 500 })
    }

    if (!packageItems || packageItems.length === 0) {
      return NextResponse.json({
        success: true,
        items: [],
        total: 0,
        message: 'No items found for this package',
      })
    }

    const tableSize = await getTableSize()
    const tableCount = Math.ceil(guestCount / tableSize)

    // ─── Calculate quantities for each item ────────────────────────────────
    const calculatedItems = await Promise.all(
      packageItems.map(async (packageItem) => {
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

        // ─── Calculate quantity ──────────────────────────────────────────────
        const quantity = await calculateItemQuantity({
          guestCount,
          tableCount,
          item: {
            id: itemData.id,
            name: itemData.name,
            quantity_rule: itemData.quantity_rule || 'fixed',
            max_capacity: itemData.max_capacity || 0,
            default_auto_calculate: itemData.default_auto_calculate !== false,
          },
          manualQuantity: packageItem.manual_quantity || packageItem.quantity_included,
          isManualOverride: packageItem.is_manual_override || false,
        })

        return {
          id: packageItem.id,
          item_id: itemData.id,
          name: itemData.name,
          quantity: quantity,
          unit_price: itemData.base_price,
          total_price: quantity * itemData.base_price,
          unit_type: itemData.unit_type,
          setup_type: packageItem.setup_type,
          is_manual_override: packageItem.is_manual_override || false,
          manual_quantity: packageItem.manual_quantity || null,
        }
      })
    )

    const total = calculatedItems.reduce((sum, item) => sum + item.total_price, 0)

    return NextResponse.json({
      success: true,
      items: calculatedItems,
      total: total,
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
