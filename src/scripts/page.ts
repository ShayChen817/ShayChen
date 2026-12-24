import { sitePath } from '../lib/url';
import { startSea, scene } from '../sea/Sea';
import { giveUp } from '../sea/drop';
import './Folds';

const $ = <T extends Element>(q: string, from: ParentNode = document) => from.querySelector<T>(q);
const canvas = $<HTMLCanvasElement>('#sea');
const letters = $<HTMLElement>('.letters');
/** Without WebGL the lettering is a picture. It is only fetched when it is needed. */
function plainName() { if (!letters || $('.wordmark', letters)) return; letters.append(Object.assign(new Image(2119, 521), { className: 'wordmark', alt: '', src: letters.dataset.fallback! })); }
const noFilm = () => { giveUp(); document.documentElement.classList.remove('film'); $('.awards')?.classList.remove('is-staged'); plainName(); };
addEventListener('sea-nameless', plainName);
// The awards stage takes its full length straight away, so nothing below it moves when its script arrives.
const stageAwards = (on: boolean) => $('.awards')?.classList.toggle('is-staged', on);
if (document.documentElement.classList.contains('film')) stageAwards(true);
if (canvas) startSea(canvas, letters, prepare).then(ok => { if (!ok) noFilm(); }, noFilm); else noFilm();

// Instruments load when they are about to be seen, so the first screen carries only the sea.
const instruments: Record<string, () => Promise<{ default: (root: HTMLElement) => void }>> = {
  lineage: () => import('./Lineage'), seal: () => import('./Seal'), gate: () => import('./Gate'),
  strings: () => import('./Strings'), erosion: () => import('./Erosion'), field: () => import('./Field'), board: () => import('./Board'),
  record: () => import('./Record'), gild: () => import('./Gild'), rigging: () => import('./Rigging'), frontis: () => import('./Frontis'),
};
const made = new Set<Element>();
async function make(el: HTMLElement) {
  if (made.has(el)) return;
  made.add(el); near.unobserve(el);
  try { (await instruments[el.dataset.instrument!]()).default(el); el.classList.add('is-running'); }
  catch { if (el.classList.contains('awards')) stageAwards(false); }
}
const near = new IntersectionObserver(entries => {
  for (const { isIntersecting, target } of entries) if (isIntersecting) void make(target as HTMLElement);
}, { rootMargin: '60% 0px' });
document.querySelectorAll('[data-instrument]').forEach(el => near.observe(el));

let touched = 0;
addEventListener('scroll', () => { touched = performance.now(); }, { passive: true });
/** A moment when nobody is scrolling and the page has nothing else to do. */
async function quiet() {
  do await new Promise<void>(r => { if ('requestIdleCallback' in window) requestIdleCallback(() => r(), { timeout: 1000 }); else setTimeout(r, 200); });
  while (performance.now() - touched < 400);
}
/**
 * Builds every instrument before it is scrolled to, one at a time: behind the paper on a first visit, otherwise in quiet moments.
 * Whoever gets somewhere sooner still finds it built on arrival, by the observer above.
 */
async function prepare(behindPaper: boolean) {
  const all = Array.from(document.querySelectorAll<HTMLElement>('[data-instrument]'));
  await Promise.all(all.map(el => instruments[el.dataset.instrument!]().catch(() => null)));
  for (const el of all) { await (behindPaper ? new Promise(r => setTimeout(r)) : quiet()); await make(el); }
  // Photographs are fetched and decoded ahead as well, but never in the way of the opening.
  setTimeout(async () => { for (const img of document.querySelectorAll<HTMLImageElement>('img[loading=lazy]')) { await quiet(); img.loading = 'eager'; await img.decode().catch(() => {}); } }, 5000);
}

// The essays and the reader arrive with the first click on either.
document.querySelectorAll<HTMLAnchorElement>('[data-read]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.dataset.bound) return; e.preventDefault(); document.querySelectorAll<HTMLElement>('[data-read]').forEach(b => { b.dataset.bound = '1'; }); import('./Reader').then(m => m.default(a)).catch(() => { location.href = a.href; }); }));

const header = $<HTMLElement>('.masthead')!;
const menu = $<HTMLDetailsElement>('.contents')!;
const rail = Array.from(document.querySelectorAll<HTMLAnchorElement>('.rail a'));
const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'));
const languages = document.querySelectorAll<HTMLAnchorElement>('[data-language]');
const awards = $<HTMLElement>('.awards')!, cut = $<HTMLElement>('[data-slit]')!, shore = $<HTMLElement>('[data-dawn]')!, slit = $<HTMLElement>('.slit')!;
const clamp = (v: number) => Math.max(0, Math.min(1, v)), ease = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const root = document.documentElement;
let lastY = scrollY, queued = false, shut = 0, here = -2;
/** Where things are on the page. Read when the layout changes, not on every scroll. */
let tops: number[] = [], gold = { top: 0, bottom: 0 }, hitTop = 0, shoreTop = 0;
function survey() {
  const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
  tops = sections.map(top); gold = { top: top(awards), bottom: top(awards) + awards.offsetHeight }; hitTop = top(cut); shoreTop = top(shore);
}
/** How each chapter is cut to the next. Positions are measured in screens from the top. */
function direct() {
  const h = innerHeight, y = scrollY, hit = (hitTop - y) / h;
  // House lights down for the awards, and up again after them.
  scene.gild = Math.min(ease((h * .82 - gold.top + y) / (h * .62)), ease((gold.bottom - y - h * .28) / (h * .52)));
  if (scene.gild < .04) scene.lamp = null;
  // The frame closes to a line on the last award and opens on the first chord.
  const close = ease((1.02 - hit) / .34), open = ease((.50 - hit) / .34), before = shut; shut = close * (1 - open);
  if (shut !== before) slit.style.setProperty('--shut', shut.toFixed(4)); slit.classList.toggle('is-on', shut > .001);
  if (before > .97 && hit < .50 && !slit.classList.contains('is-struck')) slit.classList.add('is-struck');
  if (hit > 1.05 || hit < -.4) slit.classList.remove('is-struck');
  scene.dawn = ease((h * .85 - shoreTop + y) / (h * 1.05));
}
function onScroll() {
  queued = false; direct();
  const y = scrollY;
  if (Math.abs(y - lastY) > 6) { header.classList.toggle('is-away', y > lastY && y > 160 && !menu.open); lastY = y; }
  root.classList.toggle('is-ashore', tops[0] - y < innerHeight * .6);
  const at = tops.findLastIndex(top => top - y <= innerHeight * .45);
  if (at === here) return;
  here = at; const current = sections[at];
  rail.forEach(a => { if (current && a.hash === `#${current.id}`) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  languages.forEach(a => { a.href = sitePath(`/${a.dataset.language}/${current ? '#' + current.id : ''}`); });
}
const follow = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', follow, { passive: true });
new ResizeObserver(() => { survey(); follow(); }).observe(document.body);
survey(); onScroll();
header.addEventListener('focusin', () => header.classList.remove('is-away'));

document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; $<HTMLElement>('summary', menu)?.focus(); } });
document.addEventListener('pointerdown', e => { if (menu.open && !menu.contains(e.target as Node)) menu.open = false; });
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { menu.open = false; }));

