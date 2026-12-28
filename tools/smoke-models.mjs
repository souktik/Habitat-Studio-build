// Checks the files of the library models for smoke.mjs: every part has a row in the table with tags and sources, a model of 500 to 4,000 triangles that stands on the ground at its size, and two pictures.
import { existsSync, statSync } from 'node:fs';
import * as E from '../core/engine.js';
import { MODEL_SOURCES } from '../js/library/model-sources.js';
import { MODELS, modelRows } from '../js/library/model-table.js';
import { box, readGlb, triangles } from './glb.mjs';

const TAGS = ['published', 'maker claim', 'reported', 'estimate', 'game value'], file = (path) => new URL(`../${path}`, import.meta.url);

export function checkModels(fail) {
  const { tech } = E.LIBRARY, used = new Set(), shapes = new Map();
  let all = 0;
  Object.keys(MODELS).filter((id) => !tech.some((t) => t.id === id)).forEach((id) => fail(`the model table has ${id}, which is not in the library`));
  for (const part of tech) {
    const entry = MODELS[part.id];
    if (!entry) { fail(`${part.name} is not in the model table`); continue; }
    entry.rows.forEach((r) => used.add(r.from));
    for (const [name, value, kind, source] of modelRows(part, part.name)) {
      if (!name || !value || !TAGS.includes(kind) || !source.title || !source.says) fail(`${part.name}: the size "${name}" has no tag or source`);
      if (!['estimate', 'game value'].includes(kind) && !/^https:/.test(source.url || '')) fail(`${part.name}: the size "${name}" is ${kind} but has no address`);
    }
    const model = `models/library/${part.id}.glb`;
    if (!existsSync(file(model))) { fail(`${model} is missing`); continue; }
    const { json } = readGlb(file(model)), n = triangles(json), { min, max } = box(json), move = json.nodes.at(-1).translation || [0, 0, 0], got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    all += n;
    if (n < 500 || n > 4000) fail(`${model} has ${n} triangles`);
    if (Math.abs(min[1] + move[1]) > 0.001) fail(`${model} does not stand on the ground`);
    entry.size.forEach((want, i) => { if (want && Math.abs(got[i] / want - 1) > 0.03) fail(`${model} is ${got[i].toFixed(2)} m where the table says ${want} m`); });
    const shape = json.nodes.map((x) => x.name).join() + n;
    if (shapes.has(shape)) fail(`${part.id} and ${shapes.get(shape)} have the same model`);
    shapes.set(shape, part.id);
    for (const picture of [`img/library/${part.id}.webp`, `img/library/${part.id}-person.webp`]) if (!existsSync(file(picture)) || statSync(file(picture)).size < 500) fail(`${picture} is missing`);
  }
  Object.keys(MODEL_SOURCES).filter((key) => !used.has(key)).forEach((key) => fail(`the source ${key} is not used`));
  return all;
}
