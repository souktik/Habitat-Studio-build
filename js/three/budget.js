// Which models a picture may use: the detailed ones, unless "Detail: light" is chosen or the base would be more than 1.2 million triangles. Then first the modules become simple, and if need be everything.
import { isHigh } from '../detail.js';
import { LEVELS, allReady, load, useLevel } from './models.js';

const MOST = 1.2e6 - 150000; // the ground and its stones take the rest

export function weight(group) {
  let sum = 0;
  group.traverse((x) => { if (x.isMesh) { const { index, attributes } = x.geometry; sum += (index ? index.count : attributes.position.count) / 3 * (x.isInstancedMesh ? x.count : 1); } });
  return sum;
}

const known = new Map(); // what turned out to be too heavy before: key → place in LEVELS

// Loads the models and calls build(level), which returns the group it made, until that is light enough. isWanted() is asked after each wait; false ends it. Resolves to true if a picture was built.
export async function fitting(key, names, build, isWanted = () => true) {
  const from = isHigh() ? known.get(key) || 0 : LEVELS.length - 1;
  for (let i = from; ; i += 1) {
    if (!allReady(names, LEVELS[i])) await load(names, LEVELS[i]);
    if (!isWanted()) return false;
    useLevel(LEVELS[i]);
    const group = build(LEVELS[i]);
    if (i === LEVELS.length - 1 || weight(group) <= MOST) { if (isHigh()) known.set(key, i); return true; }
  }
}
