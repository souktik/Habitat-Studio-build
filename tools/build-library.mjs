// Builds the library models: size from js/library/model-table.js + shared pieces + models/src/library/<id>.sculta → models/library/<id>.glb.
// Needs Sculta 0.5 (a build tool, never shipped): npm install --prefix <folder> sculta-3d@0.5.1, then SCULTA=<folder>/node_modules/.bin/sculta node tools/build-library.mjs [id …]
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { MODELS } from '../js/library/model-table.js';
import { box, readGlb, triangles, writeGlb } from './glb.mjs';

const run = promisify(execFile), root = new URL('..', import.meta.url).pathname;
const src = join(root, 'models/src/library'), out = join(root, 'models/library'), work = mkdtempSync(join(tmpdir(), 'library-'));
const kit = readFileSync(join(src, '_kit.sculta'), 'utf8'), wanted = process.argv.slice(2), ids = wanted.length ? wanted : Object.keys(MODELS);
const LEAST = 500, MOST = 4000, OFF = 0.03; // triangles, and how far the model may be from its size in the table
let failed = 0, all = 0;
mkdirSync(out, { recursive: true });

// Stands the model on the ground (y = 0) with its middle over 0, 0, by one outer node.
function ground(file) {
  const glb = readGlb(file), { min, max } = box(glb.json), scene = glb.json.scenes[glb.json.scene || 0];
  glb.json.nodes.push({ name: 'model', children: scene.nodes, translation: [-(min[0] + max[0]) / 2, -min[1], -(min[2] + max[2]) / 2] });
  scene.nodes = [glb.json.nodes.length - 1];
  return { glb, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]] };
}

async function build(id) {
  const [l, w, h] = MODELS[id].size, source = join(work, `${id}.sculta`), raw = join(work, `${id}.glb`);
  writeFileSync(source, `L = ${l}\nW = ${w}\nH = ${h || 0}\n${kit}\n${readFileSync(join(src, `${id}.sculta`), 'utf8')}`);
  try {
    await run(process.env.SCULTA || 'sculta', ['eval', '--scene', '--strict', '--json', '--out', raw, source], { maxBuffer: 1e8 });
  } catch (error) { failed++; return console.log(`FAIL ${id}: ${(error.stdout || error.stderr || error.message).slice(0, 700)}`); }
  const { glb, size } = ground(raw), n = triangles(glb.json), wrong = [];
  [l, w, h].forEach((want, i) => { if (want && Math.abs(size[i] / want - 1) > OFF) wrong.push(`${['length', 'width', 'height'][i]} ${size[i].toFixed(3)}, table ${want}`); });
  if (n < LEAST || n > MOST) wrong.push('triangles');
  writeGlb(join(out, `${id}.glb`), glb);
  if (wrong.length) failed++;
  all += n;
  console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${id.padEnd(10)} ${String(n).padStart(5)} triangles, ${size.map((x) => x.toFixed(2)).join(' × ')} m${wrong.length ? ': ' + wrong.join('; ') : ''}`);
}

const list = [...ids];
await Promise.all([1, 2, 3, 4].map(async () => { while (list.length) await build(list.shift()); }));
console.log(`${ids.length} models, ${all} triangles, ${failed} to fix.`);
process.exit(failed ? 1 : 0);
