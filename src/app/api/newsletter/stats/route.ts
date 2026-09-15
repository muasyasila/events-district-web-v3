// src/app/api/newsletter/stats/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'

export async function GET(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    // ─── 1. Subscriber counts ───────────────────────────────────────────────
    // Plain SELECTs against newsletter_subscribers run as anon here and get
    // silently filtered to zero rows by RLS (no error) - get_newsletter_subscriber_stats
    // is a SECURITY DEFINER RPC for that reason.
    let totalSubscribers = 0
    let newSubscribers = 0
    try {
      const { data, error } = await supabase.rpc('get_newsletter_subscriber_stats').single()
      if (!error && data) {
        const counts = data as { total: number; new_last_7_days: number }
        totalSubscribers = counts.total
        newSubscribers = counts.new_last_7_days
      }
    } catch (err) {
      console.error('Error fetching subscriber stats:', err)
    }

    // ─── 2. Total campaigns sent ─────────────────────────────────────────────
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

    // ─── 3. Average open rate ──────────────────────────────────────────────
    // Same RLS wall as above - campaign_recipients reads are also blocked
    // from this anon context.
    let totalSent = 0
    let totalOpened = 0
    let openRate = 0

    try {
      const { data, error } = await supabase.rpc('get_campaign_recipient_totals').single()
      if (!error && data) {
        const totals = data as { total_sent: number; total_opened: number }
        totalSent = totals.total_sent
        totalOpened = totals.total_opened
        openRate = totalSent > 0 ? Math.round((totalOpened / totalSent) * 100) : 0
      }
    } catch (err) {
      console.error('Error fetching open rate:', err)
    }

    // ─── 4. Return response ─────────────────────────────────────────────────
    return NextResponse.json(
      {
        totalSubscribers,
        totalCampaigns,
        newSubscribers,
        openRate,
        totalSent,
        totalOpened,
        timestamp: new Date().toISOString(),
      },
      {
        headers: { 'Cache-Control': 'no-store' },
      }
    )
  } catch (error) {
    console.error('[NewsletterStats] Stats error:', error)
    return NextResponse.json(
      {
        error: 'Failed to fetch stats',
      },
      { status: 500 }
    )
  }
}
