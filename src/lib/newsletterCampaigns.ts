// src/lib/newsletterCampaigns.ts
// Server-only: turns a campaign into per-subscriber email_queue rows instead
// of sending synchronously. This is what lets /api/process-emails' existing
// cron-driven drain (already used for the quote drip queue) deliver a
// newsletter campaign without a single request having to loop over every
// subscriber and call Resend N times before Vercel's function timeout hits.

import { supabase } from './supabase'
import { wrapInEmailTemplate } from './emailStyles'
import { replaceAllPlaceholders } from './emailPlaceholders'
import { generateUnsubscribeToken } from './unsubscribeToken'
import type { NewsletterCampaign, NewsletterSubscriber, RecipientStatus } from '@/types/newsletter'

const SITE_URL = 'https://eventsdistrict.co.ke'

function buildUnsubscribeUrl(email: string): string {
  return `${SITE_URL}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}&token=${generateUnsubscribeToken(email)}`
}

function buildRecipientHtml(
  campaign: Pick<NewsletterCampaign, 'id' | 'subject' | 'html_content'>,
  subscriber: Pick<NewsletterSubscriber, 'id' | 'email' | 'name'>
): string {
  const personalized = replaceAllPlaceholders(campaign.html_content, {
    customerName: subscriber.name || 'there',
    customerEmail: subscriber.email,
  })

  const hasUnsubscribeLink = campaign.html_content.includes('{{unsubscribe_link}}')
  const content = hasUnsubscribeLink
    ? personalized
    : `${personalized}
      <p style="text-align:center;font-size:12px;color:#888;margin-top:24px;">
        <a href="${buildUnsubscribeUrl(subscriber.email)}" style="color:#888;">Unsubscribe from these emails</a>
      </p>`

  const wrapped = wrapInEmailTemplate(content, campaign.subject)
  const pixelUrl = `${SITE_URL}/api/newsletter/track/${campaign.id}/${subscriber.id}`
  const pixel = `<img src="${pixelUrl}" width="1" height="1" alt="" style="display:none;" />`

  return wrapped.includes('</body>')
    ? wrapped.replace('</body>', `${pixel}</body>`)
    : wrapped + pixel
}

type EnqueueResult = { success: true; queued: number } | { success: false; error: string }

