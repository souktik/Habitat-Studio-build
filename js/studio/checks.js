// What is wrong with the site plan, in plain words. The engine judges exits, landers and room; this file adds what only a drawing shows.
import * as E from '../../core/engine.js';
import { nameOf, find, onDecks } from '../library/units.js';
import { corners, crosses, equipment, gapBetween, overlaps } from './shapes.js';

const LONG = 12, ROOM = 28.5; // metres of connector; m³ for each person, as on the Systems screen

// The engine names modules by their place in the list. After a removal that differs from the name on the plan.
function exitsText(c, mods) {
  const { ok, why } = E.exits(c);
  return { ok, text: why.replace(/\bM(\d+)\b/g, (all, i) => (mods[i - 1] ? mods[i - 1].id : all)) };
}

export const noLander = (mods, spec) => mods.filter((m, i) => !spec.all[i].fits.length).map((m) => m.id);

// Library parts that stand in a module, or on no deck.
function partWarnings(c, layout) {
  const lost = onDecks(layout).lost.length, called = (e) => nameOf(find(e.part));
  const hit = E.outsideItems(c).filter((e) => e.part).filter((e) => { const { w, h } = equipment(e), mine = corners({ o: 'lying', x: e.x, y: e.y, a: e.a, len: w, d: h }); return layout.mods.some((m) => crosses(mine, corners(m, 0.05))); });
  return [hit.length && `${[...new Set(hit.map(called))].join(', ')} ${hit.length === 1 ? 'stands' : 'stand'} in a module. Move ${hit.length === 1 ? 'it' : 'them'} away.`,
    lost && `${lost} library ${lost === 1 ? 'part stands' : 'parts stand'} on no deck yet. Place ${lost === 1 ? 'it' : 'them'} under Interior.`].filter(Boolean);
}

const names = (list, one, many) => `${list.join(', ')} ${list.length === 1 ? one : many}`;

// Returns { exits: { ok, text }, warnings: [text] }.
export function check(c) {
  const layout = E.layout(c), { mods, links } = layout, spec = E.moduleSpec(c), { mobile, cover } = c.design, warnings = layout.kit.length ? partWarnings(c, layout) : [];
  if (!mods.length) return { exits: exitsText(c, mods), warnings };
  const heavy = noLander(mods, spec), hit = [...overlaps(mods)];
  const loose = mods.filter((m, i) => mods.length > 1 && !links.some(([a, b]) => a === i || b === i)).map((m) => m.id);
  if (heavy.length) warnings.push(names(heavy, 'fits', 'fit') + ` no cargo lander. Make ${heavy.length === 1 ? 'it' : 'them'} smaller or lighter.`);
  if (spec.per < ROOM) warnings.push(`Only ${spec.per.toFixed(0)} m³ of free room for each person. Plan at least 29 m³.`);
  if (hit.length) warnings.push(names(hit, 'overlaps', 'overlap') + '. Move them apart.');
  links.forEach(([a, b]) => {
    const gap = gapBetween(mods[a], mods[b]);
    if (gap > LONG) warnings.push(`The connector from ${mods[a].id} to ${mods[b].id} is about ${Math.round(gap)} m long. Move them closer.`);
  });
  if (loose.length) warnings.push(names(loose, 'is', 'are') + ' not connected to anything.');
  if (mobile && cover > 0) warnings.push(`A mobile base cannot use soil cover, so the ${cover} cm chosen under Systems gives no protection.`);
  return { exits: exitsText(c, mods), warnings };
}
