'use client'

import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  downloadAdminDocument,
  type AdminDocumentData,
  type AdminDocumentFormat,
} from '@/lib/adminDocumentExport'

interface AdminDocumentExportsProps {
  data?: AdminDocumentData
  getData?: () => Promise<AdminDocumentData>
  formats?: AdminDocumentFormat[]
}

const FORMAT_LABELS: Record<AdminDocumentFormat, string> = {
  pdf: 'PDF',
  xlsx: 'Excel',
  docx: 'Word',
}

export function AdminDocumentExports({
  data,
  getData,
  formats = ['pdf', 'xlsx'],
}: AdminDocumentExportsProps) {
  const [exportingFormat, setExportingFormat] = useState<AdminDocumentFormat | null>(null)

  async function exportDocument(format: AdminDocumentFormat) {
    if (exportingFormat) return
    setExportingFormat(format)
    try {
      const documentData = getData ? await getData() : data
      if (!documentData) throw new Error('No export data was provided')
      if (documentData.rows.length === 0) {
        toast.info('There are no rows to export')
        return
      }
      await downloadAdminDocument(documentData, format)
      toast.success(`${FORMAT_LABELS[format]} downloaded`)
    } catch (error) {
      console.error('[AdminDocumentExports] Failed to generate document:', error)
      toast.error(`Could not create the ${FORMAT_LABELS[format]} file`)
    } finally {
      setExportingFormat(null)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {formats.map((format) => (
        <button
          key={format}
          type="button"
          onClick={() => void exportDocument(format)}
          disabled={exportingFormat !== null}
          className="inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-wider transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ borderColor: 'var(--gold-border)' }}
          aria-label={`Download ${data?.title || 'admin data'} as ${FORMAT_LABELS[format]}`}
        >
          {exportingFormat === format ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Download size={13} />
          )}
          {exportingFormat === format ? 'Preparing...' : FORMAT_LABELS[format]}
        </button>
      ))}
    </div>
  )
}
