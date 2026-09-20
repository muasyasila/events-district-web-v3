'use client'

import { useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Image as ImageIcon,
  Loader2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { adminFetch } from '@/lib/adminFetch'
import { prepareImageForUpload, readImageUploadResponse } from '@/lib/imageUpload'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { reorderArray } from '@/lib/reorderArray'

interface MultiImageUploadProps {
  images: string[]
  onChange: (images: string[]) => void
  folder?: string
  preset?: 'hero' | 'content' | 'card' | 'avatar' | 'icon'
}

export function MultiImageUpload({
  images,
  onChange,
  folder = 'portfolio',
  preset = 'content',
}: MultiImageUploadProps) {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  async function uploadFiles(files: File[]) {
    const validFiles = files.filter((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image; skipped`)
        return false
      }
      return true
    })

    if (validFiles.length === 0) return

    setUploading(true)
    setProgress({ done: 0, total: validFiles.length })

    const uploaded: string[] = []

    for (const file of validFiles) {
      try {
        const preparedFile = await prepareImageForUpload(file, preset)
        const formData = new FormData()
        formData.append('file', preparedFile)
        formData.append('folder', folder)
        formData.append('preset', preset)

        const res = await adminFetch('/api/upload', { method: 'POST', body: formData })
        const result = await readImageUploadResponse(res)

        if (!res.ok || !result.success || !result.url) {
          throw new Error(result.error || 'Upload failed')
        }

        uploaded.push(result.url)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to upload image'
        toast.error(`${file.name}: ${message}`)
      } finally {
        setProgress((prev) => ({ ...prev, done: prev.done + 1 }))
      }
    }

    if (uploaded.length > 0) {
      onChange([...images, ...uploaded])
      toast.success(`${uploaded.length} image${uploaded.length !== 1 ? 's' : ''} uploaded`)
    }

    setUploading(false)
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) uploadFiles(files)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function removeAt(index: number) {
    const confirmed = await confirm({
      title: 'Remove this photo?',
      description: 'It will be removed from the gallery once you save this project.',
      variant: 'danger',
      confirmLabel: 'Remove',
    })
    if (!confirmed) return
    onChange(images.filter((_, i) => i !== index))
  }

  function moveTo(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= images.length) return
    onChange(reorderArray(images, index, target))
  }

  function handleDrop(targetIndex: number) {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null)
      return
    }
    onChange(reorderArray(images, dragIndex, targetIndex))
    setDragIndex(null)
  }

  return (
    <div className="space-y-3">
      <div
        className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer hover:bg-foreground/5 transition-colors"
        style={{ borderColor: gold.colors.border }}
        onClick={() => fileInputRef.current?.click()}
      >
        <ImageIcon size={28} className="mx-auto text-foreground/30 mb-2" />
        <p className="text-sm text-foreground/40">Click to add gallery photos (select multiple)</p>
        <p className="text-[10px] text-foreground/30">PNG, JPG, WEBP up to 5MB each</p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      {uploading && (
        <div className="flex items-center justify-center gap-2 text-sm text-foreground/40">
          <Loader2 size={14} className="animate-spin" />
          Uploading {progress.done}/{progress.total}...
        </div>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              onDragEnd={() => setDragIndex(null)}
              className={`relative aspect-square rounded-lg overflow-hidden border group cursor-grab active:cursor-grabbing transition-opacity ${
                dragIndex === idx ? 'opacity-40' : 'opacity-100'
              }`}
              style={{ borderColor: gold.colors.border }}
            >
              <img
                src={url}
                alt={`Gallery ${idx + 1}`}
                className="w-full h-full object-cover"
                draggable="false"
              />
              <div className="absolute top-1 right-1 p-1 rounded-full bg-black/60 pointer-events-none">
                <GripVertical size={12} className="text-white/80" />
              </div>
              <div className="absolute inset-0 bg-black/40 sm:bg-black/0 sm:group-hover:bg-black/50 transition-colors flex items-center justify-center gap-1 opacity-100 pointer-events-auto sm:opacity-0 sm:pointer-events-none sm:group-hover:opacity-100 sm:group-hover:pointer-events-auto">
                <button
                  type="button"
                  onClick={() => moveTo(idx, -1)}
                  disabled={idx === 0}
                  className="p-1 rounded-full bg-black/60 hover:bg-black/80 disabled:opacity-30 transition-colors"
                  aria-label="Move earlier"
                >
                  <ChevronLeft size={12} className="text-white" />
                </button>
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  className="p-1 rounded-full bg-black/60 hover:bg-red-600/80 transition-colors"
                  aria-label="Remove image"
                >
                  <X size={12} className="text-white" />
                </button>
                <button
                  type="button"
                  onClick={() => moveTo(idx, 1)}
                  disabled={idx === images.length - 1}
                  className="p-1 rounded-full bg-black/60 hover:bg-black/80 disabled:opacity-30 transition-colors"
                  aria-label="Move later"
                >
                  <ChevronRight size={12} className="text-white" />
                </button>
              </div>
              <span className="absolute top-1 left-1 text-[8px] px-1.5 py-0.5 rounded-full bg-black/60 text-white">
                {idx + 1}
              </span>
            </div>
          ))}
        </div>
      )}

      {images.length === 0 && !uploading && (
        <p className="text-[10px] text-foreground/30 text-center">No gallery photos yet.</p>
      )}

      {dialog}
    </div>
  )
}
