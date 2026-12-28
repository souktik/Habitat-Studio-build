// Makes the picture of the landing page with the app itself: img/start-2560.webp, img/start-1280.webp, img/icon-180.png (the icon for phones), and js/start-picture.js, the lines that show sizes on it.
//   node tools/start-picture.mjs      (needs Playwright, as fit-check does). Run it again when the models or the light change, then look at the landing page.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import * as E from '../core/engine.js';

const W = 1600, H = 900, home = new URL('../', import.meta.url), { chromium } = createRequire(import.meta.url)('playwright');
const c = { site: 'pole', crew: 4, days: 180, design: { ...E.presets('pole', 4, 180).good, extra: 3, area: 60 }, off: {}, flights: [] };
const FRAME = { around: -108, up: 4, rise: -0.03 }, CLOSER = 0.66; // where the camera stands
const { mods } = E.layout(c), d = mods[0].d, long = Math.max(...mods.map((m) => m.x + m.len / 2)) - Math.min(...mods.map((m) => m.x - m.len / 2));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((request, reply) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname).slice(1) || 'index.html';
  try {
    if (path.includes('..')) throw new Error('outside');
    reply.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(readFileSync(new URL(path, home)));
  } catch { reply.writeHead(404).end(); }
});
await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.6 });
const address = `http://127.0.0.1:${server.address().port}/`;
await page.goto(address + '#build/loop'); // a screen without 3D
await page.waitForSelector('.statusbar .gauge');

const made = await page.evaluate(async ({ c, W, H, FRAME, CLOSER, d, long, ends }) => {
  const { Box3, Object3D, Vector3 } = await import('three'), { getViewer } = await import('/js/three/viewer.js');
  let eye = null, scene = null;
  Object3D.prototype.onBeforeRender = (renderer, all, camera) => { if (camera.isPerspectiveCamera) { eye = camera; scene = all; } };
  const slot = document.createElement('div');
  slot.style.cssText = `position:fixed;inset:0;width:${W}px;height:${H}px`;
  document.body.append(slot);
  const viewer = getViewer();
  viewer.open(slot, { view: 'landing', frame: FRAME, names: false, label: '' });
  await viewer.setBase(c, false);
  viewer.home();
  viewer.zoom(CLOSER);
  const still = await createImageBitmap(await viewer.picture());
  const file = (w, h) => { const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(still, 0, 0, w, h); return canvas.toDataURL('image/webp', 0.86).split(',')[1]; };

  // The size lines, put into the scene in metres and then seen through the same camera.
  const box = (key) => { let found = null; scene.traverse((x) => { if (x.userData.key === key) found = x; }); return new Box3().setFromObject(found); };
  const first = box('M1'), [left, right] = ends, top = first.max.y, z = 0, high = top + 1.6, off = left - 1.6;
  const at = (x, y) => { const p = new Vector3(x, y, z).project(eye); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const line = (...points) => 'M' + points.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L');
  const size = (from, to, ticks, text) => { const mid = [0, 1].map((i) => (from[i] + to[i]) / 2), turn = Math.atan2(to[1] - from[1], to[0] - from[0]) * 180 / Math.PI, r = turn * Math.PI / 180, x = +(mid[0] + Math.sin(r) * 9).toFixed(1), y = +(mid[1] - Math.cos(r) * 9).toFixed(1); return { d: line(from, to) + ticks.join(''), x, y, turn: +turn.toFixed(2), text }; };
  return { big: file(2560, 1440), small: file(1280, 720), lines: [
    size(at(left, high), at(right, high), [line(at(left, top - d * 0.3), at(left, high + 0.4)), line(at(right, top - d * 0.3), at(right, high + 0.4))], `${+long.toFixed(1)} m`),
    size(at(off, top - d), at(off, top), [line(at(off - 0.4, top), at(left + 1, top)), line(at(off - 0.4, top - d), at(left + 1, top - d))], `${+d.toFixed(1)} m`)] };
}, { c, W, H, FRAME, CLOSER, d, long, ends: [Math.min(...mods.map((m) => m.x - m.len / 2)), Math.max(...mods.map((m) => m.x + m.len / 2))] });

const put = (name, data) => writeFileSync(new URL(name, home), data);
put('img/start-2560.webp', Buffer.from(made.big, 'base64'));
put('img/start-1280.webp', Buffer.from(made.small, 'base64'));
put('js/start-picture.js', `// The size lines on the picture of the landing page, in a box of ${W} x ${H}. Made by tools/start-picture.mjs; do not edit.\nexport const W = ${W}, H = ${H};\nexport const DIMENSIONS = [\n${made.lines.map((x) => '  ' + JSON.stringify(x)).join(',\n')}\n];\n`);

const small = await browser.newPage({ viewport: { width: 180, height: 180 } });
await small.setContent(`<body style="margin:0;background:#12202E">${readFileSync(new URL('img/favicon.svg', home), 'utf8')}`);
put('img/icon-180.png', await small.screenshot());
await browser.close();
server.close();
console.log('start-picture: made');
