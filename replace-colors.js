const fs = require('fs');
const files = [
  'frontend/src/app/dashboard/negotiate/page.tsx',
  'frontend/src/app/dashboard/negotiate/history/page.tsx'
];

files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  
  // Replace the specifically mentioned manager bubble class
  content = content.replace(/'bg-slate-100 text-slate-800 rounded-tl-none'/g, "'bg-gray-100 text-gray-900 rounded-tl-none'");

  // Replace generic Tailwind oklch colors with purple equivalents
  content = content.replace(/\[oklch\(0\.55_0\.22_260\)\]/g, 'purple-600');
  content = content.replace(/\[oklch\(0\.5_0\.22_260\)\]/g, 'purple-700');
  content = content.replace(/\[oklch\(0\.5_0\.2_260\)\]/g, 'purple-700'); // slight variation
  content = content.replace(/\[oklch\(0\.95_0\.05_260\)\]/g, 'purple-50');
  content = content.replace(/\[oklch\(0\.85_0\.1_260\)\]/g, 'purple-200');
  content = content.replace(/\[oklch\(0\.3_0\.15_260\)\]/g, 'purple-900');
  
  // Replace any other similar oklch values just in case
  content = content.replace(/\[oklch\(0\.9_0\.05_260\)\]/g, 'purple-100');
  content = content.replace(/\[oklch\(0\.7_0\.15_260\)\]/g, 'purple-300'); // hover ring
  
  fs.writeFileSync(f, content);
});
console.log("Replaced colors.");
