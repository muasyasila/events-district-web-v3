import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'
import { requireAdmin } from '@/lib/adminAuth'
import {
  FLOOR_PLAN_MAX_HEIGHT,
  FLOOR_PLAN_MAX_WIDTH,
  isValidFloorPlanAspectRatio,
} from '@/lib/floorPlan'

export async function POST(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const formData = await request.formData()
    const fileValue = formData.get('file')
    const file = fileValue instanceof File ? fileValue : null
    const requestedFolder = formData.get('folder')
    const requestedPreset = formData.get('preset')
    const folder = typeof requestedFolder === 'string' ? requestedFolder : 'items'
    const preset = typeof requestedPreset === 'string' ? requestedPreset : 'content'
    const allowedFolders = new Set([
      'items',
      'packages',
      'blog',
      'portfolio',
      'hero',
      'newsletter',
      'testimonials',
      'floor-plans',
    ])
    const allowedPresets = new Set(['hero', 'content', 'card', 'avatar', 'icon', 'floor-plan'])

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 })
    }

    if (!allowedFolders.has(folder)) {
      return NextResponse.json({ success: false, error: 'Invalid upload folder' }, { status: 400 })
    }

    if (!allowedPresets.has(preset)) {
      return NextResponse.json({ success: false, error: 'Invalid image preset' }, { status: 400 })
    }

    if ((folder === 'floor-plans') !== (preset === 'floor-plan')) {
      return NextResponse.json(
        { success: false, error: 'Floor plans must use the dedicated floor-plan upload preset' },
        { status: 400 }
      )
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ success: false, error: 'File must be an image' }, { status: 400 })
    }

    // Keep the source limit strict; the stored WebP is smaller after processing.
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: 'File must be less than 8MB' },
        { status: 400 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

    const authorization = request.headers.get('authorization')
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: authorization ? { headers: { Authorization: authorization } } : undefined,
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 15)}.webp`
    const filePath = `${folder}/${fileName}`
    const bucketName = 'item-images'

    // Convert File to Buffer, then resize (never upscale) and re-encode to
    // webp so every admin-uploaded image ships optimized, regardless of what
    // format/size it was uploaded as.
    const bytes = await file.arrayBuffer()
    const inputBuffer = Buffer.from(bytes)
    const metadata = await sharp(inputBuffer, { limitInputPixels: 40_000_000 }).metadata()
    if (!metadata.width || !metadata.height || metadata.width * metadata.height > 40_000_000) {
      return NextResponse.json(
        { success: false, error: 'Image dimensions are too large' },
        { status: 400 }
      )
    }

    if (preset === 'floor-plan' && !isValidFloorPlanAspectRatio(metadata.width, metadata.height)) {
      return NextResponse.json(
        { success: false, error: 'Floor plan images must use a 16:9 landscape aspect ratio' },
        { status: 400 }
      )
    }

    const maxWidthByPreset: Record<string, number> = {
      hero: 2400,
      content: 1800,
      card: 1200,
      avatar: 800,
      icon: 512,
      'floor-plan': FLOOR_PLAN_MAX_WIDTH,
    }

    const image = sharp(inputBuffer, { limitInputPixels: 40_000_000 })
    const resizedImage =
      preset === 'floor-plan'
        ? image.resize({
            width: FLOOR_PLAN_MAX_WIDTH,
            height: FLOOR_PLAN_MAX_HEIGHT,
            fit: 'inside',
            withoutEnlargement: true,
          })
        : image.resize({ width: maxWidthByPreset[preset], withoutEnlargement: true })
    const optimizedBuffer = await resizedImage.webp({ quality: 82 }).toBuffer()

    console.log('[Upload] Uploading to:', { bucket: bucketName, path: filePath })

    // Upload to Supabase Storage
    const { data, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, optimizedBuffer, {
        cacheControl: '3600',
        upsert: false,
        contentType: 'image/webp',
      })

    if (uploadError) {
      console.error('[Upload] Upload error:', uploadError)
      return NextResponse.json({ success: false, error: 'Upload failed' }, { status: 500 })
    }

    console.log('[Upload] Upload successful:', data)

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from(bucketName).getPublicUrl(filePath)

    const optimizedMetadata = await sharp(optimizedBuffer).metadata()

    console.log('[Upload] Public URL:', publicUrl)

    return NextResponse.json({
      success: true,
      url: publicUrl,
      storagePath: filePath,
      width: optimizedMetadata.width || null,
      height: optimizedMetadata.height || null,
      fileSizeBytes: optimizedBuffer.byteLength,
      mimeType: 'image/webp',
      preset,
    })
  } catch (error) {
    console.error('[Upload] Upload error:', error)
    return NextResponse.json({ success: false, error: 'Upload failed' }, { status: 500 })
  }
}
