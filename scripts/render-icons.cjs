// Renders public/icon.svg to the PNG icons used by the web manifest and Android.
// Usage: node scripts/render-icons.cjs (needs Playwright's Chromium).
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const svg = readFileSync('public/icon.svg', 'utf8');
(async () => {
  const browser = await chromium.launch();
  for (const [file, size] of [
    ['public/pwa-192.png', 192],
    ['public/pwa-512.png', 512],
    ['public/maskable-512.png', 512],
    ['public/apple-touch-icon.png', 180],
  ]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<style>html,body{margin:0;background:#12213a}svg{width:${size}px;height:${size}px;display:block}</style>${svg}`,
    );
    await page.screenshot({ path: file });
    await page.close();
  }
  // Android launcher icons (legacy square/round, and adaptive foreground on a transparent layer)
  const res = 'android/app/src/main/res';
  const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  const fg = svg.replace('<rect width="512" height="512" fill="#12213a"/>', '');
  for (const [d, k] of Object.entries(densities)) {
    const shots = [
      ['ic_launcher.png', 48 * k, svg, '#12213a', '0'],
      ['ic_launcher_round.png', 48 * k, svg, '#12213a', '50%'],
      // adaptive foreground is 108dp; the art sits in the central safe zone
      ['ic_launcher_foreground.png', 108 * k, fg, 'transparent', '0'],
    ];
    for (const [name, size, art, bg, radius] of shots) {
      const page = await browser.newPage({ viewport: { width: size, height: size } });
      const inner = name.includes('foreground') ? Math.round(size * 0.72) : size;
      await page.setContent(
        `<style>html,body{margin:0;background:transparent}div{width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:${bg};border-radius:${radius};overflow:hidden}svg{width:${inner}px;height:${inner}px}</style><div>${art}</div>`,
      );
      await page.screenshot({ path: `${res}/mipmap-${d}/${name}`, omitBackground: true });
      await page.close();
    }
  }
  await browser.close();
})();
