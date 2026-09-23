/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require('sharp')
const fs = require('fs')
const path = require('path')

// Get folder path from command line argument
const inputFolder = process.argv[2]

if (!inputFolder) {
  console.error('❌ Please provide a folder path')
  console.log('Usage: node rename-and-convert.js "public/images/portfolio/your-folder-name"')
  console.log('Example: node rename-and-convert.js "public/images/portfolio/university-graduation"')
  process.exit(1)
}

// Check if folder exists
if (!fs.existsSync(inputFolder)) {
  console.error(`❌ Folder not found: ${inputFolder}`)
  process.exit(1)
}

// Get all image files (jpeg, jpg, png)
const files = fs
  .readdirSync(inputFolder)
  .filter(
    (f) => f.endsWith('.jpeg') || f.endsWith('.jpg') || f.endsWith('.png') || f.endsWith('.PNG')
  )

if (files.length === 0) {
  console.log(`📁 No image files found in ${inputFolder}`)
  process.exit(0)
}

console.log(`📁 Found ${files.length} images in ${inputFolder}\n`)
console.log(`🔄 Renaming and converting to WebP format...\n`)

async function renameAndConvert() {
  let successCount = 0
  let failCount = 0

  // Sort files to ensure consistent ordering
  files.sort()

  for (let i = 0; i < files.length; i++) {
    const oldFile = files[i]
    const newNumber = i + 1
    const oldPath = path.join(inputFolder, oldFile)
    const webpPath = path.join(inputFolder, `${newNumber}.webp`)

    try {
      // Convert directly to WebP with new name
      await sharp(oldPath)
        .rotate() // Fix orientation
        .resize(1200, null, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toFile(webpPath)

      console.log(`✅ Converted: ${oldFile} → ${newNumber}.webp`)
      successCount++
    } catch (err) {
      console.error(`❌ Failed: ${oldFile} - ${err.message}`)
      failCount++
    }
  }

  console.log(`\n📊 Summary:`)
  console.log(`   ✅ Converted: ${successCount} files to WebP`)
  console.log(`   ❌ Failed: ${failCount} files`)
  console.log(`   📁 Location: ${inputFolder}`)
  console.log(`\n📝 Your images are now named: 1.webp through ${successCount}.webp`)

  if (successCount > 0) {
    console.log(`\n⚠️  Original files are still in the folder.`)
    console.log(`   After verifying the WebP files work, you can delete originals manually.`)
    console.log(
      `   To delete all original files, run: del ${inputFolder}\\*.jpg ${inputFolder}\\*.jpeg ${inputFolder}\\*.png`
    )
  }
}

renameAndConvert()