const copy = $<HTMLButtonElement>('#copy-email');
if (copy) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const status = $<HTMLElement>('#copy-status')!;
    try { await navigator.clipboard.writeText(copy.dataset.email!); status.textContent = copy.dataset.success!; }
    catch { status.textContent = copy.dataset.error!; }
  });
}

// Entrances happen once. If anything here fails, the class that hides them is taken away again.
try {
  const arrive = new IntersectionObserver(entries => {
    for (const { isIntersecting, target, boundingClientRect } of entries) {
      if (!isIntersecting && boundingClientRect.top > 0) continue;
      arrive.unobserve(target);
      const el = target as HTMLElement;
      // The seal strikes after the title beside it has arrived.
      if (el.classList.contains('seal')) setTimeout(() => {
        el.classList.add('is-struck');
        const r = el.getBoundingClientRect();
        if (r.top > 0 && r.top < innerHeight) dispatchEvent(new CustomEvent('ink-drop', { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, weight: .10, red: .16 } }));
      }, 530);
      else el.classList.add('is-in');
    }
  }, { rootMargin: '0px 0px -16% 0px' });
  if (root.classList.contains('armed')) document.querySelectorAll('.seal,[data-enter]').forEach(el => arrive.observe(el));
} catch { root.classList.remove('armed'); }

// The seal is pressed when the name is finished, and it bleeds a little.
const chop = $<HTMLElement>('.hero-cv')!;
const bleed = (red: number) => { const r = chop.getBoundingClientRect(); if (r.bottom > 0) dispatchEvent(new CustomEvent('ink-drop', { detail: { x: r.left + r.width * .5, y: r.top + r.height * .62, weight: .16, red } })); };
addEventListener('sea-signed', () => setTimeout(() => bleed(.62), 190), { once: true });
chop.addEventListener('click', () => bleed(.8));
// Picked up, it leans towards the pointer and lets one drop of cinnabar go.
if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
  chop.addEventListener('pointerenter', () => bleed(.5));
  chop.addEventListener('pointermove', e => {
    const r = chop.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    chop.style.setProperty('--lean-x', `${(-y * 22).toFixed(1)}deg`); chop.style.setProperty('--lean-y', `${(x * 26).toFixed(1)}deg`);
  }, { passive: true });
  chop.addEventListener('pointerleave', () => { chop.style.removeProperty('--lean-x'); chop.style.removeProperty('--lean-y'); });
}

// The months a stroke covers darken with it.
const months = Array.from(document.querySelectorAll<HTMLElement>('[data-month]'));
document.querySelectorAll<HTMLElement>('.stroke-row').forEach(row => {
  const show = (on: boolean) => months.forEach((m, i) => m.classList.toggle('is-lit', on && i + 1 >= Number(row.dataset.from) && i + 1 < Number(row.dataset.to)));
  row.addEventListener('pointerenter', () => show(true)); row.addEventListener('pointerleave', () => show(false)); row.addEventListener('focus', () => show(true)); row.addEventListener('blur', () => show(false));
});

// Brand light follows the pointer inside a row; icons leave a ring in the water.
if (matchMedia('(hover:hover)').matches) {
  document.querySelectorAll<HTMLElement>('.job').forEach(row => row.addEventListener('pointermove', e => {
    const r = row.getBoundingClientRect();
    row.style.setProperty('--x', `${e.clientX - r.left}px`); row.style.setProperty('--y', `${e.clientY - r.top}px`);
  }, { passive: true }));
  document.querySelectorAll<HTMLElement>('.links a').forEach(a => a.addEventListener('pointerenter', () => {
    const r = a.getBoundingClientRect();
    dispatchEvent(new CustomEvent('ink-drop', { detail: { x: r.left + 9, y: r.top + r.height / 2, weight: .12 } }));
  }));
}
