const W = 88, H = 60;
const INK = ['#10161E', '#1C2733', '#2E3D4C', '#E9E3D6', '#CFC7B7', '#A89F8E', '#7A4A30', '#4E2E1F', '#C9C2B4', '#B23A2C'].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));

/** A photograph small enough to count: 88 × 60 pixels, drawn here, so that one of them can matter. */
function picture() {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), p = c.getContext('2d', { willReadFrequently: true })!;
  const wall = p.createLinearGradient(0, 0, W, H); wall.addColorStop(0, '#2E3D4C'); wall.addColorStop(1, '#10161E'); p.fillStyle = wall; p.fillRect(0, 0, W, H);
  p.fillStyle = '#1C2733'; p.fillRect(0, 49, W, 11);
  p.save(); p.translate(33, 34); p.rotate(-.30);
  p.fillStyle = '#10161E'; p.beginPath(); p.ellipse(2, 15, 25, 5, .2, 0, 7); p.fill();
  // Offset body, like the one he plays: white, two horns, a dark guard.
  p.fillStyle = '#E9E3D6'; p.beginPath(); p.moveTo(17, -9); p.bezierCurveTo(12, -17, 4, -13, 0, -10); p.bezierCurveTo(-8, -13, -20, -15, -24, -4); p.bezierCurveTo(-27, 8, -17, 16, -6, 12); p.bezierCurveTo(0, 9, 6, 12, 12, 13); p.bezierCurveTo(19, 13, 20, 8, 14, 4); p.lineTo(14, -2); p.closePath(); p.fill();
  p.fillStyle = '#CFC7B7'; p.beginPath(); p.moveTo(-24, 0); p.bezierCurveTo(-25, 10, -16, 16, -6, 12); p.bezierCurveTo(0, 9, 6, 12, 12, 13); p.lineTo(11, 10); p.bezierCurveTo(4, 9, -4, 7, -10, 9); p.bezierCurveTo(-18, 10, -22, 6, -24, 0); p.fill();
  p.fillStyle = '#1C2733'; p.beginPath(); p.moveTo(12, 4); p.lineTo(-8, 5); p.lineTo(-13, 9); p.lineTo(-3, 9); p.lineTo(9, 9); p.closePath(); p.fill();
  p.fillStyle = '#7A4A30'; p.fillRect(8, -3, 41, 5); p.fillStyle = '#4E2E1F'; for (let i = 0; i < 9; i++) p.fillRect(14 + i * 4, -3, 1, 5);
  p.fillStyle = '#E9E3D6'; p.beginPath(); p.moveTo(48, -4); p.lineTo(59, -7); p.lineTo(60, -1); p.lineTo(49, 3); p.fill(); p.fillStyle = '#A89F8E'; for (let i = 0; i < 3; i++) { p.fillRect(51 + i * 3, -7, 1, 2); p.fillRect(51 + i * 3, 2, 1, 2); }
  p.fillStyle = '#10161E'; p.fillRect(2, -4, 3, 7); p.fillRect(-7, -4, 3, 7); p.fillStyle = '#C9C2B4'; p.fillRect(-14, -3, 2, 6); p.fillStyle = '#A89F8E'; p.fillRect(-13, -1, 62, 1);
  p.restore();
  // Reduced to a small palette, so the file is the same on every machine that draws it.
  const d = p.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
  for (let i = 0; i < out.length; i++) { let best = 0, near = Infinity; INK.forEach((c2, k) => { const e = (d[i * 4] - c2[0]) ** 2 + (d[i * 4 + 1] - c2[1]) ** 2 + (d[i * 4 + 2] - c2[2]) ** 2; if (e < near) { near = e; best = k; } }); out[i] = best; }
  return out;
}

