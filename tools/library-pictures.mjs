// Draws the pictures of the library models from models/library: img/library/<id>.webp for the tiles, img/library/<id>-person.webp for the inspector, and the contact sheet of all of them.
//   node tools/library-pictures.mjs [--sheet=docs/review/stage-6/contact-sheet.jpg] [id …]      (needs Playwright, as fit-check does). Run it after build-library.mjs.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import { MODELS } from '../js/library/model-table.js';
import { sheet } from './library-sheet.mjs';

const home = new URL('../', import.meta.url), { chromium } = createRequire(import.meta.url)('playwright');
const words = process.argv.slice(2), to = (words.find((x) => x.startsWith('--sheet=')) || '').slice(8), only = words.filter((x) => !x.startsWith('--')), ids = only.length ? only : Object.keys(MODELS);
const TILE = [264, 216], BESIDE = [600, 340], CELL = [440, 380];

const page0 = `<!doctype html><script type="importmap">{"imports":{"three":"/vendor/three/three.module.js","three/addons/":"/vendor/three/addons/"}}</script>`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((request, reply) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname).slice(1);
  if (!path) return reply.writeHead(200, { 'content-type': 'text/html' }).end(page0);
  try {
    if (path.includes('..')) throw new Error('outside');
    const file = readFileSync(new URL(path, home));
    reply.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(file);
  } catch { reply.writeHead(404).end(); }
});
await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
const address = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

// Four pages draw at the same time.
const cells = {}, list = [...ids];
mkdirSync(new URL('img/library/', home), { recursive: true });
await Promise.all([1, 2, 3, 4].map(async () => {
  const page = await browser.newPage();
  page.on('pageerror', (error) => { console.log(`library-pictures: ${error.message}`); process.exitCode = 1; });
  await page.goto(address);
  const shot = (what) => page.evaluate(async (x) => (await import('/tools/library-scene.js')).draw(x), what);
  while (list.length) {
    const id = list.shift();
    if (!to || !only.length) {
      const small = await shot({ id, w: TILE[0], h: TILE[1], pad: 0.03 }), large = await shot({ id, w: BESIDE[0], h: BESIDE[1], beside: true });
      writeFileSync(new URL(`img/library/${id}.webp`, home), Buffer.from(small.data, 'base64'));
      writeFileSync(new URL(`img/library/${id}-person.webp`, home), Buffer.from(large.data, 'base64'));
    }
    if (to) cells[id] = (await shot({ id, w: CELL[0], h: CELL[1], beside: true, quality: 0.94 })).data;
  }
}));
if (to) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1000 }, deviceScaleFactor: 2 });
  await page.goto(address);
  await page.setContent(sheet(cells, address));
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((x) => x.decode())]));
  mkdirSync(new URL('.', new URL(to, `file://${process.cwd()}/`)), { recursive: true });
  await page.screenshot({ path: to, fullPage: true, ...(to.endsWith('.jpg') ? { quality: 88 } : {}) });
}
await browser.close();
server.close();
console.log(`library-pictures: ${ids.length} models drawn${to ? `, sheet in ${to}` : ''}`);
