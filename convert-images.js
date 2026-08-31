/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require('sharp')
const fs = require('fs')
const path = require('path')

const inputFolder = process.argv[2];

if (!inputFolder) {
  console.error('❌ Please provide a folder path');
  console.log('Usage: node convert-images.js "public/images/portfolio/your-folder-name"');
  process.exit(1);
}

if (!fs.existsSync(inputFolder)) {
  console.error(`❌ Folder not found: ${inputFolder}`);
  process.exit(1);
}

const files = fs.readdirSync(inputFolder).filter(f => 
  f.endsWith('.jpeg') || f.endsWith('.jpg') || f.endsWith('.png') || f.endsWith('.PNG')
);

if (files.length === 0) {
  console.log(`📁 No image files found in ${inputFolder}`);
  process.exit(0);
}

console.log(`📁 Found ${files.length} images in ${inputFolder}\n`);

async function convertImages() {
  let successCount = 0;
  let failCount = 0;
  
  for (const file of files) {
    const inputPath = path.join(inputFolder, file);
    const outputPath = path.join(inputFolder, file.replace(/\.(jpeg|jpg|png|PNG)$/i, '.webp'));
    
    try {
      // Get metadata to check orientation
      const metadata = await sharp(inputPath).metadata();
      
      let rotation = 0;
      // Map EXIF orientation to rotation angle
      if (metadata.orientation === 3) rotation = 180;
      else if (metadata.orientation === 6) rotation = 90;
      else if (metadata.orientation === 8) rotation = -90;
      
      await sharp(inputPath)
        .rotate(rotation) // Apply the correct rotation
        .resize(1200, null, { 
          fit: 'inside', 
          withoutEnlargement: true 
        })
        .webp({ 
          quality: 85,
          // Remove all EXIF data to prevent further rotation issues
          effort: 6,
          lossless: false,
          alphaQuality: 100
        })
        .withMetadata({ // Remove all EXIF orientation
          orientation: 1
        })
        .toFile(outputPath);
      
      console.log(`✅ Converted: ${file} (orientation: ${metadata.orientation || 1}) → ${path.basename(outputPath)}`);
      successCount++;
    } catch (err) {
      console.error(`❌ Failed: ${file} - ${err.message}`);
      failCount++;
    }
  }
  
  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Success: ${successCount} files`);
  console.log(`   ❌ Failed: ${failCount} files`);
  console.log(`   📁 Location: ${inputFolder}`);
}

convertImages();