export default function record(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!, pen = canvas.getContext('2d')!, print = root.querySelector<HTMLCanvasElement>('[data-print]')!, state = root.querySelector<HTMLElement>('[data-state]')!, restore = root.querySelector<HTMLButtonElement>('[data-restore]')!;
  canvas.width = W; canvas.height = H;
  const original = picture(), pixels = original.slice(), signed = new Set<string>(); let sealed: Uint8Array | null = null, now: Uint8Array | null = null, turn = 0;
  function show() { const image = pen.createImageData(W, H); pixels.forEach((k, i) => { image.data.set([...INK[k], 255], i * 4); }); pen.putImageData(image, 0, 0); }
  const digest = async () => {
    const said = new TextEncoder().encode(Array.from(root.querySelectorAll('q'), q => q.textContent).join('\n')), all = new Uint8Array(pixels.length + said.length);
    all.set(pixels); all.set(said, pixels.length);
    return new Uint8Array(await crypto.subtle.digest('SHA-256', all));
  };
  const bit = (h: Uint8Array, i: number) => h[i >> 3] >> (7 - (i & 7)) & 1;
  /** 256 bits as a 16 × 16 seal. No two files cut the same one. */
  function cut() {
    const u = 9, pad = 11, size = 16 * u + pad * 2, gap = 30, k = Math.min(devicePixelRatio || 1, 2), both = !!sealed && !!now && !sealed.every((v, i) => v === now![i]);
    print.width = (size * 2 + gap) * k; print.height = size * k; const p = print.getContext('2d')!; p.scale(k, k); if (!sealed) return 0; let changed = 0;
    const stone = (x: number, h: Uint8Array, base: string, ink: string) => { p.fillStyle = base; p.beginPath(); p.moveTo(x + 2, 1); p.lineTo(x + size - 1, 3); p.lineTo(x + size - 3, size - 1); p.lineTo(x, size - 2); p.fill(); for (let i = 0; i < 256; i++) { const on = bit(h, i), differ = both && x > 0 && on !== bit(sealed!, i); if (differ) changed++; if (on || differ) { p.fillStyle = differ ? '#E3796B' : ink; p.globalAlpha = differ && !on ? .55 : 1; p.fillRect(x + pad + (i % 16) * u, pad + (i >> 4) * u, u - .6, u - .6); p.globalAlpha = 1; } } };
    stone(0, sealed, '#AE3A2E', '#F6EEE2');
    if (both) { p.strokeStyle = '#07090D'; p.lineWidth = 4; p.lineJoin = 'round'; p.beginPath(); p.moveTo(size * .60, -2); p.lineTo(size * .52, size * .22); p.lineTo(size * .63, size * .40); p.lineTo(size * .40, size * .60); p.lineTo(size * .50, size * .80); p.lineTo(size * .38, size + 2); p.stroke(); stone(size + gap, now!, 'rgba(230,225,214,.10)', '#8D887C'); }
    return changed;
  }
  async function check() {
    const mine = ++turn;
    if (signed.size < 2) { root.dataset.state = 'waiting'; state.textContent = root.dataset.waiting!; return; }
    const h = await digest(); if (mine !== turn) return; now = h;
    if (!sealed) { sealed = h; dispatchEvent(new CustomEvent('ink-drop', { detail: { x: print.getBoundingClientRect().left + 80, y: print.getBoundingClientRect().top + 80, weight: .3, red: .5 } })); }
    const changed = cut(); root.dataset.state = changed ? 'broken' : 'sealed'; root.dataset.bits = String(changed);
    state.textContent = changed ? `${root.dataset.broken} ${changed} ${root.dataset.changed}${document.documentElement.lang === 'en' ? '.' : '。'}` : root.dataset.sealed!;
    restore.hidden = !changed;
  }
  root.querySelectorAll<HTMLButtonElement>('[data-sign]').forEach(b => b.addEventListener('click', () => { signed.add(b.dataset.sign!); b.closest('.account')!.classList.add('is-signed'); b.textContent = root.dataset.signed!; b.disabled = true; void check(); }));
  let from: { x: number; y: number } | null = null;
  const mark = (x: number, y: number) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; pixels[i] = pixels[i] === 9 ? 9 : pixels[i] === 3 || pixels[i] === 4 ? 7 : 5; };
  const cellOf = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / r.width * W), y: Math.floor((e.clientY - r.top) / r.height * H) }; };
  canvas.addEventListener('pointerdown', e => { from = cellOf(e); mark(from.x, from.y); show(); void check(); if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!from) return; const to = cellOf(e), n = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)); if (!n) return; for (let i = 1; i <= n; i++) mark(Math.round(from.x + (to.x - from.x) * i / n), Math.round(from.y + (to.y - from.y) * i / n)); from = to; show(); void check(); });
  const lift = () => { from = null; }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', lift);
  canvas.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); mark(22 + Math.floor(Math.random() * 14), 30 + Math.floor(Math.random() * 8)); show(); void check(); });
  restore.addEventListener('click', () => { pixels.set(original); show(); void check(); canvas.focus({ preventScroll: true }); });
  show(); void check();
}
