'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { X, Mail, Eye, AlertCircle } from 'lucide-react'
import type { RecipientStatus } from '@/types/newsletter'

interface RecipientRow {
  subscriber_id: number
  status: RecipientStatus
  sent_at: string | null
  opened_at?: string | null
  email: string
  name: string | null
}

interface CampaignReportModalProps {
  open: boolean
  campaignId: number | null
  campaignName: string
  onClose: () => void
}

export function CampaignReportModal({
  open,
  campaignId,
  campaignName,
  onClose,
}: CampaignReportModalProps) {
  const gold = useGold()
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState<RecipientRow[]>([])

  useEffect(() => {
    if (!open || !campaignId) return

    async function fetchReport() {
      setLoading(true)

      const { data: recipientsData, error: recipientsError } = await supabase
        .from('campaign_recipients')
        .select('subscriber_id, status, sent_at, opened_at')
        .eq('campaign_id', campaignId)

      if (recipientsError || !recipientsData) {
        setLoading(false)
        return
      }

      const recipients = recipientsData as Omit<RecipientRow, 'email' | 'name'>[]
      const subscriberIds = recipients.map((r) => r.subscriber_id)

      if (subscriberIds.length === 0) {
        setRows([])
        setLoading(false)
        return
      }

      const { data: subscribersData } = await supabase
        .from('newsletter_subscribers')
        .select('id, email, name')
        .in('id', subscriberIds)

      const subscribers = (subscribersData || []) as {
        id: number
        email: string
        name: string | null
      }[]
      const subscriberById = new Map(subscribers.map((s) => [s.id, s]))

      const merged = recipients.map((r) => ({
        ...r,
        email: subscriberById.get(r.subscriber_id)?.email || 'Unknown',
        name: subscriberById.get(r.subscriber_id)?.name || null,
      }))

      setRows(merged)
      setLoading(false)
    }

    fetchReport()
  }, [open, campaignId])

  if (!open) return null

  const sentCount = rows.filter((r) => r.status !== 'failed').length
  const openedCount = rows.filter((r) => r.status === 'opened').length
  const failedCount = rows.filter((r) => r.status === 'failed').length

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-background border"
          style={{ borderColor: gold.colors.border }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="border-b p-4 flex items-center justify-between sticky top-0 bg-background z-10"
            style={{ borderColor: gold.colors.border }}
          >
            <div>
              <h2 className="text-lg font-light text-foreground">Campaign Report</h2>
              <p className="text-xs text-foreground/40">{campaignName}</p>
            </div>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-foreground/10">
              <X size={18} className="text-foreground/50" />
            </button>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="w-6 h-6 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3 mb-5">
                  <div
                    className="rounded-xl border p-3 text-center"
                    style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
                  >
                    <p className="text-xl font-light" style={{ color: gold.colors.light }}>
                      {sentCount}
                    </p>
                    <p className="text-[10px] text-foreground/40 uppercase tracking-wider">Sent</p>
                  </div>
                  <div
                    className="rounded-xl border p-3 text-center"
                    style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
                  >
                    <p className="text-xl font-light" style={{ color: gold.colors.light }}>
                      {openedCount}
                    </p>
                    <p className="text-[10px] text-foreground/40 uppercase tracking-wider">
                      Opened
                    </p>
                  </div>
                  <div
                    className="rounded-xl border p-3 text-center"
                    style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
                  >
                    <p className="text-xl font-light text-red-500">{failedCount}</p>
                    <p className="text-[10px] text-foreground/40 uppercase tracking-wider">
                      Failed
                    </p>
                  </div>
                </div>

                {rows.length === 0 ? (
                  <p className="text-sm text-foreground/40 text-center py-8">
                    No recipients recorded yet — this campaign may still be queued.
                  </p>
                ) : (
                  <div
                    className="rounded-xl border divide-y"
                    style={{ borderColor: gold.colors.border }}
                  >
                    {rows.map((row) => (
                      <div
                        key={row.subscriber_id}
                        className="flex items-center justify-between p-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="text-foreground truncate">{row.email}</p>
                          {row.name && <p className="text-xs text-foreground/40">{row.name}</p>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-3">
                          {row.status === 'failed' ? (
                            <AlertCircle size={13} className="text-red-500" />
                          ) : row.status === 'opened' ? (
                            <Eye size={13} className="text-green-500" />
                          ) : (
                            <Mail size={13} className="text-foreground/30" />
                          )}
                          <span
                            className={`text-[10px] uppercase tracking-wider ${
                              row.status === 'failed'
                                ? 'text-red-500'
                                : row.status === 'opened'
                                  ? 'text-green-500'
                                  : 'text-foreground/40'
                            }`}
                          >
                            {row.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
