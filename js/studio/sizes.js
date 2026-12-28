// Interior items with a size of their own. An item keeps it as w and h in metres, measured before it is turned; without them it has the usual size of its kind.
// The engine knows one size for each kind, in E.INTERIOR. So for the length of one question it is lent other sizes, and all sums stay in the engine.
import * as E from '../../core/engine.js';

export const LEAST = 0.4, MOST = 18; // metres; no module is longer
const GOOD = 70; // a good layout, out of 100, as in the engine's review
const FLOOR_ROWS = [3, 4], FAR_ROWS = [5, 6]; // rows of E.layoutScore: overlaps and walkway; distances between kinds
const LEADS = ['sleep', 'galley']; // the kinds whose distance to others counts
const own = (item) => item.w > 0 && item.h > 0;
const usual = (item) => E.INTERIOR[item.t];

export const sizeOf = (item) => { const { w, h } = own(item) ? item : usual(item); return { w, h }; };
export const isUsual = (item) => !!item.part || !own(item) || (item.w === usual(item).w && item.h === usual(item).h);
export const sameSize = (a, b) => { const p = sizeOf(a), q = sizeOf(b); return p.w === q.w && p.h === q.h; };

// The size and place on the floor, after turning.
export function rectOf(item) {
  const { w, h } = sizeOf(item);
  return { x: item.x, y: item.y, w: item.r ? h : w, h: item.r ? w : h };
}

// Sets a size given as it lies on the floor, so a turned item swaps the two.
export function setSize(item, wide, deep) {
  const [w, h] = (item.r ? [deep, wide] : [wide, deep]).map((v) => +Math.max(LEAST, Math.min(MOST, v)).toFixed(2));
  Object.assign(item, { w, h });
  if (isUsual(item)) { delete item.w; delete item.h; }
}

// sizes: Map of kind → { w, h }. A name that is no kind yet needs `like`, the kind it copies.
function lend(sizes, ask) {
  const before = new Map([...sizes.keys()].map((id) => [id, E.INTERIOR[id]]));
  try {
    sizes.forEach(({ w, h, like }, id) => { E.INTERIOR[id] = { ...E.INTERIOR[like || id], w, h }; });
    return ask();
  } finally {
    before.forEach((kind, id) => { if (kind) E.INTERIOR[id] = kind; else delete E.INTERIOR[id]; });
  }
}
// Library parts always have their own size.
export const alone = (item, ask) => (own(item) ? lend(new Map([[item.t, sizeOf(item)]]), ask) : ask());

export const fits = (floor, item) => alone(item, () => E.fitsFloor(floor, item));
export const blocks = (floor, item) => alone(item, () => E.inWalkway(floor, item));

const withItems = (c, items) => ({ ...c, design: { ...c.design, design: { ...c.design.design, items } } });
const biggest = (items) => items.map(sizeOf).reduce((a, b) => ({ w: Math.max(a.w, b.w), h: Math.max(a.h, b.h) }));
const group = (items, key) => { const all = new Map(); items.forEach((i) => all.set(key(i), [...(all.get(key(i)) || []), i])); return all; };
const byKind = (items) => group(items, (i) => i.t);

// Overlaps, walls and walkway do not depend on the kind, so here every resized item is a kind of its own.
// Only the shelter must keep its name, because others may stand in it; if there are several, the largest counts.
function floorScore(c, items) {
  const sizes = new Map(), shelters = items.filter((i) => i.t === 'shelter');
  if (shelters.some(own)) sizes.set('shelter', biggest(shelters));
  const named = items.map((i, k) => {
    if (!own(i) || i.t === 'shelter') return i;
    sizes.set(`own-${k}`, { ...sizeOf(i), like: i.t });
    return { ...i, t: `own-${k}` };
  });
  return lend(sizes, () => E.layoutScore(withItems(c, named)));
}

// Distances depend on kind and size. The engine can have one size for each kind at a time, so it is asked once for every pair of sizes, and the worst answer counts.
function farRows(c, items) {
  const kinds = new Map([...byKind(items)].map(([t, all]) => [t, [...group(all, (i) => JSON.stringify(sizeOf(i))).values()]]));
  const most = Math.max(...[...kinds.values()].map((sets) => sets.length)), worst = {};
  LEADS.filter((t) => kinds.has(t)).forEach((lead) => kinds.get(lead).forEach((first) => {
    for (let k = 0; k < most; k += 1) {
      const sets = [...kinds].map(([t, all]) => (t === lead ? first : all[Math.min(k, all.length - 1)]));
      const { rows } = lend(new Map(sets.map((set) => [set[0].t, sizeOf(set[0])])), () => E.layoutScore(withItems(c, sets.flat())));
      FAR_ROWS.forEach((at) => { if (!worst[at] || rows[at].pts < worst[at].pts) worst[at] = rows[at]; });
    }
  }));
  return worst;
}

// Place in the list → 'out' or 'over', as in E.layoutScore.
export const faults = (c, items) => floorScore(c, items).bad;

// E.layoutScore, with the sizes that items really have.
export function layoutScore(c) {
  const { items } = E.layout(c), plain = E.layoutScore(c);
  if (!c.design.design || !items.some(own)) return plain;
  const floor = floorScore(c, items), far = farRows(c, items);
  const rows = plain.rows.map((row, at) => (FLOOR_ROWS.includes(at) ? floor.rows[at] : far[at] || row));
  return { score: rows.reduce((sum, row) => sum + row.pts, 0), rows, bad: floor.bad };
}

// E.review, with that score.
export function review(c, result) {
  const { score } = layoutScore(c);
  return E.review(c, result).map((row) => (/^Interior layout/.test(row.name) && /of 100/.test(row.detail) ? { ...row, ok: score >= GOOD, detail: `${score} of 100` } : row));
}

// E.autoArrange, with room for the sizes chosen before. The first of a kind gets the size that the first one had, and so on.
export function arrange(c) {
  const before = byKind(E.layout(c).items), resized = [...before].filter(([, all]) => all.some(own));
  if (!resized.length) return E.autoArrange(c);
  const { items, left } = lend(new Map(resized.map(([t, all]) => [t, biggest(all)])), () => E.autoArrange(c)), count = {};
  return { left, items: items.map((item) => {
    count[item.t] = (count[item.t] || 0) + 1;
    const old = (before.get(item.t) || [])[count[item.t] - 1];
    return old && own(old) ? { ...item, ...sizeOf(old) } : item;
  }) };
}

// The engine drops sizes when it opens a design, but keeps the order of the items. This puts them back. file: what was opened; design: what the engine made of it.
export function restoreSizes(file, design) {
  const from = file && file.b && file.b.design, to = design && design.design;
  if (!from || !to || !Array.isArray(from.items) || !Array.isArray(from.mods)) return;
  const known = from.items.filter((i) => i && Object.hasOwn(E.INTERIOR, i.t) && from.mods.some((m) => m && m.id === i.m)).slice(0, to.items.length);
  if (known.length !== to.items.length || known.some((i, k) => i.t !== to.items[k].t)) return;
  known.forEach((i, k) => {
    const good = [i.w, i.h].every((v) => typeof v === 'number' && v >= LEAST && v <= MOST);
    if (good) Object.assign(to.items[k], { w: i.w, h: i.h });
  });
}
