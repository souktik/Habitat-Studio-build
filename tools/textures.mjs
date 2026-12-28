// Makes the surface pictures of the 3D models: img/textures/<name>-colour.webp, -normal.webp and, for shiny surfaces, -rough.webp. Everything is computed here; nothing is a photo.
//   node tools/textures.mjs [name …]      (needs Playwright, as fit-check does: the browser writes the WebP files). Then run tools/files.mjs.
// Each one repeats without a seam. How many metres one picture covers stands in js/three/finish.js.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const N = 1024, TAU = Math.PI * 2, home = new URL('../img/textures/', import.meta.url);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, seed) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (i, n) => ((i % n) + n) % n;

// Smooth noise from 0 to 1 that repeats after fx cells across and fy cells down. u and v run from 0 to 1.
function noise(u, v, fx, fy, seed) {
  const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), at = (p, q) => hash(wrap(i + p, fx), wrap(j + q, fy), seed);
  return mix(mix(at(0, 0), at(1, 0), s), mix(at(0, 1), at(1, 1), s), t);
}
const layers = (u, v, f, seed, count = 5, keep = 0.5) => { let sum = 0, all = 0, k = 1; for (let i = 0; i < count; i += 1) { sum += k * noise(u, v, f << i, f << i, seed + i); all += k; k *= keep; } return sum / all; };

// Distance to the nearest and second nearest of one random point in each cell, and which cell that is.
function cells(u, v, f, seed) {
  const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y);
  let one = 9, two = 9, id = 0;
  for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) {
    const a = wrap(i + p, f), b = wrap(j + q, f), d = Math.hypot(i + p + hash(a, b, seed) - x, j + q + hash(a, b, seed + 1) - y);
    if (d < one) { two = one; one = d; id = hash(a, b, seed + 2); } else if (d < two) two = d;
  }
  return [one, two, id];
}
const line = (x, every, half, soft) => { const d = Math.abs(((x / every + 0.5) % 1 + 1) % 1 - 0.5) * every; return 1 - smooth(half, half + soft, d); }; // 1 on a line at every multiple

// Small craters: height of one round of them.
function pits(u, v, f, seed) {
  const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y);
  let h = 0;
  for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) {
    const a = wrap(i + p, f), b = wrap(j + q, f), r = 0.08 + 0.3 * hash(a, b, seed + 3) ** 3, k = Math.hypot(i + p + 0.2 + 0.6 * hash(a, b, seed) - x, j + q + 0.2 + 0.6 * hash(a, b, seed + 1) - y) / r;
    if (k < 1.6) h += r * (k < 1 ? k * k - 0.75 : 0.25 * (1 - (k - 1) / 0.6) ** 2);
  }
  return h;
}

