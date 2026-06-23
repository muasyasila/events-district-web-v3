// src/app/api/newsletter/stats/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // ─── 1. Total subscribers ──────────────────────────────────────────────
    let totalSubscribers = 0
    try {
      const { count } = await supabase
        .from('newsletter_subscribers')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')
      totalSubscribers = count || 0
    } catch (err) {
      console.error('Error fetching subscriber count:', err)
    }
    
    // ─── 2. Total campaigns ─────────────────────────────────────────────────
    let totalCampaigns = 0
    try {
      const { count } = await supabase
        .from('newsletter_campaigns')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'sent')
      totalCampaigns = count || 0
    } catch (err) {
      console.error('Error fetching campaign count:', err)
    }
    
    // ─── 3. New subscribers (last 7 days) ──────────────────────────────────
    let newSubscribers = 0
    try {
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
      
      const { count } = await supabase
        .from('newsletter_subscribers')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')
        .gte('subscribed_at', sevenDaysAgo.toISOString())
      newSubscribers = count || 0
    } catch (err) {
      console.error('Error fetching new subscribers:', err)
    }
    
    // ─── 4. Average open rate ──────────────────────────────────────────────
    let totalSent = 0
    let totalOpened = 0
    let openRate = 0
    
    try {
      const { data: sentRecipients, error } = await supabase
        .from('campaign_recipients')
        .select('status')
      
      if (!error && sentRecipients) {
        totalSent = sentRecipients.filter(r => r.status === 'sent' || r.status === 'opened').length
        totalOpened = sentRecipients.filter(r => r.status === 'opened').length
        openRate = totalSent > 0 ? Math.round((totalOpened / totalSent) * 100) : 0
      }
    } catch (err) {
      console.error('Error fetching open rate:', err)
    }
    
    // ─── 5. Return response ─────────────────────────────────────────────────
    return NextResponse.json({
      totalSubscribers,
      totalCampaigns,
      newSubscribers,
      openRate,
      totalSent,
      totalOpened,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Stats error:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Failed to fetch stats' 
    }, { status: 500 })
  }
}