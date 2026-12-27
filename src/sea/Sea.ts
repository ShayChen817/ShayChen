import * as glsl from './shaders';
import { frameAt, sceneAt, under, type Frame } from './film';
import { firstDrop } from './drop';

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };
type Pair = { read: Target; write: Target; swap(): void };
type Value = number | number[] | Target | WebGLTexture;

/** What the page asks of the sea while a chapter is on: a stage lamp, gold leaf, first light. All 0–1. */
export const scene: { lamp: [number, number] | null; gild: number; dawn: number } = { lamp: null, gild: 0, dawn: 0 };

/**
 * One full-page sea. A single fixed canvas carries the hero lettering, the ink behind every
 * chapter and the paper sheet, so there is one simulation and one render loop for the page.
 */
export async function startSea(canvas: HTMLCanvasElement, letters: HTMLElement | null, prepare?: (behindPaper: boolean) => Promise<void>): Promise<boolean> {
  const root = document.documentElement;
  // The drop is on screen before the graphics chip gets any work: once it is falling, the browser moves it without our help.
  if (root.classList.contains('steeping')) await Promise.race([
    new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))), new Promise<void>(done => setTimeout(done, 400)),
  ]);
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  // Half-float targets hold signed velocity; without them there is no flow to simulate.
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return false;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)').matches;

  // Integrated graphics start lower. The governor takes it from there, in either direction.
  const chip = gl.getExtension('WEBGL_debug_renderer_info');
  const modest = coarse || /intel|uhd|iris|mali|adreno|radeon\(tm\) graphics|swiftshader/i.test(String(gl.getParameter(chip ? chip.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function compile(type: number, source: string) {
    const shader = gl!.createShader(type)!;
    gl!.shaderSource(shader, source); gl!.compileShader(shader);
    return shader;
  }
  // Everything is handed to the driver at once and collected when it is done, so compiling never blocks the page.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  type Program = { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
  function begin(fragment: string) {
    const p = gl!.createProgram()!, f = compile(gl!.FRAGMENT_SHADER, fragment);
    gl!.attachShader(p, compile(gl!.VERTEX_SHADER, glsl.vertex)); gl!.attachShader(p, f);
    gl!.bindAttribLocation(p, 0, 'a');
    gl!.linkProgram(p);
    return { p, f, done: () => !parallel || !!gl!.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR) };
  }
  function finish({ p, f }: ReturnType<typeof begin>): Program {
    if (!gl!.getProgramParameter(p, gl!.LINK_STATUS)) throw new Error(gl!.getShaderInfoLog(f) || gl!.getProgramInfoLog(p) || 'link');
    const at: Program['at'] = {};
    const count = gl!.getProgramParameter(p, gl!.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) { const n = gl!.getActiveUniform(p, i)!.name; at[n] = gl!.getUniformLocation(p, n); }
    return { p, at };
  }
  /** A first visit opens on a sheet of paper. While it is there nothing is drawn: everything heavy is prepared behind it. */
  let paper = reduced.matches ? null : firstDrop(), prepared = !prepare;
  if (paper) {
    root.classList.add('is-brewing');
    // The exhibits are built while the graphics driver works on the shaders. A tick later, once the page's own script has run through.
    void Promise.resolve().then(() => prepare?.(true)).finally(() => { prepared = true; });
  }
  const { vertex: _, surface, voyage: voyageSource, blow: blowSource, seedNoise, ...sources } = glsl;
  // The first picture needs a fraction of what the page needs later, so the light pass has a short version of itself.
  const lite = surface.replace('out vec4 o;', 'out vec4 o;\n#define LITE');
  type Job = ReturnType<typeof begin>;
  let reelJob: Job | null = null, blowJob: Job | null = null, fullJob: Job | null = null, whole = false;
  const pass = {} as Record<Exclude<keyof typeof glsl, 'vertex' | 'seedNoise'> | 'seed', Program>;
  /** The full light pass and the opening shot, by far the slowest to compile. */
  function heavy() {
    if (fullJob) return;
    fullJob = begin(surface);
    if (!reduced.matches || canvas.dataset.force) { reelJob = begin(voyageSource); blowJob = begin(blowSource); }
  }
  function wholeReady() {
    if (whole) return true;
    if (!fullJob?.done()) return false;
    try { pass.surface = finish(fullJob); whole = true; root.classList.add('sea-whole'); canvas.dataset.whole = performance.now().toFixed(0); return true; } catch (error) { console.warn('Full light pass unavailable:', error); fullJob = begin(lite); return false; }
  }
  function reelReady() {
    if (!wholeReady()) return false;
    if (pass.voyage) return true;
    if (!reelJob?.done() || !blowJob?.done()) return false;
    try { pass.blow = finish(blowJob); pass.voyage = finish(reelJob); canvas.dataset.reel = performance.now().toFixed(0); rehearse(); return true; } catch (error) { console.warn('Opening shot unavailable:', error); reelJob = null; root.classList.remove('film'); return false; }
  }

  try {
    // Behind the paper everything starts at once and the short light pass is skipped, unless this machine turns out to need it.
    // Without paper the first picture comes first, and the rest follows while the name is being written.
    if (paper) heavy();
    const jobs = Object.entries({ ...sources, seed: seedNoise }).map(([name, source]) => [name, begin(source)] as const);
    let liteJob: Job | null = paper ? null : begin(lite);
    const lit = () => !!(liteJob?.done() || fullJob?.done());
    const asked = performance.now();
    while (!jobs.every(([, job]) => job.done()) || !lit()) {
      if (!liteJob && performance.now() - asked > 6000) liteJob = begin(lite);
      await new Promise(requestAnimationFrame);
    }
    for (const [name, job] of jobs) pass[name as keyof typeof pass] = finish(job);
    if (!wholeReady()) pass.surface = finish(liteJob ?? begin(lite));
    canvas.dataset.built = performance.now().toFixed(0);
  } catch (error) { console.warn('Ink sea unavailable:', error); return false; }

  /** Buffers and first draw of the opening film, done before anyone scrolls into it. */
  function rehearse() {
    const r = loadReel(), small = { w: 4, h: 4 };
    run('voyage', { tex: r.pig.tex, fbo: r.scene, ...small }, { noise }); run('blow', { ...shot, ...small }, { noise });
  }

  function target(w: number, h: number, repeat = false, mips = false, bytes = false): Target {
    const tex = gl!.createTexture()!, fbo = gl!.createFramebuffer()!;
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    if (bytes) gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, w, h, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null);
    else gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA16F, w, h, 0, gl!.RGBA, gl!.HALF_FLOAT, null);
    const wrap = repeat ? gl!.REPEAT : gl!.CLAMP_TO_EDGE;
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, mips ? gl!.LINEAR_MIPMAP_LINEAR : gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, wrap);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, wrap);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, tex, 0);
    gl!.clearColor(0, 0, 0, 0); gl!.clear(gl!.COLOR_BUFFER_BIT);
    if (mips) gl!.generateMipmap(gl!.TEXTURE_2D);
    return { tex, fbo, w, h };
  }
  const pair = (w: number, h: number): Pair => ({ read: target(w, h), write: target(w, h), swap() { [this.read, this.write] = [this.write, this.read]; } });
  const blend = (t: Target) => { gl!.activeTexture(gl!.TEXTURE0); gl!.bindTexture(gl!.TEXTURE_2D, t.tex); gl!.generateMipmap(gl!.TEXTURE_2D); };
  const free = (t?: Target) => { if (t) { gl!.deleteTexture(t.tex); gl!.deleteFramebuffer(t.fbo); } };
  const freePair = (p?: Pair) => { free(p?.read); free(p?.write); };

  function run(which: keyof typeof pass, to: Target | null, uniforms: Record<string, Value>) {
    const { p, at } = pass[which];
    gl!.useProgram(p);
    let unit = 0;
    for (const name in uniforms) {
      const where = at[name], value = uniforms[name];
      if (!where) continue;
      if (typeof value === 'number') gl!.uniform1f(where, value);
      else if (Array.isArray(value)) {
        if (value.length === 2) gl!.uniform2fv(where, value); else if (value.length === 3) gl!.uniform3fv(where, value); else gl!.uniform4fv(where, value);
      } else {
        gl!.activeTexture(gl!.TEXTURE0 + unit);
        gl!.bindTexture(gl!.TEXTURE_2D, 'tex' in value ? value.tex : value);
        gl!.uniform1i(where, unit++);
      }
    }
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, to ? to.fbo : null);
    gl!.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  const noise = target(1024, 1024, true);
  run('seed', noise, {});

  // The lettering arrives baked: red is the shape, green the moment the brush reaches it. See scripts/name-texture.mjs.
  const name = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, name);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  let lettered = false;
  const pad = .06, SHAPE = 521 / 2119;
  async function letter() {
    if (!letters?.dataset.texture) return;
    const art = new Image(); art.crossOrigin = 'anonymous'; art.src = letters.dataset.texture;
    try { await art.decode(); } catch { root.classList.remove('film'); dispatchEvent(new Event('sea-nameless')); return; }
    gl!.pixelStorei(gl!.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl!.NONE);
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true);
    gl!.bindTexture(gl!.TEXTURE_2D, name);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, art);
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, false);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    lettered = true; if (!paper) penDown = elapsed; canvas.dataset.lettered = performance.now().toFixed(0);
    root.classList.add('sea-lettered');
    if (reduced.matches) request();
  }

  let vel: Pair, prs: Pair, car: Pair, rip: Pair, wax: Pair, div: Target, flat: Target, shot: Target;
  let reel: { pig: Target; geo: Target; pos: Target; scene: WebGLFramebuffer } | null = null;
  let aspect = 1, pigmentScale = coarse ? .55 : modest ? .62 : .8, reelScale = coarse ? .40 : modest ? .44 : .66, width = 0, height = 0;
  function sizeSimulation() {
    freePair(vel); freePair(prs); freePair(car); freePair(rip); freePair(wax); free(div);
    const grid = (h: number): [number, number] => [Math.max(8, Math.round(h * aspect)), h];
    vel = pair(...grid(coarse ? 112 : 144)); prs = pair(...grid(coarse ? 112 : 144)); div = target(...grid(coarse ? 112 : 144));
    car = pair(...grid(coarse ? 224 : 320)); rip = pair(...grid(coarse ? 224 : 320)); wax = pair(...grid(coarse ? 224 : 320));
  }
  const scaled = (k: number): [number, number] => [Math.max(8, Math.round(width * k)), Math.max(8, Math.round(height * k))];
  function sizePigment() { free(flat); flat = target(...scaled(pigmentScale), false, true); }
  function dropReel() { if (reel) { free(reel.pig); free(reel.geo); free(reel.pos); gl!.deleteFramebuffer(reel.scene); reel = null; } }
  /** The opening shot writes ink, shape and position in one pass. Its buffers are kept, because people scroll back. */
  function loadReel() {
    if (reel) return reel;
    const size = scaled(reelScale), pig = target(...size, false, true), geo = target(...size), pos = target(...size), scene = gl!.createFramebuffer()!;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, scene);
    [pig, geo, pos].forEach((t, i) => gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0 + i, gl!.TEXTURE_2D, t.tex, 0));
    gl!.drawBuffers([gl!.COLOR_ATTACHMENT0, gl!.COLOR_ATTACHMENT1, gl!.COLOR_ATTACHMENT2]);
    return reel = { pig, geo, pos, scene };
  }
  function sizeShot() {
    ratio = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75, Math.sqrt(3_600_000 / (width * height))) * sharp;
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    free(shot); shot = target(canvas.width, canvas.height, false, true, true);
  }
  let ratio = 1, sharp = modest && !coarse ? .78 : 1;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    // Mobile browser bars change the height constantly; the canvas is sized to the large viewport in CSS.
    if (w === width && h === height) return;
    const before = aspect;
    width = w; height = h; aspect = w / h;
    sizeShot(); dropReel();
    if (!vel || Math.abs(before - aspect) > .02) sizeSimulation();
    sizePigment();
    measure();
    request();
  }

  // Page geometry, read once per layout change and offset by scroll each frame.
  let nameRect = { x: 0, y: 0, w: 1, h: 1 }, sheets: { top: number; bottom: number }[] = [], seams: number[] = [], chapters: { top: number; tint: number[] }[] = [], heroHeight = 1, pin = 0;
  const voyage = document.querySelector<HTMLElement>('.voyage'), stageEl = document.querySelector<HTMLElement>('.hero');
  /** Scroll with the pinned opening taken out: how far the page itself has moved. */
  const travel = () => scrollY - Math.min(scrollY, pin);
  function measure() {
    const y = scrollY;
    pin = voyage && stageEl ? Math.max(0, voyage.offsetHeight - stageEl.offsetHeight) : 0;
    const held = Math.min(y, pin);
    if (letters) {
      const r = letters.getBoundingClientRect();
      const w = r.width / (1 - pad * 2), h = w * SHAPE * 1.22;
      nameRect = { x: r.left + r.width / 2 - w / 2, y: r.top + y - held + r.height / 2 - h / 2, w, h };
    }
    sheets = Array.from(document.querySelectorAll<HTMLElement>('[data-sheet]')).map(el => {
      const r = el.getBoundingClientRect();
      return { top: r.top + y, bottom: r.bottom + y };
    });
    seams = Array.from(document.querySelectorAll<HTMLElement>('[data-seam]')).map(el => el.getBoundingClientRect().top + y);
    chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-tint]')).map(el => ({ top: el.getBoundingClientRect().top + y, tint: el.dataset.tint!.split(' ').map(Number) }));
    heroHeight = stageEl?.offsetHeight || innerHeight;
  }

  const still = [-2, -2, -2, -2];
  let pointer = { x: -2, y: -2 }, last = { x: -2, y: -2 }, stirred = -10;
  const drops: number[][] = [], reds: number[][] = [];
  const toSea = (x: number, y: number) => ({ x: x / width, y: 1 - y / height });
  function stir(x: number, y: number) {
    const at = toSea(x, y);
    if (last.x < -1) last = at;
    pointer = at; stirred = elapsed;
  }
  const lift = () => { last = { x: -2, y: -2 }; pointer = { x: -2, y: -2 }; };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') stir(e.clientX, e.clientY); }, { passive: true });
  addEventListener('touchstart', e => { lift(); stir(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  addEventListener('touchmove', e => stir(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener('touchend', lift, { passive: true });
  document.addEventListener('pointerleave', lift);
  addEventListener('click', e => {
    if (!(e.target instanceof Element) || e.target.closest('a,button,input,summary,label,canvas:not(#sea),[data-dry]')) return;
    if (getSelection()?.toString()) return;
    // Every third drop is cinnabar.
    clicks++; if (clicks % 3) release(e.clientX, e.clientY, 1); else release(e.clientX, e.clientY, .35, 1);
  });
  addEventListener('ink-drop', e => { const d = (e as CustomEvent<{ x: number; y: number; weight?: number; red?: number }>).detail; release(d.x, d.y, d.weight ?? 1, d.red ?? 0); });
  let clicks = 0;
  function release(x: number, y: number, weight: number, red = 0) {
    if (reduced.matches) return;
    const at = toSea(x, y); drops.push([at.x, at.y, 26 * weight, weight * (red ? .2 : 1)]); stirred = elapsed;
    if (red) reds.push([at.x, at.y, .062 * Math.sqrt(red), red]);
    canvas.dataset.drops = String(Number(canvas.dataset.drops || 0) + 1);
    request();
  }

  let elapsed = Number(canvas.dataset.start || 9), previous = 0, frame = 0, frames = 0, flow = 0, lastScroll = travel(), slow = 0, quick = 0, depth = 0, dead = false;
  const nextDrop = { at: elapsed + 2.5, done: false };
  let warm = false, primed = false, calm = 0, pace = 1e3, heldAt = 0, readyAt = 0, readyFor = 0, named = false, hurried = false;
  if (paper) for (const kind of ['wheel', 'touchmove', 'keydown']) addEventListener(kind, () => { hurried = true; }, { passive: true, once: true });
  function hold(now: number) {
    readyAt ||= now;
    if (!warm) { warm = true; primed = whole; elapsed += .016; simulate(.016); draw(.016); }
    // The opening film is the slowest thing to compile: seconds, on integrated graphics. The ink soaks until it is there,
    // so that nothing is still loading once the paper has gone. Someone who is already pulling at the page waits less.
    const ready = reelReady();
    const enough = prepared && (ready || !reelJob && !!fullJob) || now > Math.max(readyAt + 300, Math.min(readyAt + (hurried ? 4000 : 9000), 20000));
    if (!(named && enough && paper!.landed())) return true;
    // A program costs most the first time it draws. That happens here, behind the paper, and the ink only moves on once frames are even again.
    readyFor ||= now;
    if (!primed) { primed = true; draw(.016); heldAt = now; return true; }
    // Even, whatever this screen's own pace is.
    const gap = now - heldAt; heldAt = now; pace = Math.min(pace, gap);
    calm = gap < Math.max(34, pace * 1.4) ? calm + 1 : 0;
    return calm < 4 && now - readyFor < 600;
  }

  function simulate(dt: number) {
    const moving = pointer.x > -1 && last.x > -1;
    const dx = moving ? (pointer.x - last.x) * aspect : 0, dy = moving ? pointer.y - last.y : 0;
    const speed = Math.hypot(dx, dy);
    const stroke = moving && speed > 0 ? [last.x, last.y, pointer.x, pointer.y] : still;
    const limit = speed > 0 ? Math.min(1, .12 / speed) : 0;
    const drop = drops.shift() || [-2, -2, 0, 0];
    const nameBox = boxOfName();
    const px = [1 / vel.read.w, 1 / vel.read.h];
    run('velocity', vel.write, {
      vel: vel.read, name, px, dt, aspect, time: elapsed, swirl: .55, scroll: flow, calm: 1,
      stroke, force: [dx * limit * 13, dy * limit * 13, .0034], nameBox, drop,
    });
    vel.swap();
    run('divergence', div, { vel: vel.read, px });
    for (let i = 0; i < (modest ? 10 : 16); i++) { run('pressure', prs.write, { prs: prs.read, div, px }); prs.swap(); }
    run('project', vel.write, { vel: vel.read, prs: prs.read, px });
    vel.swap();
    const inked = Math.min(1, speed * 24);
    run('carry', car.write, { vel: vel.read, car: car.read, dt, aspect, heal: .42, stroke, drop, ink: [inked * .055, inked * .15, .00055] });
    car.swap();
    const n = nameBox, over = pointer.x > n[0] - .02 && pointer.x < n[0] + n[2] + .02 && pointer.y > n[1] - .03 && pointer.y < n[1] + n[3] + .03;
    run('wax', wax.write, { vel: vel.read, wax: wax.read, dt, aspect, warm: over && film.s < .02 ? 1 : 0, finger: [pointer.x, pointer.y], nameBox, red: reds.shift() || [-3, -3, .01, 0] });
    wax.swap();
    // Two small steps keep the ripples quick without breaking the stability limit.
    for (let i = 0; i < 2; i++) {
      run('ripple', rip.write, { rip: rip.read, name, px: [1 / rip.read.w, 1 / rip.read.h], aspect, stroke, drop: i ? [-2, -2, 0, 0] : drop, nameBox, push: i ? 0 : Math.min(.16, speed * 3.2) });
      rip.swap();
    }
    if (moving) last = { ...pointer };
  }
  const boxOfName = () => lettered
    ? [nameRect.x / width, 1 - (nameRect.y - travel() + nameRect.h) / height, nameRect.w / width, nameRect.h / height]
    : [-3, -3, 1, 1];

  let film: Frame = frameAt(0), playhead = 0, penDown = 1e9, lampOn = 0;
  const tint = [0, 0, 0], lampAt = [.5, .5], lean = [0, 0], glowing = { gild: 0, dawn: 0 };
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  let signed = false;
  const writing = () => reduced.matches || pin === 0 && scrollY > 40 ? 1.1 : (elapsed - penDown) / 1.9;

  function draw(dt: number) {
    const y = scrollY, past = travel();
    const sheet = sheets.find(s => s.bottom - y > -height * .2 && s.top - y < height * 1.2);
    const rpx = [1 / rip.read.w, 1 / rip.read.h];
    const covered = !!sheet && sheet.top - y < -height * .2 && sheet.bottom - y > height * 1.2;
    // Once we are under water the scene above is hidden, so it is not filmed.
    const sunk = pin > 0 && film.blow >= .70 && past < height * .05 && reelReady();
    const rolling = !sunk && (film.s > .0015 && film.s < .995 || canvas.dataset.force === 'film') && reelReady();
    let pig = flat;
    const shared = { car: car.read, noise, time: elapsed, aspect, depth, bank: aspect < .8 ? 1.7 : aspect < 1.2 ? 1.25 : .82 };
    // Behind closed silk there is nothing to see, so nothing is drawn.
    const dark = film.s >= .995 && past < height * .05;
    if (rolling) {
      const r = loadReel(); pig = r.pig;
      run('voyage', { tex: pig.tex, fbo: r.scene, w: pig.w, h: pig.h }, { ...shared, wax: wax.read, rip: rip.read, rpx, eye: film.eye, view: film.view, one: film.one, two: film.two, three: film.three, four: film.four, wall: film.wall, far2: film.far2, head: film.head, roll: film.turn, chop: film.chop, lift: film.lift });
      blend(pig);
    } else if (!covered && !dark && !sunk) {
      run('pigment', pig, { ...shared, rip: rip.read, wax: wax.read, rpx, drift: -past / height * .32 });
      blend(pig);
    }
    // The nearest chapter boundary on screen carries the crest.
    let seam = 9, cut = 0;
    for (const top of seams) { const at = (top - y) / height, near = 1 - Math.abs(at - .5) / .62; if (near > cut) { cut = near; seam = at; } }
    cut = reduced.matches ? 0 : cut * cut * (3 - 2 * cut);
    const chapter = chapters.filter(c => c.top - y < height * .6).at(-1);
    for (let i = 0; i < 3; i++) tint[i] += ((chapter?.tint[i] ?? 0) - tint[i]) * Math.min(1, dt * 2.2);
    // The pointer is a lamp. In the awards the stage has its own, until someone takes it.
    const spot = scene.lamp, free = pointer.x < -1 || coarse;
    lampOn += ((spot || !free ? 1 : 0) - lampOn) * Math.min(1, dt * 5);
    if (spot) { const k = Math.min(1, dt * 7); lampAt[0] += (spot[0] - lampAt[0]) * k; lampAt[1] += (spot[1] - lampAt[1]) * k; }
    else if (pointer.x > -1) { lampAt[0] += (pointer.x - lampAt[0]) * Math.min(1, dt * 9); lampAt[1] += (pointer.y - lampAt[1]) * Math.min(1, dt * 9); }
    // Silk closes the opening and parts again as the first chapter arrives.
    const silk = pin ? film.silk * clamp(1.15 - past / height * 1.05) : 0;
    const box = boxOfName();
    lean[0] += ((free ? 0 : (pointer.x - .5) * .014) - lean[0]) * Math.min(1, dt * 3); lean[1] += ((free ? 0 : (pointer.y - .5) * .014) - lean[1]) * Math.min(1, dt * 3);
    for (const k of ['gild', 'dawn'] as const) glowing[k] += (scene[k] - glowing[k]) * Math.min(1, dt * 4);
    const seen = lettered && film.s < .47 && box[1] + box[3] > -.1 && box[1] < 1.1;
    run('surface', shot, {
      pig, geo: reel?.geo ?? flat, pos: reel?.pos ?? flat, car: car.read, rip: rip.read, wax: wax.read, name, noise, res: [canvas.width, canvas.height], ppx: [1 / pig.w, 1 / pig.h], rpx,
      time: elapsed, aspect, depth, nameOn: seen ? 1 : 0, written: writing(), scale: ratio, nameBox: box, film: rolling ? 1 : 0, eye: film.eye, view: film.view,
      reach: rolling ? film.reach : [9, 9, 9], lift: rolling ? film.lift : 0, sunk: sunk ? 1 : 0, lean, gild: glowing.gild, dawn: glowing.dawn, loom: film.loom, boat: [film.boat[0] / aspect + .5, ...film.boat.slice(1, 4)], boatFar: film.boat[4], settle: 1 - .55 * clamp(past / height * 1.3), silk, tint, lamp: [...lampAt, lampOn], seam: [seam, cut * (sheet ? .35 : 1)], quiet: 1,
      sheet: sheet ? [(sheet.top - y) / height, (sheet.bottom - y) / height] : [9, 9],
    });
    if (!sunk && film.blow > .001 && past < height * .05 && reelReady() || sunk && film.blow < 1) {
      gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
      run('blow', shot, { noise, time: elapsed, aspect, b: film.blow, silk, res: [canvas.width, canvas.height] });
      gl!.disable(gl!.BLEND);
    }
    blend(shot);
    const open = pin ? clamp(1 - past / height * 1.6) : 0;
    run('post', null, {
      img: shot, res: [canvas.width, canvas.height], time: elapsed, aspect, film: film.grade * open, bars: Math.max(film.bars * open, cut * .034),
      noise, soak: paper ? paper.soak(aspect) : [0, 0, -1],
      dip: cut * .22, smear: film.smear, zoom: film.zoom, edge: sheet ? 1 : 0,
    });
    return covered || dark;
  }

  /** Trade ink resolution for frame rate, measured on the visitor's own machine. */
  const gaps: number[] = [];
  let raised = -1e9, lid = false;
  function govern(ms: number) {
    // Long gaps are a hidden tab or a stalled page, not a slow graphics chip.
    // While shaders are still being compiled every frame is late, which says nothing about the machine.
    if (frames < 20 || ms > 160 || canvas.dataset.lock || !pass.voyage && reelJob) { gaps.length = 0; return; }
    if (gaps.push(ms) < 15) return;
    const typical = gaps.sort((a, b) => a - b)[7]; gaps.length = 0;
    // The opening may run at film speed; everything you can touch has to keep up with your hand.
    if (typical > (film.s > .0015 && film.s < .995 ? 37 : 24)) { slow += 15; quick = 0; } else if (typical < 17.6) { quick += 15; slow = 0; }
    const shooting = film.s > .0015 && film.s < .995;
    if (slow >= 30) {
      slow = 0;
      // A step up that has to be taken back is not tried again: changing size is itself a stutter.
      if (frames - raised < 900) lid = true;
      if (shooting && reelScale > .30) { reelScale = Math.max(.30, reelScale * .84); dropReel(); }
      else if (!shooting && pigmentScale > .3) { pigmentScale = Math.max(.3, pigmentScale * .78); sizePigment(); }
      else if (sharp > .6) { sharp = Math.max(.6, sharp * .88); sizeShot(); }
    }
    if (quick > 300 && !shooting && !lid && performance.now() - scrolled > 1500) {
      quick = 0; raised = frames;
      if (sharp < 1) { sharp = Math.min(1, sharp * 1.12); sizeShot(); }
      else if (pigmentScale < (coarse ? .6 : .8)) { pigmentScale = Math.min(coarse ? .6 : .8, pigmentScale * 1.12); sizePigment(); }
    }
    canvas.dataset.quality = `${pigmentScale.toFixed(2)}/${reelScale.toFixed(2)}/${sharp.toFixed(2)}`;
  }

  let resting = false, scrolled = -1e9, out = '', caption = '', notice = '';
  addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true });
  function tick(now: number) {
    frame = 0;
    if (dead || document.hidden) return;
    if (reduced.matches) {
      if (canvas.dataset.force && !reelReady()) { request(); return; }
      if (!wholeReady()) request();
      film = frameAt(0); depth = Math.min(1, scrollY / (heroHeight * .8)); draw(1); reveal(); return; }
    if (paper && !paper.open) {
      reveal();
      if (hold(now)) { previous = now; request(); return; }
      paper.begin(); previous = now;
      // One drop is the whole opening: none follows it, in the sea or on the name.
      nextDrop.done = true;
    }
    const gap = now - previous;
    // Full rate at the surface or while the water is being touched; half rate while reading.
    const active = depth < .5 || elapsed - stirred < 1.6 || Math.abs(flow) > .05 || scrollY < pin + height || now - scrolled < 500;
    if (gap < (active ? 0 : resting ? 90 : 31)) { frame = requestAnimationFrame(tick); return; }
    previous = now;
    const dt = Math.min(gap / 1000, .034);
    if (paper) {
      paper.step(Math.min(gap / 1000, .05), scrollY > 40);
      if (penDown > 1e8 && paper.t > .24) penDown = elapsed;
      if (paper.t >= 1) paper = null;
    }
    if (active && !paper) govern(gap);
    if (!paper && (!whole || !pass.voyage && reelJob)) reelReady();
    elapsed += dt;
    const travelled = (travel() - lastScroll) / height; lastScroll = travel();
    flow += (Math.max(-1, Math.min(1, travelled * 9)) - flow) * .22;
    // The camera has mass: it eases after the scroll position instead of being nailed to it.
    // If the film is not ready it waits for its first frame, rather than starting somewhere in the middle.
    const waiting = !pass.voyage && !!reelJob && scrollY <= pin && !canvas.dataset.lock;
    const goal = pin && !waiting ? sceneAt(clamp(scrollY / pin), 1.6 * heroHeight / pin) : 0, before = playhead;
    // It also keeps its own time: a fast flick starts the shot, it does not skip it. The further behind, the harder it pulls.
    const real = Math.min(gap / 1000, .12), behind = goal - playhead, most = Math.max(.085, Math.abs(behind) * .85) * real, move = behind * (1 - Math.exp(-real * (behind < 0 ? 6 : 3.6)));
    // Even a fast flick stays under water long enough to read the line there.
    const pace = playhead >= under[0] && playhead < under[1] ? Math.min(most, .0045 * real) : playhead < under[0] ? Math.min(most, Math.max(0, under[0] - playhead) + .0045 * real) : most;
    playhead += canvas.dataset.lock ? behind * (1 - Math.exp(-dt * 9)) : Math.max(-most * 3.2, Math.min(pace, move));
    if (Math.abs(goal - playhead) < .0002 || scrollY > pin + height * .35) playhead = goal;
    film = frameAt(playhead, elapsed, (playhead - before) / Math.max(dt, .008));
    const nowOut = clamp(playhead / .055).toFixed(4), nowCaption = film.caption.toFixed(3), nowNotice = film.notice.toFixed(3);
    if (nowOut !== out) { voyage?.style.setProperty('--out', out = nowOut); if (stageEl) stageEl.dataset.away = String(playhead > .05); }
    if (nowCaption !== caption) voyage?.style.setProperty('--caption', caption = nowCaption);
    if (nowNotice !== notice) voyage?.style.setProperty('--notice', notice = nowNotice);
    depth += ((pin ? (travel() > 0 ? 1 : 0) : Math.min(1, scrollY / (heroHeight * .8))) - depth) * (pin ? 1 : .2);
    // The seal comes down when the last stroke is finished, as it does on paper.
    if (!signed && lettered && writing() > 1.04) { signed = true; root.classList.add('sea-signed'); dispatchEvent(new Event('sea-signed')); }
    // One bead falls on the name after load, to show the surface is wet.
    if (!nextDrop.done && lettered && elapsed > nextDrop.at) {
      nextDrop.done = true;
      if (scrollY < 80) drops.push([(nameRect.x + nameRect.w * .47) / width, 1 - (nameRect.y + nameRect.h * .40) / height, 15, .55]);
    }
    // Once the camera has left the lettering, nobody can touch the water, so it is not simulated.
    // The same under paper that covers the whole screen, once the last touch has settled.
    if (!(film.s > .5 && film.s < 1) && !(resting && elapsed - stirred > 4)) simulate(Math.max(dt, .008));
    resting = draw(dt);
    reveal();
    canvas.dataset.frames = String(++frames);
    frame = requestAnimationFrame(tick);
  }
  let shown = false;
  function reveal() { if (!shown) { shown = true; root.classList.add('sea-live'); } }
  function request() { if (!frame && !dead) frame = requestAnimationFrame(tick); }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; root.classList.remove('sea-live', 'sea-lettered'); });
  document.addEventListener('visibilitychange', () => { previous = performance.now(); request(); });
  reduced.addEventListener('change', () => { previous = performance.now(); request(); });
  addEventListener('scroll', () => { if (reduced.matches) request(); }, { passive: true });
  addEventListener('resize', resize, { passive: true });
  const layout = new ResizeObserver(() => { measure(); request(); });
  layout.observe(document.body);
  resize();
  if (!paper) setTimeout(heavy, reduced.matches ? 0 : 60);
  if (!paper && !reduced.matches) setTimeout(() => void prepare?.(false), 1200);
  void letter().then(() => { named = true; measure(); });
  document.fonts?.ready.then(measure);
  return true;
}
