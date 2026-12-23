import { stage, calm } from './stage';

const N = 150;
/** Drop E, low to high: E1 B1 E2 A2 C♯3 F♯3. */
export const notes = [41.203, 61.735, 82.407, 110, 138.591, 184.997];

/** Six strings, each a damped 1-D wave equation. The same pluck drives a Karplus–Strong voice into an amplifier. */
export default function strings(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!, amp = root.querySelector<HTMLElement>('.amp')!, get = <T extends HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const toggle = get<HTMLButtonElement>('[data-sound]'), riff = get<HTMLButtonElement>('[data-riff]'), mute = get<HTMLButtonElement>('[data-mute]'), gain = get<HTMLInputElement>('[data-gain]');
  const line = notes.map(() => ({ now: new Float32Array(N), old: new Float32Array(N), energy: 0, damp: 0 }));
  let audio: AudioContext | null = null, on = false, palm = false, rig: ReturnType<typeof amplifier> | null = null, heat = 0;
  const voices = new Map<string, AudioBuffer[]>(), sounding: (GainNode | null)[] = notes.map(() => null);
  const yOf = (i: number, h: number) => h * (.12 + i * .152);

  const wake = stage(canvas, (pen, w, h, dt) => {
    pen.clearRect(0, 0, w, h);
    let moving = false; heat = Math.max(0, heat - dt * 1.6);
    line.forEach((s, i) => {
      if (s.energy > .02) {
        moving = true;
        // Low strings are slack: slower waves, wider swing.
        const c = .16 + i * .095, loss = (s.damp ? .962 : .9978) - i * .0005;
        for (let k = 0; k < 7; k++) {
          const next = s.old;
          for (let x = 1; x < N - 1; x++) next[x] = (2 * s.now[x] - s.old[x] + c * (s.now[x - 1] + s.now[x + 1] - 2 * s.now[x])) * loss;
          s.old = s.now; s.now = next;
        }
        s.energy = s.now.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
        if (s.energy <= .02) { s.now.fill(0); s.old.fill(0); }
      }
      const y = yOf(i, h), thick = 7.4 - i * 1.12, trace = new Path2D(); trace.moveTo(0, y);
      for (let x = 1; x < N; x++) trace.lineTo(x / (N - 1) * w, y + s.now[x]);
      pen.lineJoin = 'round';
      // Driven hard, a string throws light.
      if (heat > .02 && s.energy > .4) { pen.globalAlpha = Math.min(.26, heat * .20); pen.lineWidth = thick * 3.4 + 4; pen.strokeStyle = '#8E2F24'; pen.stroke(trace); pen.globalAlpha = Math.min(.45, heat * .34); pen.lineWidth = thick * 1.5 + 1.5; pen.strokeStyle = '#C4483A'; pen.stroke(trace); }
      pen.globalAlpha = 1; pen.lineWidth = thick; pen.strokeStyle = i < 4 ? '#8F887A' : '#B9B3A6'; pen.stroke(trace);
      // Wound strings: the wrap shows as fine turns, and light runs along the top.
      if (i < 4) { pen.lineWidth = thick; pen.setLineDash([1.1, 1.7 - i * .15]); pen.strokeStyle = 'rgba(8,10,14,.52)'; pen.stroke(trace); pen.setLineDash([]); }
      pen.save(); pen.translate(0, -thick * .24); pen.lineWidth = Math.max(.8, thick * .26); pen.strokeStyle = '#F4F0E6'; pen.globalAlpha = .82; pen.stroke(trace); pen.restore();
    });
    pen.globalAlpha = 1;
    return moving || heat > 0;
  });

  function pluck(i: number, at: number, force: number, muted = palm, when = 0) {
    const s = line[i], peak = Math.max(2, Math.min(N - 3, Math.round(at * (N - 1)))), size = Math.max(-1, Math.min(1, force)) * (23 - i * 2.4) * (muted ? .6 : 1);
    if (!calm.matches) {
      for (let x = 0; x < N; x++) { const d = size * (x < peak ? x / peak : (N - 1 - x) / (N - 1 - peak)); s.now[x] += d; s.old[x] += d; }
      s.energy = 1; s.damp = muted ? 1 : 0; if (on) heat = Math.min(1.4, heat + .35 + Math.abs(force) * .5); wake();
      const r = canvas.getBoundingClientRect();
      dispatchEvent(new CustomEvent('ink-drop', { detail: { x: r.left + at * r.width, y: r.top + yOf(i, r.height), weight: .05 + Math.min(1, Math.abs(force)) * .07, red: on && i === 0 ? .10 : 0 } }));
    }
    if (on && audio && rig) {
      const key = `${i}${muted ? 'm' : ''}`, t = audio.currentTime + when; if (!voices.has(key)) voices.set(key, [tone(audio, notes[i], muted), tone(audio, notes[i], muted)]);
      // Plucking a string stops what it was doing. Two takes, a few milliseconds and a few cents apart, one to each side.
      sounding[i]?.gain.setTargetAtTime(0, t, .006); const level = audio.createGain(); level.gain.value = .34 + Math.abs(force) * .5;
      const both = audio.createChannelMerger(2), apart = audio.createChannelSplitter(2);
      voices.get(key)!.forEach((buffer, side) => { const v = audio!.createBufferSource(); v.buffer = buffer; v.detune.value = side ? 5 : -5; v.connect(both, 0, side); v.start(t + side * .011); });
      both.connect(level).connect(apart); apart.connect(rig.left, 0); apart.connect(rig.right, 1); sounding[i] = level;
    }
    root.dataset.plucks = String(Number(root.dataset.plucks || 0) + 1);
  }
  function tone(ctx: BaseAudioContext, hz: number, muted: boolean) {
    const rate = ctx.sampleRate, length = muted ? .55 : 4.2, buffer = ctx.createBuffer(1, Math.round(rate * length), rate), data = buffer.getChannelData(0);
    // The averaging filter adds half a sample of delay, so the loop is made that much shorter to stay in tune.
    const period = rate / hz - .5, size = Math.ceil(period) + 2, ring = new Float32Array(size);
    let low = 0; const bright = muted ? .32 : .62;
    for (let i = 0; i < size; i++) { low += ((Math.random() * 2 - 1) - low) * bright; ring[i] = low; }
    const mean = ring.reduce((a, b) => a + b, 0) / size; for (let i = 0; i < size; i++) ring[i] -= mean;
    const pick = Math.round(period * .13), damp = muted ? Math.exp(-6.2 / (hz * .30)) : Math.exp(-6.9 / (hz * (4.6 - Math.min(2, hz / 100))));
    let head = 0, was = 0, top = 0;
    for (let n = 0; n < data.length; n++) {
      const back = (head - period + size * 2) % size, i = Math.floor(back), f = back - i;
      const value = ring[i % size] * (1 - f) + ring[(i + 1) % size] * f, next = damp * (.5 * value + .5 * was); was = value;
      const comb = ring[(head - pick + size * 2) % size];
      ring[head] = next; head = (head + 1) % size;
      data[n] = (next - comb * .6) * Math.min(1, n / 40) * Math.min(1, (data.length - n) / (rate * .08)); top = Math.max(top, Math.abs(data[n]));
    }
    for (let n = 0; n < data.length; n++) data[n] *= .8 / top;
    return buffer;
  }
  /** Pickup → tight low end → first stage → second stage → a 4×12 cabinet, twice, then a limiter. */
  function amplifier(ctx: AudioContext) {
    const filter = (type: BiquadFilterType, frequency: number, q = .7, boost = 0) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = q; f.gain.value = boost; return f; };
    const shaper = (curve: (x: number) => number) => { const s = ctx.createWaveShaper(); s.curve = Float32Array.from({ length: 2049 }, (_, i) => curve(i / 1024 - 1)); s.oversample = '4x'; return s; };
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.ratio.value = 16; limit.attack.value = .002; limit.release.value = .12; limit.knee.value = 3;
    const master = ctx.createGain(); limit.connect(master).connect(ctx.destination);
    const first: GainNode[] = [], second: GainNode[] = [], level: GainNode[] = [], body: GainNode[] = [];
    const channel = (pan: number) => {
      const input = ctx.createGain(), a = ctx.createGain(), b = ctx.createGain(), out = ctx.createGain(), low = ctx.createGain(), place = ctx.createStereoPanner(); place.pan.value = pan;
      first.push(a); second.push(b); level.push(out); body.push(low);
      const run = [filter('highpass', 62), filter('peaking', 760, .8, 5), a, shaper(x => Math.tanh(x * 2.2 + .28) - Math.tanh(.28)), filter('highpass', 74), filter('lowpass', 5200), b, shaper(x => Math.max(-.92, Math.min(.92, 1.25 * x - .28 * x * x * x))),
        filter('highpass', 58), filter('peaking', 92, 1.1, 4.5), filter('peaking', 430, .9, -6), filter('peaking', 2500, 1.1, 4.5), filter('lowpass', 4500, .8), filter('lowpass', 5200, .6), out, place, limit] as AudioNode[];
      run.reduce((from, to) => (from.connect(to), to), input as AudioNode);
      // A little of the clean string underneath keeps 41 Hz present when the drive is folding everything over.
      const under = filter('lowpass', 130); input.connect(under).connect(low).connect(limit);
      return input;
    };
    const left = channel(-.72), right = channel(.72);
    const set = (v: number) => { const t = ctx.currentTime, k = v / 10; first.forEach(g => g.gain.setTargetAtTime(.7 + 15 * k * k, t, .02)); second.forEach(g => g.gain.setTargetAtTime(.9 + 6.5 * k * k, t, .02)); level.forEach(g => g.gain.setTargetAtTime(.62 - .40 * Math.sqrt(k), t, .02)); body.forEach(g => g.gain.setTargetAtTime(.10 + .16 * k, t, .02)); master.gain.setTargetAtTime(.62, t, .02); };
    set(Number(gain.value));
    return { left, right, set, tap: master };
  }
  async function power(next: boolean) {
    on = next;
    if (on && !audio) { audio = new AudioContext(); rig = amplifier(audio); Object.assign(root, { sound: { audio, tap: rig.tap } }); }
    if (on) await audio!.resume(); else { sounding.forEach((g, i) => { g?.gain.setTargetAtTime(0, audio!.currentTime, .03); sounding[i] = null; }); }
    toggle.setAttribute('aria-pressed', String(on)); toggle.textContent = on ? toggle.dataset.off! : toggle.dataset.on!;
  }
  let was: { x: number; y: number } | null = null;
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (was) notes.forEach((_, i) => {
      const at = yOf(i, r.height);
      if ((was!.y - at) * (y - at) < 0) { const f = (at - was!.y) / (y - was!.y); pluck(i, (was!.x + (x - was!.x) * f) / r.width, (y - was!.y) / 26 || .4); }
    });
    was = { x, y };
  });
  canvas.addEventListener('pointerleave', () => { was = null; });
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect(), y = e.clientY - r.top;
    const i = notes.reduce((b, _, k) => Math.abs(yOf(k, r.height) - y) < Math.abs(yOf(b, r.height) - y) ? k : b, 0);
    pluck(i, (e.clientX - r.left) / r.width, .85);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-string]').forEach((b, i) => b.addEventListener('click', () => pluck(i, .22, .8)));
  amp.hidden = false;
  toggle.addEventListener('click', async () => { await power(!on); if (on) notes.forEach((_, i) => setTimeout(() => pluck(i, .25, .6, false), i * 62)); else stop(); });
  mute.addEventListener('click', () => { palm = !palm; mute.setAttribute('aria-pressed', String(palm)); });
  gain.addEventListener('input', () => rig?.set(Number(gain.value)));

  // Four bars, written for this page. x: muted low E. X: open low E with its octave. Everything else is a string number.
  let timers: number[] = [];
  const phrase = 'x-xxX---x-xxX-4-|x-xxX---x-x-3-5-|x-xxX---xxxxX-4-|X-------5-4-3---';
  function stop() { timers.forEach(clearTimeout); timers = []; riff.textContent = riff.dataset.on!; riff.classList.remove('is-playing'); }
  riff.addEventListener('click', async () => {
    if (timers.length) { stop(); return; }
    await power(true); riff.textContent = riff.dataset.off!; riff.classList.add('is-playing');
    const step = 60 / 104 / 4 * 1000, marks = phrase.replace(/\|/g, '');
    [...marks].forEach((m, k) => { if (m === '-') return; timers.push(window.setTimeout(() => { if (m === 'x') pluck(0, .12, .75, true); else if (m === 'X') { pluck(0, .16, 1, false); pluck(1, .18, .8, false); pluck(2, .2, .7, false); } else pluck(Number(m), .2, .8, false); }, k * step + (k % 2 ? 8 : 0))); });
    timers.push(window.setTimeout(stop, marks.length * step + 900));
  });
}
