import { stage, seeded, calm } from './stage';

type Twig = { x0: number; y0: number; cx: number; cy: number; x: number; y: number; w: number; level: number; parent: number; at: number };
const LEVELS = 10;

/** A lineage tree grown from a seed. Any twig can be walked back to the trunk. */
export default function lineage(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!, steps = Array.from(root.querySelectorAll<HTMLElement>('[data-step]'));
  let twigs: Twig[] = [], leaves: number[] = [], path: number[] = [], chosen = -1, grown = calm.matches ? 1 : 0, glow = 0, band = -1, water = 0;

  function grow(w: number, h: number) {
    const rand = seeded(20260);
    twigs = []; leaves = []; water = h * .84;
    const reach = Math.min(h * .225, w * .25);
    const branch = (parent: number, x: number, y: number, angle: number, length: number, width: number, level: number) => {
      const bend = (rand() - .5) * .5, nx = x + Math.cos(angle) * length, ny = y + Math.sin(angle) * length;
      const i = twigs.push({ x0: x, y0: y, x: nx, y: ny, cx: (x + nx) / 2 + Math.cos(angle + 1.57) * length * bend, cy: (y + ny) / 2 + Math.sin(angle + 1.57) * length * bend, w: width, level, parent, at: level / LEVELS }) - 1;
      if (level === LEVELS - 1) { leaves.push(i); return; }
      const forks = level < 1 ? 3 : rand() > (level > 5 ? .45 : .16) ? 2 : 1;
      for (let k = 0; k < forks; k++) {
        const spread = forks === 1 ? (rand() - .5) * .5 : ((k / (forks - 1)) - .5) * (.75 + rand() * .55) + (rand() - .5) * .22;
        // Outer limbs droop a little, the way a real crown does.
        const next = angle + spread, droop = Math.cos(next) * .05;
        branch(i, nx, ny, next + Math.sign(Math.cos(next)) * Math.abs(droop), length * (.74 + rand() * .15), width * (forks === 1 ? .84 : .66), level + 1);
      }
    };
    branch(-1, w * .5, water, -Math.PI / 2, reach, Math.max(5, w * .015), 0);
    choose(leaves.reduce((best, i) => Math.hypot(twigs[i].x - w * .74, twigs[i].y - h * .26) < Math.hypot(twigs[best].x - w * .74, twigs[best].y - h * .26) ? i : best, leaves[0]));
  }
  function choose(i: number) {
    if (i === chosen || i === undefined) return;
    chosen = i; path = []; glow = calm.matches ? 1 : 0;
    for (let k = i; k >= 0; k = twigs[k].parent) path.push(k);
  }
  // Answer sits at the tip, source at the trunk.
  const stepOf = (level: number) => Math.min(4, Math.floor((LEVELS - 1 - level) / 2));

  const wake = stage(canvas, (pen, w, h, dt) => {
    grown = Math.min(1, grown + dt / .7); if (grown === 1) glow = Math.min(1, glow + dt / .45);
    pen.clearRect(0, 0, w, h);
    const lit = new Set(path);
    const tree = (mirror: boolean) => {
      pen.save();
      if (mirror) { pen.translate(0, water * 2); pen.scale(1, -1); }
      pen.lineCap = 'round';
      for (const [i, t] of twigs.entries()) {
        if (t.at > grown) continue;
        pen.strokeStyle = band >= 0 && stepOf(t.level) === band ? '#8FB4D2' : lit.has(i) ? '#55708A' : '#B9B3A6';
        pen.globalAlpha = (mirror ? .3 : 1) * (band >= 0 && stepOf(t.level) !== band ? .28 : .35 + .55 * (1 - t.level / LEVELS));
        pen.lineWidth = Math.max(.5, t.w);
        pen.beginPath(); pen.moveTo(t.x0, t.y0); pen.quadraticCurveTo(t.cx, t.cy, t.x, t.y); pen.stroke();
      }
      pen.restore();
    };
    tree(true); tree(false);
    // The traced path runs from the tip down to the trunk.
    const shown = Math.ceil(path.length * glow);
    pen.strokeStyle = '#E6E1D6'; pen.lineCap = 'round';
    path.slice(0, shown).forEach(i => { const t = twigs[i]; pen.lineWidth = Math.max(1.8, t.w * .55); pen.beginPath(); pen.moveTo(t.x, t.y); pen.quadraticCurveTo(t.cx, t.cy, t.x0, t.y0); pen.stroke(); });
    if (path.length && grown === 1) {
      const tip = twigs[path[0]];
      pen.fillStyle = '#C4483A'; pen.beginPath(); pen.arc(tip.x, tip.y, 5.5, 0, 7); pen.fill();
      pen.font = `17px ${getComputedStyle(root).fontFamily}`; pen.textBaseline = 'middle';
      steps.forEach((s, k) => {
        const t = twigs[path[Math.min(path.length - 1, k * 2 + (k ? 1 : 0))]];
        if (!t || (k * 2) / path.length > glow) return;
        const right = tip.x < w * .5 ? -1 : 1, x = Math.max(8, Math.min(w - 8, t.x + 16 * right));
        const label = s.dataset.step!, width = pen.measureText(label).width;
        const lx = right > 0 ? Math.min(x, w - width - 8) : Math.max(x - width, 8), ly = k === 4 ? water - 16 : t.y;
        pen.fillStyle = 'rgba(10,12,16,.74)'; pen.fillRect(lx - 6, ly - 13, width + 12, 26);
        pen.fillStyle = band === k ? '#A9CBE6' : '#E6E1D6'; pen.fillText(label, lx, ly + 1);
      });
    }
    pen.fillStyle = 'rgba(143,180,210,.35)'; pen.fillRect(w * .06, water, w * .88, 1);
    return grown < 1 || glow < 1;
  }, grow);

  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = chosen, d = Infinity;
    for (const i of leaves) { const q = (twigs[i].x - x) ** 2 + (twigs[i].y - y) ** 2; if (q < d) { d = q; best = i; } }
    if (best !== chosen) { choose(best); wake(); }
  });
  const light = (k: number) => { band = k; steps.forEach((s, i) => s.classList.toggle('is-lit', i === k)); wake(); };
  steps.forEach((s, k) => {
    s.addEventListener('pointerenter', () => light(k)); s.addEventListener('pointerleave', () => light(-1));
  });
}