// at(u, v) gives [height in metres, colour (one number, or red, green and blue; it is multiplied with the colour of the material), roughness factor]. size: metres that one picture covers.
const SURFACES = {
  // Quilted outer cover of an inflatable: pillows of 25 cm with double seams, on a fine weave.
  fabric: { size: 1, rough: false, at(u, v) {
    const p = Math.abs(Math.sin(u * TAU * 2)), q = Math.abs(Math.sin(v * TAU * 2)), puff = (p * q) ** 0.38, seam = Math.max(line(u, 0.25, 0.0035, 0.003), line(v, 0.25, 0.0035, 0.003));
    const thread = Math.max(line(u + 0.011, 0.25, 0.001, 0.001) * (Math.sin(v * TAU * 90) > 0 ? 1 : 0.2), line(v + 0.011, 0.25, 0.001, 0.001) * (Math.sin(u * TAU * 90) > 0 ? 1 : 0.2));
    const weave = Math.sin(u * TAU * 170) * Math.sin(v * TAU * 170), fold = layers(u, v, 8, 11, 4) - 0.5, dust = layers(u, v, 3, 31, 5);
    return [0.02 * puff + 0.012 * fold * (1 - puff * 0.5) - 0.004 * seam + 0.0004 * weave, (0.72 + 0.24 * puff) * (1 - 0.3 * seam) * (0.9 + 0.16 * dust) * (1 + 0.03 * weave) + 0.12 * thread];
  } },
  // Thermal foil: crumpled facets, taped seams and rows of small vent holes.
  foil: { size: 1, rough: true, at(u, v) {
    const warp = 0.03 * (layers(u, v, 5, 3, 3) - 0.5), a = cells(u + warp, v - warp, 7, 5), b = cells(u - warp, v + warp, 17, 9), c = cells(u, v, 41, 13), tape = Math.max(line(u, 0.5, 0.014, 0.001), line(v, 0.5, 0.014, 0.001));
    const hole = smooth(0.0024, 0.0016, Math.hypot(((u * 20) % 1 - 0.5) / 20, ((v * 20) % 1 - 0.5) / 20)) * (1 - tape), crumple = 0.022 * (a[1] - a[0]) * (0.4 + a[2]) + 0.009 * (b[1] - b[0]) * (0.3 + b[2]) + 0.0022 * (c[1] - c[0]);
    return [crumple * (1 - 0.75 * tape) + 0.001 * tape - 0.002 * hole, (0.8 + 0.12 * a[2] + 0.1 * b[2]) * (1 - 0.6 * hole) * mix(1, 0.86, tape), 0.62 + 0.3 * b[2] + 0.25 * tape];
  } },
  // Brushed metal: fine scratches along v, a few deeper ones, stains.
  metal: { size: 0.5, rough: true, at(u, v) {
    const fine = 0.5 * noise(u, v, 512, 3, 21) + 0.3 * noise(u, v, 256, 7, 22) + 0.2 * noise(u, v, 128, 2, 23), stain = layers(u, v, 4, 41, 5), deep = smooth(0.965, 1, noise(u, v, 200, 4, 25));
    return [0.00022 * fine - 0.0003 * deep, 0.84 + 0.14 * fine + 0.1 * (stain - 0.5) - 0.1 * deep, 0.72 + 0.34 * fine + 0.3 * (stain - 0.5)];
  } },
  // Solar cells of 12.5 x 6.25 cm with cut corners, thin fingers and two bus bars.
  cells: { size: 0.5, rough: true, at(u, v) {
    const x = (u * 4) % 1 * 0.125, y = (v * 8) % 1 * 0.0625, i = Math.floor(u * 4), j = Math.floor(v * 8), edge = Math.min(x, 0.125 - x, y, 0.0625 - y), corner = Math.min(x, 0.125 - x) + Math.min(y, 0.0625 - y);
    const on = smooth(0.001, 0.0016, edge) * smooth(0.009, 0.0098, corner), finger = line(x, 0.00391, 0.0004, 0.0004), bus = Math.max(line(y - 0.0156, 1, 0.0009, 0.0004), line(y - 0.0469, 1, 0.0009, 0.0004)), tone = 0.72 + 0.22 * hash(i, j, 7) + 0.1 * (y / 0.0625);
    const silver = Math.max(bus * 0.95, finger * 0.3), back = [2.4, 1.9, 1.2], cell = [tone * 0.9, tone, tone], light = [3.4, 2.7, 1.45];
    return [0.0009 * on + 0.0002 * bus, [0, 1, 2].map((k) => mix(back[k] * 0.3, mix(cell[k], light[k], silver), on) * 0.55), mix(1.9, mix(0.7, 1.4, silver), on)];
  } },
  // Loose soil: lumps, small craters, grains and pebbles.
  regolith: { size: 2, rough: false, at(u, v) {
    const lump = layers(u, v, 6, 51, 6, 0.55), grain = noise(u, v, 256, 256, 61), stone = cells(u, v, 46, 65), pebble = stone[2] > 0.72 ? smooth(0.42, 0.1, stone[0]) * (stone[2] - 0.6) * 2.4 : 0, hole = pits(u, v, 7, 71) * 0.1 + pits(u, v, 19, 75) * 0.035;
    return [0.05 * lump + hole + 0.011 * pebble + 0.003 * grain, 0.66 + 0.36 * lump + 0.12 * (grain - 0.5) + 0.12 * pebble + 0.9 * hole];
  } },
  // Hull plates: seams every half metre, rows of fasteners, a little wear.
  panel: { size: 1, rough: true, at(u, v) {
    const seam = Math.max(line(u, 0.5, 0.0022, 0.0015), line(v, 0.5, 0.0022, 0.0015)), wide = Math.max(line(u, 0.5, 0.02, 0.0015), line(v, 0.5, 0.02, 0.0015)), dot = (a, b) => smooth(0.0046, 0.0036, Math.hypot(Math.abs(((a * 2 + 0.5) % 1) - 0.5) / 2 - 0.0125, ((b * 16 + 0.5) % 1 - 0.5) / 16));
    const bolt = Math.max(dot(u, v), dot(v, u)), wear = layers(u, v, 4, 81, 6), streak = noise(u, v, 90, 3, 85), plate = hash(Math.floor(u * 2), Math.floor(v * 2), 87);
    return [0.0012 * wide - 0.005 * seam + 0.0016 * bolt + 0.0012 * wear, (0.9 + 0.06 * plate + 0.1 * (wear - 0.5) - 0.05 * streak * wear) * (1 - 0.55 * seam) * (1 - 0.18 * bolt), 0.86 + 0.3 * (wear - 0.5) + 0.1 * plate - 0.25 * bolt];
  } },
  // Painted metal or plastic without seams: a fine skin and light scuffs.
  paint: { size: 1, rough: true, at(u, v) {
    const skin = layers(u, v, 64, 91, 3), wear = layers(u, v, 5, 95, 6), scuff = smooth(0.8, 1, noise(u, v, 34, 160, 97)) * smooth(0.5, 0.75, wear);
    return [0.0005 * skin, 0.93 + 0.1 * (wear - 0.5) + 0.03 * (skin - 0.5) - 0.08 * scuff, 0.9 + 0.35 * (wear - 0.5) + 0.12 * scuff];
  } },
  // Woven sacks filled with soil: tape yarn, a sewn end and dust.
  sack: { size: 0.8, rough: false, at(u, v) {
    const x = u * 120, y = v * 120, over = (Math.floor(x) + Math.floor(y)) % 2, a = Math.sin((x % 1) * Math.PI), b = Math.sin((y % 1) * Math.PI), yarn = over ? a : b, sag = layers(u, v, 5, 101, 5), dust = layers(u, v, 7, 111, 6, 0.6);
    return [0.0016 * yarn + 0.03 * sag, (0.74 + 0.1 * yarn) * (0.72 + 0.56 * dust)];
  } }
};

