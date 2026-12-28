// Reads and writes a .glb file, and measures the model in it. Used by build-library.mjs and smoke.mjs.
import { readFileSync, writeFileSync } from 'node:fs';

export function readGlb(file) {
  const data = readFileSync(file), size = data.readUInt32LE(12);
  return { json: JSON.parse(data.subarray(20, 20 + size).toString('utf8')), rest: data.subarray(20 + size) }; // rest: the binary part with its own header
}

export function writeGlb(file, { json, rest }) {
  let text = Buffer.from(JSON.stringify(json));
  text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 0x20)]);
  const start = Buffer.alloc(20);
  [0x46546c67, 2, 20 + text.length + rest.length, text.length, 0x4e4f534a].forEach((n, i) => start.writeUInt32LE(n, i * 4));
  writeFileSync(file, Buffer.concat([start, text, rest]));
}

const parts = (json) => json.meshes.flatMap((mesh) => mesh.primitives);
export const triangles = (json) => parts(json).reduce((sum, p) => sum + json.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0);

// The box round everything. Only for files whose nodes are not moved, or moved by one outer node that is added to it.
export function box(json) {
  const all = parts(json).map((p) => json.accessors[p.attributes.POSITION]), by = (pick, key) => [0, 1, 2].map((i) => pick(...all.map((a) => a[key][i])));
  return { min: by(Math.min, 'min'), max: by(Math.max, 'max') };
}
