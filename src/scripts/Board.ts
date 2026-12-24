import { stage, calm, seeded } from './stage';

const GX = 132, GY = 84;
type Pin = { x: number; y: number }; type Net = { layer: number; path: Pin[]; length: number };
type Part = { x: number; y: number; w: number; h: number; tall: number; kind: 'chip' | 'socket' | 'small' | 'can' | 'lamp' };

/** An invented layout. The traces are not drawn by hand: a small maze router finds them, layer by layer, on load. */
function layout() {
  const rand = seeded(90017), parts: Part[] = [], blocked = [new Uint8Array(GX * GY), new Uint8Array(GX * GY)], pads: Pin[] = [], vias: Pin[] = [], nets: Net[] = [];
  const add = (x: number, y: number, w: number, h: number, tall: number, kind: Part['kind']) => parts.push({ x, y, w, h, tall, kind });
  add(55, 30, 24, 24, 3, 'chip'); add(96, 14, 15, 18, 2.4, 'chip'); add(98, 54, 14, 14, 2.4, 'chip'); add(26, 12, 14, 10, 2.2, 'chip'); add(26, 58, 12, 14, 2.2, 'chip');
  add(3, 22, 8, 40, 8, 'socket'); add(121, 24, 8, 34, 7, 'socket'); add(60, 68, 12, 7, 5, 'can'); add(62, 9, 9, 7, 3.6, 'can'); add(86, 70, 3, 3, 1.6, 'lamp');
  const rows = (p: Part, side: string, count: number) => Array.from({ length: count }, (_, i) => {
    const f = (i + .5) / count;
    return side === 'l' ? { x: p.x - 2, y: Math.round(p.y + f * p.h) } : side === 'r' ? { x: p.x + p.w + 1, y: Math.round(p.y + f * p.h) } : side === 't' ? { x: Math.round(p.x + f * p.w), y: p.y - 2 } : { x: Math.round(p.x + f * p.w), y: p.y + p.h + 1 };
  });
  const [core, ne, se, nw, sw, left, right, canA, canB, lamp] = parts;
  const links: [Pin, Pin][] = []; const tie = (a: Pin[], b: Pin[]) => a.forEach((p, i) => b[i] && links.push([p, b[i]]));
  tie(rows(core, 'l', 8), rows(left, 'r', 8)); tie(rows(core, 'r', 8), rows(right, 'l', 8));
  tie(rows(core, 't', 8).slice(4), rows(ne, 'l', 4)); tie(rows(core, 't', 8).slice(0, 4).reverse(), rows(nw, 'r', 4)); tie(rows(core, 'b', 8).slice(4).reverse(), rows(se, 'l', 4)); tie(rows(core, 'b', 8).slice(0, 4), rows(sw, 'r', 4));
  tie(rows(nw, 'l', 3), rows(left, 't', 3)); tie(rows(sw, 'l', 3), rows(left, 'b', 3)); tie(rows(ne, 'r', 4), rows(right, 't', 4)); tie(rows(se, 'r', 4), rows(right, 'b', 4));
  tie(rows(canA, 'l', 1), rows(sw, 'b', 1)); tie(rows(canA, 'r', 1), [{ x: lamp.x - 2, y: lamp.y + 1 }]); tie(rows(canB, 'r', 1), rows(ne, 't', 1)); tie(rows(canB, 'l', 1), rows(nw, 't', 1)); tie(rows(ne, 'b', 4), rows(se, 't', 4));
  const cell = (x: number, y: number) => y * GX + x;
  const block = (map: Uint8Array, x: number, y: number, r: number, v = 1) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < GX && b < GY) map[cell(a, b)] = Math.max(map[cell(a, b)], v); } };
  // Copper may not run under a part on the top side, nor close to the edge on either.
  for (const p of parts) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) blocked[0][cell(x, y)] = 1;
  for (const map of blocked) for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) if (x < 3 || y < 3 || x > GX - 4 || y > GY - 4) map[cell(x, y)] = 1;
  for (const l of links) for (const p of l) { pads.push(p); block(blocked[0], p.x, p.y, 1); block(blocked[1], p.x, p.y, 1); }
  const open = new Float32Array(GX * GY), from = new Int32Array(GX * GY), steps = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  function route(a: Pin, b: Pin, map: Uint8Array): Pin[] | null {
    open.fill(Infinity); from.fill(-1); const start = cell(a.x, a.y), end = cell(b.x, b.y), heap: [number, number][] = [[0, start]]; open[start] = 0;
    const near = (x: number, y: number, p: Pin) => Math.abs(x - p.x) <= 1 && Math.abs(y - p.y) <= 1;
    const push = (n: [number, number]) => { heap.push(n); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) {
      const [, i] = pop(); if (i === end) break;
      const x = i % GX, y = (i / GX) | 0, prev = from[i], turn = prev < 0 ? -1 : steps.findIndex(([u, v]) => u === x - prev % GX && v === y - ((prev / GX) | 0));
      for (let d = 0; d < 8; d++) {
        const u = x + steps[d][0], v = y + steps[d][1]; if (u < 0 || v < 0 || u >= GX || v >= GY) continue;
        const n = cell(u, v); if (map[n] && !near(u, v, a) && !near(u, v, b)) continue;
        // Bends cost a little and sharp ones a lot, which is what makes it look like a board.
        const bend = turn < 0 ? 0 : Math.min((d - turn + 8) % 8, (turn - d + 8) % 8), cost = open[i] + (d % 2 ? 1.414 : 1) + (bend === 0 ? 0 : bend === 1 ? .9 : 12);
        if (cost < open[n]) { open[n] = cost; from[n] = i; const dx = Math.abs(u - b.x), dy = Math.abs(v - b.y); push([cost + Math.max(dx, dy) + .414 * Math.min(dx, dy), n]); }
      }
    }
    if (from[end] < 0) return null;
    const path: Pin[] = []; for (let i = end; i >= 0; i = from[i]) path.unshift({ x: i % GX, y: (i / GX) | 0 });
    return path;
  }
  links.sort((p, q) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) - Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y));
  for (const [a, b] of links) for (const layer of [0, 1]) {
    const path = route(a, b, blocked[layer]); if (!path) continue;
    for (const p of path) block(blocked[layer], p.x, p.y, 1);
    if (layer) vias.push(a, b);
    const corners = path.filter((p, i) => !i || i === path.length - 1 || path[i + 1].x - p.x !== p.x - path[i - 1].x || path[i + 1].y - p.y !== p.y - path[i - 1].y);
    nets.push({ layer, path: corners, length: corners.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - corners[i].x, p.y - corners[i].y), 0) }); break;
  }
  // Decoupling parts go wherever the router left room.
  for (let tries = 0, n = 0; tries < 900 && n < 26; tries++) {
    const x = 5 + Math.floor(rand() * (GX - 14)), y = 5 + Math.floor(rand() * (GY - 12)), flat = rand() > .5, w = flat ? 4 : 2, h = flat ? 2 : 4; let clear = true;
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (blocked[0][cell(x + i, y + j)]) clear = false;
    if (!clear) continue; n++; add(x, y, w, h, 1.1, 'small'); for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) blocked[0][cell(x + i, y + j)] = 1;
  }
  return { parts, pads, vias, nets, asked: links.length };
}

