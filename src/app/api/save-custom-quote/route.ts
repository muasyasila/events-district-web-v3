import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()

    const {
      service_id,
      service_name_other,
      customer_name,
      customer_email,
      customer_phone,
      event_type,
      event_date,
      guest_count,
      budget_range,
      message,
    } = body

    // Validate required fields
    if (!customer_name || !customer_email || !customer_phone) {
      return NextResponse.json(
        {
          error: 'Name, email, and phone are required',
        },
        { status: 400 }
      )
    }

    // Insert custom quote request into database. No `.select()` after insert:
    // the anon role's SELECT policy on this table is admin-gated, so reading
    // the just-inserted row back would fail RLS even though the INSERT itself
    // is allowed, and the caller doesn't need the row back.
    const { error } = await supabase.from('custom_quote_requests').insert([
      {
        service_id: service_id || null,
        service_name_other: service_name_other || null,
        customer_name,
        customer_email,
        customer_phone,
        event_type: event_type || null,
        event_date: event_date || null,
        guest_count: guest_count || null,
        budget_range: budget_range || null,
        message: message || null,
        status: 'pending',
        created_at: new Date().toISOString(),
      },
    ])

    if (error) {
      console.error('[SaveCustomQuote] Supabase insert error:', error)
      return NextResponse.json({ error: 'Failed to save your request' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[SaveCustomQuote] API error:', error)
    return NextResponse.json({ error: 'Failed to save your request' }, { status: 500 })
  }
}
