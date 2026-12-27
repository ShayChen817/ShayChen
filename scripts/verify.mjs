/**
 * End-to-end checks for both languages at desktop and phone size.
 *   npm run build && npx astro preview --port 4322   then   node scripts/verify.mjs
 * TEST_URL changes the target; CHROME points at a browser binary (otherwise Edge is used).
 * ONLY=en-1280,erasure runs some of the parts: en-1280 en-360 zh-1280 zh-360 plain erasure first drop.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';
import sharp from 'sharp';

const base = (process.env.TEST_URL || 'http://127.0.0.1:4322').replace(/\/$/, '');
const prefix = new URL(base).pathname.replace(/\/$/, '');
const pdfFile = await readFile(new URL('../public/assets/ShayChen_CV.pdf', import.meta.url));
const cvHref = `${prefix}/assets/ShayChen_CV.pdf?v=${createHash('sha256').update(pdfFile).digest('hex').slice(0, 12)}`;
const essays = Object.fromEntries(await Promise.all(['will', 'degree'].map(async id => [id, await readFile(new URL(`../src/papers/${id}.html`, import.meta.url), 'utf8')])));
const essayPdf = await readFile(new URL('../public/assets/Will-without-Desire.pdf', import.meta.url));
// Words that must never be published are listed in qa/private-words.txt, one pattern, and that file stays out of the repository.
const secret = await readFile(new URL('../qa/private-words.txt', import.meta.url), 'utf8').then(t => new RegExp(t.trim(), 'i'), () => null);
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args } : { channel: 'msedge', args });
await mkdir('qa', { recursive: true });
const wanted = part => !process.env.ONLY || process.env.ONLY.split(',').includes(part);

async function open(locale, options) {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], ...options });
  const page = await context.newPage(), problems = [];
  page.on('pageerror', e => problems.push(e.message));
  page.on('console', m => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${base}/${locale}/`, { waitUntil: 'load' });
  return { context, page, problems };
}
const to = async (page, selector) => {
  await page.evaluate(q => document.querySelector(q).scrollIntoView({ behavior: 'instant', block: 'center' }), selector);
  await page.waitForTimeout(500);
};

try {
  for (const locale of ['en', 'zh']) for (const viewport of [{ width: 1280, height: 720 }, { width: 360, height: 740 }]) {
    const phone = viewport.width < 700, name = `${locale}-${viewport.width}`; if (!wanted(name)) continue;
    const { context, page, problems } = await open(locale, { viewport, isMobile: phone, hasTouch: phone });

    // The sea renders, and nothing on the first screen is a photograph.
    await page.waitForSelector('html.sea-live.sea-lettered', { timeout: 20000 });
    await page.waitForSelector('html.sea-signed:not(.steeping)', { timeout: 90000 });
    assert.equal(await page.locator('.hero img').count(), 0);
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('.hero-cv').getAttribute('href'), cvHref);
    assert(await page.locator('.hero .links a').last().evaluate(a => a.getBoundingClientRect().bottom <= innerHeight), 'hero links below the fold');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `horizontal overflow ${name}`);
    await page.screenshot({ path: `qa/${name}-hero.png` });
    if (!phone) {
      await page.mouse.click(viewport.width * .3, viewport.height * .2);
      await page.waitForFunction(() => Number(document.querySelector('#sea').dataset.drops) >= 1);
    }

    // The opening is pinned, ends in black silk, and plays backwards to the frame it started from.
    const pin = await page.evaluate(() => document.querySelector('.voyage').offsetHeight - document.querySelector('.hero').offsetHeight);
    assert(pin > viewport.height * 3, 'the opening has no room to play');
    await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), pin * .6);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.voyage')).getPropertyValue('--out') === '1');
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.voyage')).getPropertyValue('--out')) < .01, null, { timeout: 60000 });
    assert(await page.locator('.hero-cv').isVisible());

    // Every chapter is stamped once.
    assert.equal(await page.locator('.seal').count(), 8);
    await to(page, '#works .seal');
    await page.waitForFunction(() => document.querySelector('#works .seal').classList.contains('is-struck'));
    assert.equal(await page.locator('#contact .seal.is-struck').count(), 0, 'seals below the fold must wait');

    // Employers answer with their own mark, to the pointer and to the keyboard.
    for (const company of ['KU Leuven', 'KNOQS', 'DataCamp', 'Sweco', 'Cohere Labs']) {
      const row = page.locator('.job').filter({ has: page.getByRole('heading', { name: company, exact: true }) }), logo = row.locator('.job-logo');
      await row.locator('h3 a').focus();
      const shown = why => (async () => {
        for (let i = 0; i < 40; i++) { if (await logo.evaluate(el => Number(getComputedStyle(el).opacity) > .85 && el.complete && el.naturalWidth > 0)) return; await page.waitForTimeout(150); }
        assert.fail(`${company} logo ${why}`);
      })();
      await shown('on focus');
      if (!phone) {
        await page.evaluate(() => document.activeElement.blur());
        await row.locator('.job-role').hover(); await shown('on hover');
        if (company === 'KU Leuven' || company === 'KNOQS') await row.screenshot({ path: `qa/${name}-${company.replace(' ', '-').toLowerCase()}.png` });
      }
    }

    // Roles are drawn over the months they really covered.
    const spans = await page.locator('.stroke-row').evaluateAll(rows => rows.map(r => r.getAttribute('style').match(/--from:\d+;--to:\d+/)[0]));
    assert.deepEqual(spans, ['--from:1;--to:13', '--from:4;--to:11', '--from:7;--to:10', '--from:10;--to:13', '--from:12;--to:13']);

    // Nothing confidential, and nothing planned written as done.
    const said = await page.evaluate(() => document.body.innerText + document.documentElement.outerHTML.replace(/<script[^]*?<\/script>|<style[^]*?<\/style>/g, ''));
    if (secret) assert.doesNotMatch(said, secret, 'confidential wording'); else console.log('   no private word list here, confidential wording not checked');
    for (const id of ['#newtech', '#leuvo']) assert.match(await page.locator(`${id} .work-status`).innerText(), locale === 'en' ? /In development/ : /开发中/);

    // NewTech, the simulation: better placed probes know more. The board: routed, then assembled by scrolling.
    await to(page, '#newtech [data-solve]'); await page.waitForSelector('.part-field.is-running');
    const wrong = async () => parseInt(await page.locator('output[data-error]').textContent());
    const before = await wrong(); await page.locator('[data-solve]').click();
    await page.waitForFunction(limit => parseInt(document.querySelector('output[data-error]').textContent) < limit, before * .55, { timeout: 60000 });
    await page.locator('[data-probe="0"]').focus(); const at = await page.locator('[data-probe="0"]').getAttribute('style'); await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(was => document.querySelector('[data-probe="0"]').getAttribute('style') !== was, at);
    await to(page, '.part-board canvas'); await page.waitForFunction(() => Number(document.querySelector('.part-board canvas').dataset.shut) > .97, null, { timeout: 60000 });
    const [done, asked] = (await page.locator('.part-board canvas').getAttribute('data-routed')).split('/').map(Number); assert(done / asked > .95, `router placed ${done} of ${asked}`);

    // Leuvo: two signatures seal the record, one pixel breaks it, putting the pixel back mends it.
    await to(page, '.record'); await page.waitForSelector('.record.is-running');
    for (const side of ['sender', 'receiver']) await page.locator(`[data-sign=${side}]`).click();
    await page.waitForFunction(() => document.querySelector('.record').dataset.state === 'sealed');
    await page.locator('.record-photo canvas').focus(); await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.record').dataset.state === 'broken');
    const bits = Number(await page.locator('.record').getAttribute('data-bits')); assert(bits > 80 && bits < 176, `one pixel should change about half the fingerprint, changed ${bits}`);
    await page.locator('.record [data-restore]').click(); await page.waitForFunction(() => document.querySelector('.record').dataset.state === 'sealed');
    assert.equal(await page.locator('#leuvo .work-link a').getAttribute('href'), 'https://leuvo-intro.vercel.app/');

    // Awards: each one is brought on in turn, and a link waiting off stage comes on when it is focused.
    assert.equal(await page.locator('.card').count(), 4);
    await page.locator('#awards').scrollIntoViewIfNeeded(); await page.waitForSelector('.awards.is-staged');
    for (let i = 0; i < 4; i++) {
      await page.evaluate(i => { const a = document.querySelector('#awards'); scrollTo({ top: a.getBoundingClientRect().top + scrollY + (a.offsetHeight - innerHeight) * (i + .5) / 4, behavior: 'instant' }); }, i);
      await page.waitForFunction(i => document.querySelectorAll('.card')[i].classList.contains('is-on') && Number(getComputedStyle(document.querySelectorAll('.card')[i]).opacity) > .98, i, { timeout: 60000 });
      const fits = await page.locator('.card').nth(i).evaluate(c => { const r = c.getBoundingClientRect(), h = document.querySelector('#awards header').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight && r.top >= h.bottom - 1; }); assert(fits, `award ${i + 1} does not fit the stage`);
      if (!i) await page.screenshot({ path: `qa/${name}-award.png` });
    }
    await page.locator('.card a').first().focus(); await page.waitForFunction(() => document.querySelector('.card').classList.contains('is-on'), null, { timeout: 60000 });

    // Most work is not shown, and the page says so and where to ask.
    assert.equal(await page.locator('#works a[href="#contact"]').first().isVisible(), true);

    // Writing: a scroll is unrolled in place, turned by key, annotated in red, and rolled up again with focus where it was.
    await to(page, '[data-read=will]'); await page.locator('[data-read=will]').click(); await page.waitForSelector('.reader.is-open');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.reader')).getPropertyValue('--unroll') === '1' && Number(document.querySelector('.reader').dataset.pages) > 10, null, { timeout: 60000 });
    const squash = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, '');
    assert.equal(await page.locator('.reader .text').evaluate(e => e.textContent.replace(/\s+/g, '')), squash(essays.will), 'the reader changed the essay');
    const [rods, paper] = await page.evaluate(() => [[...document.querySelectorAll('.rod')].map(r => r.getBoundingClientRect().left), document.querySelector('.sheet').getBoundingClientRect().toJSON()]); assert(rods[0] < 1 && rods[1] > paper.right - 24, 'rods stand at the edges of the paper');
    await page.locator('.sheet').focus(); await page.keyboard.press('End'); await page.waitForFunction(() => { const b = document.querySelector('.reader').dataset; return b.page === b.pages; }, null, { timeout: 60000 });
    await page.keyboard.press('Home'); await page.waitForFunction(() => document.querySelector('.reader').dataset.page === '1', null, { timeout: 60000 });
    await page.locator('.sheet a.ref').first().click(); assert.match(await page.locator('.gloss').innerText(), /^1\s+\S/); await page.keyboard.press('Escape'); assert(await page.locator('.gloss').isHidden());
    await page.waitForTimeout(500); await page.screenshot({ path: `qa/${name}-reader.png` });
    const inside = await new AxeBuilder({ page }).include('.reader').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze(); assert.deepEqual(inside.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`), [], `${name} reader`);
    await page.locator('.sheet').focus(); await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('.reader').hidden);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.read), 'will', 'focus returns to the link');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `horizontal overflow after reading ${name}`);
    if (locale === 'en') for (const [slug, id] of [['will-without-desire', 'will'], ['what-a-degree-certifies', 'degree']]) {
      const alone = await context.newPage(); await alone.goto(`${base}/writing/${slug}/`);
      assert.equal(await alone.locator('.text').evaluate(e => e.textContent.replace(/\s+/g, '')), squash(essays[id]), `${slug} text`);
      assert.equal(await alone.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${slug} overflows`);
      const seen = await new AxeBuilder({ page: alone }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze(); assert.deepEqual(seen.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`), [], slug);
      await alone.close();
    }
    assert((await (await context.request.get(`${base}/assets/Will-without-Desire.pdf`)).body()).equals(essayPdf), 'published essay PDF differs from source');

    // Aqua Seal: intact, damaged, restored.
    await to(page, '#aqua canvas');
    const score = async () => Number((await page.locator('[data-score]').textContent()).replace('%', ''));
    await page.waitForFunction(() => document.querySelector('[data-score]').textContent !== '');
    assert(await score() >= 99, 'watermark must read back from an undamaged picture');
    await page.locator('#aqua [data-damage]').click();
    await page.waitForFunction(() => parseInt(document.querySelector('[data-score]').textContent) < 97);
    await page.locator('#aqua [data-restore]').click();
    await page.waitForFunction(() => parseInt(document.querySelector('[data-score]').textContent) >= 99);

    // KNOQS: cite or withhold, never guess, never answer about one employer from another.
    await to(page, '.gate');
    const ask = async q => { await page.fill('#question', q); await page.keyboard.press('Enter'); return { state: await page.locator('.gate').getAttribute('data-state'), text: await page.locator('[data-quote]').textContent(), href: await page.locator('[data-source]').getAttribute('href') }; };
    const cases = locale === 'en'
      ? [['Where is Shay based?', 'released', /Leuven/], ['What did Shay build at DataCamp?', 'released', /internal systems|banner publishing tool/], ['What tools were used at KNOQS?', 'released', /FastAPI/], ['Does Shay play the drums?', 'withheld'], ["What is Shay's salary?", 'withheld'], ['What is the capital of France?', 'withheld']]
      : [['陈乐涵现居哪里？', 'released', /鲁汶/], ['在 DataCamp 开发了什么？', 'released', /内部系统|横幅发布工具/], ['乐队名字由谁取定？', 'released', /我取定/], ['会弹钢琴吗？', 'withheld'], ['薪资是多少？', 'withheld'], ['法国首都是哪里？', 'withheld']];
    for (const [q, state, text] of cases) {
      const got = await ask(q);
      assert.equal(got.state, state, `${q} → ${got.text}`);
      if (text) { assert.match(got.text, text, q); assert.equal(await page.locator(got.href).count(), 1, `dead citation ${got.href}`); }
    }

    // Strings answer the keyboard as well as the pointer.
    await to(page, '.strings');
    await page.waitForSelector('.strings.is-running');
    await page.locator('[data-string]').first().focus(); await page.keyboard.press('Enter');
    assert.equal(await page.locator('.strings').getAttribute('data-plucks'), '1');
    assert.deepEqual(await page.locator('[data-string]').allTextContents(), ['E', 'B', 'E', 'A', 'C♯', 'F♯']);
    if (!phone && locale === 'en') {
      // The amplifier: silent until asked, in tune at the bottom, and never clipping, even flat out.
      assert.equal(await page.evaluate(() => 'sound' in document.querySelector('.strings')), false, 'audio must wait to be asked');
      await page.locator('[data-sound]').click(); await page.waitForFunction(() => 'sound' in document.querySelector('.strings'));
      const heard = await page.evaluate(async () => {
        const root = document.querySelector('.strings'), { audio, tap } = root.sound, gain = root.querySelector('[data-gain]'), wait = ms => new Promise(r => setTimeout(r, ms));
        const meter = audio.createAnalyser(); meter.fftSize = 32768; tap.connect(meter);
        const set = v => { gain.value = v; gain.dispatchEvent(new Event('input')); };
        set(0); await wait(5200); root.querySelector('[data-string]').click(); await wait(1500);
        const f = new Float32Array(meter.frequencyBinCount); meter.getFloatFrequencyData(f); const hz = audio.sampleRate / meter.fftSize;
        let best = 0; for (let i = Math.floor(30 / hz); i < 52 / hz; i++) if (f[i] > f[best] || !best) best = i;
        set(10); let peak = 0, loud = 0, n = 0; root.querySelector('[data-riff]').click(); const t = new Float32Array(4096), end = performance.now() + 6000;
        while (performance.now() < end) { meter.getFloatTimeDomainData(t); for (const v of t) { peak = Math.max(peak, Math.abs(v)); loud += v * v; n++; } await wait(40); }
        root.querySelector('[data-sound]').click(); return { state: audio.state, low: best * hz, peak, rms: Math.sqrt(loud / n) };
      });
      console.log('   amplifier', heard);
      assert(Math.abs(heard.low - 41.2) < 1.6, `low E sounds at ${heard.low.toFixed(1)} Hz`); assert(heard.peak < 1, 'the amplifier clips the output'); assert(heard.rms > .04, 'the amplifier is too quiet to hear');
    }

    // The rigging: a tool pulls exactly the ropes the text gives it, and one without work hangs loose.
    if (!phone) {
      await to(page, '.rigging'); await page.waitForSelector('.rigging.is-running');
      const python = page.locator('[data-tool]').filter({ has: page.locator('.tool-name', { hasText: /^Python$/ }) }), many = (await python.getAttribute('data-refs')).split('|').length;
      await python.locator('.tool-name').focus(); await page.waitForFunction(n => document.querySelector('.rigging').dataset.taut === String(n), many, { timeout: 60000 });
      assert.equal(await page.locator('[data-hold].is-lit').count(), many);
      await page.locator('[data-tool][data-refs=""] .tool-name').first().focus(); await page.waitForFunction(() => document.querySelector('.rig-note').textContent);
    }

    // Index entries lead somewhere that exists.
    for (const href of await page.locator('.toolkit a, .rail a, .contents nav a').evaluateAll(as => as.map(a => a.hash))) assert.equal(await page.locator(href).count(), 1, `dead link ${href}`);

    // Contact.
    await to(page, '.email');
    assert.equal(await page.locator('a[href^="tel:"]').count(), 0);
    await page.locator('.phone-toggle').click(); assert.equal(await page.locator('a[href^="tel:"]').count(), 2);
    await page.locator('.phone-toggle').click(); assert.equal(await page.locator('a[href^="tel:"]').count(), 0);
    await page.locator('#copy-email').click();
    await page.waitForFunction(() => document.querySelector('#copy-status').textContent);
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'shay04817@gmail.com');
    assert.equal(await page.locator('[data-language]').first().getAttribute('href'), `${prefix}/en/#contact`);
    assert((await (await context.request.get(`${base}/assets/ShayChen_CV.pdf`)).body()).equals(pdfFile), 'published CV differs from source');

    // The paper sheet is painted on the canvas, which axe cannot see, so it is checked on the CSS fallback paper.
    await page.evaluate(() => { document.querySelector('.map').style.background = '#E1DCD0'; document.body.style.background = '#06070A'; document.querySelectorAll('[data-enter]').forEach(e => e.classList.add('is-in')); document.activeElement.blur(); document.querySelectorAll('.seal').forEach(e => e.classList.add('is-struck')); scrollTo({ top: 0, behavior: 'instant' }); });
    await page.waitForTimeout(3500);
    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    assert.deepEqual(a11y.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`), [], name);
    assert.deepEqual(problems.filter(p => !/Content Security Policy/.test(p)), [], name);
    await context.close();
    console.log(`ok ${name}`);
  }

  // Still readable with reduced motion, and with no script at all.
  if (wanted('plain')) for (const options of [{ reducedMotion: 'reduce' }, { javaScriptEnabled: false }]) {
    const { context, page } = await open('en', { viewport: { width: 360, height: 740 }, ...options });
    await page.waitForTimeout(1200);
    assert(await page.locator('.hero-role p').isVisible());
    assert(await page.locator('#abstract h2').isVisible());
    assert.equal(await page.evaluate(() => document.querySelector('.voyage').offsetHeight - innerHeight < 40), true, 'nobody scrolls through an empty sequence');
    assert(await page.locator('.seal-face').first().evaluate(e => getComputedStyle(e).opacity) === '1', 'seals must be printed without script');
    assert.equal(await page.locator('.card').evaluateAll(cards => cards.every(c => Number(getComputedStyle(c).opacity) === 1 && c.offsetHeight > 80)), true, 'every award stands on the page without the film');
    if (options.reducedMotion) {
      const frames = await page.evaluate(async () => { const c = document.querySelector('#sea'); const a = c.dataset.frames; await new Promise(r => setTimeout(r, 600)); return [a, c.dataset.frames]; });
      assert.equal(frames[0], frames[1], 'the sea must hold still');
    } else assert(await page.locator('.wordmark').isVisible());
    await context.close();
    console.log('ok', JSON.stringify(options));
  }

  // Two laps thin the name and slide back; the third leaves nothing. Counted, not judged. Scrolling back returns it.
  if (wanted('erasure')) {
    const context = await browser.newContext({ viewport: { width: 960, height: 600 } }), page = await context.newPage();
    await page.addInitScript(() => new MutationObserver((_, o) => { const c = document.querySelector('#sea'); if (c) { c.dataset.lock = 1; o.disconnect(); } }).observe(document, { childList: true, subtree: true }));
    await page.goto(`${base}/en/`); await page.waitForSelector('html.sea-signed', { timeout: 120000 }); await page.waitForFunction(() => document.querySelector('#sea').dataset.reel, null, { timeout: 60000 });
    const box = await page.locator('.letters').boundingBox(), length = await page.evaluate(() => document.querySelector('.voyage').offsetHeight - innerHeight * 2.6);
    const left = async s => {
      await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), s * length); await page.waitForTimeout(9000);
      const { data } = await sharp(await page.screenshot()).extract({ left: Math.round(box.x), top: Math.round(box.y + box.height * .30), width: Math.round(box.width * .78), height: Math.round(box.height * .55) }).greyscale().raw().toBuffer({ resolveWithObject: true });
      return data.reduce((n, v) => n + (v > 168), 0);
    };
    const whole = await left(.03), once = await left(.172) / whole, twice = await left(.318) / whole, gone = await left(.47) / whole, back = await left(.03) / whole;
    console.log('   name left after each wave', { once: +once.toFixed(2), twice: +twice.toFixed(2), gone: +gone.toFixed(3), back: +back.toFixed(2) });
    assert(once < .97 && once > .5, `first lap leaves ${once}`); assert(twice < once - .1 && twice > .15, `second lap leaves ${twice}`); assert(gone < .02, `third wave leaves ${gone}`); assert(Math.abs(back - 1) < .12, `scrolling back returns ${back}`);
    await context.close(); console.log('ok erasure');
  }

  // The camera leaves from exactly where the flat sea was: same still frame through both programs.
  if (wanted('first')) {
    const still = async force => {
      const context = await browser.newContext({ viewport: { width: 640, height: 400 }, reducedMotion: 'reduce' }), page = await context.newPage();
      await page.addInitScript(force => new MutationObserver((_, o) => { const c = document.querySelector('#sea'); if (c) { c.dataset.lock = 1; if (force) c.dataset.force = 'film'; o.disconnect(); } }).observe(document, { childList: true, subtree: true }), force);
      await page.goto(`${base}/en/`); await page.waitForSelector('html.sea-lettered'); await page.waitForTimeout(3000);
      const shot = await page.screenshot(); await context.close();
      return sharp(shot).removeAlpha().raw().toBuffer();
    };
    const [flat, filmed] = [await still(false), await still(true)];
    const drift = flat.reduce((sum, v, i) => sum + Math.abs(v - filmed[i]), 0) / flat.length;
    assert(drift < 2, `first frame of the shot differs from the sea by ${drift.toFixed(2)}/255`);
    console.log(`ok first frame, mean difference ${drift.toFixed(3)}/255`);
  }

  // The first drop: it holds the page while things load, hands over to the sea, falls once a visit, and never traps anyone.
  if (wanted('drop')) {
    const context = await browser.newContext({ viewport: { width: 640, height: 400 } }), steeping = p => p.evaluate(() => document.documentElement.classList.contains('steeping'));
    const seen = (p, q) => p.locator(q).evaluate(e => Number(getComputedStyle(e).opacity));
    let page = await context.newPage(), let_go; const held = new Promise(r => { let_go = r; });
    await page.route('**/_astro/*.js', async r => { await held; await r.continue(); });
    await page.goto(`${base}/en/`, { waitUntil: 'commit' }); await page.waitForSelector('.blot'); await page.waitForTimeout(1500);
    assert.equal(await steeping(page), true); assert.equal(await seen(page, '.blot'), 1, 'the drop falls without the script'); assert.equal(await seen(page, '.hero-foot'), 0, 'words wait for the ink');
    let_go(); await page.waitForSelector('html.soaking'); await page.waitForSelector('html:not(.steeping)', { timeout: 90000, state: 'attached' });
    assert.equal(await page.locator('.steep').count(), 0); assert(await seen(page, '.hero-foot') > .9);
    await page.goto(`${base}/zh/`); assert.equal(await steeping(page), false, 'once a visit'); await context.close();

    const direct = await browser.newContext({ viewport: { width: 640, height: 400 } }); page = await direct.newPage();
    await page.goto(`${base}/en/#works`); assert.equal(await steeping(page), false, 'a link to a chapter opens on it'); await direct.close();

    const lost = await browser.newContext({ viewport: { width: 640, height: 400 } }); page = await lost.newPage(); await page.route('**/_astro/*.js', r => r.abort());
    await page.goto(`${base}/en/`); await page.waitForTimeout(15600);
    assert.equal(await seen(page, '.steep'), 0, 'the paper goes by itself'); assert.equal(await seen(page, '.hero-foot'), 1); await lost.close();

    const flat = await browser.newContext({ viewport: { width: 640, height: 400 } }); page = await flat.newPage();
    await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind === 'webgl2' ? null : get.call(this, kind, ...rest); }; });
    await page.goto(`${base}/en/`); await page.waitForSelector('html:not(.steeping)', { timeout: 5000, state: 'attached' });
    assert(await page.locator('.wordmark').isVisible()); assert(await page.locator('.hero-role p').isVisible()); await flat.close();
    console.log('ok drop');
  }
} finally { await browser.close(); }
