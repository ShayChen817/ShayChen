import { sitePath } from '../lib/url';
import { writeName } from './WriteName';
import { initTide } from './TideTransition';
import { initNameCurrent } from './NameCurrent';
import { initJournalLight } from './JournalLight';
initTide();
writeName();
initNameCurrent();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const journal = document.querySelector<HTMLElement>('.journal-body');
if (journal) {
  initJournalLight(journal);
  const backgrounds = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) target.classList.toggle('is-visible', isIntersecting);
  });
  document.querySelectorAll('.journal-waterline').forEach(el => backgrounds.observe(el));
  window.addEventListener('pagehide', event => {
    if (!event.persisted) backgrounds.disconnect();
  }, { once: true });

  // Seals already on screen at load stay printed; the rest are stamped as their chapter arrives.
  if (!reducedMotion.matches) {
    const pending = Array.from(document.querySelectorAll<HTMLElement>('.section-seal')).filter(seal => seal.getBoundingClientRect().top >= innerHeight);
    pending.forEach(seal => seal.classList.add('is-armed'));
    let queued = false;
    const check = () => {
      queued = false;
      for (let i = pending.length - 1; i >= 0; i--) {
        if (pending[i].getBoundingClientRect().top > innerHeight * .72) continue;
        pending[i].classList.replace('is-armed', 'is-stamped');
        pending.splice(i, 1);
      }
      if (!pending.length) removeEventListener('scroll', onStampScroll);
    };
    const onStampScroll = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    if (pending.length) addEventListener('scroll', onStampScroll, { passive: true });
  }

  // Ink drops on bare paper, loaded after first paint.
  const startInk = () => import('./InkDrop').then(({ initInkDrop }) => {
    const footer = document.querySelector<HTMLElement>('footer');
    initInkDrop(footer ? [journal, footer] : [journal]);
  }).catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(startInk, { timeout: 2000 }); else setTimeout(startInk, 1200);
}

const hero = document.querySelector<HTMLElement>('.hero');
const menu = document.querySelector<HTMLDetailsElement>('#site-index');
const summary = menu?.querySelector('summary');
const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'));
const heading = document.querySelector<HTMLElement>('.running-section');
const progress = document.querySelector<HTMLElement>('.reading-progress');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function keepSection() {
  const hash = location.hash || '';
  document.querySelectorAll<HTMLAnchorElement>('[data-language]').forEach(a => { a.href = sitePath(`/${a.dataset.language}/${hash}`); });
}
keepSection(); window.addEventListener('hashchange', keepSection);

let scheduled = false;
function onScroll() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    const total = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.transform = `scaleX(${total > 0 ? scrollY / total : 0})`;
    let current: HTMLElement | undefined;
    for (const section of sections) { if (section.getBoundingClientRect().top <= innerHeight * .42) current = section; }
    if (heading) heading.textContent = current ? `§ ${sections.indexOf(current)} / ${current.dataset.section}` : 'ENGINEER & GUITARIST';
    document.querySelectorAll<HTMLAnchorElement>('[data-language]').forEach(a => {a.href = sitePath(`/${a.dataset.language}/${current ? '#' + current.id : ''}`);});
  });
}
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

menu?.addEventListener('toggle', () => {
  document.body.classList.toggle('index-open', menu.open);
  for (const el of document.querySelectorAll<HTMLElement>('main, footer')) el.inert = menu.open;
  summary?.setAttribute('aria-expanded', String(menu.open));
});
menu?.querySelectorAll<HTMLAnchorElement>('.index-panel a').forEach(link => link.addEventListener('click', () => {
  menu.open = false;
  const target = document.querySelector<HTMLElement>(link.hash);
  // Wait until the native details toggle removes inert before focusing the destination.
  requestAnimationFrame(() => { if (target) {target.inert = false; target.tabIndex = -1; target.focus({ preventScroll:true });} });
}));
document.addEventListener('keydown', event => {
  if (!menu?.open) return;
  if (event.key === 'Escape') { menu.open = false; summary?.focus(); }
  if (event.key === 'Tab') {
    const controls = Array.from(menu.querySelectorAll<HTMLElement>('summary, a[href]'));
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
});

// Native details preserve readable, useful project notes without JavaScript.
function openProjectHash() {
  const id = location.hash.slice(1);
  if (!id.startsWith('project-')) return;
  const detail = document.getElementById(id);
  if (detail instanceof HTMLDetailsElement) detail.open = true;
}
document.querySelectorAll<HTMLAnchorElement>('a[href^="#project-"]').forEach(a => a.addEventListener('click', () => {
  const detail = document.getElementById(a.hash.slice(1));
  if (detail instanceof HTMLDetailsElement) detail.open = true;
}));
window.addEventListener('hashchange', openProjectHash); openProjectHash();

const copy = document.querySelector<HTMLButtonElement>('#copy-email');
if (copy) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const status = document.querySelector<HTMLElement>('#copy-status');
    try { await navigator.clipboard.writeText(copy.dataset.email || ''); if (status) status.textContent = copy.dataset.success || 'Copied'; }
    catch { if (status) status.textContent = copy.dataset.error || 'Please select and copy the email.'; }
  });
}

// Animate the original ink photograph after the initial page paint on both pointer types.
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
if (hero && !reduced.matches) {
  window.setTimeout(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#ink-canvas');
    if (canvas && !reduced.matches) import('./InkShader').then(({ initInk }) => initInk(canvas, hero)).catch(() => {});
  }, finePointer.matches ? 650 : 1400);
}
// Ease desktop wheel input without taking ownership of touch or keyboard scrolling.
if (hero && !reduced.matches && finePointer.matches) {
  window.setTimeout(async () => {
    if (matchMedia('(pointer:fine)').matches) {
      const { default: Lenis } = await import('lenis');
      const lenis = new Lenis({ autoRaf: true, duration:.85, anchors:true, smoothWheel:true });
      const stopForPreference = () => { if (reduced.matches) lenis.destroy(); };
      reduced.addEventListener('change', stopForPreference);
      menu?.addEventListener('toggle', () => { if (menu.open) lenis.stop(); else lenis.start(); });
      window.addEventListener('pagehide', () => lenis.destroy(), { once:true });
    }
  }, 900);
}
