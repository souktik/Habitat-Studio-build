// What is wrong with the site plan, in plain words. The engine judges exits, landers and room; this file adds what only a drawing shows.
import * as E from '../../core/engine.js';
import { nameOf, find, onDecks } from '../library/units.js';
import { livingWarnings } from './living.js';
import { corners, crosses, equipment, gapBetween, overlaps } from './shapes.js';

const LONG = 12, ROOM = 28.5; // metres of connector; m³ for each person, as on the Systems screen

// Where each exit warning is put right.
function exitsOf(c) {
  const { ok, why, kind, cut } = E.exits(c), { mods } = E.layout(c);
  const fix = ok ? null : kind === 'cut' ? { key: cut[0] } : kind === 'one' ? { second: true } : c.design.exit === 'none' ? { fn: 'exit' } : { key: mods.length ? mods[0].id : null };
  return { ok, text: why, fix };
}

// The modules that no lander can bring to this site.
export const noLander = (c) => E.stranded(c).filter((x) => x.id).map((x) => x.id);

// Library parts that stand in a module, or on no deck.
function partWarnings(c, layout) {
  const lost = onDecks(layout).lost.length, called = (e) => nameOf(find(e.part));
  const hit = E.outsideItems(c).filter((e) => e.part).filter((e) => { const { w, h } = equipment(e), mine = corners({ o: 'lying', x: e.x, y: e.y, a: e.a, len: w, d: h }); return layout.mods.some((m) => crosses(mine, corners(m, 0.05))); });
  return [hit.length && { fix: { key: hit[0].key }, text: `${[...new Set(hit.map(called))].join(', ')} ${hit.length === 1 ? 'stands' : 'stand'} in a module. Move ${hit.length === 1 ? 'it' : 'them'} away.` },
    lost > 0 && { fix: { interior: true }, text: `${lost} library ${lost === 1 ? 'part stands' : 'parts stand'} on no deck yet. Place ${lost === 1 ? 'it' : 'them'} under Interior.` }].filter(Boolean);
}

const names = (list, one, many) => `${list.join(', ')} ${list.length === 1 ? one : many}`;

// Returns { exits: { ok, text, fix }, warnings: [{ text, fix }] }. js/studio/fixes.js opens a fix.
export function check(c) {
  const layout = E.layout(c), { mods, links } = layout, spec = E.moduleSpec(c), { mobile, cover } = c.design, warnings = layout.kit.length ? partWarnings(c, layout) : [], warn = (text, fix) => warnings.push({ text, fix });
  if (!mods.length) return { exits: exitsOf(c), warnings };
  const heavy = noLander(c), hit = [...overlaps(mods)];
  const loose = mods.filter((m, i) => mods.length > 1 && !links.some(([a, b]) => a === i || b === i)).map((m) => m.id);
  if (heavy.length) warn(names(heavy, 'fits', 'fit') + ` no cargo lander. Make ${heavy.length === 1 ? 'it' : 'them'} smaller or lighter.`, { key: heavy[0] });
  if (spec.per < ROOM) warn(`Only ${spec.per.toFixed(0)} m³ of free room for each person. Plan at least 29 m³.`, { room: true });
  if (hit.length) warn(names(hit, 'overlaps', 'overlap') + '. Move them apart.', { key: hit[0] });
  links.forEach(([a, b]) => {
    const gap = gapBetween(mods[a], mods[b]);
    if (gap > LONG) warn(`The connector from ${mods[a].id} to ${mods[b].id} is about ${Math.round(gap)} m long. Move them closer.`, { key: mods[b].id });
  });
  if (loose.length) warn(names(loose, 'is', 'are') + ' not connected to anything.', { key: loose[0] });
  if (mobile && cover > 0) warn(`A mobile base cannot use soil cover, so the ${cover} cm chosen under Systems gives no protection.`, { fn: 'rad' });
  warnings.push(...livingWarnings(c));
  return { exits: exitsOf(c), warnings };
}
