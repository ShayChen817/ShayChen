import sharp from 'sharp';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const brand = join(root, 'public/assets/brand');
const images = join(root, 'public/assets/img');
await mkdir(brand, {recursive:true});
await mkdir(images, {recursive:true});
// Preserve the approved calligraphy and portrait. Re-trace explicitly with the trace scripts.
const portrait = await readFile(join(root,'art-source/portrait-cutout.png'));
// A geometric icon boundary removes residual extraction flecks outside the paper disk.
const portraitIcon = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254" viewBox="0 0 1254 1254"><defs><clipPath id="disk"><circle cx="624" cy="617" r="555"/></clipPath></defs><image width="1254" height="1254" clip-path="url(#disk)" href="data:image/png;base64,${portrait.toString('base64')}"/></svg>`);
for(const size of [128,256]) await sharp(portraitIcon).resize(size,size).webp({quality:95}).toFile(join(brand,`portrait-cutout-${size}.webp`));
for (const size of [16,32,180,512]) await sharp(portraitIcon).resize(size,size).png().toFile(join(brand, `portrait-cutout-${size}.png`));
const portraitPng=await sharp(portraitIcon).resize(256,256).png().toBuffer();
await writeFile(join(brand,'portrait-cutout.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><image width="256" height="256" href="data:image/png;base64,${portraitPng.toString('base64')}"/></svg>`);
// Only deterministic photo resizing, crop and colour. Withdrawn images are excluded.
if (!process.argv.includes('--brand-only')) for (const [name,file] of [['portrait','defalut-pic.jpg'],['nice','chill-pic.jpg'],['band','乐队pic.jpg']]) {
  for (const width of [640,1280,1920]) {
    let pipeline = sharp(join(root,'..',file)).rotate().resize(width,Math.round(width*1.25),{fit:'cover',position:'centre'});
    if (name==='portrait') pipeline=pipeline.linear(.97,3);
    if (name==='nice') pipeline=pipeline.modulate({saturation:.85,brightness:.96});
    if (name==='band') pipeline=pipeline.modulate({saturation:.88,brightness:.96});
    await Promise.all([
      pipeline.clone().avif({quality:48,effort:4}).toFile(join(images,`${name}-${width}.avif`)),
      pipeline.clone().webp({quality:80}).toFile(join(images,`${name}-${width}.webp`)),
      pipeline.clone().jpeg({quality:82,mozjpeg:true}).toFile(join(images,`${name}-${width}.jpg`))
    ]);
  }
}
// The hero and the share images are rendered by the site itself: see scripts/share-images.mjs.
await copyFile(join(root,'../ShayChen_CV.pdf'), join(root,'public/assets/ShayChen_CV.pdf'));
console.log('Prepared portrait icons and latest CV; photo variants regenerated unless --brand-only.');
