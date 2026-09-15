'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { EmptyState } from '@/components/admin/EmptyState'
import { toast } from 'sonner'
import {
  MessageSquare,
  Search,
  Trash2,
  X,
  Bug,
  CircleHelp,
  Turtle,
  Lightbulb,
  Banknote,
  MessageCircle,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────
type FeedbackCategory = 'bug' | 'confusing' | 'slow' | 'missing_feature' | 'pricing' | 'other'
type FeedbackStatus = 'new' | 'reviewed' | 'resolved'

type FeedbackSubmission = {
  id: number
  category: FeedbackCategory
  message: string
  name: string | null
  email: string | null
  page_url: string | null
  status: FeedbackStatus
  created_at: string
}

const FEEDBACK_CATEGORIES = [
  { value: 'bug', label: 'Something broke', icon: Bug },
  { value: 'confusing', label: 'Confusing to use', icon: CircleHelp },
  { value: 'slow', label: 'Slow to load', icon: Turtle },
  { value: 'missing_feature', label: 'Missing something I needed', icon: Lightbulb },
  { value: 'pricing', label: 'Pricing/quote felt off', icon: Banknote },
  { value: 'other', label: 'Something else', icon: MessageCircle },
] as const

const STATUS_OPTIONS: { value: FeedbackStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'resolved', label: 'Resolved' },
]

function getCategoryInfo(category: FeedbackCategory) {
  return (
    FEEDBACK_CATEGORIES.find((c) => c.value === category) || {
      value: category,
      label: category,
      icon: MessageCircle,
    }
  )
}

function getStatusColor(status: FeedbackStatus) {
  switch (status) {
    case 'new':
      return 'bg-blue-500/20 text-blue-500'
    case 'reviewed':
      return 'bg-yellow-500/20 text-yellow-500'
    case 'resolved':
      return 'bg-green-500/20 text-green-500'
    default:
      return 'bg-gray-500/20 text-gray-500'
  }
}

