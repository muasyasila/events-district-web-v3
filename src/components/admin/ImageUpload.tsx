'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import { X, Loader2, Image as ImageIcon } from 'lucide-react'
import { toast } from 'sonner'
import { adminFetch } from '@/lib/adminFetch'
import {
  prepareImageForUpload,
  readImageUploadResponse,
  type ImageUploadPreset,
} from '@/lib/imageUpload'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
}

interface ImageUploadProps {
  onImageUploaded: (url: string) => void
  onUploadingChange?: (uploading: boolean) => void
  existingImage?: string
  folder?: string
  preset?: ImageUploadPreset
  square?: boolean
  disabled?: boolean
}

export function ImageUpload({
  onImageUploaded,
  onUploadingChange,
  existingImage,
  folder = 'items',
  preset = 'content',
  square = false,
  disabled = false,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState<string | null>(existingImage || null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function uploadImage(file: File) {
    if (!file) {
      console.error('[ImageUpload] No file provided')
      return
    }

    console.log('[ImageUpload] Upload function called with:', {
      name: file.name,
      type: file.type,
      size: file.size,
    })

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file')
      toast.error('Please upload an image file')
      return
    }

    setUploading(true)
    onUploadingChange?.(true)
    setError(null)

    try {
      const preparedFile = await prepareImageForUpload(file, preset)
      const formData = new FormData()
      formData.append('file', preparedFile)
      formData.append('folder', folder)
      formData.append('preset', preset)

      console.log('[ImageUpload] Uploading via /api/upload:', { folder, fileSize: file.size })

      const res = await adminFetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const result = await readImageUploadResponse(res)

      if (!res.ok || !result.success || !result.url) {
        console.error('[ImageUpload] Upload error:', result.error)
        throw new Error(result.error || 'Failed to upload image')
      }

      console.log('[ImageUpload] Public URL:', result.url)

      setPreview(result.url)
      onImageUploaded(result.url)
      toast.success('Image uploaded successfully!')
    } catch (err) {
      console.error('[ImageUpload] Upload error:', err)
      const message = err instanceof Error ? err.message : 'Failed to upload image'
      setError(message)
      toast.error(message)
    } finally {
      setUploading(false)
      onUploadingChange?.(false)
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    console.log('[ImageUpload] File selected:', file?.name || 'No file')
    if (file) {
      uploadImage(file)
    }
  }

  function removeImage() {
    setPreview(null)
    onImageUploaded('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="min-w-0 max-w-full space-y-3">
      {preview ? (
        <div
          className={`${square ? 'aspect-square' : preset === 'floor-plan' ? 'aspect-video' : 'h-40'} relative w-full max-w-full overflow-hidden rounded-xl border sm:max-w-sm`}
        >
          <Image
            src={preview}
            alt="Preview"
            fill
            sizes="(max-width: 768px) 100vw, 420px"
            className={preset === 'floor-plan' ? 'object-contain' : 'object-cover'}
            style={{ borderColor: gold.border }}
            onError={(e) => {
              console.error('[ImageUpload] Image failed to load:', preview)
              e.currentTarget.src =
                'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23f0f0f0"/%3E%3Ctext x="50" y="50" text-anchor="middle" dy=".3em" fill="%23999" font-size="10" font-family="sans-serif"%3ENo Image%3C/text%3E%3C/svg%3E'
            }}
          />
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={removeImage}
            className="absolute top-2 right-2 p-1 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
          >
            <X size={14} className="text-white" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || uploading}
          className={`${square ? 'aspect-square' : preset === 'floor-plan' ? 'aspect-video' : 'h-40'} flex w-full max-w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-50 sm:max-w-sm`}
          style={{ borderColor: gold.border }}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImageIcon size={32} className="mx-auto text-foreground/30 mb-2" />
          <span className="text-sm text-foreground/40">Click to upload image</span>
          <span className="text-[10px] text-foreground/30">
            {preset === 'floor-plan'
              ? '16:9 landscape · PNG, JPG, or WebP up to 8MB'
              : 'PNG, JPG, GIF up to 5MB'}
          </span>
        </button>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        disabled={disabled || uploading}
        onChange={handleFileSelect}
        className="hidden"
      />

      {uploading && (
        <div className="flex items-center justify-center gap-2 text-sm text-foreground/40">
          <Loader2 size={14} className="animate-spin" />
          Uploading...
        </div>
      )}

      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}
