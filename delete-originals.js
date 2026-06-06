const fs = require('fs');
const path = require('path');

const inputFolder = './public/images/portfolio/ngasia-1';
const files = fs.readdirSync(inputFolder).filter(f => 
  f.endsWith('.jpeg') || f.endsWith('.jpeg')
);

console.log(`⚠️  About to delete ${files.length} original JPEG files...\n`);

files.forEach(file => {
  const filePath = path.join(inputFolder, file);
  fs.unlinkSync(filePath);
  console.log(`🗑️  Deleted: ${file}`);
});

console.log(`\n✅ All original JPEG files deleted.`);