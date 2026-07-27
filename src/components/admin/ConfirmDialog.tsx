'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { useGold } from '@/hooks/useGold'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'default' | 'danger'
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const gold = useGold()
  const isDanger = variant === 'danger'

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={onCancel}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="w-full max-w-sm rounded-2xl bg-background border p-6"
            style={{ borderColor: gold.colors.border }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              {isDanger && (
                <div className="shrink-0 w-9 h-9 rounded-full bg-red-500/10 flex items-center justify-center">
                  <AlertTriangle size={16} className="text-red-500" />
                </div>
              )}
              <div>
                <h3 className="text-sm font-medium text-foreground">{title}</h3>
                {description && (
                  <p className="text-xs text-foreground/50 mt-1">{description}</p>
                )}
              </div>
            </div>

            <div className="flex gap-3 pt-5">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border disabled:opacity-50"
                style={{ borderColor: gold.colors.border }}
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold transition-all disabled:opacity-60 flex items-center justify-center gap-1.5 ${
                  isDanger ? 'bg-red-500 text-white hover:bg-red-600' : 'text-black'
                }`}
                style={isDanger ? undefined : gold.getMetallicStyle()}
              >
                {loading && <Loader2 size={12} className="animate-spin" />}
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
