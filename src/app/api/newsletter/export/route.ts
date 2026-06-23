// src/app/api/newsletter/export/route.ts
import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .select('email, name, source, status, subscribed_at')
      .eq('status', 'active')
      .order('subscribed_at', { ascending: false })
    
    if (error) throw error
    
    return NextResponse.json(data || [])
  } catch (error) {
    return NextResponse.json({ error: 'Failed to export' }, { status: 500 })
  }
}