// src/app/api/newsletter/track/[campaignId]/[subscriberId]/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

// 1x1 transparent pixel
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
  'base64'
)

export async function GET(
  request: Request,
  { params }: { params: { campaignId: string; subscriberId: string } }
) {
  const { campaignId, subscriberId } = params
  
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
    
    // Update campaign open count
    await supabase.rpc('increment_campaign_opens', { 
      campaign_id: parseInt(campaignId) 
    })
    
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