// Writes js/three/files.js: size and version of every model and texture. Run it after a file in models/ or img/textures/ has changed; smoke.mjs checks it.
//   node tools/files.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const home = new URL('../', import.meta.url);
const list = (folder, type) => readdirSync(new URL(folder, home)).filter((f) => f.endsWith(type)).sort().map((f) => folder + f);

export function filesText() {
  const all = [...list('models/', '.glb'), ...list('models/light/', '.glb'), ...list('models/library/', '.glb'), ...list('img/textures/', '.webp')].map((path) => {
    const data = readFileSync(new URL(path, home));
    return `  '${path}': [${data.length}, '${createHash('sha256').update(data).digest('hex').slice(0, 10)}']`;
  });
  return `// Size in bytes and version of every model and texture. Made by tools/files.mjs; do not edit.\n// The version is part of the address, so a browser keeps a file until it really changes.\nexport const FILES = {\n${all.join(',\n')}\n};\n`;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  writeFileSync(new URL('js/three/files.js', home), filesText());
  console.log('files: written');
}
