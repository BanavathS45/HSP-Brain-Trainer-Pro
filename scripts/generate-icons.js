import sharp from 'sharp';
import { existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sizes = [72, 96, 128, 144, 192, 512];
const iconsDir = join(__dirname, '../public/icons');

if (!existsSync(iconsDir)) mkdirSync(iconsDir, { recursive: true });

const svgBuffer = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="100%" stop-color="#a855f7"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="110" fill="url(#bg)"/>
  <circle cx="256" cy="220" r="110" fill="none" stroke="white" stroke-width="18" opacity="0.9"/>
  <circle cx="186" cy="190" r="38" fill="white" opacity="0.85"/>
  <circle cx="326" cy="190" r="38" fill="white" opacity="0.85"/>
  <rect x="186" y="280" width="140" height="70" rx="35" fill="white" opacity="0.85"/>
  <text x="256" y="430" font-size="52" font-family="sans-serif" font-weight="bold" text-anchor="middle" fill="white" opacity="0.95">HSP</text>
</svg>`);

(async () => {
  for (const size of sizes) {
    const outPath = join(iconsDir, `icon-${size}.png`);
    await sharp(svgBuffer).resize(size, size).png().toFile(outPath);
    console.log(`✓ icon-${size}.png`);
  }
  console.log('\n✅ All PWA icons generated in public/icons/');
})();
