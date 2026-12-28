// Builds the 34 scene models: models/src/_kit.sculta + models/src/<name>.sculta → models/<name>.glb. The simple ones of "Detail: light" are in models/light/ and stay as they are.
// Needs Sculta 0.5 (a build tool, never shipped): npm install --prefix <folder> sculta-3d@0.5.1, then SCULTA=<folder>/node_modules/.bin/sculta node tools/build-scene.mjs [name …] [--render=folder]. Then run tools/files.mjs.
// Sculta's unwrap() packs the surfaces of a part into one square. Here they are scaled so that 1 in a texture coordinate is 1 metre; shell kits are scaled by the app. Then the file is made small: 16 bytes for a corner.
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { readGlb, triangles, writeGlb } from './glb.mjs';

const run = promisify(execFile), root = new URL('..', import.meta.url).pathname, src = join(root, 'models/src'), work = mkdtempSync(join(tmpdir(), 'scene-'));
const wanted = process.argv.slice(2).filter((x) => !x.startsWith('--')), pictures = (process.argv.find((x) => x.startsWith('--render=')) || '').slice(9);
const kit = readFileSync(join(src, '_kit.sculta'), 'utf8'), names = wanted.length ? wanted : readdirSync(src).filter((f) => /^[a-z].*\.sculta$/.test(f)).map((f) => f.slice(0, -7));
const READ = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

// The numbers of one accessor.
function numbers({ json, rest }, i) {
  const a = json.accessors[i], view = json.bufferViews[a.bufferView], from = 8 + (view.byteOffset || 0) + (a.byteOffset || 0), Kind = READ[a.componentType], count = a.count * WIDE[a.type];
  if (view.byteStride && view.byteStride !== WIDE[a.type] * Kind.BYTES_PER_ELEMENT) throw new Error('interleaved');
  return new Kind(rest.buffer.slice(rest.byteOffset + from, rest.byteOffset + from + count * Kind.BYTES_PER_ELEMENT));
}

// How many units of texture one metre takes: the middle value over all triangles of a part.
function density(at, uv, index) {
  const all = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]], e = (p, q) => [0, 1, 2].map((k) => at[q * 3 + k] - at[p * 3 + k]), u = e(a, b), v = e(a, c);
    const real = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]), flat = Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1]));
    if (real > 1e-9) all.push(Math.sqrt(flat / real));
  }
  all.sort((p, q) => p - q);
  return all[all.length >> 1] || 1;
}

// Outside items and fittings become one mesh for each material; the parts of a shell kit keep their names: bay__0, bay__1 … together are the part bay.
function gather(glb, apart) {
  const { json } = glb, groups = new Map();
  json.nodes.forEach((node) => {
    if (node.mesh === undefined) return;
    if (node.scale || node.matrix || node.children) throw new Error(`${node.name}: only moved and turned nodes are read`);
    const move = node.translation || [0, 0, 0], [a, b, c, w] = node.rotation || [0, 0, 0, 1]; // turned: copies of one leaf
    const turned = (list, i) => { const [x, y, z] = [list[i], list[i + 1], list[i + 2]], p = 2 * (b * z - c * y), q = 2 * (c * x - a * z), r = 2 * (a * y - b * x); return [x + w * p + b * r - c * q, y + w * q + c * p - a * r, z + w * r + a * q - b * p]; };
    json.meshes[node.mesh].primitives.forEach((p) => {
      const at = numbers(glb, p.attributes.POSITION), normal = numbers(glb, p.attributes.NORMAL), uv = numbers(glb, p.attributes.TEXCOORD_0), index = numbers(glb, p.indices), k = density(at, uv, index), name = node.name.split('__')[0], key = `${apart ? name : ''}|${p.material}`;
      if (!groups.has(key)) groups.set(key, { part: apart ? name : json.materials[p.material].name, material: p.material, at: [], normal: [], uv: [], index: [] });
      const g = groups.get(key), first = g.at.length / 3;
      for (let i = 0; i < at.length; i += 3) { g.at.push(...turned(at, i).map((x, n) => x + move[n])); g.normal.push(...turned(normal, i)); }
      uv.forEach((x) => g.uv.push(x / k));
      index.forEach((x) => g.index.push(x + first));
    });
  });
  return [...groups.values()];
}

