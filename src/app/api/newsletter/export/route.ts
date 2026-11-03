// src/app/api/newsletter/export/route.ts
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  const url = new URL(request.url)
  const requestedStatus = url.searchParams.get('status') || 'active'
  const search = (url.searchParams.get('search') || '').trim().toLowerCase()
  if (
    !['all', 'active', 'unsubscribed', 'bounced'].includes(requestedStatus) ||
    search.length > 120
  ) {
    return NextResponse.json({ error: 'Invalid export filters' }, { status: 400 })
  }

  const authHeader = request.headers.get('authorization') || ''
  const token = authHeader.replace(/^Bearer\s+/i, '')
  if (!token) {
    return NextResponse.json({ error: 'Missing authorization' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    }
  )

  try {
    const pageSize = 500
    const rows = []
    let offset = 0
    while (true) {
      let query = supabase
        .from('newsletter_subscribers')
        .select('email, name, source, status, subscribed_at')
        .order('subscribed_at', { ascending: false })
        .range(offset, offset + pageSize - 1)
      if (requestedStatus !== 'all') query = query.eq('status', requestedStatus)
      const { data, error } = await query

      if (error) throw error
      const page = data || []
      rows.push(...page)
      if (page.length < pageSize) break
      offset += pageSize
    }

    const filteredRows = search
      ? rows.filter(
          (row) =>
            row.email.toLowerCase().includes(search) ||
            (row.name || '').toLowerCase().includes(search)
        )
      : rows
    return NextResponse.json(filteredRows, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[NewsletterExport] Failed to load subscribers:', error)
    return NextResponse.json({ error: 'Failed to export' }, { status: 500 })
  }
}