export default function board(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!, names = canvas.dataset.layers!.split('|');
  const { parts, pads, vias, nets, asked } = layout();
  canvas.dataset.routed = `${nets.length}/${asked}`;
  const copper = [0, 1].map(layer => { const p = new Path2D(); for (const n of nets) if (n.layer === layer) { p.moveTo(n.path[0].x, n.path[0].y); n.path.slice(1).forEach(q => p.lineTo(q.x, q.y)); } return p; });
  const outline = new Path2D(); outline.roundRect(0, 0, GX, GY, 5);
  const holes = new Path2D(); for (const [x, y] of [[5, 5], [GX - 5, 5], [5, GY - 5], [GX - 5, GY - 5]]) { holes.moveTo(x + 2, y); holes.arc(x, y, 2, 0, 7); }
  const land = new Path2D(); for (const p of pads) land.rect(p.x - .9, p.y - .9, 1.8, 1.8);
  const drill = new Path2D(); for (const p of vias) { drill.moveTo(p.x + 1.1, p.y); drill.arc(p.x, p.y, 1.1, 0, 7); }
  // A plane is copper everywhere except around the holes that pass through it.
  const pour = new Path2D(); pour.roundRect(2, 2, GX - 4, GY - 4, 4); for (const p of vias) { pour.moveTo(p.x + 2, p.y); pour.arc(p.x, p.y, 2, 0, 7); } for (const [x, y] of [[5, 5], [GX - 5, 5], [5, GY - 5], [GX - 5, GY - 5]]) { pour.moveTo(x + 3.4, y); pour.arc(x, y, 3.4, 0, 7); }
  let shut = 0, aim = 0, lean = 0, leanTo = 0, lifted = -1, time = 0; const out = [0, 0, 0, 0, 0];

  const wake = stage(canvas, (pen, w, h, dt) => {
    const rect = canvas.getBoundingClientRect(), seen = (innerHeight * .96 - rect.top) / (innerHeight * .44 + rect.height * .62);
    aim = calm.matches ? 1 : Math.max(0, Math.min(1, (seen - .28) / .60)); shut += (aim - shut) * (calm.matches ? 1 : 1 - Math.exp(-dt * 4.2)); lean += (leanTo - lean) * (1 - Math.exp(-dt * 5)); time += dt;
    const close = shut * shut * (3 - 2 * shut), wide = Math.min(w * .92 / 1.42, h * .98), unit = wide / GX * (.90 + .16 * close), turn = .56 + lean * .16 - (1 - close) * .10, flat = .52;
    const gap = (1 - close) * h * .140, c = Math.cos(turn), s = Math.sin(turn), cx = w * .53, cy = h * .50 + gap * 2.05;
    const point = (x: number, y: number, z: number) => [cx + ((x - GX / 2) * c - (y - GY / 2) * s) * unit, cy + ((x - GX / 2) * s + (y - GY / 2) * c) * unit * flat - z];
    pen.clearRect(0, 0, w, h);
    const ratio = canvas.width / w;
    const on = (z: number, slide: number, draw: () => void) => { pen.save(); const [ox, oy] = point(0, 0, z); pen.setTransform(c * unit * ratio, s * unit * flat * ratio, -s * unit * ratio, c * unit * flat * ratio, (ox + slide) * ratio, oy * ratio); draw(); pen.restore(); };
    // Bottom up: signal, power, ground, signal, parts.
    for (let i = 0; i < 5; i++) {
      const id = 4 - i; out[id] += ((lifted === id ? 1 : 0) - out[id]) * (1 - Math.exp(-dt * 9));
      const z = i * (gap + 1.6 * unit * .55) - (close > .98 ? 0 : 0), slide = out[id] * w * .035, dim = lifted >= 0 && lifted !== id ? .38 : 1;
      pen.globalAlpha = dim;
      if (i < 4) on(z, slide, () => {
        pen.fillStyle = i === 3 ? 'rgba(12,24,36,.94)' : 'rgba(9,17,26,.90)'; pen.fill(outline); pen.lineWidth = .5; pen.strokeStyle = 'rgba(143,180,210,.55)'; pen.stroke(outline);
        pen.lineJoin = pen.lineCap = 'round';
        if (i === 1 || i === 2) { pen.fillStyle = i === 2 ? 'rgba(143,180,210,.20)' : 'rgba(196,96,70,.20)'; pen.fill(pour, 'evenodd'); }
        else { const top = i === 3; pen.lineWidth = .95; pen.strokeStyle = top ? '#D9D3C6' : '#7FA2BE'; pen.stroke(copper[top ? 0 : 1]); if (top) { pen.fillStyle = '#EDE8DC'; pen.fill(land); } }
        pen.fillStyle = i === 3 ? '#C9C2B4' : 'rgba(201,194,180,.75)'; pen.fill(drill); pen.fillStyle = '#05070B'; pen.fill(holes);
        const bore = new Path2D(); for (const p of vias) { bore.moveTo(p.x + .5, p.y); bore.arc(p.x, p.y, .5, 0, 7); } pen.fill(bore);
        // Once it is one board, something runs on it.
        if (i === 3 && close > .97 && !calm.matches) nets.forEach((n, k) => {
          if (k % 3 !== Math.floor(time / 2.6) % 3) return; let d = ((time / 2.6) % 1) * (n.length + 14) - 7; if (n.layer) return;
          for (let q = 1; q < n.path.length; q++) { const a = n.path[q - 1], b = n.path[q], l = Math.hypot(b.x - a.x, b.y - a.y); if (d <= l && d >= 0) { const f = d / l, tail = Math.max(0, f - 5 / l); pen.strokeStyle = '#8FD0FF'; pen.lineWidth = 1.5; pen.beginPath(); pen.moveTo(a.x + (b.x - a.x) * tail, a.y + (b.y - a.y) * tail); pen.lineTo(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); pen.stroke(); break; } d -= l; }
        });
      });
      else for (const p of [...parts].sort((a, b) => (a.x + a.w) * s + (a.y + a.h) * c - (b.x + b.w) * s - (b.y + b.h) * c)) {
        const base = (close > .985 ? 3 : 3 + (1 - close)) * (gap + 1.6 * unit * .55), tall = p.tall * unit * .62, q = [[p.x, p.y], [p.x + p.w, p.y], [p.x + p.w, p.y + p.h], [p.x, p.y + p.h]];
        const low = q.map(([x, y]) => { const r = point(x, y, base); r[0] += slide; return r; }), top = low.map(([x, y]) => [x, y - tall]);
        const face = (a: number[][], fill: string) => { pen.beginPath(); a.forEach(([x, y], k) => k ? pen.lineTo(x, y) : pen.moveTo(x, y)); pen.closePath(); pen.fillStyle = fill; pen.fill(); };
        const tone = p.kind === 'small' ? ['#8C8676', '#5C5749', '#C9C2B1'] : p.kind === 'can' ? ['#7F8890', '#4C545C', '#B9C0C6'] : p.kind === 'socket' ? ['#2A3440', '#19212A', '#3A4653'] : p.kind === 'lamp' ? ['#8E2F24', '#5E1D16', close > .97 && Math.sin(time * 3) > -.2 ? '#FF6B50' : '#C4483A'] : ['#161C24', '#0C1016', '#222B36'];
        face([low[3], low[2], top[2], top[3]], tone[0]); face([low[2], low[1], top[1], top[2]], tone[1]); face(top, tone[2]);
        pen.lineWidth = .7; pen.strokeStyle = 'rgba(230,225,214,.30)'; pen.stroke();
        if (p.kind === 'chip') { const [x, y] = point(p.x + 2.4, p.y + 2.4, base); pen.fillStyle = 'rgba(230,225,214,.75)'; pen.beginPath(); pen.ellipse(x + slide, y - tall, unit * .9, unit * .5, 0, 0, 7); pen.fill(); }
        if (p.kind === 'socket') for (let k = 0; k < 8; k++) { const [x, y] = point(p.x + p.w / 2, p.y + (k + .5) / 8 * p.h, base); pen.fillStyle = '#D9D3C6'; pen.beginPath(); pen.ellipse(x + slide, y - tall, unit * 1.0, unit * .56, 0, 0, 7); pen.fill(); }
      }
      pen.globalAlpha = 1;
      // Names stand beside the layers while they are apart.
      const show = Math.max(0, 1 - close * 1.7); if (show > .02) { const [x, y] = point(0, GY, z); pen.globalAlpha = show * dim; pen.font = `italic 17px ${getComputedStyle(root).fontFamily}`; pen.textAlign = 'right'; pen.textBaseline = 'middle'; pen.fillStyle = '#E6E1D6'; const tx = Math.max(62, x - 26); pen.fillText(names[id], tx, y + 2); pen.strokeStyle = 'rgba(230,225,214,.5)'; pen.lineWidth = 1; pen.beginPath(); pen.moveTo(tx + 8, y); pen.lineTo(x + slide - 3, y); pen.stroke(); pen.globalAlpha = 1; }
    }
    canvas.dataset.shut = close.toFixed(2);
    return !calm.matches;
  }, undefined, () => Math.abs(aim - shut) < .002 && Math.abs(leanTo - lean) < .002 && lifted < 0);
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(); leanTo = (e.clientX - r.left) / r.width * 2 - 1;
    const y = (e.clientY - r.top) / r.height; lifted = shut > .6 ? -1 : Math.max(0, Math.min(4, Math.floor((y - .16) / .15))); wake();
  });
  canvas.addEventListener('pointerleave', () => { leanTo = 0; lifted = -1; });
  addEventListener('scroll', () => { if (calm.matches) wake(); }, { passive: true });
}
