/**
 * Films one frame of the opening stain, so the page can show it before the sea has loaded.
 *   node scripts/blot.mjs      (CHROME points at a browser binary, otherwise Edge is used)
 * Run it again whenever `post` in src/sea/shaders.ts changes how ink meets paper.
 */
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import sharp from 'sharp';
import ts from 'typescript';

const source = await readFile(new URL('../src/sea/shaders.ts', import.meta.url), 'utf8');
const { vertex, post, seedNoise } = await import(`data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext } }).outputText).toString('base64')}`);
const SIZE = 360, SPAN = .46, RADIUS = .125; // the picture is .46 of the screen's short side, as in .blot
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args } : { channel: 'msedge', args });
const page = await browser.newPage();
const pixels = await page.evaluate(({ vertex, post, seedNoise, SIZE, SPAN, RADIUS }) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), g = canvas.getContext('webgl2');
  g.getExtension('EXT_color_buffer_float');
  const program = fragment => {
    const p = g.createProgram();
    for (const [type, text] of [[g.VERTEX_SHADER, vertex], [g.FRAGMENT_SHADER, fragment]]) { const s = g.createShader(type); g.shaderSource(s, text); g.compileShader(s); g.attachShader(p, s); }
    g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('link'); g.useProgram(p); return p;
  };
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); const noise = g.getParameter(g.TEXTURE_BINDING_2D);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, 1024, 1024, 0, g.RGBA, g.HALF_FLOAT, null); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
  g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer()); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, noise, 0);
  g.viewport(0, 0, 1024, 1024); program(seedNoise); g.drawArrays(g.TRIANGLES, 0, 3); g.bindFramebuffer(g.FRAMEBUFFER, null);
  g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([3, 4, 6, 255])); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
  // The frame is SPAN wide in the shader's own units, so the vertex stage hands out a smaller uv.
  const p = program(post.replace('bool paper=soak.z>=0.;', `bool paper=true; vec2 uv=.5+(gl_FragCoord.xy/${SIZE}.-.5)*${SPAN};`)), at = n => g.getUniformLocation(p, n);
  g.uniform1i(at('noise'), 0); g.uniform1i(at('img'), 1); g.uniform1f(at('aspect'), 1); g.uniform2f(at('res'), SIZE, SIZE); g.uniform1f(at('time'), 9); g.uniform3f(at('soak'), .5, .5, RADIUS);
  g.viewport(0, 0, SIZE, SIZE); g.drawArrays(g.TRIANGLES, 0, 3);
  const out = new Uint8Array(SIZE * SIZE * 4); g.readPixels(0, 0, SIZE, SIZE, g.RGBA, g.UNSIGNED_BYTE, out); return Array.from(out);
}, { vertex, post, seedNoise, SIZE, SPAN, RADIUS });
await browser.close();

// Take the paper out of the picture: the least ink that explains each pixel.
const paper = [225, 220, 208], out = Buffer.alloc(pixels.length);
for (let i = 0; i < pixels.length; i += 4) {
  const cover = Math.max(0, ...paper.map((v, k) => 1 - pixels[i + k] / v)), a = cover < .02 ? 0 : cover;
  for (let k = 0; k < 3; k++) out[i + k] = a ? Math.max(0, Math.min(255, Math.round((pixels[i + k] - (1 - a) * paper[k]) / a))) : 0;
  out[i + 3] = Math.round(a * 255);
}
await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 4 } }).flip().webp({ quality: 58, alphaQuality: 70, effort: 6 }).toFile(new URL('../src/assets/blot.webp', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
