const root = document.documentElement;
/** Seconds from the first wet edge to a page without paper. */
const LENGTH = 2.8;

/** Takes the paper away without the sea: no WebGL, or the sea could not start. */
export function giveUp() {
  if (!root.classList.contains('steeping')) return;
  root.classList.add('surfaced', 'is-dry');
  setTimeout(clear, 900);
}
function clear() {
  document.querySelector('.steep')?.remove();
  root.classList.remove('steeping', 'is-brewing', 'soaking', 'surfaced', 'is-dry');
}

/**
 * The first drop. CSS lets it fall and soak from the first paint on, whatever the main thread is doing (see Drop.astro).
 * When the sea is ready, the same stain goes on spreading in the shader until it has become the sea.
 * Null when there is no paper on screen: a second page in one visit, a link into a chapter, or a wait so long that CSS let go.
 */
export function firstDrop() {
  const sheet = document.querySelector<HTMLElement>('.steep'), blot = sheet?.querySelector<HTMLElement>('.blot'), bead = sheet?.querySelector<HTMLElement>('.bead');
  if (!sheet || !blot || !bead || !root.classList.contains('steeping')) return null;
  if (Number(getComputedStyle(sheet).opacity) < 1) { clear(); return null; }
  let radius = 0, swallowed = false;
  const drop = {
    open: false, t: 0, at: [.5, .54],
    /** The sea never opens before the first drop has touched the paper. */
    landed: () => Number(bead.getAnimations()[0]?.currentTime ?? 1e4) > 860,
    begin() {
      const r = blot.getBoundingClientRect();
      drop.at = [(r.left + r.width / 2) / innerWidth, 1 - (r.top + r.height / 2) / innerHeight];
      // Start inside the stain that is already there, so nothing jumps.
      radius = r.width / innerHeight * .28; drop.open = true;
      blot.style.transform = getComputedStyle(blot).transform; blot.style.animation = 'none';
      root.classList.add('soaking');
      try { sessionStorage.setItem('ink', '1'); } catch { /* private mode: it falls again next time */ }
    },
    /** Someone who is already scrolling wants the page, not the paper. */
    step(dt: number, hurry: boolean) {
      drop.t = Math.min(1, drop.t + dt / LENGTH * (hurry ? 3.5 : 1));
      if (drop.t > .60) root.classList.add('surfaced');
      if (drop.t >= 1) setTimeout(clear, 1500);
    },
    soak(aspect: number) {
      const t = drop.t, x = Math.max(drop.at[0], 1 - drop.at[0]) * aspect, y = Math.max(drop.at[1], 1 - drop.at[1]);
      const far = Math.hypot(x, y) + .95, run = t * .45 + t * t * (3 - 2 * t) * .55;
      const reach = radius + (far - radius) * run;
      // The still picture of the stain goes once the live one has grown past it, however slow the frames are.
      if (!swallowed) { blot.style.opacity = String(Math.max(0, Math.min(1, (2.3 - reach / radius) / .9))); swallowed = reach > radius * 2.3; }
      return [drop.at[0], drop.at[1], reach];
    },
  };
  return drop;
}