const wanted = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(home, { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage();
async function save(name, rgb, quality) {
  const data = await page.evaluate(async ({ text, N, quality }) => {
    const raw = Uint8Array.from(atob(text), (x) => x.charCodeAt(0)), image = new ImageData(N, N);
    for (let i = 0, j = 0; i < raw.length; i += 3, j += 4) { image.data[j] = raw[i]; image.data[j + 1] = raw[i + 1]; image.data[j + 2] = raw[i + 2]; image.data[j + 3] = 255; }
    const canvas = Object.assign(document.createElement('canvas'), { width: N, height: N });
    canvas.getContext('2d').putImageData(image, 0, 0);
    return canvas.toDataURL('image/webp', quality).split(',')[1];
  }, { text: Buffer.from(rgb).toString('base64'), N, quality });
  const file = Buffer.from(data, 'base64');
  writeFileSync(new URL(name + '.webp', home), file);
  return file.length;
}
for (const [name, { size, rough, at }] of Object.entries(SURFACES)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const height = new Float32Array(N * N), colour = new Uint8Array(N * N * 3), shine = new Uint8Array(N * N * 3), normal = new Uint8Array(N * N * 3), step = size / N;
  for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) {
    const [h, tone, r = 1] = at((i + 0.5) / N, (j + 0.5) / N);
    height[k] = h;
    for (let c = 0; c < 3; c += 1) { colour[k * 3 + c] = clamp(Array.isArray(tone) ? tone[c] : tone) * 255; shine[k * 3 + c] = clamp(r * 0.6) * 255; } // 0.6: room for factors above 1, see finish.js
  }
  const h = (i, j) => height[wrap(j, N) * N + wrap(i, N)];
  for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 3) { // v runs up in three.js, down in the picture
    const x = -(h(i + 1, j) - h(i - 1, j)) / (2 * step), y = (h(i, j + 1) - h(i, j - 1)) / (2 * step), long = Math.hypot(x, y, 1);
    [x, y, 1].forEach((n, c) => { normal[k + c] = (n / long * 0.5 + 0.5) * 255; });
  }
  const sizes = [await save(name + '-colour', colour, 0.82), await save(name + '-normal', normal, 0.86), ...(rough ? [await save(name + '-rough', shine, 0.75)] : [])];
  console.log(name.padEnd(9), sizes.map((x) => Math.round(x / 1024) + ' KB').join(', '));
}
await browser.close();
