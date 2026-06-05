const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Change this to your folder path
const inputFolder = './public/images/portfolio/wedding-1';

// Get all JPEG files
const files = fs.readdirSync(inputFolder).filter(f => 
  f.endsWith('.jpeg') || f.endsWith('.jpg')
);

console.log(`📁 Found ${files.length} images to convert...\n`);

async function convertImages() {
  let successCount = 0;
  let failCount = 0;
  
  for (const file of files) {
    const inputPath = path.join(inputFolder, file);
    const outputPath = path.join(inputFolder, file.replace(/\.(jpeg|jpg)$/i, '.webp'));
    
    try {
      await sharp(inputPath)
        .resize(1200, null, { 
          fit: 'inside', 
          withoutEnlargement: true 
        })
        .webp({ quality: 80 })
        .toFile(outputPath);
      
      console.log(`✅ Converted: ${file} → ${path.basename(outputPath)}`);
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
  
  // Ask if user wants to delete original files
  if (successCount > 0) {
    console.log(`\n⚠️  Original JPEG files are still in the folder.`);
    console.log(`   Verify the WebP files work, then delete originals manually or run:`);
    console.log(`   node delete-originals.js`);
  }
}

convertImages();