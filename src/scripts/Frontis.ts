import { stage, calm, seeded } from './stage';

type Point = { x: number; y: number };

export default function frontis(root: HTMLElement) { (root.dataset.figure === 'mirror' ? mirror : rosette)(root, root.querySelector('canvas')!); }

/** The only figure on the stage whose answer can be known in advance. Strike it and it stops agreeing with itself. */
function mirror(_: HTMLElement, canvas: HTMLCanvasElement) {
  const trail: Point[] = [], N = 46; let hand: Point | null = null, time = 0, head: Point = { x: .3, y: .5 }, speed: Point = { x: 0, y: 0 }, struck: { x: number; y: number; at: number; seed: number } | null = null;
  const layer = document.createElement('canvas');
  function figure(pen: CanvasRenderingContext2D, w: number, h: number, flip: boolean, tone: string) {
    // One brush-stroke body, following the hand. It thins where it moves fast.
    pen.fillStyle = tone; pen.beginPath(); const left: Point[] = [], right: Point[] = [];
    for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4, k = i / N, t = Math.sin(Math.PI * Math.min(1, k * 1.08)) ** .7 * w * .040 / (1 + d * 34) + .4; const x = (flip ? 1 - b.x : b.x) * w, y = b.y * h, nx = -dy / d * (flip ? -1 : 1) * t, ny = dx / d * t; left.push({ x: x + nx, y: y + ny }); right.unshift({ x: x - nx, y: y - ny }); }
    [...left, ...right].forEach((p, i) => i ? pen.lineTo(p.x, p.y) : pen.moveTo(p.x, p.y)); pen.closePath(); pen.fill();
  }
  const wake = stage(canvas, (pen, w, h, dt) => {
    time += dt; const idle = { x: .27 + Math.sin(time * .53) * .15 + Math.sin(time * 1.31) * .05, y: .50 + Math.sin(time * .74 + 1) * .24 }, to = hand || idle;
    if (calm.matches) { trail.length = 0; for (let i = 0; i < N; i++) trail.push({ x: .20 + Math.sin(i * .10) * .12, y: .24 + i / N * .5 }); }
    else { speed.x += ((to.x - head.x) * 46 - speed.x * 9) * dt; speed.y += ((to.y - head.y) * 46 - speed.y * 9) * dt; head = { x: head.x + speed.x * dt, y: head.y + speed.y * dt }; trail.push(head); while (trail.length > N) trail.shift(); }
    const cx = w * .5, cy = h * .5, rx = Math.min(w * .30, h * .36), ry = Math.min(h * .455, rx * 1.42);
    pen.clearRect(0, 0, w, h); figure(pen, w, h, false, 'rgba(230,225,214,.36)');
    if (layer.width !== canvas.width) { layer.width = canvas.width; layer.height = canvas.height; }
    const inner = layer.getContext('2d')!, ratio = canvas.width / w; inner.setTransform(ratio, 0, 0, ratio, 0, 0); inner.clearRect(0, 0, w, h);
    const glass = inner.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry); glass.addColorStop(0, '#26323E'); glass.addColorStop(.34, '#0C1219'); glass.addColorStop(.62, '#121B25'); glass.addColorStop(1, '#2C3A47'); inner.fillStyle = glass; inner.fillRect(0, 0, w, h); figure(inner, w, h, true, '#EFEADD');
    pen.save(); pen.beginPath(); pen.ellipse(cx, cy, rx, ry, 0, 0, 7); pen.clip();
    if (!struck) pen.drawImage(layer, 0, 0, w, h);
    else {
      const age = time - struck.at, apart = Math.min(1, age * 7) * (1 - Math.max(0, Math.min(1, (age - 4.5) / 2.6))), rand = seeded(struck.seed), rays = 11, angles = Array.from({ length: rays }, (_, i) => (i + rand() * .75) / rays * Math.PI * 2), rings = [0, .16 + rand() * .06, .42 + rand() * .08, 2.6].map(r => r * ry);
      pen.fillStyle = '#05070B'; pen.fillRect(0, 0, w, h);
      for (let i = 0; i < rays; i++) for (let r = 0; r < 3; r++) {
        const a = angles[i], b = angles[(i + 1) % rays] + (i === rays - 1 ? Math.PI * 2 : 0), wob = 1 + (rand() - .5) * .18, q = [[a, rings[r]], [b, rings[r]], [b, rings[r + 1] * (r < 2 ? wob : 1)], [a, rings[r + 1] * (r < 2 ? wob : 1)]].map(([t, d]) => ({ x: struck!.x + Math.cos(t) * d, y: struck!.y + Math.sin(t) * d }));
        const spin = (rand() - .5) * .16 * apart, dx = (rand() - .5) * w * .075 * apart, dy = ((rand() - .5) * .06 + .014) * h * apart, mx = (q[0].x + q[2].x) / 2, my = (q[0].y + q[2].y) / 2;
        pen.save(); pen.beginPath(); q.forEach((p, k) => k ? pen.lineTo(p.x, p.y) : pen.moveTo(p.x, p.y)); pen.closePath(); pen.lineWidth = 1.1 * apart + .01; pen.strokeStyle = `rgba(214,228,240,${.75 * apart})`; pen.stroke(); pen.clip(); pen.translate(mx + dx, my + dy); pen.rotate(spin); pen.translate(-mx, -my); pen.drawImage(layer, 0, 0, w, h); pen.fillStyle = `rgba(${rand() > .5 ? '190,215,235' : '0,0,0'},${.10 * apart})`; pen.fillRect(-w, -h, w * 3, h * 3); pen.restore();
      }
      if (age > 7.2) struck = null;
    }
    pen.restore();
    pen.lineWidth = 5; pen.strokeStyle = '#6B6455'; pen.beginPath(); pen.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, 7); pen.stroke(); pen.lineWidth = 1.4; pen.strokeStyle = '#D9D2C2'; pen.beginPath(); pen.ellipse(cx - .8, cy - 1, rx + 4, ry + 4, 0, 0, 7); pen.stroke();
    return !calm.matches;
  });
  const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  canvas.addEventListener('pointermove', e => { hand = at(e); }); canvas.addEventListener('pointerleave', () => { hand = null; });
  canvas.addEventListener('pointerdown', e => { const r = canvas.getBoundingClientRect(), p = at(e); struck = { x: p.x * r.width, y: p.y * r.height, at: time, seed: 1 + Math.floor(Math.random() * 9e5) }; if (calm.matches) time += 1; canvas.dataset.struck = '1'; wake(); });
}

