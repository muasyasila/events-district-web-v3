/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require('sharp')
const fs = require('fs')
const path = require('path')

// One-off script to compress/resize the homepage hero carousel images.
// These files are camera-resolution originals that were never resized
// for web delivery (see src/components/home/Hero.tsx SLIDE_DATA).
//
// Usage: node optimize-hero-images.js [quality]
//   quality - optional webp quality override (default 78)

const quality = parseInt(process.argv[2], 10) || 78

const HERO_DIR = path.join(__dirname, 'public', 'images', 'hero')

// Only the files actually referenced by SLIDE_DATA in Hero.tsx.
const TARGETS = [
  { file: path.join(HERO_DIR, 'desktop', 'dslide1.webp'), maxWidth: 2400 },
  { file: path.join(HERO_DIR, 'desktop', 'dslide2.webp'), maxWidth: 2400 },
  { file: path.join(HERO_DIR, 'desktop', 'dslide3.webp'), maxWidth: 2400 },
  { file: path.join(HERO_DIR, 'mobile', 'mslide1.webp'), maxWidth: 1200 },
  { file: path.join(HERO_DIR, 'mobile', 'mslide2.webp'), maxWidth: 1200 },
  { file: path.join(HERO_DIR, 'mobile', 'mslide3.webp'), maxWidth: 1200 },
]

async function optimizeImages() {
  console.log(`📁 Optimizing ${TARGETS.length} hero images at quality ${quality}\n`)

  let successCount = 0
  let failCount = 0

  for (const { file, maxWidth } of TARGETS) {
    if (!fs.existsSync(file)) {
      console.error(`❌ File not found, skipping: ${file}`)
      failCount++
      continue
    }

    const backupPath = `${file}.orig`

    try {
      // Back up the original before overwriting, in case the result
      // needs redoing at a different quality/size.
      if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(file, backupPath)
      }

      const before = fs.statSync(file)

      // Read + process fully into a buffer before writing, since we are
      // overwriting the same path we read from.
      const buffer = await sharp(file)
        .resize(maxWidth, null, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({
          quality,
          effort: 6,
        })
        .toBuffer()

      // Write to a temp file then copy over the original — writing/renaming
      // directly back to the same path sharp just read from can transiently
      // fail (EBUSY/EPERM) on Windows if something still has a handle open.
      const tmpPath = `${file}.tmp`
      fs.writeFileSync(tmpPath, buffer)
      fs.copyFileSync(tmpPath, file)
      fs.unlinkSync(tmpPath)

      const after = fs.statSync(file)
      const beforeKb = (before.size / 1024).toFixed(0)
      const afterKb = (after.size / 1024).toFixed(0)

      console.log(`✅ ${path.relative(__dirname, file)}: ${beforeKb} KB → ${afterKb} KB`)
      successCount++
    } catch (err) {
      console.error(`❌ Failed: ${file} - ${err.message}`)
      console.error(err.stack)
      failCount++
    }
  }

  console.log(`\n📊 Summary:`)
  console.log(`   ✅ Success: ${successCount} files`)
  console.log(`   ❌ Failed: ${failCount} files`)
}

optimizeImages()
