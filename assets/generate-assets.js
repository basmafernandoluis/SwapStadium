const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

// Asset specifications for SwapStadium
const ASSETS_SPECS = {
  // App Icons
  'icon.png': { size: 1024, source: 'icons/app-icon.svg' },
  'adaptive-icon.png': { size: 1024, source: 'icons/app-icon.svg' },
  'favicon.png': { size: 32, source: 'icons/app-icon.svg' },
  
  // Splash Screens
  'splash-icon.png': { size: 512, source: 'brand/logo.svg' },
  
  // Brand Assets
  'brand/logo-512.png': { size: 512, source: 'brand/logo.svg' },
  'brand/logo-256.png': { size: 256, source: 'brand/logo.svg' },
  'brand/logo-128.png': { size: 128, source: 'brand/logo.svg' },
  
  // Android specific sizes
  'android/mipmap-mdpi/ic_launcher.png': { size: 48, source: 'icons/app-icon.svg' },
  'android/mipmap-hdpi/ic_launcher.png': { size: 72, source: 'icons/app-icon.svg' },
  'android/mipmap-xhdpi/ic_launcher.png': { size: 96, source: 'icons/app-icon.svg' },
  'android/mipmap-xxhdpi/ic_launcher.png': { size: 144, source: 'icons/app-icon.svg' },
  'android/mipmap-xxxhdpi/ic_launcher.png': { size: 192, source: 'icons/app-icon.svg' },
  
  // iOS specific sizes
  'ios/Icon-App-20x20@1x.png': { size: 20, source: 'icons/app-icon.svg' },
  'ios/Icon-App-20x20@2x.png': { size: 40, source: 'icons/app-icon.svg' },
  'ios/Icon-App-20x20@3x.png': { size: 60, source: 'icons/app-icon.svg' },
  'ios/Icon-App-29x29@1x.png': { size: 29, source: 'icons/app-icon.svg' },
  'ios/Icon-App-29x29@2x.png': { size: 58, source: 'icons/app-icon.svg' },
  'ios/Icon-App-29x29@3x.png': { size: 87, source: 'icons/app-icon.svg' },
  'ios/Icon-App-40x40@1x.png': { size: 40, source: 'icons/app-icon.svg' },
  'ios/Icon-App-40x40@2x.png': { size: 80, source: 'icons/app-icon.svg' },
  'ios/Icon-App-40x40@3x.png': { size: 120, source: 'icons/app-icon.svg' },
  'ios/Icon-App-60x60@2x.png': { size: 120, source: 'icons/app-icon.svg' },
  'ios/Icon-App-60x60@3x.png': { size: 180, source: 'icons/app-icon.svg' },
  'ios/Icon-App-76x76@1x.png': { size: 76, source: 'icons/app-icon.svg' },
  'ios/Icon-App-76x76@2x.png': { size: 152, source: 'icons/app-icon.svg' },
  'ios/Icon-App-83.5x83.5@2x.png': { size: 167, source: 'icons/app-icon.svg' },
  'ios/Icon-App-1024x1024@1x.png': { size: 1024, source: 'icons/app-icon.svg' }
};

async function generateAssets() {
  console.log('🎨 Génération des assets SwapStadium...\n');
  
  const baseDir = __dirname;
  const outputDir = path.join(baseDir, '..');
  
  let generated = 0;
  let errors = 0;
  
  for (const [outputPath, spec] of Object.entries(ASSETS_SPECS)) {
    try {
      const sourcePath = path.join(baseDir, spec.source);
      const fullOutputPath = path.join(outputDir, outputPath);
      
      // Create output directory if it doesn't exist
      await fs.mkdir(path.dirname(fullOutputPath), { recursive: true });
      
      // Generate PNG from SVG
      await sharp(sourcePath)
        .resize(spec.size, spec.size)
        .png({ quality: 90, compressionLevel: 9 })
        .toFile(fullOutputPath);
      
      console.log(`✅ ${outputPath} (${spec.size}x${spec.size})`);
      generated++;
      
    } catch (error) {
      console.error(`❌ Erreur ${outputPath}:`, error.message);
      errors++;
    }
  }
  
  console.log(`\n🎯 Génération terminée:`);
  console.log(`  ✅ ${generated} assets générés`);
  console.log(`  ❌ ${errors} erreurs`);
  
  if (errors === 0) {
    console.log('\n🚀 Tous les assets sont prêts pour la publication !');
    console.log('\n📱 Assets générés:');
    console.log('  • icon.png (1024x1024) - Icône principale');
    console.log('  • adaptive-icon.png (1024x1024) - Android adaptive');
    console.log('  • splash-icon.png (512x512) - Splash screen');
    console.log('  • favicon.png (32x32) - Web favicon');
    console.log('  • Tous les formats Android et iOS');
  }
}

// Vérification des dépendances
async function checkDependencies() {
  try {
    require('sharp');
    return true;
  } catch (error) {
    console.error('❌ Sharp n\'est pas installé.');
    console.log('📦 Installez avec: npm run install-deps');
    return false;
  }
}

// Exécution
async function main() {
  if (await checkDependencies()) {
    await generateAssets();
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { generateAssets };