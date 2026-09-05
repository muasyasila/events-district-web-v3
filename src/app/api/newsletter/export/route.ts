// src/app/api/newsletter/export/route.ts
import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'

export async function GET(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .select('email, name, source, status, subscribed_at')
      .eq('status', 'active')
      .order('subscribed_at', { ascending: false })

    if (error) throw error

    return NextResponse.json(data || [], { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to export' }, { status: 500 })
  }
}
