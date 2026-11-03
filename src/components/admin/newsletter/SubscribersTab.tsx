'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { EmptyState } from '@/components/admin/EmptyState'
import { Pagination } from '@/components/admin/Pagination'
import { AdminDocumentExports } from '@/components/admin/AdminDocumentExports'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { parseDbTimestamp } from '@/lib/timestampUtils'
import type { AdminDocumentData } from '@/lib/adminDocumentExport'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  Search,
  Download,
  Upload,
  UserPlus,
  Trash2,
  UserMinus,
  UserCheck,
  X,
  Loader2,
} from 'lucide-react'
import type { NewsletterSubscriber, SubscriberStatus } from '@/types/newsletter'

const PAGE_SIZE = 15

function getStatusColor(status: SubscriberStatus) {
  switch (status) {
    case 'active':
      return 'bg-green-500/20 text-green-500'
    case 'unsubscribed':
      return 'bg-red-500/20 text-red-500'
    case 'bounced':
      return 'bg-yellow-500/20 text-yellow-500'
    default:
      return 'bg-gray-500/20 text-gray-500'
  }
}

function getSourceLabel(source: string) {
  switch (source) {
    case 'website':
      return 'Website'
    case 'checklist':
      return 'Checklist'
    case 'quote':
      return 'Quote'
    case 'admin_manual':
      return 'Added by admin'
    case 'admin_import':
      return 'CSV import'
    default:
      return source || 'Other'
  }
}

function buildCsv(rows: Record<string, string>[]): string {
  if (rows.length === 0) return ''
  const headers = Object.keys(rows[0])
  const escape = (value: string) => `"${(value ?? '').replace(/"/g, '""')}"`
  const lines = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h] ?? '')).join(',')),
  ]
  return lines.join('\n')
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function parseCsv(text: string): { email: string; name: string }[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0)
  if (lines.length === 0) return []

  const firstCell = lines[0].split(',')[0]?.trim().toLowerCase()
  const dataLines = firstCell === 'email' ? lines.slice(1) : lines

  return dataLines.map((line) => {
    const [email, name] = line.split(',').map((cell) => cell.trim())
    return { email: email || '', name: name || '' }
  })
}

