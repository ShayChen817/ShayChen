/** Shared canvas plumbing: size to CSS pixels, draw only while visible and only while something moves. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function stage(canvas: HTMLCanvasElement, paint: (pen: CanvasRenderingContext2D, w: number, h: number, dt: number) => boolean, onSize?: (w: number, h: number) => void) {
  const pen = canvas.getContext('2d')!;
  let w = 0, h = 0, frame = 0, last = 0, visible = false;
  function tick(now: number) {
    frame = 0;
    const dt = Math.min((now - last) / 1000, .04); last = now;
    const again = paint(pen, w, h, dt);
    if (again && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  const wake = () => { if (!frame && w) { last = performance.now() - 16; frame = requestAnimationFrame(tick); } };
  new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    onSize?.(w, h); wake();
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) wake(); });
  return wake;
}
export const seeded = (n: number) => () => ((n = (n * 48271) % 2147483647) / 2147483647);
