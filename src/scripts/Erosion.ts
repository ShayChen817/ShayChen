import { stage, seeded, calm } from './stage';

/** The photograph wears away in cells under the pointer, spreads a little, and slowly returns. */
export default function erosion(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const across = 72, down = 90, rand = seeded(41);
  const grain = Float32Array.from({ length: across * down }, () => .16 + rand() * .8);
  const worn = new Float32Array(across * down);
  let point: { x: number; y: number } | null = null;
  const wake = stage(canvas, (pen, w, h, dt) => {
    let busy = false;
    pen.clearRect(0, 0, w, h); pen.fillStyle = '#0B0E13';
    const cw = w / across, ch = h / down;
    for (let y = 0, i = 0; y < down; y++) for (let x = 0; x < across; x++, i++) {
      if (point) { const d = Math.hypot((x + .5) / across - point.x, ((y + .5) / down - point.y) * 1.25); if (d < .17) worn[i] = Math.min(1.25, worn[i] + dt * 3.6 * (1 - d / .17)); }
      if (worn[i] <= 0) continue;
      busy = true; worn[i] -= dt * .11;
      if (worn[i] > grain[i]) pen.fillRect(x * cw, y * ch, cw + .6, ch + .6);
    }
    return busy || !!point;
  });
  if (calm.matches) return;
  root.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); point = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; wake(); });
  root.addEventListener('pointerleave', () => { point = null; });
}
