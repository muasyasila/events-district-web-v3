import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'
import { requireAdmin } from '@/lib/adminAuth'

export async function POST(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const folder = (formData.get('folder') as string) || 'items'

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 })
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ success: false, error: 'File must be an image' }, { status: 400 })
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: 'File must be less than 5MB' },
        { status: 400 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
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
    const optimizedBuffer = await sharp(Buffer.from(bytes))
      .resize({ width: 2000, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()

    console.log('📤 Uploading to:', { bucket: bucketName, path: filePath })

    // Upload to Supabase Storage
    const { data, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, optimizedBuffer, {
        cacheControl: '3600',
        upsert: false,
        contentType: 'image/webp',
      })

    if (uploadError) {
      console.error('[Upload] ❌ Upload error:', uploadError)
      return NextResponse.json({ success: false, error: 'Upload failed' }, { status: 500 })
    }

    console.log('✅ Upload successful:', data)

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from(bucketName).getPublicUrl(filePath)

    console.log('✅ Public URL:', publicUrl)

    return NextResponse.json({
      success: true,
      url: publicUrl,
    })
  } catch (error) {
    console.error('[Upload] ❌ Upload error:', error)
    return NextResponse.json({ success: false, error: 'Upload failed' }, { status: 500 })
  }
}
