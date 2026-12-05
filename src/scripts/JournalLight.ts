/** A single pair of lights follows the mouse within the current chapter. */
export function initJournalLight(journal: HTMLElement) {
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const field = document.createElement('div');
  field.className = 'journal-light';
  field.setAttribute('aria-hidden', 'true');
  const beam = document.createElement('span');
  beam.className = 'journal-beam';
  const wake = document.createElement('span');
  wake.className = 'journal-wake';
  field.append(wake, beam);

  let chapter: HTMLElement | null = null;
  let frame = 0;
  let entering = false;
  let targetX = 0;
  let targetY = 0;
  let lightX = 0;
  let lightY = 0;
  let wakeX = 0;
  let wakeY = 0;

  const canTrack = () => pointer.matches && !reduced.matches && !document.hidden;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    chapter = null;
    entering = false;
    field.classList.remove('is-lit');
  }

  function paint() {
    frame = 0;
    lightX += (targetX - lightX) * .32;
    lightY += (targetY - lightY) * .32;
    wakeX += (targetX - wakeX) * .13;
    wakeY += (targetY - wakeY) * .13;
    beam.style.transform = `translate3d(${lightX}px, ${lightY}px, 0) translate(-50%, -50%)`;
    wake.style.transform = `translate3d(${wakeX}px, ${wakeY}px, 0) translate(-50%, -50%)`;
    if (entering) {
      // Paint the new position at zero opacity before beginning the fade.
      entering = false;
      frame = requestAnimationFrame(paint);
      return;
    }
    field.classList.add('is-lit');
    if (Math.hypot(targetX - wakeX, targetY - wakeY) > .5) {
      frame = requestAnimationFrame(paint);
    }
  }

  journal.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !canTrack() || !(event.target instanceof Element)) return;
    const active = event.target.closest<HTMLElement>('.journal-section');
    if (!active) {
      clear();
      return;
    }
    const bounds = active.getBoundingClientRect();
    targetX = event.clientX - bounds.left;
    targetY = event.clientY - bounds.top;
    if (active !== chapter) {
      chapter = active;
      field.classList.remove('is-lit');
      active.prepend(field);
      lightX = wakeX = targetX;
      lightY = wakeY = targetY;
      entering = true;
    }
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: true });

  journal.addEventListener('pointerleave', clear);
  window.addEventListener('scroll', clear, { passive: true });
  pointer.addEventListener('change', clear);
  reduced.addEventListener('change', clear);
  document.addEventListener('visibilitychange', clear);
}
