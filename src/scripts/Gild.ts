import { stage, calm, seeded } from './stage';
import { scene } from '../sea/Sea';

/**
 * Sprinkled gold (蒔絵). The same few thousand grains make every picture: they lift off one, fall, and settle into the next.
 * Each grain is a tiny facet with its own angle, so the lamp picks them out one by one.
 */
export default function gild(root: HTMLElement) {
  const html = document.documentElement, canvas = root.querySelector('canvas')!, cards = Array.from(root.querySelectorAll<HTMLElement>('.card'));
  if (!html.classList.contains('film') || calm.matches) { root.classList.remove('is-staged'); return; }
  root.classList.add('is-staged');
  const N = innerWidth < 700 ? 2600 : 6200, S = 420, rand = seeded(777), smooth = (v: number) => { const x = Math.max(0, Math.min(1, v)); return x * x * (3 - 2 * x); };
  const draw: Record<string, (p: CanvasRenderingContext2D) => void> = {
    tree(p) { // the lineage of an answer, from the work it was given for
      const grow = (x: number, y: number, a: number, l: number, w: number, d: number) => { const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; p.lineWidth = w; p.beginPath(); p.moveTo(x, y); p.quadraticCurveTo((x + nx) / 2 + (rand() - .5) * l * .3, (y + ny) / 2, nx, ny); p.stroke(); if (d > 7) { p.beginPath(); p.arc(nx, ny, 1.6 + rand() * 2.2, 0, 7); p.fill(); return; } const n = d < 1 ? 3 : rand() > .22 ? 2 : 1; for (let i = 0; i < n; i++) grow(nx, ny, a + (n === 1 ? (rand() - .5) * .5 : (i / (n - 1) - .5) * (.8 + rand() * .5)), l * (.74 + rand() * .14), w * .66, d + 1); };
      grow(210, 392, -Math.PI / 2, 92, 13, 0); p.lineWidth = 2.4; for (let i = 0; i < 3; i++) { p.beginPath(); p.ellipse(210, 396, 70 + i * 42, 6 + i * 3.4, 0, 0, 7); p.stroke(); }
    },
    ring(p) { // the brushed ring that hides a mark
      for (let i = 0; i < 46; i++) { const r = 118 + (i / 46 - .5) * 62 + (rand() - .5) * 7, a = -1.9 + rand() * .5, e = a + 4.7 + rand() * 1.35 - Math.abs(i / 23 - 1) * .5; p.lineWidth = .9 + rand() * 2.3; p.beginPath(); p.arc(210, 210, r, a, e); p.stroke(); }
      p.save(); p.translate(210, 210); p.rotate(-.05); p.lineWidth = 4; p.strokeRect(-34, -34, 68, 68); p.lineWidth = 6; p.beginPath(); p.moveTo(-14, -16); p.lineTo(-14, 16); p.moveTo(14, -16); p.lineTo(14, 16); p.moveTo(-14, 0); p.lineTo(14, 0); p.stroke(); p.restore();
    },
    arm(p) { // a jointed arm, reaching
      const j = [[96, 352], [132, 214], [252, 128], [336, 186]]; p.lineCap = p.lineJoin = 'round';
      const limb = (a: number[], b: number[], w: number) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, x = Math.cos(d) * w, y = Math.sin(d) * w; p.lineWidth = 3.4; p.beginPath(); p.moveTo(a[0] + x, a[1] + y); p.lineTo(b[0] + x * .72, b[1] + y * .72); p.moveTo(a[0] - x, a[1] - y); p.lineTo(b[0] - x * .72, b[1] - y * .72); p.stroke(); p.lineWidth = 1.6; for (let i = 1; i < 6; i++) { const f = i / 6, g = (i + (i % 2 ? .6 : -.6)) / 6; p.beginPath(); p.moveTo(a[0] + (b[0] - a[0]) * f + x * .8, a[1] + (b[1] - a[1]) * f + y * .8); p.lineTo(a[0] + (b[0] - a[0]) * g - x * .8, a[1] + (b[1] - a[1]) * g - y * .8); p.stroke(); } };
      limb(j[0], j[1], 20); limb(j[1], j[2], 16); limb(j[2], j[3], 11);
      j.forEach(([x, y], i) => { const r = [30, 25, 20, 14][i]; p.lineWidth = 4; p.beginPath(); p.arc(x, y, r, 0, 7); p.stroke(); p.beginPath(); p.arc(x, y, r * .36, 0, 7); p.fill(); });
      p.lineWidth = 5; p.beginPath(); p.moveTo(344, 197); p.quadraticCurveTo(322, 222, 334, 252); p.moveTo(348, 194); p.quadraticCurveTo(382, 208, 374, 246); p.stroke(); p.lineWidth = 4; p.strokeRect(48, 380, 96, 16);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; p.lineWidth = i % 3 ? 1.8 : 3.4; p.beginPath(); p.moveTo(354 + Math.cos(a) * 14, 282 + Math.sin(a) * 14); p.lineTo(354 + Math.cos(a) * (i % 3 ? 26 : 38), 282 + Math.sin(a) * (i % 3 ? 26 : 38)); p.stroke(); }
    },
  };
  draw.rover = p => { // a small machine with its eye on something
    p.lineCap = p.lineJoin = 'round'; p.lineWidth = 4; p.beginPath(); p.roundRect(96, 206, 210, 74, 14); p.stroke(); p.lineWidth = 3; p.beginPath(); p.roundRect(128, 164, 122, 42, 8); p.stroke();
    for (const x of [134, 201, 268]) { p.lineWidth = 5; p.beginPath(); p.arc(x, 300, 32, 0, 7); p.stroke(); p.lineWidth = 2; p.beginPath(); p.arc(x, 300, 13, 0, 7); p.stroke(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; p.beginPath(); p.moveTo(x + Math.cos(a) * 14, 300 + Math.sin(a) * 14); p.lineTo(x + Math.cos(a) * 28, 300 + Math.sin(a) * 28); p.stroke(); } }
    p.lineWidth = 4; p.beginPath(); p.moveTo(212, 164); p.lineTo(212, 116); p.stroke(); p.beginPath(); p.arc(226, 96, 23, 0, 7); p.stroke(); p.beginPath(); p.arc(233, 96, 8, 0, 7); p.fill(); p.lineWidth = 1.7; for (let i = 0; i < 5; i++) { p.beginPath(); p.arc(226, 96, 44 + i * 19, -.52, .42); p.stroke(); }
    p.lineWidth = 2.4; for (let i = 0; i < 6; i++) { p.beginPath(); p.moveTo(116 + i * 30, 224); p.lineTo(116 + i * 30, 262); p.stroke(); } p.beginPath(); p.moveTo(60, 334); p.lineTo(372, 334); p.stroke(); p.lineWidth = 4; for (const [x, y, r] of [[352, 306, 26]]) { p.beginPath(); p.arc(x, y, r, 0, 7); p.stroke(); p.lineWidth = 2; p.beginPath(); p.ellipse(x, y, r * .42, r, 0, 0, 7); p.stroke(); p.beginPath(); p.moveTo(x - r, y); p.lineTo(x + r, y); p.stroke(); }
  };
  const shapes = cards.map(card => {
    const c = Object.assign(document.createElement('canvas'), { width: S, height: S }), p = c.getContext('2d', { willReadFrequently: true })!; p.strokeStyle = p.fillStyle = '#fff'; p.lineCap = 'round'; draw[card.dataset.figure!](p);
    const d = p.getImageData(0, 0, S, S).data, on: number[] = []; for (let i = 0; i < S * S; i++) if (d[i * 4 + 3] > 90) on.push(i);
    const out = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const stray = rand() < .05, k = on[Math.floor(rand() * on.length)]; out[i * 2] = ((k % S) + rand() + (stray ? (rand() - .5) * 60 : 0)) / S - .5; out[i * 2 + 1] = (Math.floor(k / S) + rand() + (stray ? (rand() - .5) * 60 : 0)) / S - .5; }
    return out;
  });
  const seed = Float32Array.from({ length: N * 4 }, () => rand());
  const tones = ['#2B1D0C', '#4A3315', '#6E4D20', '#946A2E', '#BC8B40', '#DCAE59', '#F1CE82', '#FFEDBE'], bins: number[][] = tones.map(() => []);
  const leaf = cards.map(card => Array.from(card.querySelectorAll<HTMLElement>('.gold'))); let was = -1;
  const lamp = [.2, .4]; let hand: { x: number; y: number; at: number } | null = null, clock = 0;
  root.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') hand = { x: e.clientX, y: e.clientY, at: performance.now() }; }, { passive: true });
  root.addEventListener('pointerleave', () => { hand = null; });

  stage(canvas, (pen, w, h, dt) => {
    clock += dt;
    const box = root.getBoundingClientRect(), travel = root.offsetHeight - innerHeight, along = Math.max(0, Math.min(1, -box.top / Math.max(1, travel))), here = smooth((innerHeight * .75 - box.top) / (innerHeight * .75));
    const q = Math.max(0, Math.min(cards.length - 1, along * cards.length - .5)), i = Math.min(cards.length - 2, Math.floor(q)), turn = smooth((q - i - .30) / .40);
    // Left to itself the lamp reads the card, then crosses to the picture.
    const part = Math.max(0, Math.min(.999, along)) * cards.length % 1, sweep = smooth((part - .12) / .56), narrow = w < 760;
    const free = hand && performance.now() - hand.at < 4000, to = free ? [hand!.x / w, hand!.y / h] : narrow ? [.5 + Math.sin(clock * .5) * .2, .62 - sweep * .32] : [.22 + sweep * .50, .56 - Math.sin(sweep * Math.PI) * .22 + Math.sin(clock * .6) * .02];
    for (let k = 0; k < 2; k++) lamp[k] += (to[k] - lamp[k]) * (1 - Math.exp(-dt * (free ? 11 : 4)));
    scene.lamp = box.top < innerHeight * .8 && box.bottom > innerHeight * .4 ? [lamp[0], 1 - lamp[1]] : null;
    // Every position is read before anything is written, so the browser lays the page out once per frame at most.
    const seen = cards.map((_, k) => 1 - smooth((Math.abs(q - k) - .30) / .13));
    const lit = leaf.flatMap((all, k) => seen[k] > .01 ? all.map(g => ({ g, r: g.getBoundingClientRect() })) : []);
    if (q !== was) { was = q; cards.forEach((card, k) => { card.style.setProperty('--seen', seen[k].toFixed(3)); card.style.setProperty('--drift', (k - q).toFixed(3)); card.classList.toggle('is-on', seen[k] > .5); }); }
    for (const { g, r } of lit) { g.style.setProperty('--lx', `${(lamp[0] * w - r.left).toFixed(0)}px`); g.style.setProperty('--ly', `${(lamp[1] * h - r.top).toFixed(0)}px`); }
    pen.clearRect(0, 0, w, h);
    const size = narrow ? Math.min(w * .92, h * .46) : Math.min(w * .46, h * .84), cx = narrow ? w * .5 : w * .73, cy = narrow ? h * .285 : h * .51, a = shapes[i], b = shapes[i + 1] || a;
    const lx = lamp[0] * w, ly = lamp[1] * h, reach = 1 / (size * size * .30), R = devicePixelRatio > 1 ? 1 : 1.15;
    bins.forEach(bin => { bin.length = 0; });
    for (let g = 0; g < N; g++) {
      const h1 = seed[g * 4], h2 = seed[g * 4 + 1], h3 = seed[g * 4 + 2], h4 = seed[g * 4 + 3];
      const t = smooth(turn * 1.7 - h1 * .7), fly = Math.sin(t * Math.PI), land = smooth(here * 1.9 - h2 * .9);
      let x = a[g * 2] + (b[g * 2] - a[g * 2]) * t + fly * (h2 - .5) * .75, y = a[g * 2 + 1] + (b[g * 2 + 1] - a[g * 2 + 1]) * t + fly * (.05 + h3 * .55);
      x = cx + x * size + (1 - land) * (h3 - .5) * w * .5 + Math.sin(clock * .5 + h4 * 40) * (.6 + fly * 9); y = cy + y * size - (1 - land) * h * (.35 + h4 * .9) + Math.cos(clock * .43 + h1 * 40) * .6;
      const dx = lx - x, dy = ly - y, near = Math.exp(-(dx * dx + dy * dy) * reach), facet = Math.cos(Math.atan2(dy, dx) - h4 * 6.283 + clock * (h3 - .5) * .7), flash = facet > 0 ? facet ** 14 : 0;
      const light = (.13 + .16 * h2 + near * (.34 + 1.25 * flash) + flash * .10) * land, bin = Math.min(7, Math.floor(light * 8.4)); if (light < .04) continue; bins[bin].push(x, y, (.7 + h3 * h3 * 1.7) * R * (bin > 6 ? 1.35 : 1));
    }
    bins.forEach((bin, k) => { if (!bin.length) return; pen.fillStyle = tones[k]; pen.beginPath(); for (let n = 0; n < bin.length; n += 3) pen.rect(bin[n], bin[n + 1], bin[n + 2], bin[n + 2]); pen.fill(); });
    root.dataset.card = String(Math.round(q));
    return true;
  });
  // A link inside a card that is waiting off stage brings its card on when it takes focus.
  cards.forEach((card, k) => card.addEventListener('focusin', () => { if (!card.classList.contains('is-on')) scrollTo({ top: root.offsetTop + (root.offsetHeight - innerHeight) * (k + .5) / cards.length, behavior: 'instant' }); }));
}
