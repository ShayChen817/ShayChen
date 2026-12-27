/** The opening as a cutting sheet: every track is a curve over scroll progress, so it plays backwards exactly. */
type Track = [number, number][];
export type Frame = { s: number; eye: number[]; view: number[]; one: number[]; two: number[]; three: number[]; four: number[]; wall: number[]; far2: number[]; head: number[]; turn: number; reach: number[]; lift: number; blow: number; chop: number; silk: number; bars: number; grade: number; caption: number; notice: number; smear: number[]; zoom: number; loom: number; boat: number[] };

/** Monotone cubic through the keys: no overshoot, and no dead stop at each key as plain easing would give. */
function read(track: Track, s: number) {
  const n = track.length;
  if (s <= track[0][0]) return track[0][1];
  if (s >= track[n - 1][0]) return track[n - 1][1];
  let i = 0; while (s > track[i + 1][0]) i++;
  const slope = (k: number) => k < 0 || k >= n - 1 ? 0 : (track[k + 1][1] - track[k][1]) / (track[k + 1][0] - track[k][0]);
  const tangent = (k: number) => { const a = slope(k - 1), b = slope(k); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = track[i + 1][0] - track[i][0], t = (s - track[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * track[i][1] + (t3 - 2 * t2 + t) * h * tangent(i) + (3 * t2 - 2 * t3) * track[i + 1][1] + (t3 - t2) * h * tangent(i + 1);
}
const deg = Math.PI / 180, HOME = 1.5;
const window = (s: number, a: number, b: number, c: number, d: number) => { const f = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); }; return f((s - a) / (b - a)) * (1 - f((s - c) / (d - c))); };

const eyeY: Track = [[0, HOME], [.12, 1.47], [.22, 1.42], [.34, 1.24], [.46, .90], [.56, .50], [.64, .22], [.76, .16], [.865, .19], [.885, .42], [.900, .82], [.914, 1.20], [1, 1.2]];
const eyeZ: Track = [[0, 0], [.22, 0], [.34, -.05], [.46, -.58], [.58, -1.04], [.71, -1.16], [.88, -1.24], [.914, -1.62], [1, -1.7]];
const pitch: Track = [[0, -90], [.18, -90], [.32, -86], [.45, -60], [.55, -22], [.63, -2], [.70, 3], [.80, 11], [.85, 20], [.875, 32], [.895, 47], [.912, 54], [1, 50]];
const roll: Track = [[0, 0], [.10, -.7], [.22, -2.4], [.38, -4.4], [.53, -1.8], [.66, 0], [.86, 1.8], [.92, -3.2], [1, 0]];
const lens: Track = [[0, .5 / HOME], [.32, .5 / HOME], [.56, .42], [.70, .44], [.88, .60], [1, .70]];
// Two laps come up over the lettering and slide back. The third does not. Position is the water's edge; 0 is the middle of the name.
const oneZ: Track = [[.02, 1.05], [.075, .28], [.105, .01], [.13, .00], [.175, .42], [.23, 1.15]], oneH: Track = [[.02, 0], [.06, .085], [.10, .050], [.15, .018], [.20, 0]], oneF: Track = [[.02, 0], [.045, 1], [.12, 1], [.17, .62], [.22, 0]];
const twoZ: Track = [[.13, 1.10], [.19, .22], [.225, -.075], [.25, -.085], [.30, .35], [.36, 1.15]], twoH: Track = [[.13, 0], [.175, .13], [.22, .075], [.27, .025], [.32, 0]], twoF: Track = [[.13, 0], [.155, 1], [.245, 1], [.29, .65], [.345, 0]];
const threeZ: Track = [[.25, 1.25], [.33, .22], [.385, -.34], [.43, -1.0], [.49, -2.2]], threeH: Track = [[.25, 0], [.30, .19], [.38, .23], [.45, .15], [.50, 0]], threeF: Track = [[.25, 0], [.28, 1], [.40, 1], [.47, 0]];
const fourZ: Track = [[.31, 1.6], [.40, .56], [.47, .06], [.54, -.55], [.64, -2.4]], fourH: Track = [[.31, 0], [.38, .20], [.47, .38], [.54, .38], [.61, .25], [.66, 0]];
// The flood. It starts as a line on the horizon and ends taller than the frame, with a second one behind it.
const wallZ: Track = [[.51, 31], [.63, 25], [.71, 17.5], [.79, 10.4], [.85, 6.0], [.90, 3.1], [.95, 1.6]];
const wallT: Track = [[.53, 0], [.58, 1.1], [.67, 2.9], [.77, 4.7], [.87, 6.0], [.95, 6.4]];
const farZ: Track = [[.60, 46], [.72, 36], [.90, 24]], farT: Track = [[.60, 0], [.68, 7], [.76, 17], [.88, 30]];
// The head comes away from the crest, turns over, and lands where we are standing.
const headY: Track = [[.825, 5.5], [.850, 5.45], [.875, 4.85], [.892, 4.0], [.904, 3.05], [.914, 1.9]], headZ: Track = [[.825, 7.6], [.850, 4.8], [.875, 2.35], [.892, .95], [.904, -.25], [.914, -1.3]], headR: Track = [[.825, .10], [.850, 1.0], [.880, 1.35], [.914, 1.45]];
const curl: Track = [[.64, 0], [.78, .12], [.87, .36], [.95, .74]];
const fury: Track = [[.53, .25], [.67, .55], [.80, 1], [1, 1]];
const chop: Track = [[.20, 0], [.42, .010], [.62, .016], [.80, .024], [1, .036]];
/** The furthest a lap has got so far. What the water has touched stays touched, and scrolling back gives it back. */
const mark = (z: Track, s: number) => s <= z[0][0] ? 9 : Math.min(read(z, s), ...z.filter(([at]) => at <= s).map(([, v]) => v));

/** Under water the scroll slows down: `dwell` of its whole length is spent between these two points. */
export const under = [.932, .942];
export function sceneAt(scroll: number, dwell: number) {
  const s = scroll / (1 - dwell), spare = dwell / (1 - dwell), [a, b] = under;
  return s < a ? s : s < b + spare ? a + (s - a) * (b - a) / (b - a + spare) : s - spare;
}

export function frameAt(s: number, time = 0, speed = 0): Frame {
  // Handheld, but only once the sea is something to be afraid of.
  const nerve = window(s, .66, .88, .94, .955) * .0068 + window(s, .895, .910, .915, .935) * .020;
  const shake = (k: number) => (Math.sin(time * 2.3 + k) + .6 * Math.sin(time * 5.1 + k * 2.7)) * nerve;
  const tiltSpeed = (read(pitch, Math.min(1, s + .004)) - read(pitch, Math.max(0, s - .004))) / .008 * deg;
  const tan = read(lens, s);
  const eye = [shake(1) * 1.5, read(eyeY, s) + shake(3), read(eyeZ, s)];
  const view = [read(pitch, s) * deg + shake(5), read(roll, s) * deg + shake(8) * .8, tan];
  const height = read(wallT, s), away = read(wallZ, s) - eye[2], high = read(farT, s), beyond = read(farZ, s) - eye[2];
  // One small boat between us and the flood, because nothing is big until something is small.
  const swell = window(s, .79, .90, 2, 3), at = [-.62, .055 + Math.sin(time * .9) * .012 + swell * .42, 3.6];
  const rel = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]], cp = Math.cos(view[0]), sp = Math.sin(view[0]);
  const deep = rel[1] * sp + rel[2] * cp, up = rel[1] * cp - rel[2] * sp;
  let qx = rel[0] / deep / (2 * tan), qy = up / deep / (2 * tan);
  const cr = Math.cos(-view[1]), sr = Math.sin(-view[1]); [qx, qy] = [cr * qx - sr * qy, sr * qx + cr * qy];
  return {
    s, eye, view,
    loom: height > .01 ? Math.sin(Math.max(Math.atan2(height - eye[1], away + height * .15) * .92, Math.atan2(high * .93 - eye[1], beyond))) : 0,
    boat: s > .47 && s < .93 && deep > .2 ? [qx, qy + .5, .34 / deep / (2 * tan), Math.sin(time * .7) * .05 + swell * .34 - view[1], Math.hypot(...rel)] : [0, 0, 0, 0, 0],
    one: [read(oneZ, s), read(oneH, s), .15, read(oneF, s)],
    two: [read(twoZ, s), read(twoH, s), .19, read(twoF, s)],
    three: [read(threeZ, s), read(threeH, s), .20, read(threeF, s)],
    four: [read(fourZ, s), read(fourH, s), .27, 0],
    reach: [mark(oneZ, s), mark(twoZ, s), mark(threeZ, s)],
    far2: [read(farZ, s), read(farT, s), 0, 0],
    head: [read(headY, s), read(headZ, s), read(headR, s), s > .825 && s < .93 ? 1 : 0], turn: Math.max(0, s - .825) * 26,
    lift: window(s, .0, .07, 2, 3),
    blow: Math.max(0, Math.min(1, (s - .868) / .088)),
    wall: [read(wallZ, s), read(wallT, s), read(curl, s), read(fury, s)],
    chop: read(chop, s),
    silk: s <= .948 ? 0 : Math.min(1, (s - .948) / .046),
    // The frame itself gives way when the water hits it.
    bars: window(s, .05, .30, .905, .918) * .088,
    grade: window(s, .03, .34, 2, 3),
    caption: window(s, .575, .625, .715, .775),
    notice: window(s, .931, .934, .944, .949),
    // A 180° shutter: half a frame's worth of camera movement.
    smear: [0, Math.max(-.05, Math.min(.05, -tiltSpeed * speed * .008 / (2 * tan)))],
    zoom: Math.max(-.05, Math.min(.05, speed * .055 * window(s, .10, .30, 2, 3))),
  };
}
