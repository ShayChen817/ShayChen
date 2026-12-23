/**
 * Bakes the lettering for the sea: red is the shape, green the moment the brush reaches it.
 * It used to be worked out in every visitor's browser, which held the name back for seconds on a slow machine.
 *   node scripts/name-texture.mjs      (CHROME points at a browser binary, otherwise Edge is used)
 */
import { readFile } from 'node:fs/promises';
import { transformWithEsbuild } from 'vite';
import { chromium } from 'playwright';
import sharp from 'sharp';
const at = path => new URL(`../${path}`, import.meta.url);
const { code } = await transformWithEsbuild(await readFile(at('scripts/strokes.ts'), 'utf8'), 'strokes.ts', { loader: 'ts', format: 'esm' }).catch(async () => ({ code: (await import('typescript')).default.transpile(await readFile(at('scripts/strokes.ts'), 'utf8'), { target: 9, module: 99 }) }));
const art = `data:image/svg+xml;base64,${(await readFile(at('public/assets/brand/wordmark.svg'))).toString('base64')}`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'msedge' }), page = await browser.newPage();
const pixels = await page.evaluate(async ({ code, art }) => {
  const { strokeMap } = await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(code)}`);
  const image = new Image(); image.src = art; await image.decode();
  const W = 1536, H = Math.round(W * 521 / 2119 * 1.22), pad = .06, tilt = -2 * Math.PI / 180, w = W * (1 - pad * 2), h = w * 521 / 2119;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.translate(W / 2, H / 2); pen.rotate(tilt); pen.drawImage(image, -w / 2, -h / 2, w, h);
  const shape = pen.getImageData(0, 0, W, H).data, order = strokeMap(W, H, tilt, w / 2119), out = [];
  for (let i = 0; i < shape.length; i += 4) out.push(shape[i + 3], order[i] >> 2 << 2, 0);
  return { W, H, out };
}, { code, art });
await browser.close();
const raw = sharp(Buffer.from(pixels.out), { raw: { width: pixels.W, height: pixels.H, channels: 3 } });
await raw.clone().webp({ lossless: true, effort: 6 }).toFile(at('public/assets/brand/name.webp').pathname);
console.log(pixels.W, 'x', pixels.H, (await readFile(at('public/assets/brand/name.webp'))).length, 'bytes');
