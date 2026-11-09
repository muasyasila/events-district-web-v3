'use client'

import { useEffect, useState } from 'react'
import {
  Activity,
  ChevronRight,
  Clock3,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Search,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { setQuoteAutomationStatus } from '@/lib/emailQueue'
import type { CartItem } from '@/types/quote'
import { sanitizeEmailHtml } from '@/lib/sanitizeHtml'
import type { ClientConversation, ConversationMessage } from '@/types/conversation'
import { AdminDocumentExports } from '@/components/admin/AdminDocumentExports'
import type { AdminDocumentData } from '@/lib/adminDocumentExport'

interface Client {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  preferred_channel: string
  marketing_consent: boolean
  quote_followup_opt_out: boolean
  first_seen_at: string
  last_activity_at: string
}

interface Quote {
  id: number
  token: string
  customer_name: string | null
  customer_email: string | null
  total_price: number
  status: string
  source: string
  created_at: string
  expires_at: string | null
  event_date: string | null
  client_note: string | null
  prepared_by_name: string | null
  automation_profile: 'one_time' | 'assisted' | 'full_nurture'
  automation_status: 'active' | 'paused' | 'cancelled' | 'completed'
  client_edit_status: 'closed' | 'open' | 'pending_review'
  client_edit_expires_at: string | null
  service_id: number | null
  event_type: string | null
  items_snapshot: CartItem[]
  approved_revision_number?: number
  approved_revision_awaiting_send?: boolean
  latest_revision_number?: number
  latest_revision_status?: string
  latest_revision_sent_at?: string | null
  latest_revision_send_error?: string | null
}

interface RevisionStatusRow {
  quote_id: number
  revision_number: number
  status: string
  sent_at: string | null
}

interface ActivityRow {
  id: number
  activity_type: string
  metadata: Record<string, string>
  created_at: string
}

interface EmailRow {
  id: number
  quote_id: number | null
  email_type: string
  customer_email: string
  subject: string | null
  scheduled_for: string
  sent_at: string | null
  status: 'pending' | 'sent' | 'failed' | 'paused' | 'cancelled' | 'skipped'
  failure_reason: string | null
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(new Date(value))
}

function formatCurrency(value: number) {
  return `KES ${value.toLocaleString('en-KE')}`
}

function activityLabel(type: string) {
  return type.replaceAll('_', ' ')
}

function emailStatusLabel(status: EmailRow['status']) {
  return status === 'pending' ? 'scheduled' : status
}

function emailPreviewSummary(email: EmailRow) {
  if (email.subject && email.subject.trim()) return email.subject
  if (email.email_type === 'quote_ready') return 'Quote proposal ready for delivery'
  if (email.email_type === 'quote_reminder') return 'Quote reminder for the client'
  if (email.email_type === 'follow_up') return 'Follow-up message after the initial quote'
  if (email.email_type === 'quote_expired') return 'Expired quote notice'
  return `${email.email_type.replaceAll('_', ' ')} message`
}

function clientEditLabel(status: Quote['client_edit_status'] | null | undefined) {
  if (status === 'open') return 'Client editing open'
  if (status === 'pending_review') return 'Client changes awaiting review'
  return 'Client editing closed'
}

export default function AdminClientsPage() {
  const goldTheme = useGold()
  const { confirm, dialog } = useConfirm()
  const gold = {
    light: goldTheme.colors.light,
    border: goldTheme.colors.border,
  }
  const [clients, setClients] = useState<Client[]>([])
  const [selected, setSelected] = useState<Client | null>(null)
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [activities, setActivities] = useState<ActivityRow[]>([])
  const [emails, setEmails] = useState<EmailRow[]>([])
  const [conversations, setConversations] = useState<ClientConversation[]>([])
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const [emailCount, setEmailCount] = useState(0)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [automationBusyQuoteId, setAutomationBusyQuoteId] = useState<number | null>(null)

  const filteredClients = clients.filter((client) => {
    const value = search.toLowerCase()
    return (
      !value ||
      client.name?.toLowerCase().includes(value) ||
      client.email?.toLowerCase().includes(value) ||
      client.phone?.toLowerCase().includes(value)
    )
  })
  const linkOnlyQuotes = quotes.filter(
    (quote) => quote.status !== 'draft' && quote.customer_email === null
  )
  const clientExportData: AdminDocumentData = {
    title: 'Client Directory',
    subtitle: `Filtered client records | ${filteredClients.length} record(s) | Confidential`,
    filename: `eventsdistrict-clients-${new Date().toISOString().slice(0, 10)}`,
    columns: [
      { key: 'name', label: 'Client', width: 1.5 },
      { key: 'email', label: 'Email', width: 2 },
      { key: 'phone', label: 'Phone' },
      { key: 'channel', label: 'Preferred channel' },
      { key: 'marketing', label: 'Marketing consent' },
      { key: 'followup', label: 'Quote follow-up' },
      { key: 'firstSeen', label: 'First seen' },
      { key: 'lastActivity', label: 'Last activity' },
    ],
    rows: filteredClients.map((client) => ({
      name: client.name || 'Unnamed client',
      email: client.email || '',
      phone: client.phone || '',
      channel: client.preferred_channel || '',
      marketing: client.marketing_consent ? 'Yes' : 'No',
      followup: client.quote_followup_opt_out ? 'Opted out' : 'Enabled',
      firstSeen: client.first_seen_at,
      lastActivity: client.last_activity_at,
    })),
    footnote: 'Contains confidential client contact details. Store and share securely.',
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- load-on-mount helper
    void loadClients()
  }, [])

  async function loadClients() {
    setLoading(true)
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('last_activity_at', { ascending: false })
    if (error) {
      toast.error('Apply the admin-assisted quotes migration before using client history.')
    } else {
      setClients((data || []) as Client[])
    }
    setLoading(false)
  }

  async function copyProposalLink(token: string) {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/quote/build/${encodeURIComponent(token)}`
      )
      toast.success('Proposal link copied')
    } catch (error) {
      console.error('[AdminClients] Failed to copy proposal link:', error)
      toast.error('Unable to copy the proposal link. Open it and copy the URL from your browser.')
    }
  }

  async function openClient(client: Client) {
    setSelected(client)
    const [quoteResult, activityResult, emailResult, conversationResult] = await Promise.all([
      supabase
        .from('quotes')
        .select(
          'id, token, customer_name, customer_email, total_price, status, source, created_at, expires_at, event_date, client_note, prepared_by_name, automation_profile, automation_status, client_edit_status, client_edit_expires_at, service_id, event_type, items_snapshot'
        )
        .eq('client_id', client.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('quote_activity')
        .select('id, activity_type, metadata, created_at')
        .eq('client_id', client.id)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('email_queue')
        .select(
          'id, quote_id, email_type, customer_email, subject, scheduled_for, sent_at, status, failure_reason'
        )
        .eq('client_id', client.id)
        .order('scheduled_for', { ascending: false })
        .limit(100),
      supabase
        .from('client_conversations')
        .select('*')
        .eq('client_id', client.id)
        .order('last_message_at', { ascending: false }),
    ])
    if (
      quoteResult.error ||
      activityResult.error ||
      emailResult.error ||
      conversationResult.error
    ) {
      toast.error('Unable to load this client history')
      return
    }
    const quoteRows = (quoteResult.data || []) as Quote[]
    const quoteIds = quoteRows.map((quote) => quote.id)
    let revisionRows: RevisionStatusRow[] = []
    if (quoteIds.length > 0) {
      const { data: revisions, error: revisionError } = await supabase
        .from('quote_revisions')
        .select('quote_id, revision_number, status, sent_at')
        .in('quote_id', quoteIds)
        .order('revision_number', { ascending: false })
      if (revisionError) {
        toast.error('Unable to load quote delivery status')
      } else {
        revisionRows = (revisions || []) as RevisionStatusRow[]
      }
    }
    const latestApprovedUnsent = new Map<number, RevisionStatusRow>()
    const latestRevision = new Map<number, RevisionStatusRow>()
    revisionRows.forEach((revision) => {
      if (!latestRevision.has(revision.quote_id)) latestRevision.set(revision.quote_id, revision)
      if (
        revision.status === 'approved' &&
        !revision.sent_at &&
        !latestApprovedUnsent.has(revision.quote_id)
      ) {
        latestApprovedUnsent.set(revision.quote_id, revision)
      }
    })
    setQuotes(
      quoteRows.map((quote) => {
        const unsent = latestApprovedUnsent.get(quote.id)
        const latest = latestRevision.get(quote.id)
        return {
          ...quote,
          approved_revision_number: unsent?.revision_number,
          approved_revision_awaiting_send: Boolean(unsent),
          latest_revision_number: latest?.revision_number,
          latest_revision_status: latest?.status,
          latest_revision_sent_at: latest?.sent_at,
        }
      })
    )
    setActivities((activityResult.data || []) as ActivityRow[])
    setEmails((emailResult.data || []) as EmailRow[])
    setEmailCount(emailResult.data?.length || 0)
    const conversationRows = (conversationResult.data || []) as ClientConversation[]
    setConversations(conversationRows)
    if (conversationRows.length > 0) {
      const { data: messageRows, error: messageError } = await supabase
        .from('conversation_messages')
        .select('*')
        .in(
          'conversation_id',
          conversationRows.map((conversation) => conversation.id)
        )
        .order('created_at', { ascending: true })
      if (messageError) {
        toast.error('Unable to load client conversations')
        return
      }
      setMessages((messageRows || []) as ConversationMessage[])
    } else {
      setMessages([])
    }
  }

  async function updateAutomation(quote: Quote, status: 'active' | 'paused' | 'cancelled') {
    if (status === 'cancelled') {
      const confirmed = await confirm({
        title: 'Permanently stop quote emails?',
        description:
          'This cancels every unsent email in this sequence. It cannot be resumed. If you are unsure, check with a teammate first. An email already past its final delivery check or already sent cannot be recalled.',
        confirmLabel: 'Cancel permanently',
        variant: 'danger',
      })
      if (!confirmed) return
    }

    setAutomationBusyQuoteId(quote.id)
    const result = await setQuoteAutomationStatus(quote.id, status)
    setAutomationBusyQuoteId(null)
    if (!result.success) {
      toast.error('Unable to update quote automation')
      return
    }

    setQuotes((previous) =>
      previous.map((item) => (item.id === quote.id ? { ...item, automation_status: status } : item))
    )
    setActivities((previous) => [
      {
        id: Date.now(),
        activity_type: `automation_${status}`,
        metadata: { automation_status: status },
        created_at: new Date().toISOString(),
      },
      ...previous,
    ])
    if (status === 'active') {
      toast.success(
        result.skippedQueueRows > 0
          ? `Follow-up resumed. ${result.skippedQueueRows} overdue email(s) skipped.`
          : 'Quote follow-up resumed.'
      )
    } else if (status === 'paused') {
      toast.success(`${result.changedQueueRows} pending email(s) paused.`)
    } else {
      toast.success(`${result.changedQueueRows} unsent email(s) cancelled permanently.`)
    }
  }

  async function openClientEditing(quote: Quote) {
    if (!selected) return
    const expiresAtDate = new Date()
    expiresAtDate.setHours(expiresAtDate.getHours() + 48)
    const expiresAt = expiresAtDate.toISOString()

    setAutomationBusyQuoteId(quote.id)
    const pauseResult = await setQuoteAutomationStatus(quote.id, 'paused')
    if (!pauseResult.success) {
      setAutomationBusyQuoteId(null)
      toast.error('Unable to pause quote follow-up. Client editing was not opened.')
      return
    }

    const { error: quoteError } = await supabase
      .from('quotes')
      .update({
        client_edit_status: 'open',
        client_edit_expires_at: expiresAt,
        client_edit_opened_at: new Date().toISOString(),
      })
      .eq('id', quote.id)
    if (quoteError) {
      setAutomationBusyQuoteId(null)
      toast.error(
        'Unable to open client editing. Follow-up remains paused for safety; resume it manually if needed.'
      )
      await openClient(selected)
      return
    }
    setAutomationBusyQuoteId(null)
    await supabase.from('quote_activity').insert({
      quote_id: quote.id,
      client_id: selected.id,
      activity_type: 'client_edit_opened',
      metadata: { expires_at: expiresAt, automation_status: 'paused' },
    })
    setQuotes((previous) =>
      previous.map((item) =>
        item.id === quote.id
          ? {
              ...item,
              automation_status: 'paused',
              client_edit_status: 'open',
              client_edit_expires_at: expiresAt,
            }
          : item
      )
    )
    toast.success('Client editing is open for 48 hours. Pending follow-ups are paused.')
    await openClient(selected)
  }

  async function closeClientEditing(quote: Quote) {
    if (!selected) return
    const { error } = await supabase
      .from('quotes')
      .update({ client_edit_status: 'closed', client_edit_expires_at: null })
      .eq('id', quote.id)
    if (error) {
      toast.error('Unable to close client editing')
      return
    }
    await supabase.from('quote_activity').insert({
      quote_id: quote.id,
      client_id: selected.id,
      activity_type: 'client_edit_closed',
      metadata: {},
    })
    toast.success('Client editing closed')
    await openClient(selected)
  }

  async function retryQuoteEmail(quote: Quote) {
    if (!selected?.email) {
      toast.error('This client does not have an email address')
      return
    }
    const customerEmail = selected.email
    const response = await adminFetch('/api/admin/quotes/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: quote.token,
        quoteId: quote.id,
        clientId: selected.id,
        customerName: selected.name || quote.customer_name || 'there',
        customerEmail,
        quoteTotal: quote.total_price,
        expiresAt: quote.expires_at,
        eventDate: quote.event_date,
        clientNote: quote.client_note,
        preparedByName: quote.prepared_by_name || 'Events District',
        automationProfile: quote.automation_profile,
      }),
    })
    const result = (await response.json()) as { error?: string }
    if (!response.ok) {
      const failureReason = result.error || 'Quote email delivery failed'
      await supabase.from('email_queue').insert({
        quote_id: quote.id,
        client_id: selected.id,
        quote_token: quote.token,
        customer_email: customerEmail,
        customer_name: selected.name || quote.customer_name || 'there',
        email_type: 'quote_ready',
        scheduled_for: new Date().toISOString(),
        status: 'failed',
        failure_reason: failureReason,
        sequence_key: 'admin_quote',
        sequence_step: 0,
      })
      await supabase.from('quote_activity').insert({
        quote_id: quote.id,
        client_id: selected.id,
        activity_type: 'email_failed',
        metadata: { email_type: 'quote_ready', reason: failureReason, retry: true },
      })
      toast.error(failureReason)
      await openClient(selected)
      return
    }

    const sentAt = new Date().toISOString()
    await supabase.from('email_queue').insert({
      quote_id: quote.id,
      client_id: selected.id,
      quote_token: quote.token,
      customer_email: customerEmail,
      customer_name: selected.name || quote.customer_name || 'there',
      email_type: 'quote_ready',
      scheduled_for: sentAt,
      sent_at: sentAt,
      status: 'sent',
      sequence_key: 'admin_quote',
      sequence_step: 0,
    })
    await supabase.from('quote_activity').insert({
      quote_id: quote.id,
      client_id: selected.id,
      activity_type: 'email_sent',
      metadata: { email_type: 'quote_ready', retry: true },
    })
    toast.success('Quote email sent successfully')
    await openClient(selected)
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Activity className="animate-pulse" style={{ color: gold.light }} />
      </div>
    )
  }

  return (
    <div>
      {dialog}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: gold.light }}>
            Relationship history
          </p>
          <h1 className="mt-1 text-2xl font-light text-foreground">Clients</h1>
          <p className="mt-1 text-sm text-foreground/40">
            Quotes, delivery, and follow-up in one calm view.
          </p>
        </div>
        <AdminDocumentExports data={clientExportData} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <section className="rounded-xl border" style={{ borderColor: gold.border }}>
          <div className="border-b p-4" style={{ borderColor: gold.border }}>
            <div className="relative">
              <Search
                size={14}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-foreground/30"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search clients"
                className="w-full border-b border-foreground/20 bg-transparent py-2 pl-8 text-sm text-foreground outline-none"
              />
            </div>
          </div>
          <div className="max-h-[620px] overflow-y-auto">
            {filteredClients.length === 0 ? (
              <p className="p-6 text-center text-sm text-foreground/40">No clients found.</p>
            ) : (
              filteredClients.map((client) => (
                <button
                  key={client.id}
                  onClick={() => void openClient(client)}
                  className={`flex w-full items-center justify-between border-b p-4 text-left transition-colors hover:bg-foreground/5 ${selected?.id === client.id ? 'bg-foreground/5' : ''}`}
                  style={{ borderColor: gold.border }}
                >
                  <span>
                    <span className="block text-sm text-foreground">
                      {client.name || 'Unnamed client'}
                    </span>
                    <span className="block text-xs text-foreground/40">
                      {client.email || (client.phone ? 'Phone-only client' : 'No email address')}
                    </span>
                  </span>
                  <ChevronRight size={14} className="text-foreground/30" />
                </button>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
          {!selected ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center text-center text-foreground/40">
              <UserRound size={28} className="mb-3" />
              <p className="text-sm">Select a client to view their history.</p>
            </div>
          ) : (
            <>
              <div
                className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between"
                style={{ borderColor: gold.border }}
              >
                <div>
                  <h2 className="text-xl font-light text-foreground">
                    {selected.name || 'Unnamed client'}
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-foreground/50">
                    <span className="flex items-center gap-1">
                      <Mail size={13} />
                      {selected.email || 'No email address (proposal link only)'}
                    </span>
                    {selected.phone && (
                      <span className="flex items-center gap-1">
                        <Phone size={13} />
                        {selected.phone}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-left text-xs text-foreground/50 sm:text-right">
                  <p>First seen {formatDate(selected.first_seen_at)}</p>
                  <p>Last activity {formatDate(selected.last_activity_at)}</p>
                  <p className="mt-1" style={{ color: gold.light }}>
                    {selected.marketing_consent ? 'Marketing opted in' : 'Transactional only'}
                  </p>
                </div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border p-3" style={{ borderColor: gold.border }}>
                  <p className="text-2xl font-light" style={{ color: gold.light }}>
                    {quotes.length}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-foreground/40">Quotes</p>
                </div>
                <div className="rounded-lg border p-3" style={{ borderColor: gold.border }}>
                  <p className="text-2xl font-light" style={{ color: gold.light }}>
                    {emailCount}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-foreground/40">Emails</p>
                </div>
                <div className="rounded-lg border p-3" style={{ borderColor: gold.border }}>
                  <p className="text-2xl font-light" style={{ color: gold.light }}>
                    {activities.length}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-foreground/40">
                    Activities
                  </p>
                </div>
              </div>
              {linkOnlyQuotes.length > 0 && (
                <section
                  className="mt-5 rounded-xl border p-4"
                  style={{ borderColor: gold.border, background: 'var(--gold-glow)' }}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Copy size={14} style={{ color: gold.light }} />
                      <h3 className="text-[10px] uppercase tracking-wider text-foreground/70">
                        Private proposal links
                      </h3>
                    </div>
                    <span className="text-[10px] text-foreground/45">
                      {linkOnlyQuotes.length} link-only proposal
                      {linkOnlyQuotes.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {linkOnlyQuotes.map((quote) => (
                      <div
                        key={quote.id}
                        className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                        style={{ borderColor: gold.border, background: 'var(--background)' }}
                      >
                        <div>
                          <p className="text-sm text-foreground">
                            Proposal #{quote.id} · {formatCurrency(quote.total_price)}
                          </p>
                          <p className="mt-1 text-[10px] capitalize text-foreground/45">
                            {formatDate(quote.created_at)} · {quote.status}
                            {quote.expires_at ? ` · Expires ${formatDate(quote.expires_at)}` : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <a
                            href={`/quote/build/${encodeURIComponent(quote.token)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-foreground/70"
                            style={{ borderColor: gold.border }}
                          >
                            <ExternalLink size={12} /> View proposal
                          </a>
                          <button
                            type="button"
                            onClick={() => void copyProposalLink(quote.token)}
                            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-black"
                            style={{ background: 'var(--gold-metallic)' }}
                          >
                            <Copy size={12} /> Copy link
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-[10px] text-foreground/45">
                    Anyone with a proposal link can view it until it expires.
                  </p>
                </section>
              )}
              <section className="mt-6 rounded-xl border p-4" style={{ borderColor: gold.border }}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[10px] uppercase tracking-wider text-foreground/40">
                      Full email conversations
                    </h3>
                    <p className="mt-1 text-xs text-foreground/45">
                      Complete sent messages and client replies, in chronological order.
                    </p>
                  </div>
                  <span className="text-[10px] text-foreground/40">
                    {conversations.length} conversation{conversations.length === 1 ? '' : 's'} ·{' '}
                    {messages.length} message{messages.length === 1 ? '' : 's'}
                  </span>
                </div>
                {messages.length === 0 ? (
                  <p className="text-sm text-foreground/40">
                    No full conversation messages have been recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {messages.map((message) => (
                      <article
                        key={message.id}
                        className="rounded-lg border p-4"
                        style={{
                          borderColor: gold.border,
                          background:
                            message.direction === 'inbound'
                              ? 'rgba(212,175,55,0.04)'
                              : 'transparent',
                        }}
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/40">
                              {message.direction === 'inbound'
                                ? 'Client reply'
                                : 'Sent by Events District'}
                            </p>
                            <h4 className="mt-1 text-sm text-foreground">
                              {message.subject || '(No subject)'}
                            </h4>
                            <p className="mt-1 text-[10px] text-foreground/45">
                              {message.from_email} → {message.to_email}
                            </p>
                            {message.cc_emails.length > 0 && (
                              <p className="mt-1 text-[10px] text-foreground/45">
                                CC: {message.cc_emails.join(', ')}
                              </p>
                            )}
                          </div>
                          <span className="text-[10px] text-foreground/45">
                            {formatDate(
                              message.sent_at || message.received_at || message.created_at
                            )}
                          </span>
                        </div>
                        <div className="mt-4 border-t pt-4" style={{ borderColor: gold.border }}>
                          {message.html_body ? (
                            <div
                              className="prose prose-sm max-w-none text-foreground/75"
                              dangerouslySetInnerHTML={{
                                __html: sanitizeEmailHtml(message.html_body),
                              }}
                            />
                          ) : (
                            <p className="whitespace-pre-wrap text-sm leading-6 text-foreground/70">
                              {message.text_body || 'No message body recorded.'}
                            </p>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="mb-3 text-[10px] uppercase tracking-wider text-foreground/40">
                    Quote history
                  </h3>
                  <div className="space-y-2">
                    {quotes.length === 0 ? (
                      <p className="text-sm text-foreground/40">No quotes yet.</p>
                    ) : (
                      quotes.map((quote) => (
                        <div
                          key={quote.id}
                          className="rounded-lg border p-3"
                          style={{ borderColor: gold.border }}
                        >
                          {quote.status === 'draft' ? (
                            <div className="block">
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-sm text-foreground">
                                  {formatCurrency(quote.total_price)}
                                </span>
                                <span className="text-[10px] font-medium text-amber-500">
                                  Draft · staff only
                                </span>
                              </div>
                              <p className="mt-1 text-[10px] text-foreground/40">
                                {formatDate(quote.created_at)} · {quote.source.replaceAll('_', ' ')}
                              </p>
                            </div>
                          ) : (
                            <a
                              href={`/quote/build/${quote.token}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block transition-colors hover:opacity-80"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-sm text-foreground">
                                  {formatCurrency(quote.total_price)}
                                </span>
                                <span className="text-[10px] capitalize text-foreground/40">
                                  {quote.status}
                                </span>
                              </div>
                              <p className="mt-1 text-[10px] text-foreground/40">
                                {formatDate(quote.created_at)} · {quote.source.replaceAll('_', ' ')}
                              </p>
                              {quote.event_date && (
                                <p className="mt-1 text-[10px] text-foreground/50">
                                  Event date: {formatDate(`${quote.event_date}T12:00:00`)}
                                </p>
                              )}
                            </a>
                          )}
                          <div
                            className="mt-3 flex flex-col gap-3 border-t pt-3"
                            style={{ borderColor: gold.border }}
                          >
                            <div className="flex items-center justify-between gap-3 text-[10px] text-foreground/50">
                              {quote.status === 'draft' ? (
                                <span className="text-amber-500">Not shared with the client</span>
                              ) : (
                                <span className="capitalize">
                                  {quote.source.replaceAll('_', ' ')} · {quote.automation_status}
                                </span>
                              )}
                              {quote.status === 'draft' ? null : (
                                <span
                                  className={
                                    quote.client_edit_status === 'pending_review'
                                      ? 'font-medium text-amber-500'
                                      : ''
                                  }
                                >
                                  {clientEditLabel(quote.client_edit_status)}
                                </span>
                              )}
                            </div>
                            {quote.status === 'draft' ? (
                              <div className="flex justify-end">
                                <a
                                  href={`/admin/quotes?draftId=${quote.id}`}
                                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-wider"
                                  style={{ borderColor: gold.border, color: gold.light }}
                                >
                                  <Pencil size={11} /> Resume draft
                                </a>
                              </div>
                            ) : (
                              <>
                                {quote.latest_revision_status && (
                                  <div className="flex items-center justify-between gap-3 text-[10px] text-foreground/50">
                                    <span>Latest revision {quote.latest_revision_number}</span>
                                    <span
                                      className={
                                        quote.latest_revision_status === 'sent'
                                          ? 'font-medium text-green-600'
                                          : quote.latest_revision_status === 'failed'
                                            ? 'font-medium text-danger'
                                            : quote.latest_revision_status === 'sending'
                                              ? 'font-medium text-amber-500'
                                              : ''
                                      }
                                    >
                                      {quote.latest_revision_status === 'sent'
                                        ? `Sent${quote.latest_revision_sent_at ? ` ${formatDate(quote.latest_revision_sent_at)}` : ''}`
                                        : quote.latest_revision_status === 'sending'
                                          ? 'Sending now'
                                          : quote.latest_revision_status === 'failed'
                                            ? 'Not sent - delivery failed'
                                            : quote.latest_revision_status.replaceAll('_', ' ')}
                                    </span>
                                  </div>
                                )}
                                {quote.client_edit_status === 'pending_review' && (
                                  <div
                                    className="flex flex-col gap-2 rounded-lg border px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
                                    style={{
                                      borderColor: gold.border,
                                      background: 'var(--gold-glow)',
                                    }}
                                  >
                                    <span className="text-foreground/70">
                                      This client has submitted requested changes. Review the
                                      pending revision before sending a new version.
                                    </span>
                                    <a
                                      href={`/admin/quotes/${quote.id}/edit`}
                                      className="inline-flex shrink-0 items-center gap-1 font-medium"
                                      style={{ color: gold.light }}
                                    >
                                      <Pencil size={12} /> Review request
                                    </a>
                                  </div>
                                )}
                                {quote.approved_revision_awaiting_send && (
                                  <div className="flex flex-col gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between">
                                    <span className="text-foreground/75">
                                      Approved revision {quote.approved_revision_number} has not
                                      been sent to the client.
                                    </span>
                                    <a
                                      href={`/admin/quotes/${quote.id}/edit`}
                                      className="inline-flex shrink-0 items-center gap-1 font-medium text-amber-500"
                                    >
                                      <Mail size={12} /> Review &amp; send
                                    </a>
                                  </div>
                                )}
                                <div className="space-y-2 text-[10px] text-foreground/50">
                                  {quote.event_type && <p>Event type: {quote.event_type}</p>}
                                  {quote.event_date && (
                                    <p>Event date: {formatDate(`${quote.event_date}T12:00:00`)}</p>
                                  )}
                                  <p>Items: {quote.items_snapshot?.length || 0}</p>
                                  {quote.client_note && (
                                    <p className="line-clamp-2 text-foreground/60">
                                      Note: {quote.client_note}
                                    </p>
                                  )}
                                </div>
                                <div className="flex flex-wrap justify-end gap-2">
                                  <a
                                    href={`/admin/quotes/${quote.id}/edit`}
                                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10px] uppercase tracking-wider"
                                    style={{ borderColor: gold.border, color: gold.light }}
                                  >
                                    {quote.approved_revision_awaiting_send ? (
                                      <Mail size={11} />
                                    ) : (
                                      <Pencil size={11} />
                                    )}
                                    {quote.approved_revision_awaiting_send
                                      ? 'Send approved update'
                                      : quote.client_edit_status === 'pending_review'
                                        ? 'Review client request'
                                        : 'Edit quote'}
                                  </a>
                                  {quote.client_edit_status === 'open' ? (
                                    <button
                                      type="button"
                                      onClick={() => void closeClientEditing(quote)}
                                      className="rounded-full border px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-foreground"
                                      style={{ borderColor: gold.border }}
                                    >
                                      Close client editing
                                    </button>
                                  ) : quote.client_edit_status !== 'pending_review' ? (
                                    <button
                                      type="button"
                                      onClick={() => void openClientEditing(quote)}
                                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-wider"
                                      style={{ borderColor: gold.light, color: gold.light }}
                                    >
                                      <Pencil size={11} /> Open editing for client
                                    </button>
                                  ) : null}
                                  {selected.email &&
                                    emails.some(
                                      (email) =>
                                        email.quote_id === quote.id && email.status === 'failed'
                                    ) && (
                                      <button
                                        type="button"
                                        onClick={() => void retryQuoteEmail(quote)}
                                        className="rounded-full border px-2.5 py-1.5 text-[10px] uppercase tracking-wider"
                                        style={{ borderColor: gold.border, color: gold.light }}
                                      >
                                        Retry email
                                      </button>
                                    )}
                                  {quote.automation_status === 'active' && (
                                    <button
                                      type="button"
                                      onClick={() => void updateAutomation(quote, 'paused')}
                                      disabled={automationBusyQuoteId === quote.id}
                                      className="rounded-full border px-2.5 py-1.5 text-[10px] uppercase tracking-wider"
                                      style={{ borderColor: gold.border, color: gold.light }}
                                    >
                                      {automationBusyQuoteId === quote.id ? (
                                        <Loader2 size={11} className="inline animate-spin" />
                                      ) : (
                                        'Pause'
                                      )}
                                    </button>
                                  )}
                                  {quote.automation_status === 'paused' && (
                                    <button
                                      type="button"
                                      onClick={() => void updateAutomation(quote, 'active')}
                                      disabled={automationBusyQuoteId === quote.id}
                                      className="rounded-full border px-2.5 py-1.5 text-[10px] uppercase tracking-wider"
                                      style={{ borderColor: gold.border, color: gold.light }}
                                    >
                                      {automationBusyQuoteId === quote.id ? (
                                        <Loader2 size={11} className="inline animate-spin" />
                                      ) : (
                                        'Resume'
                                      )}
                                    </button>
                                  )}
                                  {quote.automation_status !== 'cancelled' &&
                                    quote.automation_status !== 'completed' && (
                                      <button
                                        type="button"
                                        onClick={() => void updateAutomation(quote, 'cancelled')}
                                        disabled={automationBusyQuoteId === quote.id}
                                        className="rounded-full border px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-danger disabled:opacity-50"
                                        style={{ borderColor: 'rgba(239,68,68,0.35)' }}
                                      >
                                        {automationBusyQuoteId === quote.id
                                          ? 'Updating…'
                                          : 'Stop permanently'}
                                      </button>
                                    )}
                                  {quote.automation_status === 'cancelled' && (
                                    <span className="text-[10px] text-danger">
                                      Stopped permanently
                                    </span>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                <div>
                  <h3 className="mb-3 text-[10px] uppercase tracking-wider text-foreground/40">
                    Activity timeline
                  </h3>
                  <div className="space-y-3">
                    {activities.length === 0 ? (
                      <p className="text-sm text-foreground/40">No activity yet.</p>
                    ) : (
                      activities.map((activity) => (
                        <div
                          key={activity.id}
                          className="flex gap-3 border-l pl-3"
                          style={{ borderColor: gold.border }}
                        >
                          <div>
                            <p className="text-sm capitalize text-foreground">
                              {activityLabel(activity.activity_type)}
                            </p>
                            <p className="text-[10px] text-foreground/40">
                              {formatDate(activity.created_at)}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-6 border-t pt-6" style={{ borderColor: gold.border }}>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[10px] uppercase tracking-wider text-foreground/40">
                    Email operations
                  </h3>
                  <span className="text-[10px] text-foreground/40">
                    {emails.filter((email) => email.status === 'sent').length} sent ·{' '}
                    {emails.filter((email) => email.status === 'pending').length} scheduled
                  </span>
                </div>
                <div className="space-y-3">
                  {emails.length === 0 ? (
                    <p className="text-sm text-foreground/40">No email records for this client.</p>
                  ) : (
                    emails.map((email) => (
                      <div
                        key={email.id}
                        className="rounded-lg border p-3"
                        style={{ borderColor: gold.border }}
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/40">
                              {email.email_type.replaceAll('_', ' ')}
                            </p>
                            <p className="mt-1 text-sm text-foreground">
                              {email.subject || 'Subject pending'}
                            </p>
                            <p className="mt-1 text-[10px] text-foreground/50">
                              {emailPreviewSummary(email)}
                            </p>
                          </div>
                          <span
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-[10px] uppercase tracking-wider text-foreground/60"
                            style={{ borderColor: gold.border }}
                          >
                            <Clock3 size={11} />
                            {emailStatusLabel(email.status)}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-foreground/45">
                          <span>Scheduled: {formatDate(email.scheduled_for)}</span>
                          <span>Sent: {email.sent_at ? formatDate(email.sent_at) : 'Pending'}</span>
                          {email.customer_email && <span>To: {email.customer_email}</span>}
                        </div>
                        {email.failure_reason && (
                          <p className="mt-3 rounded-md border border-red-500/20 bg-red-500/5 px-2 py-1 text-[10px] text-danger">
                            {email.failure_reason}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
