/** The hand's path through the lettering: centre line, brush width, duration in ms. Drawn against the 2119 × 521 wordmark. */
const strokes: [string, number, number][] = [
  ['M465 150C350 180 95 263 185 305C242 329 470 264 417 354C350 450 100 470 36 585',108,360],
  ['M583 210Q525 325 478 438',76,160],['M700 171C640 276 562 419 588 515',72,200],
  ['M415 367C510 331 657 274 795 273',63,170],['M701 417L832 216',100,150],
  ['M832 216C818 315 802 410 849 429',72,160],['M637 377L902 310',60,120],
  ['M915 256C880 364 906 382 1068 190',72,180],['M1068 192C1020 360 967 524 720 611',76,290],
  ['M1443 178C1310 166 1100 378 1164 467C1210 510 1340 435 1412 395',150,330],
  ['M1465 269L1407 439',66,140],['M1590 180C1550 280 1475 422 1505 509',72,210],
  ['M1360 363C1420 356 1580 280 1685 285',65,150],['M1668 258L1785 210',64,100],
  ['M1693 266L1599 437',74,150],['M1634 351L1747 298',65,100],['M1598 437L1768 365',74,140],
  ['M1728 524L1860 245Q1867 384 1934 431C1980 261 2052 154 2132 118',77,360],
];

/** Paints when each point of the lettering is reached, as 0–255 in every fourth byte. */
export function strokeMap(width: number, height: number, tilt: number, scale: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height }), pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.fillStyle = '#fff'; pen.fillRect(0, 0, width, height);
  pen.translate(width / 2, height / 2); pen.rotate(tilt); pen.scale(scale, scale); pen.translate(-2119 / 2 - 26, -521 / 2 - 107);
  pen.lineCap = 'round';
  const total = strokes.reduce((sum, s) => sum + s[2], 0);
  let start = total;
  // Last stroke first, so that where strokes overlap the earlier one decides.
  for (const [path, size, duration] of [...strokes].reverse()) {
    start -= duration;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); line.setAttribute('d', path);
    const length = line.getTotalLength(), steps = Math.max(2, Math.ceil(length / 14));
    pen.lineWidth = size;
    for (let i = steps; i > 0; i--) {
      const a = line.getPointAtLength((i - 1) / steps * length), b = line.getPointAtLength(i / steps * length);
      const v = Math.round((start + duration * i / steps) / total * 250);
      pen.strokeStyle = `rgb(${v},${v},${v})`; pen.beginPath(); pen.moveTo(a.x, a.y); pen.lineTo(b.x, b.y); pen.stroke();
    }
  }
  return pen.getImageData(0, 0, width, height).data;
}
