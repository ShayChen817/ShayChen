import { stage } from './stage';

const W = 420, H = 525, CELL = 5, DEPTH = 2;

/**
 * A spread-spectrum watermark. Each pixel moves by at most two grey levels, in a pattern only the
 * key can predict. Reading it back uses the finished pixels and the key, never the original image.
 */
export default function seal(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!, score = root.querySelector<HTMLElement>('[data-score]')!;
  const key = (x: number, y: number) => { let n = Math.imul(x * 374761393 + y * 668265263 + 817, 1274126177); n ^= n >>> 13; return (Math.imul(n, 1103515245) >>> 16) & 1 ? 1 : -1; };

  // What is hidden: the name, set large.
  const art = Object.assign(document.createElement('canvas'), { width: W, height: H }), a = art.getContext('2d', { willReadFrequently: true })!;
  a.fillStyle = '#000'; a.fillRect(0, 0, W, H); a.fillStyle = '#fff'; a.textAlign = 'center'; a.textBaseline = 'middle';
  a.translate(W / 2, H / 2); a.rotate(-.12);
  a.font = `150px 'Instrument Serif', Georgia, serif`; a.fillText('Shay', 0, -72); a.fillText('Chen', 0, 66);
  a.lineWidth = 9; a.strokeStyle = '#fff'; a.strokeRect(-178, -168, 356, 330); a.resetTransform();
  const hidden = a.getImageData(0, 0, W, H).data;

  // The carrier: ink rings on black water, computed per pixel.
  const picture = new ImageData(W, H), px = picture.data;
  const wave = (x: number, y: number) => Math.sin(x * .021 + Math.sin(y * .017) * 2.1) + Math.sin(y * .026 - x * .009 + Math.sin(x * .013) * 1.7);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const dx = x - W * .5, dy = (y - H * .5) * 1.12, r = Math.hypot(dx, dy) + wave(x, y) * 7;
    const swell = .5 + .5 * Math.sin(r * .125), side = .5 + .5 * Math.cos(Math.atan2(dy, dx) + 2.2 + r * .004);
    const crest = Math.pow(swell, 16) * (.25 + .75 * side), haze = Math.pow(swell, 3) * .34, fade = Math.exp(-r * .0045);
    const rice = crest * fade * 214, blue = haze * fade * (.35 + .65 * side) * 150;
    const w = key(x, y) * DEPTH * (hidden[i] > 127 ? 1 : -1);
    px[i] = 7 + rice + blue * .36 + w; px[i + 1] = 9 + rice * .95 + blue * .68 + w; px[i + 2] = 13 + rice * .86 + blue * 1.05 + w; px[i + 3] = 255;
  }
  const sheet = Object.assign(document.createElement('canvas'), { width: W, height: H }), s = sheet.getContext('2d', { willReadFrequently: true })!;
  s.putImageData(picture, 0, 0);
  const reading = Object.assign(document.createElement('canvas'), { width: W, height: H }), rd = reading.getContext('2d')!;

  function read() {
    const now = s.getImageData(0, 0, W, H).data, out = new ImageData(W, H);
    const g = (x: number, y: number) => now[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4 + 1];
    let right = 0, cells = 0;
    for (let cy = 0; cy < H; cy += CELL) for (let cx = 0; cx < W; cx += CELL) {
      let sum = 0;
      for (let y = cy; y < cy + CELL; y++) for (let x = cx; x < cx + CELL; x++) {
        // Residual against the neighbours removes the picture and leaves the key.
        sum += (g(x, y) - (g(x - 1, y) + g(x + 1, y) + g(x, y - 1) + g(x, y + 1)) / 4) * key(x, y);
      }
      const mean = sum / (CELL * CELL), mid = ((Math.min(H - 1, cy + 2)) * W + Math.min(W - 1, cx + 2)) * 4;
      // Cells that straddle an edge hold both signs, so only whole cells count towards the score.
      const corner = [0, CELL - 1].flatMap(j => [0, CELL - 1].map(k => hidden[(Math.min(H - 1, cy + j) * W + Math.min(W - 1, cx + k)) * 4] > 127));
      if (corner.every(v => v === corner[0]) && corner[0] === hidden[mid] > 127) { cells++; if (Math.abs(mean) > .45 && mean > 0 === corner[0]) right++; }
      const v = Math.max(0, Math.min(1, .5 + mean / 4));
      for (let y = cy; y < Math.min(H, cy + CELL); y++) for (let x = cx; x < Math.min(W, cx + CELL); x++) {
        const o = (y * W + x) * 4; out.data[o] = 18 + v * 212; out.data[o + 1] = 26 + v * 199; out.data[o + 2] = 40 + v * 174; out.data[o + 3] = 255;
      }
    }
    rd.putImageData(out, 0, 0);
    score.textContent = `${Math.round(right / cells * 100)}%`;
  }
  read();

  let lens = { x: .60, y: .40 }, pressing = false, from = lens, stale = false;
  const wake = stage(canvas, (pen, w, h) => {
    pen.imageSmoothingEnabled = true;
    pen.drawImage(sheet, 0, 0, w, h);
    const r = Math.min(w, h) * .235, x = lens.x * w, y = lens.y * h;
    pen.save(); pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.clip(); pen.imageSmoothingEnabled = false; pen.drawImage(reading, 0, 0, w, h); pen.restore();
    pen.lineWidth = 1.5; pen.strokeStyle = pressing ? '#C4483A' : '#E6E1D6'; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.stroke();
    if (stale) { stale = false; read(); return true; }
    return false;
  });
  function smear(a: { x: number; y: number }, b: { x: number; y: number }, width = 34) {
    s.lineCap = 'round'; s.lineWidth = width; s.strokeStyle = '#A93C30';
    s.beginPath(); s.moveTo(a.x * W, a.y * H); s.lineTo(b.x * W + .01, b.y * H); s.stroke(); stale = true;
  }
  const where = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { lens = where(e); wake(); return; } pressing = true; from = where(e); canvas.setPointerCapture(e.pointerId); smear(from, from); wake(); });
  canvas.addEventListener('pointermove', e => { lens = where(e); if (pressing) { smear(from, lens); from = lens; } wake(); });
  const up = () => { pressing = false; wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', e => {
    const step = { ArrowLeft: [-.04, 0], ArrowRight: [.04, 0], ArrowUp: [0, -.04], ArrowDown: [0, .04] }[e.key];
    if (!step) return;
    e.preventDefault(); lens = { x: Math.min(1, Math.max(0, lens.x + step[0])), y: Math.min(1, Math.max(0, lens.y + step[1])) }; wake();
  });
  root.querySelector('[data-damage]')!.addEventListener('click', () => {
    const y = .2 + Math.random() * .6; smear({ x: .08, y }, { x: .92, y: y + (Math.random() - .5) * .3 }, 52); wake();
  });
  root.querySelector('[data-restore]')!.addEventListener('click', () => { s.putImageData(picture, 0, 0); stale = true; wake(); });
}
