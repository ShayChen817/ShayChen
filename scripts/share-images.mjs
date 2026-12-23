/**
 * Photographs the real first screen for link previews.
 *   npm run build && npx astro preview --port 4322   then   node scripts/share-images.mjs
 */
import { chromium } from 'playwright';
import sharp from 'sharp';
const base = (process.env.TEST_URL || 'http://127.0.0.1:4322').replace(/\/$/, ''), args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args } : { channel: 'msedge', args });
for (const locale of ['en', 'zh']) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.addInitScript(() => new MutationObserver((_, o) => { const c = document.querySelector('#sea'); if (c) { c.dataset.lock = 1; o.disconnect(); } }).observe(document, { childList: true, subtree: true }));
  await page.goto(`${base}/${locale}/`); await page.waitForSelector('html.sea-signed', { timeout: 120000 });
  await page.addStyleTag({ content: '.masthead,.hint,.hero-foot .links{visibility:hidden}.hero{min-height:0!important}' }).catch(() => {});
  await page.evaluate(() => document.querySelectorAll('.masthead,.hint,.hero-foot .links').forEach(e => { e.style.visibility = 'hidden'; }));
  await page.waitForTimeout(6000);
  await sharp(await page.screenshot()).jpeg({ quality: 88, mozjpeg: true }).toFile(new URL(`../public/assets/brand/og-${locale}.jpg`, import.meta.url).pathname);
  await page.close(); console.log('og', locale);
}
await browser.close();
