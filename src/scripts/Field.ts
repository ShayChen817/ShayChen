import { stage, calm, seeded } from './stage';

const COLS = 76, L = .33, LEVELS = 13;
type Spot = { x: number; y: number };

/**
 * Six readings, one map. The hidden field is a made-up sum of hills; the reconstruction is Gaussian-process
 * regression from the six probes, and it knows nothing else. Where it is unsure, its lines fade.
 */
export default function field(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!, probes = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-probe]')), error = root.querySelector<HTMLOutputElement>('[data-error]')!;
  const rand = seeded(211);
  let ROWS = 44, high = .6, time = 0, W = 1, H = 1;
  const hills = Array.from({ length: 5 }, (_, i) => ({ x: .10 + (i * .382 % 1) * .82, y: rand(), r: .22 + rand() * .10, a: (i % 2 ? -1 : 1) * (.72 + rand() * .45), p: 0, s: 0 })); hills.forEach((h, i) => { h.p = i * 1.9; h.s = .11 + i * .02; });
  const at: Spot[] = [[.10, .18], [.22, .30], [.15, .62], [.30, .75], [.36, .22], [.27, .50]].map(([x, y]) => ({ x, y }));
  let goal: Spot[] | null = null, held = -1;
  let truth = new Float32Array(0), guess = new Float32Array(0), doubt = new Float32Array(0);
  const haze = document.createElement('canvas');

  const hidden = (x: number, y: number) => {
    let v = 0;
    for (const h of hills) { const dx = x - h.x - Math.sin(time * h.s + h.p) * .035, dy = y - h.y * high - Math.cos(time * h.s * .8 + h.p) * .030; v += h.a * Math.exp(-(dx * dx + dy * dy) / (h.r * h.r)); }
    return v;
  };
  const kernel = (dx: number, dy: number) => Math.exp(-(dx * dx + dy * dy) / (2 * L * L * .5));
  /** Inverse of the 6 × 6 (or smaller) covariance between readings. */
  function invert(spots: Spot[]) {
    const n = spots.length, m = spots.map((a, i) => Array.from({ length: n * 2 }, (_, j) => j < n ? kernel(a.x - spots[j].x, (a.y - spots[j].y) * high) + (i === j ? 1e-4 : 0) : i === j - n ? 1 : 0));
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k;
      [m[i], m[p]] = [m[p], m[i]]; const d = m[i][i] || 1e-9;
      for (let j = 0; j < n * 2; j++) m[i][j] /= d;
      for (let k = 0; k < n; k++) if (k !== i) { const f = m[k][i]; if (f) for (let j = 0; j < n * 2; j++) m[k][j] -= f * m[i][j]; }
    }
    return m.map(row => row.slice(n));
  }
  function solve() {
    const inverse = invert(at), read = at.map(p => hidden(p.x, p.y * high)), weight = inverse.map(row => row.reduce((s, v, j) => s + v * read[j], 0));
    let wrong = 0, all = 0; const k = new Float64Array(6);
    for (let r = 0, i = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++, i++) {
      const x = c / (COLS - 1), y = r / (ROWS - 1) * high; let g = 0, u = 1;
      for (let j = 0; j < 6; j++) { k[j] = kernel(x - at[j].x, y - at[j].y * high); g += k[j] * weight[j]; }
      for (let j = 0; j < 6; j++) { let s = 0; for (let q = 0; q < 6; q++) s += inverse[j][q] * k[q]; u -= k[j] * s; }
      const t = hidden(x, y); truth[i] = t; guess[i] = g; doubt[i] = Math.max(0, u); wrong += (t - g) ** 2; all += t * t;
    }
    error.textContent = `${Math.min(100, Math.round(Math.sqrt(wrong / all) * 100))}%`;
  }
  /** Marching squares. put receives each segment with the doubt at its cell. */
  function contours(grid: Float32Array, level: number, put: (x0: number, y0: number, x1: number, y1: number, cell: number) => void) {
    const sx = W / (COLS - 1), sy = H / (ROWS - 1);
    for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) {
      const i = r * COLS + c, a = grid[i] - level, b = grid[i + 1] - level, d = grid[i + COLS] - level, e = grid[i + COLS + 1] - level;
      const code = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (e > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
      if (!code || code === 15) continue;
      const top = [c + a / (a - b), r], right = [c + 1, r + b / (b - e)], low = [c + d / (d - e), r + 1], left = [c, r + a / (a - d)];
      const line = (p: number[], q: number[]) => put(p[0] * sx, p[1] * sy, q[0] * sx, q[1] * sy, i);
      switch (code) {
        case 1: case 14: line(left, top); break; case 2: case 13: line(top, right); break; case 4: case 11: line(right, low); break; case 8: case 7: line(low, left); break;
        case 3: case 12: line(left, right); break; case 6: case 9: line(top, low); break;
        case 5: line(left, top); line(right, low); break; case 10: line(top, right); line(low, left);
      }
    }
  }
  const place = () => probes.forEach((b, i) => { b.style.left = `${at[i].x * W}px`; b.style.top = `${canvas.offsetTop + at[i].y * H}px`; });

  const wake = stage(canvas, (pen, w, h, dt) => {
    W = w; H = h; if (!calm.matches) time += dt;
    if (goal) {
      let far = 0; at.forEach((p, i) => { if (i === held) return; const k = 1 - Math.exp(-dt * (3.2 + i * .35)); p.x += (goal![i].x - p.x) * k; p.y += (goal![i].y - p.y) * k; far = Math.max(far, Math.abs(goal![i].x - p.x) + Math.abs(goal![i].y - p.y)); });
      if (far < .002) goal = null;
    }
    solve(); place();
    pen.clearRect(0, 0, w, h);
    // What is known glows; what is not stays black.
    const ink = haze.getContext('2d')!, image = ink.createImageData(COLS, ROWS);
    for (let i = 0; i < guess.length; i++) { const known = 1 - Math.sqrt(doubt[i]), v = Math.max(-1, Math.min(1, guess[i])); image.data[i * 4] = 26 + 118 * Math.max(0, v); image.data[i * 4 + 1] = 74 + 40 * v; image.data[i * 4 + 2] = 104 - 34 * Math.max(0, v); image.data[i * 4 + 3] = known * (70 + 90 * Math.abs(v)); }
    ink.putImageData(image, 0, 0); pen.imageSmoothingQuality = 'high'; pen.drawImage(haze, 0, 0, w, h);
    pen.lineCap = 'round';
    const faint = new Path2D(), sure = [new Path2D(), new Path2D(), new Path2D()], strong = [new Path2D(), new Path2D(), new Path2D()], peak = new Path2D();
    for (let n = 0; n < LEVELS; n++) {
      const level = -1 + 2 * (n + .5) / LEVELS;
      if (n % 2 === 0) contours(truth, level, (a, b, c, d) => { faint.moveTo(a, b); faint.lineTo(c, d); });
      contours(guess, level, (a, b, c, d, i) => {
        const u = Math.sqrt(doubt[i]); if (u > .94) return;
        const path = n === LEVELS - 3 ? peak : (n % 3 === 0 ? strong : sure)[u < .35 ? 0 : u < .68 ? 1 : 2]; path.moveTo(a, b); path.lineTo(c, d);
      });
    }
    pen.setLineDash([1.5, 6]); pen.lineWidth = 1.3; pen.strokeStyle = 'rgba(143,180,210,.62)'; pen.stroke(faint); pen.setLineDash([]);
    [.92, .55, .22].forEach((a, i) => { pen.strokeStyle = `rgba(230,225,214,${a})`; pen.lineWidth = 1; pen.stroke(sure[i]); pen.lineWidth = 2.1; pen.stroke(strong[i]); });
    pen.strokeStyle = '#D2513F'; pen.lineWidth = 2.1; pen.stroke(peak);
    return !calm.matches || !!goal || held >= 0;
  }, (w, h) => {
    high = h / w; ROWS = Math.max(24, Math.round(COLS * high)); haze.width = COLS; haze.height = ROWS;
    truth = new Float32Array(COLS * ROWS); guess = new Float32Array(COLS * ROWS); doubt = new Float32Array(COLS * ROWS);
  }, () => !goal && held < 0);

  const inside = (v: number) => Math.max(.03, Math.min(.97, v));
  probes.forEach((b, i) => {
    b.addEventListener('pointerdown', e => { held = i; goal = null; b.setPointerCapture(e.pointerId); e.preventDefault(); b.focus({ preventScroll: true }); wake(); });
    b.addEventListener('pointermove', e => { if (held !== i) return; const r = canvas.getBoundingClientRect(); at[i] = { x: inside((e.clientX - r.left) / r.width), y: inside((e.clientY - r.top) / r.height) }; if (goal) goal[i] = at[i]; wake(); });
    const drop = () => { held = -1; }; b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
    b.addEventListener('keydown', e => { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key]; if (!d) return; e.preventDefault(); goal = null; at[i] = { x: inside(at[i].x + d[0] * .02), y: inside(at[i].y + d[1] * .03) }; wake(); });
  });
  const go = (to: Spot[]) => { if (calm.matches) to.forEach((p, i) => { at[i] = p; }); else goal = to; wake(); };
  /** Puts each probe where it removes the most doubt from the map, given the ones already placed. */
  root.querySelector('[data-solve]')!.addEventListener('click', () => {
    const chosen: Spot[] = [], grid: Spot[] = [];
    for (let y = 0; y < 9; y++) for (let x = 0; x < 16; x++) grid.push({ x: .04 + x / 15 * .92, y: .06 + y / 8 * .88 });
    for (let n = 0; n < 6; n++) {
      let best = grid[0], least = Infinity;
      for (const spot of grid) {
        // Two probes on top of each other could not be picked up again.
        if (chosen.some(c => Math.hypot(c.x - spot.x, (c.y - spot.y) * high) * W < 52)) continue;
        const spots = [...chosen, spot], inverse = invert(spots); let sum = 0;
        for (const g of grid) { const k = spots.map(s => kernel(g.x - s.x, (g.y - s.y) * high)); let u = 1; for (let a = 0; a < k.length; a++) for (let b = 0; b < k.length; b++) u -= k[a] * inverse[a][b] * k[b]; sum += u; }
        if (sum < least) { least = sum; best = spot; }
      }
      chosen.push(best);
    }
    // Each probe takes the nearest free place, so their paths do not cross for nothing.
    const free = [...chosen]; go(at.map(p => free.splice(free.reduce((b, q, i) => Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(free[b].x - p.x, free[b].y - p.y) ? i : b, 0), 1)[0]));
  });
  root.querySelector('[data-scatter]')!.addEventListener('click', () => go(at.map(() => ({ x: .06 + rand() * .88, y: .08 + rand() * .84 }))));
}
