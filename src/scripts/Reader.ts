import { calm } from './stage';

const texts: Record<string, () => Promise<{ default: string }>> = { will: () => import('../papers/will.html?raw'), degree: () => import('../papers/degree.html?raw') };

/** A hand scroll. The text runs in columns to the right, and the paper is pulled past the reader one width at a time. */
export default function reader(link: HTMLAnchorElement) {
  const box = document.querySelector<HTMLElement>('[data-reader]')!, get = <T extends HTMLElement>(q: string) => box.querySelector<T>(q)!;
  const sheet = get('.sheet'), text = get('.text'), gloss = get('.gloss'), place = get('[data-place]'), line = get('.reader-line i'), contents = get<HTMLDetailsElement>('details'), list = get('details ol'), back = get<HTMLButtonElement>('[data-back]'), on = get<HTMLButtonElement>('[data-on]');
  let step = 1, pages = 1, pad = 40, moving = 0, opener: HTMLElement | null = null, ready = false;
  const page = () => Math.min(pages - 1, Math.round(sheet.scrollLeft / step));

  function measure(keep = true) {
    if (box.hidden) return;
    const was = keep && pages > 1 ? sheet.scrollLeft / Math.max(1, step * (pages - 1)) : 0, width = sheet.clientWidth, count = width > 1240 ? 3 : width > 760 ? 2 : 1;
    pad = Math.round(Math.max(24, Math.min(84, width * .055))); const gap = Math.round(pad * (count > 1 ? 1.15 : 2)), column = Math.floor((width - pad * 2 - gap * (count - 1)) / count);
    text.style.cssText = `padding:0 ${pad}px;column-width:${column}px;column-gap:${gap}px;width:${width}px`;
    step = width - pad * 2 + gap; pages = Math.max(1, Math.ceil((text.scrollWidth - pad * 2 + gap - 2) / step)); // The last page may hold one short column; the paper still runs its full width, so it can be pulled to the end.
    sheet.style.setProperty('--end', `${(pages - 1) * step + width - 1}px`); sheet.scrollLeft = Math.round(was * (pages - 1)) * step; show();
  }
  function show() {
    const now = page(); place.textContent = `${now + 1} ${box.dataset.of} ${pages}`; line.style.transform = `scaleX(${pages > 1 ? sheet.scrollLeft / (step * (pages - 1)) : 1})`;
    back.disabled = now === 0; on.disabled = now >= pages - 1; box.dataset.page = String(now + 1); box.dataset.pages = String(pages);
  }
  /** Paper has weight: it starts slowly and settles. */
  function turn(to: number) {
    const from = sheet.scrollLeft, goal = Math.max(0, Math.min(pages - 1, to)) * step, start = performance.now(), length = calm.matches ? 0 : Math.min(1500, 780 + Math.abs(goal - from) / step * 130), mine = ++moving; gloss.hidden = true;
    const move = (t: number) => { if (mine !== moving) return; const k = length ? Math.min(1, (t - start) / length) : 1; sheet.scrollLeft = from + (goal - from) * (k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2); if (k < 1) requestAnimationFrame(move); };
    requestAnimationFrame(move);
  }
  const find = (el: Element) => Math.floor((el.getBoundingClientRect().left - sheet.getBoundingClientRect().left + sheet.scrollLeft - pad + 4) / step);
  function close(focus = true) { box.classList.remove('is-open'); const done = () => { if (!box.classList.contains('is-open')) box.hidden = true; }; if (calm.matches) done(); else setTimeout(done, 1000); if (focus) opener?.focus({ preventScroll: true }); opener?.closest('.paper')?.classList.remove('is-reading'); delete box.dataset.paper; }

  async function open(from: HTMLAnchorElement) {
    const id = from.dataset.read!; if (box.dataset.paper === id) { sheet.focus(); return; }
    let html: string; try { html = (await texts[id]()).default; } catch { location.href = from.href; return; }
    const article = from.closest('.paper')!; document.querySelector('.paper.is-reading')?.classList.remove('is-reading'); article.classList.add('is-reading');
    box.classList.remove('is-open'); box.hidden = false; box.dataset.paper = id; opener = from; gloss.hidden = true; contents.open = false; article.after(box);
    text.innerHTML = html; get('.reader-title').textContent = article.querySelector('h3')!.textContent;
    list.replaceChildren(...Array.from(text.querySelectorAll('h2'), h => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = h.textContent; b.addEventListener('click', () => { contents.open = false; turn(find(h)); sheet.focus({ preventScroll: true }); }); li.append(b); return li; }));
    if (!ready) { ready = true; wire(); }
    pages = 1; sheet.scrollLeft = 0; measure(false); document.fonts?.ready.then(() => measure());
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-open')));
    box.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); sheet.focus({ preventScroll: true });
  }
  function wire() {
    new ResizeObserver(() => measure()).observe(sheet);
    // The chapter marks at the edge would sit on the paper, so they step back while it is being read.
    new IntersectionObserver(([e]) => document.documentElement.classList.toggle('is-unrolled', e.isIntersecting), { rootMargin: '-45% 0px -45% 0px' }).observe(sheet);
    sheet.addEventListener('scroll', show, { passive: true });
    sheet.addEventListener('pointerdown', () => { moving++; });
    back.addEventListener('click', () => turn(page() - 1)); on.addEventListener('click', () => turn(page() + 1)); get('[data-close]').addEventListener('click', () => close());
    sheet.addEventListener('keydown', e => { const to = ({ ArrowRight: page() + 1, PageDown: page() + 1, ArrowLeft: page() - 1, PageUp: page() - 1, Home: 0, End: pages - 1 } as Record<string, number>)[e.key]; if (to === undefined || (e.target as Element).closest('a')) return; e.preventDefault(); turn(to); });
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!gloss.hidden) gloss.hidden = true; else if (contents.open) contents.open = false; else close(); });
    // A note is brought to the reader, in the red of a commentator's brush, instead of sending the reader to the note.
    text.addEventListener('click', e => { const a = (e.target as Element).closest<HTMLAnchorElement>('a.ref'); if (!a) { gloss.hidden = true; return; } e.preventDefault(); const note = text.querySelector(a.hash)!; gloss.innerHTML = `<b>${a.textContent}</b> ${note.innerHTML}`; gloss.hidden = false; });
  }
  document.querySelectorAll<HTMLAnchorElement>('[data-read]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); void open(a); }));
  void open(link);
}