export default function AdminFeedbackPage() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()

  const [submissions, setSubmissions] = useState<FeedbackSubmission[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState<'all' | FeedbackCategory>('all')
  const [filterStatus, setFilterStatus] = useState<'all' | FeedbackStatus>('all')
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [focusedId, setFocusedId] = useState<number | null>(null)

  async function fetchSubmissions() {
    setLoading(true)
    const { data, error } = await supabase
      .from('feedback_submissions')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error && data) {
      setSubmissions(data)
    } else if (error) {
      toast.error('Error loading feedback: ' + error.message)
    }
    setLoading(false)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount, same pattern as every other admin CRUD page (e.g. admin/items/page.tsx)
    fetchSubmissions()
  }, [])

  useEffect(() => {
    const focus = Number(new URLSearchParams(window.location.search).get('focus'))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initialize the focused record from the notification deep link
    if (Number.isFinite(focus)) setFocusedId(focus)
  }, [])

  async function updateStatus(submission: FeedbackSubmission, status: FeedbackStatus) {
    setUpdatingId(submission.id)
    const { error } = await supabase
      .from('feedback_submissions')
      .update({ status })
      .eq('id', submission.id)

    if (!error) {
      setSubmissions((prev) => prev.map((s) => (s.id === submission.id ? { ...s, status } : s)))
      toast.success('Status updated')
    } else {
      toast.error('Error updating status: ' + error.message)
    }
    setUpdatingId(null)
  }

  async function deleteSubmission(submission: FeedbackSubmission) {
    const confirmed = await confirm({
      title: 'Delete this feedback?',
      description: 'This cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('feedback_submissions').delete().eq('id', submission.id)

    if (!error) {
      setSubmissions((prev) => prev.filter((s) => s.id !== submission.id))
      toast.success('Feedback deleted')
    } else {
      toast.error('Error deleting feedback: ' + error.message)
    }
  }

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      const matchesCategory = filterCategory === 'all' || s.category === filterCategory
      const matchesStatus = filterStatus === 'all' || s.status === filterStatus

      let matchesSearch = true
      if (searchTerm) {
        const search = searchTerm.toLowerCase()
        matchesSearch =
          s.message.toLowerCase().includes(search) ||
          (s.name?.toLowerCase().includes(search) ?? false) ||
          (s.email?.toLowerCase().includes(search) ?? false)
      }

      return matchesCategory && matchesStatus && matchesSearch
    })
  }, [submissions, filterCategory, filterStatus, searchTerm])

  const hasActiveFilters = Boolean(searchTerm || filterCategory !== 'all' || filterStatus !== 'all')

  function clearFilters() {
    setSearchTerm('')
    setFilterCategory('all')
    setFilterStatus('all')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      {/* ─── HEADER ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-light text-foreground">Feedback</h1>
          <p className="text-foreground/40 text-sm mt-1">
            What clients are telling us: bugs, confusion, and ideas.
          </p>
        </div>
      </div>

      {/* ─── SEARCH AND FILTERS ─── */}
      <div className="space-y-3 mb-6">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
          />
          <input
            type="text"
            placeholder="Search by message, name, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent border-b border-foreground/20 py-2 pl-10 pr-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value as 'all' | FeedbackCategory)}
            className="bg-transparent border-b border-foreground/20 py-2 px-2 sm:px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
          >
            <option value="all">All Categories</option>
            {FEEDBACK_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value} className="bg-background">
                {cat.label}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | FeedbackStatus)}
            className="bg-transparent border-b border-foreground/20 py-2 px-2 sm:px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
          >
            <option value="all">All Status</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-background">
                {opt.label}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="col-span-2 sm:col-span-1 px-3 py-2 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.colors.border }}
            >
              <X size={12} className="inline mr-1" /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* ─── RESULTS COUNT ─── */}
      <p className="text-xs text-foreground/40 mb-4">
        Found {filteredSubmissions.length} submission{filteredSubmissions.length !== 1 ? 's' : ''}
        {searchTerm && ` matching "${searchTerm}"`}
      </p>

      {/* ─── LIST ─── */}
      {filteredSubmissions.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title={hasActiveFilters ? 'No feedback found' : 'No submissions yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search or filters'
              : 'Feedback submitted from the site will show up here'
          }
        />
      ) : (
        <div className="grid gap-4">
          {filteredSubmissions.map((submission) => {
            const categoryInfo = getCategoryInfo(submission.category)
            const CategoryIcon = categoryInfo.icon
            return (
              <div
                key={submission.id}
                className={`rounded-xl border p-5 ${focusedId === submission.id ? 'ring-2 ring-amber-400' : ''}`}
                style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-foreground/10 text-foreground/70">
                        <CategoryIcon size={11} />
                        {categoryInfo.label}
                      </span>
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(submission.status)}`}
                      >
                        {STATUS_OPTIONS.find((o) => o.value === submission.status)?.label ||
                          submission.status}
                      </span>
                    </div>

                    <p className="text-sm text-foreground mt-3 whitespace-pre-wrap break-words">
                      {submission.message}
                    </p>

                    <div className="flex items-center gap-3 mt-3 text-xs text-foreground/40 flex-wrap">
                      <span>
                        {submission.name || submission.email
                          ? [submission.name, submission.email].filter(Boolean).join(' · ')
                          : 'Anonymous'}
                      </span>
                      {submission.page_url && (
                        <span className="text-foreground/30">from {submission.page_url}</span>
                      )}
                      <span>{new Date(submission.created_at).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={submission.status}
                      disabled={updatingId === submission.id}
                      onChange={(e) => updateStatus(submission, e.target.value as FeedbackStatus)}
                      className="bg-transparent border-b border-foreground/20 py-1.5 px-2 text-xs text-foreground focus:outline-none focus:border-foreground transition-colors disabled:opacity-50"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value} className="bg-background">
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => deleteSubmission(submission)}
                      className="p-2 rounded-full hover:bg-red-500/10 transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={16} className="text-red-500/60" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {dialog}
    </div>
  )
}
