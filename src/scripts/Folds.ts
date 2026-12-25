/** The long roles show a headline and open under the pointer. A tap, a key or a link to the role holds them open until the mouse leaves it or reaches another. */
const over = new Set<HTMLElement>(), held = new Set<HTMLElement>(), closing = new Map<HTMLElement, () => void>();
const jobs = Array.from(document.querySelectorAll<HTMLElement>('.job')).filter(job => job.querySelector('.job-more'));
let travelling = false;

function show(job: HTMLElement) {
  const open = over.has(job) || held.has(job);
  if (open === job.classList.contains('is-open')) return;
  closing.get(job)?.();
  // Closing above the pointer must not pull what is being read out from under it.
  if (!open && job.getBoundingClientRect().bottom <= pointerY) keepBelowStill(job);
  job.classList.toggle('is-open', open);
  job.querySelector('.job-toggle')!.setAttribute('aria-expanded', String(open));
}
function keepBelowStill(job: HTMLElement) {
  const root = document.documentElement;
  let height = job.offsetHeight;
  const settle = () => { const now = job.offsetHeight; if (now !== height) scrollBy({ top: now - height, behavior: 'instant' }); height = now; };
  const watch = new ResizeObserver(settle), ended = (e: TransitionEvent) => { if (e.propertyName === 'grid-template-rows') stop(); };
  const stop = () => { settle(); watch.disconnect(); clearTimeout(timer); job.removeEventListener('transitionend', ended); closing.delete(job); if (!closing.size) root.style.overflowAnchor = ''; };
  const timer = setTimeout(stop, 3000);
  job.addEventListener('transitionend', ended);
  closing.set(job, stop); root.style.overflowAnchor = 'none'; watch.observe(job);
}

let pointerY = 0;
for (const job of jobs) {
  let timer = 0;
  job.addEventListener('pointerenter', e => {
    if (e.pointerType === 'touch') return;
    clearTimeout(timer); timer = window.setTimeout(() => { 
      if (travelling || !job.matches(':hover')) return;
      pointerY = e.clientY; over.add(job); show(job);
      for (const other of [...held]) if (other !== job) { held.delete(other); show(other); }
    }, 110);
  });
  job.addEventListener('pointerleave', e => {
    if (e.pointerType === 'touch') return;
    clearTimeout(timer); pointerY = e.clientY;
    if (!travelling) { over.delete(job); held.delete(job); show(job); }
  });
  job.querySelector('.job-toggle')!.addEventListener('click', () => { if (!held.delete(job)) held.add(job); show(job); });
}

/** A jump within the page passes over roles on its way; nothing opens or closes until it lands. */
function arrive() {
  if (!travelling) return;
  travelling = false; clearTimeout(limit); pointerY = innerHeight / 2;
  for (const job of jobs) { if (job.matches(':hover')) over.add(job); else over.delete(job); show(job); }
}
let limit = 0;
const hold = (hash: string) => { const job = jobs.find(j => `#${j.id}` === hash); if (job) { held.clear(); held.add(job); show(job); } };
document.addEventListener('click', e => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link) return;
  travelling = true; clearTimeout(limit); limit = window.setTimeout(arrive, 2500); hold(link.hash);
});
addEventListener('scrollend', arrive);
hold(location.hash);
