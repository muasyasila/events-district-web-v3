'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  prepareAdminDocument,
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
  const [preparedDownloads, setPreparedDownloads] = useState<
    Partial<Record<AdminDocumentFormat, { url: string; filename: string }>>
  >({})
  const downloadUrls = useRef(new Map<AdminDocumentFormat, string>())

  useEffect(
    () => () => {
      downloadUrls.current.forEach((url) => URL.revokeObjectURL(url))
    },
    []
  )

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
      const file = await prepareAdminDocument(documentData, format)
      const previousUrl = downloadUrls.current.get(format)
      if (previousUrl) URL.revokeObjectURL(previousUrl)
      const url = URL.createObjectURL(file.blob)
      downloadUrls.current.set(format, url)
      setPreparedDownloads((previous) => ({
        ...previous,
        [format]: { url, filename: file.filename },
      }))
      toast.success(`${FORMAT_LABELS[format]} is ready. Click its download link to save it.`)
    } catch (error) {
      console.error('[AdminDocumentExports] Failed to generate document:', error)
      toast.error(`Could not create the ${FORMAT_LABELS[format]} file`)
    } finally {
      setExportingFormat(null)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {formats.map((format) => {
        const preparedDownload = preparedDownloads[format]
        return (
          <div key={format} className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void exportDocument(format)}
              disabled={exportingFormat !== null}
              className="inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-wider transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-50"
              style={{ borderColor: 'var(--gold-border)' }}
              aria-label={`Prepare ${data?.title || 'admin data'} as ${FORMAT_LABELS[format]}`}
            >
              {exportingFormat === format ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Download size={13} />
              )}
              {exportingFormat === format
                ? 'Preparing...'
                : preparedDownload
                  ? `Prepare ${FORMAT_LABELS[format]} again`
                  : `Prepare ${FORMAT_LABELS[format]}`}
            </button>
            {preparedDownload && (
              <a
                href={preparedDownload.url}
                download={preparedDownload.filename}
                className="inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-wider transition-colors hover:bg-foreground/5"
                style={{ borderColor: 'var(--gold-border)' }}
              >
                <Download size={13} />
                Download {FORMAT_LABELS[format]}
              </a>
            )}
          </div>
        )
      })}
    </div>
  )
}
