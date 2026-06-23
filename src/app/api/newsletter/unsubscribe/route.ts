// src/app/api/newsletter/unsubscribe/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { email } = await request.json()
    
    // ─── 1. Validate email ──────────────────────────────────────────────────
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }
    
    // ─── 2. Check if subscriber exists ─────────────────────────────────────
    const { data: existing, error: checkError } = await supabase
      .from('newsletter_subscribers')
      .select('id, status')
      .eq('email', email)
      .single()
    
    if (checkError || !existing) {
      return NextResponse.json({ 
        error: 'Email not found in subscribers list' 
      }, { status: 404 })
    }
    
    if (existing.status === 'unsubscribed') {
      return NextResponse.json({ 
        success: true, 
        message: 'Already unsubscribed'
      })
    }
    
    // ─── 3. Update status to unsubscribed ──────────────────────────────────
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .update({ 
        status: 'unsubscribed',
        unsubscribed_at: new Date().toISOString()
      })
      .eq('email', email)
      .select()
      .single()
    
    if (error) {
      console.error('Unsubscribe update error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    
    return NextResponse.json({ 
      success: true, 
      message: 'Unsubscribed successfully',
      data
    })
    
  } catch (error) {
    console.error('Unsubscribe error:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Failed to unsubscribe' 
    }, { status: 500 })
  }
}