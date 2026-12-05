/**
 * A drop of ink, printed in one bit.
 * Clicking empty paper in the journal lets a drop fall there. It blooms with a ragged edge,
 * throws a few satellite droplets with short tails, then sinks into the page: the pixels
 * drop out in Bayer order, the same ordered dither the waterlines and plates are printed with.
 * The canvas runs on a coarse grid and is scaled up pixelated, so every cell is a crisp square.
 */

const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map(v => (v + .5) / 64);
const threshold = (x: number, y: number) => BAYER[((y & 7) << 3) | (x & 7)];

const RICE: [number, number, number] = [222, 216, 203];
const AZURITE: [number, number, number] = [120, 164, 201];

const BLOOM = .42;   // seconds for the blot to open
const HOLD = .5;     // seconds it sits, wet
const SINK = 1.9;    // seconds for it to dither away into the paper
const LIFE = BLOOM + HOLD + SINK;

type Satellite = { angle: number; distance: number; radius: number; delay: number };
type Splash = { x: number; y: number; pageY: number; radius: number; age: number; phase: number[]; satellites: Satellite[]; accent: boolean };

const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4);

export function initInkDrop(surfaces: HTMLElement[]) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'ink-drop';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let cell = 3;
  let cols = 0;
  let rows = 0;
  let image: ImageData;
  let splashes: Splash[] = [];
  let frame = 0;
  let last = 0;

  function resize() {
    cell = innerWidth < 700 ? 3 : 4;
    cols = Math.ceil(innerWidth / cell);
    rows = Math.ceil(innerHeight / cell);
    canvas.width = cols;
    canvas.height = rows;
    image = ctx!.createImageData(cols, rows);
  }

  function drop(clientX: number, clientY: number) {
    const radius = (innerWidth < 700 ? 34 : 46) / cell * (0.85 + Math.random() * .3);
    const count = 9 + Math.floor(Math.random() * 8);
    // Satellites lean one way, as if the drop arrived at a slant.
    const lean = Math.random() * Math.PI * 2;
    splashes.push({
      x: clientX / cell,
      y: clientY / cell,
      pageY: clientY + scrollY,
      radius,
      age: 0,
      phase: Array.from({ length: 4 }, () => Math.random() * Math.PI * 2),
      satellites: Array.from({ length: count }, () => ({
        angle: lean + (Math.random() - .5) * Math.PI * 1.25,
        distance: radius * (1.25 + Math.random() * 1.35),
        radius: .5 + Math.pow(Math.random(), 1.6) * 1.6,
        delay: .04 + Math.random() * .16
      })),
      accent: Math.random() < .5
    });
    if (splashes.length > 5) splashes.shift();
    if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
  }

  // Ragged rim: a few low-frequency waves around the circle.
  const rim = (s: Splash, a: number) => 1 + .14 * Math.sin(3 * a + s.phase[0]) + .09 * Math.sin(5 * a + s.phase[1]) + .05 * Math.sin(11 * a + s.phase[2]);

  function paint() {
    const data = image.data;
    data.fill(0);
    for (const s of splashes) {
      s.y = (s.pageY - scrollY) / cell; // the ink stays on the paper as the page scrolls
      const open = ease(s.age / BLOOM);
      const sink = Math.max(0, (s.age - BLOOM - HOLD) / SINK); // 0 wet → 1 gone
      const r = s.radius * open;
      const color = s.accent ? AZURITE : RICE;
      const plot = (x: number, y: number, ink: number) => {
        if (x < 0 || y < 0 || x >= cols || y >= rows) return;
        // Sinking raises the bar every pixel must clear, so the blot thins out in dither order.
        if (ink * (1 - sink) <= threshold(x, y) * .92 + sink * .08) return;
        const i = (y * cols + x) * 4;
        const alpha = 70 + 105 * Math.min(1, ink);
        if (data[i + 3] >= alpha) return;
        data[i] = color[0]; data[i + 1] = color[1]; data[i + 2] = color[2]; data[i + 3] = alpha;
      };
      const reach = Math.ceil(r * 1.3) + 1;
      const cx = Math.round(s.x), cy = Math.round(s.y);
      for (let y = cy - reach; y <= cy + reach; y++) {
        for (let x = cx - reach; x <= cx + reach; x++) {
          const dx = x - s.x, dy = y - s.y;
          const d = Math.hypot(dx, dy) / (r * rim(s, Math.atan2(dy, dx)) + .001);
          if (d > 1) continue;
          // Dense, wet core; a pooled rim slightly darker than the halo inside it.
          const ink = d < .55 ? 1.05 : d > .86 ? .78 : 1.05 - (d - .55) * 1.6;
          plot(x, y, ink);
        }
      }
      for (const sat of s.satellites) {
        const t = ease((s.age - sat.delay) / (BLOOM * .9));
        if (t <= 0) continue;
        const dist = s.radius * .7 + (sat.distance - s.radius * .7) * t;
        const sx = s.x + Math.cos(sat.angle) * dist;
        const sy = s.y + Math.sin(sat.angle) * dist;
        const rr = sat.radius;
        for (let y = Math.floor(sy - rr); y <= Math.ceil(sy + rr); y++) {
          for (let x = Math.floor(sx - rr); x <= Math.ceil(sx + rr); x++) {
            if (Math.hypot(x - sx, y - sy) <= rr) plot(x, y, 1);
          }
        }
        // A short tail back toward the blot, broken like the dithered waterline.
        const tail = Math.min(dist - r, rr * 3.2 * t);
        for (let k = 1; k < tail; k += 1.6) {
          plot(Math.round(sx - Math.cos(sat.angle) * (rr + k)), Math.round(sy - Math.sin(sat.angle) * (rr + k)), .9 - k / (tail + 1));
        }
      }
    }
    ctx!.putImageData(image, 0, 0);
  }

  function tick(now: number) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60;
    last = now;
    for (const s of splashes) s.age += dt;
    splashes = splashes.filter(s => s.age < LIFE);
    paint();
    frame = splashes.length ? requestAnimationFrame(tick) : 0;
    if (!frame) ctx!.clearRect(0, 0, cols, rows);
  }

  // Only bare paper takes ink: never links, controls, images, or a text selection in progress.
  const interactive = 'a, button, summary, input, textarea, select, label, img, picture, video, canvas, [role="button"], [tabindex]';
  const onClick = (event: MouseEvent) => {
    if (reduced.matches || event.button !== 0) return;
    if (!(event.target instanceof Element) || event.target.closest(interactive)) return;
    if (!(getSelection()?.isCollapsed ?? true)) return;
    drop(event.clientX, event.clientY);
  };
  surfaces.forEach(surface => surface.addEventListener('click', onClick));

  resize();
  addEventListener('resize', resize, { passive: true });
}
