export type ImageUploadPreset = 'hero' | 'content' | 'card' | 'avatar' | 'icon' | 'floor-plan'

export interface ImageUploadResult {
  success?: boolean
  url?: string
  error?: string
}

const MAX_REQUEST_FILE_SIZE = 3.5 * 1024 * 1024

const MAX_WIDTH_BY_PRESET: Record<ImageUploadPreset, number> = {
  hero: 2400,
  content: 1800,
  card: 1200,
  avatar: 800,
  icon: 512,
  'floor-plan': 1920,
}

function blobToFile(blob: Blob, originalName: string): File {
  const baseName = originalName.replace(/\.[^/.]+$/, '') || 'image'
  return new File([blob], `${baseName}.webp`, { type: 'image/webp' })
}

async function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
}

export async function prepareImageForUpload(file: File, preset: ImageUploadPreset): Promise<File> {
  if (file.size <= MAX_REQUEST_FILE_SIZE || typeof createImageBitmap === 'undefined') {
    return file
  }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return file
  }

  try {
    const maxWidth = MAX_WIDTH_BY_PRESET[preset]
    const scale = Math.min(1, maxWidth / bitmap.width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) return file

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    for (const quality of [0.82, 0.72, 0.62]) {
      const blob = await canvasToBlob(canvas, quality)
      if (blob && blob.size <= MAX_REQUEST_FILE_SIZE) {
        return blobToFile(blob, file.name)
      }
    }
  } finally {
    bitmap.close()
  }

  return file
}

export async function readImageUploadResponse(response: Response): Promise<ImageUploadResult> {
  const body = await response.text()
  let parsed: unknown

  try {
    parsed = JSON.parse(body)
  } catch {
    if (response.status === 413 || /request entity too large/i.test(body)) {
      throw new Error('Image is too large to upload. Please choose a smaller image.')
    }
    throw new Error('The upload service returned an invalid response. Please try again.')
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('The upload service returned an invalid response. Please try again.')
  }

  return parsed as ImageUploadResult
}
