// src/app/api/newsletter/track/[campaignId]/[subscriberId]/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

// 1x1 transparent pixel (base64 encoded)
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
  'base64'
)

// ─── FIX: Use NextRequest and properly await params ─────────────────────
export async function GET(
  request: Request,
  { params }: { params: Promise<{ campaignId: string; subscriberId: string }> }
) {
  // ─── Await the params ──────────────────────────────────────────────────
  const { campaignId, subscriberId } = await params
  
  try {
    // Update recipient status to 'opened'
    await supabase
      .from('campaign_recipients')
      .update({ 
        status: 'opened',
        opened_at: new Date().toISOString()
      })
      .eq('campaign_id', parseInt(campaignId))
      .eq('subscriber_id', parseInt(subscriberId))
    
  } catch (error) {
    console.error('Track error:', error)
  }
  
  // Return 1x1 transparent pixel
  return new NextResponse(PIXEL, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  })
}