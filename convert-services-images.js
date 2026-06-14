const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Mapping of old filenames to new WebP filenames
const imageMapping = [
  { old: 'wedding.png', new: 'wedding-decor.webp' },
  { old: 'bridalparty.png', new: 'bridal-showers.webp' },
  { old: 'Traditional-cere.png', new: 'traditional-ceremonies.webp' },
  { old: 'Traditional-ceremonies.png', new: 'traditional-ceremonies.webp' },
  { old: 'Graduation.png', new: 'graduation-parties.webp' },
  { old: 'babyshower.png', new: 'baby-showers.webp' },
  { old: 'surprise.png', new: 'surprise-parties.webp' },
  { old: 'Picnic.png', new: 'picnic-dates.webp' },
  { old: 'memorial.png', new: 'memorial-services.webp' },
  { old: 'memorial service.png', new: 'memorial-services.webp' },
  { old: 'Coporate.png', new: 'corporate-events.webp' },
  { old: 'productlaunch.png', new: 'product-launches.webp' },
  { old: 'gala.png', new: 'gala-dinners.webp' },
  { old: 'awards.png', new: 'award-ceremonies.webp' },
  { old: 'conference.png', new: 'conferences.webp' },
  { old: 'tradefair.png', new: 'trade-shows.webp' },
  { old: 'schoolgraduation.png', new: 'graduation-ceremonies.webp' },
  { old: 'universityevents.png', new: 'university-events.webp' },
  { old: 'charity.png', new: 'charity-galas.webp' },
  { old: 'political.png', new: 'political-events.webp' },
  { old: 'religious.png', new: 'religious-ceremonies.webp' },
  { old: 'chef.png', new: 'private-chef-experiences.webp' },
  // New images added
  { old: 'CommunityFestivals.png', new: 'community-festivals.webp' },
  { old: 'CateringPresentation.png', new: 'catering-presentation.webp' },
  { old: 'InstitutionalScale.png', new: 'institutional-scale.webp' }
];

const inputFolder = './public/images/services';

// Check if folder exists
if (!fs.existsSync(inputFolder)) {
  console.error(`❌ Folder not found: ${inputFolder}`);
  process.exit(1);
}

// Get all actual files in the folder
const actualFiles = fs.readdirSync(inputFolder).filter(f => 
  f.endsWith('.png') || f.endsWith('.PNG')
);

console.log(`📁 Found these PNG files in folder:`);
actualFiles.forEach(f => console.log(`   - ${f}`));
console.log(`\n`);

async function convertAndRename() {
  let successCount = 0;
  let failCount = 0;
  
  for (const mapping of imageMapping) {
    // Try multiple possible filename variations
    let inputPath = null;
    let foundName = null;
    
    for (const actualFile of actualFiles) {
      if (actualFile.toLowerCase() === mapping.old.toLowerCase() ||
          actualFile === mapping.old ||
          actualFile.toLowerCase().includes(mapping.old.toLowerCase().replace('.png', ''))) {
        inputPath = path.join(inputFolder, actualFile);
        foundName = actualFile;
        break;
      }
    }
    
    if (!inputPath) {
      console.log(`⚠️  Not found: ${mapping.old}`);
      continue;
    }
    
    const outputPath = path.join(inputFolder, mapping.new);
    
    try {
      // Get original image dimensions
      const metadata = await sharp(inputPath).metadata();
      
      // Resize to fit within 700x500 without cropping
      const targetWidth = 700;
      const targetHeight = 500;
      
      let resizeOptions = {};
      
      if (metadata.width > targetWidth || metadata.height > targetHeight) {
        resizeOptions = {
          width: targetWidth,
          height: targetHeight,
          fit: 'inside',
          withoutEnlargement: true
        };
      } else {
        resizeOptions = {
          width: metadata.width,
          height: metadata.height,
          fit: 'inside',
          withoutEnlargement: true
        };
      }
      
      await sharp(inputPath)
        .rotate()
        .resize(resizeOptions)
        .webp({ quality: 85 })
        .toFile(outputPath);
      
      console.log(`✅ Converted: ${foundName} → ${mapping.new}`);
      successCount++;
    } catch (err) {
      console.error(`❌ Failed: ${foundName || mapping.old} - ${err.message}`);
      failCount++;
    }
  }
  
  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Converted: ${successCount} files`);
  console.log(`   ❌ Failed: ${failCount} files`);
  console.log(`   📁 Location: ${inputFolder}`);
}

convertAndRename();