/** The engraving on a certificate is made of many lines so that no single hand can copy it. Here each one is somebody's. */
function rosette(_: HTMLElement, canvas: HTMLCanvasElement) {
  const N = 30, M = 240, share = new Float32Array(N), pull = new Float32Array(N); let hand: Point | null = null, time = 0;
  stage(canvas, (pen, w, h, dt) => {
    time += dt; const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .47; pen.clearRect(0, 0, w, h); let all = 0;
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, near = hand ? Math.max(0, 1 - Math.hypot(hand.x - x, hand.y - y) / (R * .42)) : 0;
      // Left alone, a few come forward and step back again. Someone has to ask the others.
      const lone = Math.max(0, Math.sin(time * .32 - k * .72)) ** 6 * .55; pull[k] = Math.max(near > .12 ? 1 : 0, pull[k] - dt * .085); const want = calm.matches ? 1 : Math.max(lone, pull[k]); share[k] += (want - share[k]) * (1 - Math.exp(-dt * 3.4)); all += share[k] / N;
    }
    pen.lineJoin = 'round';
    for (let k = 0; k < N; k++) {
      const s = share[k], base = R * (.20 + .56 * (k + .5) / N), swing = R * .155 * s, petals = 12, phase = k * .36, line = new Path2D();
      for (let i = 0; i <= M; i++) { const t = i / M * Math.PI * 2, r = base + swing * Math.sin(t * petals + phase) + swing * .30 * Math.sin(t * petals * 2 - phase * 1.7 + time * .10); const x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r; if (i) line.lineTo(x, y); else line.moveTo(x, y); }
      pen.globalAlpha = .16 + .74 * s; pen.lineWidth = .75 + .35 * s; pen.strokeStyle = k % 5 === 2 ? '#8FB4D2' : '#E6E1D6'; pen.stroke(line);
    }
    for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2 - Math.PI / 2, s = share[k], reach = R * (1 - .055 * s), x = cx + Math.cos(a) * reach, y = cy + Math.sin(a) * reach; pen.globalAlpha = .40 + .60 * s; pen.fillStyle = '#E6E1D6'; pen.beginPath(); pen.arc(x, y, R * (.014 + .007 * s), 0, 7); pen.fill(); pen.lineWidth = R * .008; pen.strokeStyle = '#E6E1D6'; pen.beginPath(); pen.arc(cx + Math.cos(a) * (reach + R * .040), cy + Math.sin(a) * (reach + R * .040), R * .026, a + Math.PI * .62, a + Math.PI * 1.38); pen.stroke(); }
    // Only when nearly everyone has a hand in it does the seal come down.
    const sealed = Math.max(0, Math.min(1, (all - .62) / .16)); canvas.dataset.share = all.toFixed(2);
    if (sealed > 0) { pen.globalAlpha = sealed; pen.save(); pen.translate(cx, cy); pen.rotate(-.06); pen.scale(1.5 - .5 * sealed, 1.5 - .5 * sealed); const u = R * .115; pen.fillStyle = '#AE3A2E'; pen.fillRect(-u, -u, u * 2, u * 2); pen.strokeStyle = '#F6EEE2'; pen.lineWidth = u * .10; pen.strokeRect(-u * .80, -u * .80, u * 1.6, u * 1.6); for (let i = 0; i < 3; i++) { pen.beginPath(); pen.moveTo(-u * .5, (i - 1) * u * .42); pen.lineTo(u * .5, (i - 1) * u * .42); pen.stroke(); } pen.beginPath(); pen.moveTo(0, -u * .42); pen.lineTo(0, u * .42); pen.stroke(); pen.restore(); }
    pen.globalAlpha = 1; return !calm.matches;
  }, undefined, () => !hand);
  canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); hand = { x: e.clientX - r.left, y: e.clientY - r.top }; }); canvas.addEventListener('pointerleave', () => { hand = null; });
}
