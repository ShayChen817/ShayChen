type Passage = { text: string; context: string; href: string; label: string };
const NEEDED = .6;
const stop = new Set("a an the of in on at to for and or is are was were be been do does did has have had with from by as it its this that what which who whom where when why how he his him they their you your i me my we shay chen shay's any some there tell about can used use".split(' '));
const roots: Record<string, string> = { built: 'build', building: 'build', builds: 'build', named: 'name', names: 'name', naming: 'name', live: 'base', lives: 'base', living: 'base', located: 'base', based: 'base', studying: 'study', studies: 'study', student: 'study', plays: 'play', playing: 'play', played: 'play', guitarist: 'guitar', won: 'prize', win: 'prize', award: 'prize', awards: 'prize', prizes: 'prize' };
const stopCJK = /[的了是在有吗呢吧啊么什哪里谁怎为何请问和与及也都就这那个他她它我你您会能]|陈乐涵/g;

/** English words by stem, Chinese by overlapping pairs. */
function terms(text: string) {
  const out: string[] = [];
  for (const w of text.toLowerCase().match(/[a-z][a-z0-9+.'-]*[a-z0-9+]|[a-z0-9]+/g) || []) {
    if (stop.has(w)) continue;
    out.push(roots[w] || w.replace(/'s$/, '').replace(/(?<=[a-z]{3})(ies)$/, 'y').replace(/(?<=[a-z]{3})s$/, ''));
  }
  for (const run of text.replace(stopCJK, ' ').match(/[\u4e00-\u9fff]+/g) || []) for (let i = 0; i < Math.max(1, run.length - 1); i++) out.push(run.slice(i, i + 2));
  return out;
}

/** The answer is always a passage from this page, or nothing. */
export default function gate(root: HTMLElement) {
  const passages: Passage[] = JSON.parse(root.querySelector('script')!.textContent!);
  const bags = passages.map(p => new Set(terms(`${p.text} ${p.context}`)));
  const seen = new Map<string, number>();
  bags.forEach(bag => bag.forEach(t => seen.set(t, (seen.get(t) || 0) + 1)));
  // A question that names a project or an employer may only be answered from passages about it.
  const names = new Set(terms(root.dataset.names!));
  const weight = (t: string) => Math.log(1 + passages.length / (seen.get(t) || .5));

  const form = root.querySelector('form')!, input = root.querySelector('input')!;
  const part = (n: string) => root.querySelector<HTMLElement>(`[data-${n}]`)!;
  const verdict = part('verdict'), quote = part('quote'), source = part('source') as HTMLAnchorElement, found = part('found'), meter = part('meter');

  function ask(question: string) {
    const q = [...new Set(terms(question))];
    if (!q.length) return;
    const total = q.reduce((s, t) => s + weight(t), 0);
    const named = q.filter(t => names.has(t));
    let best = -1, top = 0;
    bags.forEach((bag, i) => {
      if (!named.every(t => bag.has(t))) return;
      const own = new Set(terms(passages[i].text));
      const cover = q.reduce((s, t) => s + (bag.has(t) ? weight(t) : 0), 0) / total;
      const rank = cover + q.filter(t => own.has(t)).length * .02 - passages[i].text.length * 1e-5;
      if (rank > top) { top = rank; best = i; }
    });
    const cover = best < 0 ? 0 : q.reduce((s, t) => s + (bags[best].has(t) ? weight(t) : 0), 0) / total;
    const pass = cover >= NEEDED, p = passages[Math.max(0, best)];
    root.dataset.state = pass ? 'released' : 'withheld';
    verdict.textContent = pass ? root.dataset.released! : root.dataset.withheld!;
    quote.textContent = pass ? p.text : root.dataset.why!;
    source.hidden = !pass; if (pass) { source.href = p.href; source.textContent = `${root.dataset.sourceLabel}: ${p.label}`; }
    found.textContent = `${Math.round(cover * 100)}%`;
    meter.style.transform = `scaleX(${cover.toFixed(3)})`;
  }
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
  root.querySelectorAll<HTMLButtonElement>('[data-ask]').forEach(b => b.addEventListener('click', () => { input.value = b.textContent!.trim(); ask(input.value); }));
  form.hidden = false;
  const first = root.querySelector<HTMLButtonElement>('[data-ask]')!;
  input.value = first.textContent!.trim(); ask(input.value);
}
