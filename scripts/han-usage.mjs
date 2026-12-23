/**
 * Which Chinese characters each face really has to draw, read off the built pages.
 * Build, preview on 4322, run this, then scripts/subset-fonts.py.
 */
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const base = (process.env.TEST_URL || 'http://127.0.0.1:4322').replace(/\/$/, '');
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'msedge' });
const out = {};
for (const locale of ['zh', 'en']) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await page.goto(`${base}/${locale}/`); await page.waitForTimeout(1500);
  out[locale] = await page.evaluate(() => {
    const han = /[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF·—–“”‘’…]/g, faces = { 'LXGW WenKai': new Set(), 'Noto Serif SC': new Set() };
    const add = (text, family) => { for (const c of text.match(han) || []) faces[family].add(c); };
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) { const el = walk.currentNode.parentElement; if (!el || el.closest('script')) continue; const stack = getComputedStyle(el).fontFamily, first = Object.keys(faces).filter(f => stack.includes(f)).sort((a, b) => stack.indexOf(a) - stack.indexOf(b))[0]; if (first) add(walk.currentNode.textContent, first); }
    // Text a script will put in later sits in data attributes, and it could land in either face.
    for (const el of document.querySelectorAll('*')) for (const [k, v] of Object.entries(el.dataset)) if (!['texture', 'fallback'].includes(k)) for (const f of Object.keys(faces)) add(v, f);
    return Object.fromEntries(Object.entries(faces).map(([k, v]) => [k, [...v].sort().join('')]));
  });
  await page.close();
}
await browser.close(); await writeFile(new URL('./han-usage.json', import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
for (const l in out) for (const f in out[l]) console.log(l, f, out[l][f].length);