// Fetches the campaign, claims it (draft/scheduled -> sending) so a second
// concurrent call (e.g. an admin clicking Send Now at the same moment a cron
// tick promotes a due scheduled campaign) can't double-enqueue it, then
// queues one email_queue row per active subscriber.
export async function enqueueCampaignSend(campaignId: number): Promise<EnqueueResult> {
  const { data: campaignData, error: campaignError } = await supabase
    .from('newsletter_campaigns')
    .select('*')
    .eq('id', campaignId)
    .single()

  if (campaignError || !campaignData) {
    console.error('[NewsletterCampaigns] Campaign fetch error:', campaignError)
    return { success: false, error: 'Campaign not found' }
  }

  const campaign = campaignData as NewsletterCampaign

  if (campaign.status !== 'draft' && campaign.status !== 'scheduled') {
    return { success: false, error: `Campaign is already ${campaign.status}` }
  }

  // A plain UPDATE here would run as the anon role (this function is called
  // from a requireAdmin()-gated route and from unattended cron — neither
  // forwards a real admin session into this module's Supabase client), which
  // can't satisfy an is_admin_secure()-gated policy. claim_campaign_for_sending
  // is a SECURITY DEFINER RPC for exactly this reason (same pattern as
  // create_quote/subscribe_to_newsletter).
  const { data: claimed, error: claimError } = await supabase.rpc('claim_campaign_for_sending', {
    p_campaign_id: campaignId,
  })

  if (claimError) {
    console.error('[NewsletterCampaigns] Claim error:', claimError)
    return {
      success: false,
      error: `Failed to start send (${claimError.code}: ${claimError.message})`,
    }
  }

  if (!claimed) {
    // Lost the race to another caller (admin + cron promotion overlapping).
    return { success: false, error: 'Campaign is already sending' }
  }

  // A plain SELECT here runs as anon too — but unlike a blocked write, a
  // blocked read under RLS doesn't error, it just silently returns zero
  // rows. newsletter_subscribers' SELECT is deliberately locked down (so
  // the anon key can't be used to enumerate the subscriber list), which is
  // exactly why the public subscribe/unsubscribe flows already go through
  // an RPC instead of querying the table directly — this needs the same.
  const { data: subscribersData, error: subsError } = await supabase.rpc(
    'get_active_subscribers_for_sending'
  )

  if (subsError) {
    console.error('[NewsletterCampaigns] Subscriber fetch error:', subsError)
    await supabase.rpc('admin_update_campaign', {
      p_campaign_id: campaignId,
      p_status: campaign.status,
    })
    return {
      success: false,
      error: `Failed to load subscribers (${subsError.code}: ${subsError.message})`,
    }
  }

  const subscribers = subscribersData as
    Pick<NewsletterSubscriber, 'id' | 'email' | 'name'>[] | null

  if (!subscribers || subscribers.length === 0) {
    await supabase.rpc('admin_update_campaign', {
      p_campaign_id: campaignId,
      p_status: 'sent',
      p_sent_count: 0,
    })
    return { success: true, queued: 0 }
  }

  const now = new Date().toISOString()
  const rows = subscribers.map((subscriber) => ({
    campaign_id: campaignId,
    subscriber_id: subscriber.id,
    customer_email: subscriber.email,
    customer_name: subscriber.name || 'there',
    scheduled_for: now,
    subject: replaceAllPlaceholders(campaign.subject, {
      customerName: subscriber.name || 'there',
      customerEmail: subscriber.email,
    }),
    html_content: buildRecipientHtml(campaign, subscriber),
  }))

  // A plain insert here hits the same anon-role wall as everything else in
  // this file — email_queue's RLS policy apparently checks something the
  // quote-drip inserts satisfy but these newsletter rows don't.
  // queue_newsletter_emails is a SECURITY DEFINER RPC for the same reason.
  const { error: insertError } = await supabase.rpc('queue_newsletter_emails', { p_rows: rows })

  if (insertError) {
    console.error('[NewsletterCampaigns] Queue insert error:', insertError)
    await supabase.rpc('admin_update_campaign', {
      p_campaign_id: campaignId,
      p_status: campaign.status,
    })
    return {
      success: false,
      error: `Failed to queue emails (${insertError.code}: ${insertError.message})`,
    }
  }

  return { success: true, queued: rows.length }
}

// Called by process-emails after each newsletter-type queue row is sent.
// Runs as the anon role (no admin session, no session at all when triggered
// by cron) — record_campaign_recipient is a SECURITY DEFINER RPC for the
// same reason claim_campaign_for_sending is.
export async function recordCampaignRecipientResult(
  campaignId: number,
  subscriberId: number,
  status: Exclude<RecipientStatus, 'opened'>
): Promise<void> {
  const { error } = await supabase.rpc('record_campaign_recipient', {
    p_campaign_id: campaignId,
    p_subscriber_id: subscriberId,
    p_status: status,
  })

  if (error) {
    console.error('[NewsletterCampaigns] Recipient record error:', error)
  }
}

// Called after recordCampaignRecipientResult — once no pending email_queue
// rows remain for the campaign, tallies campaign_recipients and closes it out.
export async function finalizeCampaignIfComplete(campaignId: number): Promise<void> {
  // Both of these reads are blocked the same way the ones fixed above were —
  // count_pending_campaign_emails/get_campaign_recipient_counts are
  // SECURITY DEFINER RPCs for the same reason.
  const { data: pendingCount, error: pendingError } = await supabase.rpc(
    'count_pending_campaign_emails',
    { p_campaign_id: campaignId }
  )

  if (pendingError) {
    console.error('[NewsletterCampaigns] Finalize check error:', pendingError)
    return
  }

  if ((pendingCount || 0) > 0) return

  const { data: countsData, error: recipientsError } = await supabase
    .rpc('get_campaign_recipient_counts', { p_campaign_id: campaignId })
    .single()

  if (recipientsError) {
    console.error('[NewsletterCampaigns] Finalize tally error:', recipientsError)
    return
  }

  const counts = countsData as { total: number; failed: number }
  const failedCount = counts.failed
  const sentCount = counts.total - failedCount

  await supabase.rpc('admin_update_campaign', {
    p_campaign_id: campaignId,
    p_status: failedCount > 0 ? 'sent_with_errors' : 'sent',
    p_sent_count: sentCount,
  })
}
