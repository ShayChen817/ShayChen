import { stage, calm } from './stage';

const K = 13;
type Rope = { tool: number; hold: number; x: Float32Array; y: Float32Array; px: Float32Array; py: Float32Array; slack: number; pull: number; length: number; ax: number; ay: number; bx: number; by: number };

/** Every tool is tied to the work it held up. Ropes are point masses and distance constraints, nothing more. */
export default function rigging(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!, note = root.querySelector<HTMLElement>('.rig-note')!;
  const tools = Array.from(root.querySelectorAll<HTMLElement>('[data-tool]')), holds = Array.from(root.querySelectorAll<HTMLElement>('[data-hold]'));
  const names = holds.map(h => h.dataset.hold!), refs = tools.map(t => (t.dataset.refs || '').split('|').filter(Boolean));
  // The tool names become controls only when there are ropes for them to pull.
  tools.forEach(t => { const s = t.querySelector<HTMLElement>('.tool-name')!, b = document.createElement('button'); b.type = 'button'; b.className = 'tool-name'; b.textContent = s.textContent; s.replaceWith(b); });
  const make = (tool: number, hold: number): Rope => ({ tool, hold, x: new Float32Array(K), y: new Float32Array(K), px: new Float32Array(K), py: new Float32Array(K), slack: 1.5, pull: 0, length: 1, ax: 0, ay: 0, bx: 0, by: 0 });
  const ropes = tools.flatMap((_, i) => refs[i].length ? refs[i].map(r => make(i, names.indexOf(r))) : [make(i, -1)]);
  let active: { tool: number; hold: number } | null = null, settled = 0, fresh = true, wide = 0;

  function measure() {
    const o = canvas.getBoundingClientRect(), heads = tools.map(t => t.querySelector('.tool-name')!.getBoundingClientRect()), ends = holds.map(h => h.querySelector('a')!.getBoundingClientRect());
    const count = new Map<number, number>(), many = new Map<number, number>(); ropes.forEach(r => many.set(r.hold, (many.get(r.hold) || 0) + 1));
    wide = o.width;
    for (const r of ropes) {
      const a = heads[r.tool]; r.ax = a.right - o.left + 14; r.ay = a.top - o.top + a.height * .54;
      if (r.hold < 0) { r.length = 46 + (r.tool * 37 % 41); continue; }
      const b = ends[r.hold], n = count.get(r.hold) || 0; count.set(r.hold, n + 1); r.bx = b.left - o.left - 18; r.by = b.top - o.top + b.height * (.24 + .56 * (many.get(r.hold)! > 1 ? n / (many.get(r.hold)! - 1) : .5)); r.length = Math.hypot(r.bx - r.ax, r.by - r.ay);
    }
    // They start in a heap above the frame and drop into place.
    if (fresh && wide) { fresh = false; for (const r of ropes) for (let k = 0; k < K; k++) { const f = k / (K - 1), high = calm.matches ? 0 : 420 + (r.tool * 53 % 200); r.x[k] = r.px[k] = r.hold < 0 ? r.ax + k * 2 : r.ax + (r.bx - r.ax) * f; r.y[k] = r.py[k] = (r.hold < 0 ? r.ay + r.length * f : r.ay + (r.by - r.ay) * f) - high * Math.sin(f * Math.PI) - (calm.matches ? 0 : 60); } }
  }
  const wake = stage(canvas, (pen, w, h, dt) => {
    pen.clearRect(0, 0, w, h); settled += dt;
    const steps = calm.matches ? 60 : Math.max(1, Math.round(dt * 60)); let motion = 0;
    for (const r of ropes) {
      const chosen = active && (active.tool >= 0 ? r.tool === active.tool : r.hold === active.hold && r.hold >= 0), entry = settled < .9;
      const want = r.hold < 0 ? 1 : chosen ? .985 : active ? 1.24 : entry ? 1.34 : 1.055 + (r.tool * 7 % 5) * .010;
      r.pull += ((chosen ? 1 : 0) - r.pull) * (calm.matches ? 1 : 1 - Math.exp(-dt * 10));
      for (let n = 0; n < steps; n++) {
        r.slack += (want - r.slack) * (calm.matches ? .3 : 1 - Math.exp(-(chosen ? 13 : 4.5) / 60));
        const seg = r.length * r.slack / (K - 1), damp = r.hold < 0 ? .985 : .955;
        for (let k = 1; k < K; k++) { const vx = (r.x[k] - r.px[k]) * damp, vy = (r.y[k] - r.py[k]) * damp; r.px[k] = r.x[k]; r.py[k] = r.y[k]; r.x[k] += vx; r.y[k] += vy + .42; motion = Math.max(motion, Math.abs(vx), Math.abs(vy)); }
        for (let it = 0; it < 14; it++) {
          r.x[0] = r.ax; r.y[0] = r.ay; if (r.hold >= 0) { r.x[K - 1] = r.bx; r.y[K - 1] = r.by; }
          for (let k = 1; k < K; k++) { const dx = r.x[k] - r.x[k - 1], dy = r.y[k] - r.y[k - 1], d = Math.hypot(dx, dy) || 1e-3, f = (d - seg) / d * .5; r.x[k - 1] += dx * f; r.y[k - 1] += dy * f; r.x[k] -= dx * f; r.y[k] -= dy * f; }
        }
        r.x[0] = r.ax; r.y[0] = r.ay; if (r.hold >= 0) { r.x[K - 1] = r.bx; r.y[K - 1] = r.by; }
      }
    }
    pen.lineCap = pen.lineJoin = 'round';
    for (const r of [...ropes].sort((a, b) => a.pull - b.pull)) {
      const line = new Path2D(); line.moveTo(r.x[0], r.y[0]); for (let k = 1; k < K - 1; k++) line.quadraticCurveTo(r.x[k], r.y[k], (r.x[k] + r.x[k + 1]) / 2, (r.y[k] + r.y[k + 1]) / 2); line.lineTo(r.x[K - 1], r.y[K - 1]);
      pen.globalAlpha = active ? .20 + .80 * r.pull : .85; pen.lineWidth = 3 + r.pull * 1; pen.strokeStyle = r.pull > .5 ? '#F6F1E4' : '#A59E8F'; pen.stroke(line);
      // The lay of the rope: short dark turns along it.
      pen.lineWidth = 1.5 + r.pull * .4; pen.setLineDash([1.6, 4.6]); pen.strokeStyle = 'rgba(8,11,16,.85)'; pen.stroke(line); pen.setLineDash([]);
      pen.fillStyle = r.pull > .5 ? '#D2513F' : '#7E3A31'; for (const k of r.hold < 0 ? [0] : [0, K - 1]) { pen.beginPath(); pen.arc(r.x[k], r.y[k], 3.6 + r.pull * 1.6, 0, 7); pen.fill(); }
    }
    pen.globalAlpha = 1; root.dataset.taut = String(ropes.filter(r => r.pull > .9).length);
    return !calm.matches && (motion > .06 || settled < 1.5);
  }, () => { measure(); settled = calm.matches ? 2 : settled; });
  new ResizeObserver(() => { measure(); wake(); }).observe(root); document.fonts?.ready.then(() => { measure(); wake(); });

  function choose(tool: number, hold: number) {
    active = tool < 0 && hold < 0 ? null : { tool, hold };
    tools.forEach((t, i) => t.classList.toggle('is-lit', !!active && (i === tool || hold >= 0 && refs[i].includes(names[hold])))); holds.forEach((t, i) => t.classList.toggle('is-lit', !!active && (i === hold || tool >= 0 && refs[tool].includes(names[i]))));
    root.classList.toggle('is-pulled', !!active);
    note.textContent = tool < 0 ? '' : refs[tool].length ? '' : root.dataset.loose!;
    wake();
  }
  tools.forEach((t, i) => { const b = t.querySelector('.tool-name')!; b.addEventListener('pointerenter', () => choose(i, -1)); b.addEventListener('focus', () => choose(i, -1)); b.addEventListener('click', () => choose(i, -1)); b.setAttribute('aria-label', [b.textContent, ...refs[i]].join(', ')); });
  holds.forEach((t, i) => { const a = t.querySelector('a')!; a.addEventListener('pointerenter', () => choose(-1, i)); a.addEventListener('focus', () => choose(-1, i)); });
  root.addEventListener('pointerleave', () => choose(-1, -1)); root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget as Node)) choose(-1, -1); });
}