function small(glb, apart) {
  const parts = new Map(), blocks = [], json = { asset: { version: '2.0', generator: 'Sculta, tools/build-scene.mjs' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [], materials: glb.json.materials };
  let size = 0;
  const block = (data, more) => { blocks.push(data, Buffer.alloc((4 - data.length % 4) % 4)); json.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: data.length, ...more }); size += data.length + (4 - data.length % 4) % 4; return json.bufferViews.length - 1; };
  const used = new Set();
  gather(glb, apart).forEach((g) => { if (!parts.has(g.part)) parts.set(g.part, []); parts.get(g.part).push(g); used.add(g.material); });
  parts.forEach((list, name) => {
    const low = [0, 1, 2].map((k) => list.reduce((m, g) => { for (let i = k; i < g.at.length; i += 3) m = Math.min(m, g.at[i]); return m; }, Infinity)), high = [0, 1, 2].map((k) => list.reduce((m, g) => { for (let i = k; i < g.at.length; i += 3) m = Math.max(m, g.at[i]); return m; }, -Infinity));
    const middle = low.map((x, k) => (x + high[k]) / 2), step = Math.max(...high.map((x, k) => x - low[k])) / 2 / 32000, far = Math.max(1e-6, ...list.map((g) => g.uv.reduce((m, x) => Math.max(m, Math.abs(x)), 0))) / 32000;
    const primitives = list.map((g) => {
      const seen = new Map(), corners = [], index = g.index.map((i) => {
        const row = [...[0, 1, 2].map((k) => Math.round((g.at[i * 3 + k] - middle[k]) / step)), ...[0, 1, 2].map((k) => Math.round(g.normal[i * 3 + k] * 127)), Math.round(g.uv[i * 2] / far), Math.round(g.uv[i * 2 + 1] / far)], key = row.join();
        if (!seen.has(key)) { seen.set(key, corners.length); corners.push(row); }
        return seen.get(key);
      }).reduce((all, x, i, list3) => { if (i % 3 === 2 && x !== list3[i - 1] && x !== list3[i - 2] && list3[i - 1] !== list3[i - 2]) all.push(list3[i - 2], list3[i - 1], x); return all; }, []);
      const data = Buffer.alloc(corners.length * 16), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      corners.forEach((c, i) => { [0, 1, 2].forEach((k) => { data.writeInt16LE(c[k], i * 16 + k * 2); data.writeInt8(c[3 + k], i * 16 + 8 + k); min[k] = Math.min(min[k], c[k]); max[k] = Math.max(max[k], c[k]); }); data.writeInt16LE(c[6], i * 16 + 12); data.writeInt16LE(c[7], i * 16 + 14); });
      const view = block(data, { byteStride: 16, target: 34962 }), Index = corners.length > 65535 ? Uint32Array : Uint16Array, add = (x) => json.accessors.push(x) - 1;
      return {
        attributes: { POSITION: add({ bufferView: view, componentType: 5122, count: corners.length, type: 'VEC3', min, max }), NORMAL: add({ bufferView: view, byteOffset: 8, componentType: 5120, normalized: true, count: corners.length, type: 'VEC3' }), TEXCOORD_0: add({ bufferView: view, byteOffset: 12, componentType: 5122, count: corners.length, type: 'VEC2' }) },
        indices: add({ bufferView: block(Buffer.from(Index.from(index).buffer), { target: 34963 }), componentType: Index === Uint16Array ? 5123 : 5125, count: index.length, type: 'SCALAR' }), material: g.material
      };
    });
    json.meshes.push({ name, primitives, extras: { uv: far } }); // uv: metres for 1 in a texture coordinate
    json.scenes[0].nodes.push(json.nodes.push({ name, mesh: json.meshes.length - 1, translation: middle, scale: [step, step, step] }) - 1);
  });
  const order = [...used]; // only the materials that are used
  json.materials = order.map((i) => glb.json.materials[i]);
  json.meshes.forEach((m) => m.primitives.forEach((p) => { p.material = order.indexOf(p.material); }));
  json.extensionsUsed.push(...new Set(json.materials.flatMap((m) => Object.keys(m.extensions || {}))));
  const all = Buffer.concat(blocks), head = Buffer.alloc(8);
  json.buffers.push({ byteLength: all.length });
  head.writeUInt32LE(all.length, 0);
  head.writeUInt32LE(0x004e4942, 4);
  return { json, rest: Buffer.concat([head, all]) };
}

let failed = 0, all = 0, bytes = 0;
async function build(name) {
  const text = readFileSync(join(src, name + '.sculta'), 'utf8'), parts = [...new Set([...text.matchAll(/^([a-z]\w*) = /gm)].map((m) => m[1]))], source = join(work, name + '.sculta'), raw = join(work, name + '.glb'), out = join(root, 'models', name + '.glb');
  writeFileSync(source, [kit, text, ...parts.filter((p) => !new RegExp(`^${p} = inst\\(`, 'm').test(text)).map((p) => `${p} = ${p} | unwrap()`)].join('\n'));
  try {
    await run(process.env.SCULTA || 'sculta', ['eval', '--scene', '--strict', '--json', '--out', raw, ...(pictures ? ['--render', join(pictures, name + '.png'), '--size', '900'] : []), source], { maxBuffer: 1e8 });
    writeGlb(out, small(readGlb(raw), /^(shell_|airlock)/.test(name)));
  } catch (error) { failed += 1; return console.log(`FAIL ${name}: ${(error.stdout || error.stderr || error.stack || error.message).slice(0, 600)}`); }
  const n = triangles(readGlb(out).json), was = triangles(readGlb(join(root, 'models/light', name + '.glb')).json), size = readFileSync(out).length;
  all += n;
  bytes += size;
  console.log(`ok   ${name.padEnd(17)} ${String(n).padStart(6)} triangles, ${(n / was).toFixed(1)} × the light one, ${Math.round(size / 1024)} KB`);
}
const list = [...names];
await Promise.all([1, 2, 3, 4].map(async () => { while (list.length) await build(list.shift()); }));
console.log(`${names.length} models, ${all} triangles, ${(bytes / 1e6).toFixed(1)} MB, ${failed} to fix.`);
process.exit(failed ? 1 : 0);