export function SubscribersTab() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | SubscriberStatus>('all')
  const [busyEmail, setBusyEmail] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)

  const [showAddModal, setShowAddModal] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newName, setNewName] = useState('')
  const [addingSubscriber, setAddingSubscriber] = useState(false)

  async function fetchSubscribers() {
    setLoading(true)
    const from = (page - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    let query = supabase.from('newsletter_subscribers').select('*', { count: 'exact' })

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter)
    }
    if (debouncedSearch) {
      query = query.or(`email.ilike.%${debouncedSearch}%,name.ilike.%${debouncedSearch}%`)
    }

    const { data, error, count } = await query
      .order('subscribed_at', { ascending: false })
      .range(from, to)

    if (!error && data) {
      setSubscribers(data as NewsletterSubscriber[])
      setTotal(count || 0)
    } else if (error) {
      toast.error('Error loading subscribers: ' + error.message)
    }
    setLoading(false)
  }

  // Debounce search so we're not hitting Supabase on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 350)
    return () => clearTimeout(timer)
  }, [searchTerm])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resets to page 1 whenever the filter/search changes
    setPage(1)
  }, [statusFilter, debouncedSearch])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount/filter-change, same pattern as every other admin CRUD page
    fetchSubscribers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter, debouncedSearch])

  async function setSubscriberStatus(subscriber: NewsletterSubscriber, status: SubscriberStatus) {
    setBusyEmail(subscriber.email)
    const { error } = await supabase
      .from('newsletter_subscribers')
      .update({
        status,
        unsubscribed_at: status === 'unsubscribed' ? new Date().toISOString() : null,
      })
      .eq('id', subscriber.id)

    if (error) {
      toast.error('Failed to update: ' + error.message)
    } else {
      toast.success(status === 'active' ? 'Subscriber reactivated' : 'Subscriber unsubscribed')
      fetchSubscribers()
    }
    setBusyEmail(null)
  }

  async function deleteSubscriber(subscriber: NewsletterSubscriber) {
    const confirmed = await confirm({
      title: `Delete ${subscriber.email}?`,
      description: 'This permanently removes them from the subscriber list. This cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('newsletter_subscribers').delete().eq('id', subscriber.id)

    if (error) {
      toast.error('Failed to delete: ' + error.message)
      return
    }

    // RLS can silently no-op a delete (0 rows affected, no error) if the
    // policy doesn't permit it - refetch and confirm it's actually gone
    // rather than trusting the lack of an error.
    const { data: stillThere } = await supabase
      .from('newsletter_subscribers')
      .select('id')
      .eq('id', subscriber.id)
      .maybeSingle()

    if (stillThere) {
      toast.error('Delete did not take effect - check subscriber delete permissions in Supabase')
      return
    }

    toast.success('Subscriber deleted')
    fetchSubscribers()
  }

  async function addSubscriber(e: React.FormEvent) {
    e.preventDefault()
    const validation = validateAndFormatEmail(newEmail)
    if (!validation.valid || !validation.formattedEmail) {
      toast.error(validation.error || 'Invalid email address')
      return
    }

    setAddingSubscriber(true)
    const { error } = await supabase.from('newsletter_subscribers').insert({
      email: validation.formattedEmail,
      name: newName.trim() || null,
      source: 'admin_manual',
      status: 'active',
      subscribed_at: new Date().toISOString(),
    })

    if (error) {
      toast.error(
        error.message.includes('duplicate') || error.code === '23505'
          ? 'This email is already subscribed'
          : 'Failed to add subscriber: ' + error.message
      )
    } else {
      toast.success('Subscriber added')
      setNewEmail('')
      setNewName('')
      setShowAddModal(false)
      fetchSubscribers()
    }
    setAddingSubscriber(false)
  }

  async function handleCsvImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setImporting(true)
    try {
      const text = await file.text()
      const parsed = parseCsv(text)

      const seen = new Set<string>()
      const validRows: { email: string; name: string | null }[] = []
      let invalidCount = 0

      for (const row of parsed) {
        const validation = validateAndFormatEmail(row.email)
        if (!validation.valid || !validation.formattedEmail) {
          invalidCount++
          continue
        }
        if (seen.has(validation.formattedEmail)) continue
        seen.add(validation.formattedEmail)
        validRows.push({ email: validation.formattedEmail, name: row.name || null })
      }

      if (validRows.length === 0) {
        toast.error('No valid email addresses found in that file')
        return
      }

      const { data: existing } = await supabase
        .from('newsletter_subscribers')
        .select('email')
        .in(
          'email',
          validRows.map((r) => r.email)
        )

      const existingEmails = new Set((existing || []).map((r) => (r as { email: string }).email))
      const newRows = validRows.filter((r) => !existingEmails.has(r.email))
      const skippedCount = validRows.length - newRows.length

      if (newRows.length === 0) {
        toast.info(`Nothing to import - all ${validRows.length} email(s) already subscribed`)
        return
      }

      const { error: insertError } = await supabase.from('newsletter_subscribers').insert(
        newRows.map((r) => ({
          email: r.email,
          name: r.name,
          source: 'admin_import',
          status: 'active',
          subscribed_at: new Date().toISOString(),
        }))
      )

      if (insertError) {
        toast.error('Import failed: ' + insertError.message)
        return
      }

      toast.success(
        `Imported ${newRows.length} subscriber(s)` +
          (skippedCount > 0 ? `, skipped ${skippedCount} already subscribed` : '') +
          (invalidCount > 0 ? `, ${invalidCount} invalid` : '')
      )
      fetchSubscribers()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to read CSV file')
    } finally {
      setImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleExport() {
    setExporting(true)
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        search: debouncedSearch,
      })
      const res = await adminFetch(`/api/newsletter/export?${params.toString()}`)
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Failed to export')
      if (!Array.isArray(data) || data.length === 0) {
        toast.info('No subscribers match the current filters')
        return
      }

      const csv = buildCsv(
        data.map(
          (row: {
            email: string
            name: string | null
            source: string
            status: string
            subscribed_at: string
          }) => ({
            email: row.email,
            name: row.name || '',
            source: row.source || '',
            status: row.status,
            subscribed_at: row.subscribed_at,
          })
        )
      )
      downloadCsv(`newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`, csv)
      toast.success(`Exported ${data.length} subscriber(s)`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export')
    } finally {
      setExporting(false)
    }
  }

  async function getSubscriberExportData(): Promise<AdminDocumentData> {
    const params = new URLSearchParams({
      status: statusFilter,
      search: debouncedSearch,
    })
    const response = await adminFetch(`/api/newsletter/export?${params.toString()}`)
    const data: unknown = await response.json()
    if (!response.ok) {
      const errorMessage =
        typeof data === 'object' && data !== null && 'error' in data
          ? String(data.error)
          : 'Unable to load subscriber records'
      throw new Error(errorMessage)
    }
    if (!Array.isArray(data)) throw new Error('Subscriber export response was invalid')

    const rows = data as NewsletterSubscriber[]
    const exportData: AdminDocumentData = {
      title: 'Newsletter Subscribers',
      subtitle: `Filtered subscriber list | ${rows.length} record(s) | Confidential`,
      filename: `eventsdistrict-newsletter-subscribers-${new Date().toISOString().slice(0, 10)}`,
      columns: [
        { key: 'email', label: 'Email', width: 2 },
        { key: 'name', label: 'Name' },
        { key: 'status', label: 'Status' },
        { key: 'source', label: 'Source' },
        { key: 'subscribedAt', label: 'Subscribed' },
      ],
      rows: rows.map((subscriber) => ({
        email: subscriber.email,
        name: subscriber.name || '',
        status: subscriber.status,
        source: getSourceLabel(subscriber.source),
        subscribedAt: subscriber.subscribed_at,
      })),
      footnote: 'Contains confidential subscriber contact details. Store and share securely.',
    }
    return exportData
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
            />
            <input
              type="text"
              placeholder="Search subscribers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-transparent border-b border-foreground/20 py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
            />
          </div>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | SubscriberStatus)}
          className="bg-transparent border-b border-foreground/20 py-2 px-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
        >
          <option value="all" className="bg-background">
            All Status
          </option>
          <option value="active" className="bg-background">
            Active
          </option>
          <option value="unsubscribed" className="bg-background">
            Unsubscribed
          </option>
          <option value="bounced" className="bg-background">
            Bounced
          </option>
        </select>

        <div className="flex gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-full text-[9px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
            style={{ borderColor: gold.colors.border }}
          >
            <UserPlus size={12} className="inline mr-1" /> Add
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="px-4 py-2 rounded-full text-[9px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5 disabled:opacity-50"
            style={{ borderColor: gold.colors.border }}
          >
            {importing ? (
              <Loader2 size={12} className="inline mr-1 animate-spin" />
            ) : (
              <Upload size={12} className="inline mr-1" />
            )}
            Import CSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvImport}
            className="hidden"
          />
          <button
            onClick={handleExport}
            disabled={exporting}
            className="px-4 py-2 rounded-full text-[9px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5 disabled:opacity-50"
            style={{ borderColor: gold.colors.border }}
          >
            {exporting ? (
              <Loader2 size={12} className="inline mr-1 animate-spin" />
            ) : (
              <Download size={12} className="inline mr-1" />
            )}
            Export
          </button>
          <AdminDocumentExports getData={getSubscriberExportData} />
        </div>
      </div>

      <p className="text-[10px] text-foreground/30 mb-3">
        CSV import expects a header row (email,name) or plain rows - first column email, second
        column name (optional).
      </p>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
        </div>
      ) : subscribers.length === 0 ? (
        <EmptyState icon={Users} title="No subscribers found" />
      ) : (
        <div
          className="rounded-xl border overflow-x-auto"
          style={{ borderColor: gold.colors.border }}
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: gold.colors.border }}>
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                  Email
                </th>
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                  Name
                </th>
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                  Source
                </th>
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                  Status
                </th>
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                  Subscribed
                </th>
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((sub) => {
                const isBusy = busyEmail === sub.email
                return (
                  <tr
                    key={sub.id}
                    className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors"
                  >
                    <td className="py-3 px-4 text-sm text-foreground">{sub.email}</td>
                    <td className="py-3 px-4 text-sm text-foreground/60">{sub.name || '-'}</td>
                    <td className="py-3 px-4 text-xs text-foreground/40">
                      {getSourceLabel(sub.source)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(sub.status)}`}
                      >
                        {sub.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-foreground/40">
                      {parseDbTimestamp(sub.subscribed_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        {sub.status === 'active' ? (
                          <button
                            onClick={() => setSubscriberStatus(sub, 'unsubscribed')}
                            disabled={isBusy}
                            className="p-1.5 rounded-full hover:bg-red-500/10 transition-colors disabled:opacity-40"
                            title="Unsubscribe"
                          >
                            <UserMinus size={14} className="text-red-500/60" />
                          </button>
                        ) : (
                          <button
                            onClick={() => setSubscriberStatus(sub, 'active')}
                            disabled={isBusy}
                            className="p-1.5 rounded-full hover:bg-green-500/10 transition-colors disabled:opacity-40"
                            title="Reactivate"
                          >
                            <UserCheck size={14} className="text-green-500/60" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteSubscriber(sub)}
                          className="p-1.5 rounded-full hover:bg-red-500/10 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} className="text-red-500/60" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm rounded-2xl bg-background border p-6"
              style={{ borderColor: gold.colors.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-foreground">Add Subscriber</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-full hover:bg-foreground/10"
                >
                  <X size={16} className="text-foreground/50" />
                </button>
              </div>
              <form onSubmit={addSubscriber} className="space-y-3">
                <input
                  type="email"
                  placeholder="Email address"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                  required
                />
                <input
                  type="text"
                  placeholder="Name (optional)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                />
                <button
                  type="submit"
                  disabled={addingSubscriber}
                  className="w-full py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-50 flex items-center justify-center gap-2"
                  style={gold.getMetallicStyle()}
                >
                  {addingSubscriber && <Loader2 size={12} className="animate-spin" />}
                  Add Subscriber
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {dialog}
    </div>
  )
}
