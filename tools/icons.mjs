// Writes vendor/lucide/lucide.js: the drawings of the icons the app uses, taken from the npm package lucide-static.
//   npm install --no-save lucide-static      (once; for building only, never shipped)
//   node tools/icons.mjs
// To use another icon, add its Lucide name here and run this again.
import { readFileSync, writeFileSync } from 'node:fs';

const NAMES = ['atom', 'battery', 'circle-x', 'download', 'droplets', 'flame', 'heart-pulse', 'layout-grid', 'search', 'shield', 'wind', 'zap', 'box', 'cable', 'camera', 'car', 'chevron-down', 'chevron-left', 'chevron-right', 'circle-check', 'container', 'copy', 'cylinder', 'door-open', 'egg', 'heater', 'maximize', 'minus', 'mountain', 'mouse-pointer-2',
  'panel-left', 'panel-right', 'pickaxe', 'plus', 'radiation', 'redo-2', 'rocket', 'rotate-ccw', 'rotate-cw', 'satellite-dish', 'sprout', 'sun', 'tag', 'trash-2', 'triangle-alert', 'undo-2', 'unfold-horizontal', 'x', 'zoom-in', 'zoom-out',
  'axis-3d', 'eye', 'eye-off', 'flip-horizontal-2', 'keyboard', 'magnet', 'ruler', 'slice',
  'arrow-left', 'arrow-right', 'clipboard-check', 'code-xml', 'file-braces', 'file-text', 'film', 'folder-open', 'image', 'pause', 'play', 'save', 'shield-alert', 'skip-back', 'stairs-arrow-up-right', 'elevator', 'brick-wall'];
// Lucide has no ladder and no window of a room, so these are drawn on the same 24 px grid with the same line.
const OWN = { ladder: ['M8 2v20', 'M16 2v20', 'M8 6h8', 'M8 10h8', 'M8 14h8', 'M8 18h8'].map((d) => ['path', { d }]), window: [['rect', { x: 4, y: 3, width: 16, height: 18, rx: 3 }], ['path', { d: 'M12 3v18' }], ['path', { d: 'M4 12h16' }]] };

const from = new URL('../node_modules/lucide-static/', import.meta.url), { version } = JSON.parse(readFileSync(new URL('package.json', from), 'utf8'));
const lines = NAMES.map((name) => {
  const svg = readFileSync(new URL(`icons/${name}.svg`, from), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?<svg[\s\S]*?>/, '');
  const shapes = [...svg.matchAll(/<(\w+)([^>]*?)\/?>/g)].map(([, tag, rest]) => [tag, Object.fromEntries([...rest.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]))]);
  if (!shapes.length) throw new Error('No drawing for ' + name);
  return `  '${name}': ${JSON.stringify(shapes)}`;
}).concat(Object.entries(OWN).map(([name, shapes]) => `  '${name}': ${JSON.stringify(shapes)}`));
writeFileSync(new URL('../vendor/lucide/lucide.js', import.meta.url), `// Lucide ${version} (ISC licence, see LICENSE). Made by tools/icons.mjs; do not edit.\nexport const ICONS = {\n${lines.join(',\n')}\n};\n`);
console.log(`icons: ${NAMES.length} written`);
