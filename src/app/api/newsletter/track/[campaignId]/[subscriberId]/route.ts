// src/app/api/newsletter/track/[campaignId]/[subscriberId]/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

// 1x1 transparent pixel (base64 encoded)
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
  'base64'
)

export async function GET(
  request: Request,
  { params }: { params: Promise<{ campaignId: string; subscriberId: string }> }
) {
  const { campaignId, subscriberId } = await params

  try {
    // Whoever's mail client fetches this pixel has no session at all (not
    // even anon-authenticated in any meaningful sense) - mark_campaign_email_opened
    // is a SECURITY DEFINER RPC that atomically flips the recipient to
    // 'opened' at most once and increments the campaign's open_count exactly
    // once per recipient, avoiding both the RLS wall a plain UPDATE would
    // hit and the read-then-write race a two-step version would have.
    await supabase.rpc('mark_campaign_email_opened', {
      p_campaign_id: parseInt(campaignId),
      p_subscriber_id: parseInt(subscriberId),
    })
  } catch (error) {
    console.error('[NewsletterTrack] Track error:', error)
  }

  // Return 1x1 transparent pixel
  return new NextResponse(PIXEL, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  })
}
