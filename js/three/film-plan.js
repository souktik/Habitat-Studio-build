// The timetable of the build film: its scenes, when every part goes up, and the words. Only engine questions, no drawing.
import * as E from '../../core/engine.js';
import { fittings } from '../library/units.js';
import { deckOf, gatesOf } from '../studio/walls.js';
import { isWay, reaches } from '../studio/ways.js';

export const SECONDS = 40, FPS = 30, FRAMES = SECONDS * FPS;
// How long each scene lasts next to the others. A base without soil, for example, skips that scene and the rest share its time.
const SHARE = { site: 4, landing: 5, modules: 8, joins: 3.5, gear: 6.5, soil: 3.5, inside: 5.5, end: 6 };

const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const sum = (steps, key) => steps.reduce((all, s) => all + s[key], 0);
// Days and spacewalk hours come from E.buildSteps, which calls them estimates.
const work = (steps) => `about ${many(sum(steps, 'days'), 'day')} and ${many(sum(steps, 'eva'), 'spacewalk hour')}`;
const capital = (text) => text[0].toUpperCase() + text.slice(1);

function sceneOf(key) {
  if (/^mod\d/.test(key)) return 'modules';
  if (/^(link|exit)\d/.test(key)) return 'joins';
  return { cover: 'soil', crew: '', fit: '' }[key] ?? 'gear';
}

// The deck to look into: one with walls, doors or windows first, then the one with the most things in it. In a lying module the top deck comes first: the round hull is too narrow lower down. If nothing is placed yet, the engine's own arrangement is shown.
function deckToShow(c, layout) {
  const { mods, structure } = layout, { own, items: all } = fittings(c);
  let best = null;
  const better = (a, b) => (a.items.length > 0) - (b.items.length > 0) || (a.built.length > 0) - (b.built.length > 0) || a.top - b.top || a.items.length - b.items.length;
  mods.forEach((mod) => {
    const floor = E.floorOf(mod), gates = gatesOf(layout, mod), mine = structure.filter((p) => p.m === mod.id);
    for (let dk = 0; dk < floor.decks; dk += 1) {
      const one = { mod, dk, floor, own, top: mod.o === 'standing' || dk === floor.decks - 1, items: all.filter((i) => i.m === mod.id && i.dk === dk), ways: mine.filter((p) => reaches(p, dk, floor.decks)), gates: gates.filter((g) => g.dk === dk), built: mine.filter((p) => !isWay(p) && deckOf(layout, p) === dk) };
      if (!best || better(one, best) > 0) best = one;
    }
  });
  return best;
}

// Starts of `count` parts in a scene that lasts `long` seconds, and how long each takes to go up. The last one is done before the scene ends.
function spread(count, long) {
  const room = long - 1.1, takes = Math.min(room, 2.4, Math.max(1.1, room / count * 1.6));
  return { takes, at: (i) => 0.2 + (count > 1 ? i * (room - takes) / (count - 1) : 0) };
}

// Returns { scenes: [{ id, from, to, title, line }], parts: { step key: { from, takes } }, deck, steps }, or null for a base without modules.
export function filmPlan(c, name) {
  const plan = E.layout(c), { mods, links, hatches } = plan;
  if (!mods.length) return null;
  const steps = E.buildSteps(c), known = new Set(steps.map((s) => s.key)), groups = { modules: [], joins: [], gear: [], soil: [] };
  steps.forEach((s) => { const id = sceneOf(s.key); if (id) groups[id].push(s); });
  // Library parts that stand on a deck have a step, but do not come down outside. The rover has no build step of its own: it drives into place last. The lander has its own scene.
  const outside = new Set(E.outsideItems(c).map((e) => e.step || e.key)), extra = [...outside].filter((key) => key !== 'lander' && !known.has(key));
  const deck = deckToShow(c, plan), kinds = [...new Set(links.map(([, , t]) => t))];
  const joined = [links.length && many(links.length, kinds.length === 1 ? E.CONNECTORS[kinds[0]][0].toLowerCase() : 'connector'), hatches.length && (hatches.length === 1 ? '1 way out' : `${hatches.length} ways out`)].filter(Boolean).join(', ');
  const place = deck.mod.id + (deck.floor.decks > 1 ? `, deck ${deck.dk + 1} of ${deck.floor.decks}` : '');
  const words = {
    site: [name || 'My habitat', `${E.SITES[c.site].name}, crew of ${c.crew}, ${c.days} days`],
    landing: ['Cargo lands', `${E.format.tonnes(E.mass(c).total)} to land for the whole base`],
    modules: [mods.length > 1 ? 'The modules are set down' : 'The module is set down', `${many(mods.length, 'module')}: ${work(groups.modules)}`],
    joins: [links.length ? 'Connectors join the modules' : 'A way outside is fitted', `${joined}: ${work(groups.joins)}`],
    gear: ['The outside gear goes up', capital(work(groups.gear))],
    soil: ['Soil covers the roof', `${c.design.cover} cm of soil against radiation, ${work(groups.soil)}`],
    inside: ['A look inside', place + (deck.own ? '' : deck.items.length ? ', a suggested layout' : ', not fitted out yet')],
    end: ['', '']
  };
  const ids = Object.keys(SHARE).filter((id) => !groups[id] || groups[id].length || (id === 'gear' && extra.length)), whole = ids.reduce((all, id) => all + SHARE[id], 0);
  if (!groups.gear.length) words.gear[1] = '';
  const scenes = [], parts = {};
  let at = 0;
  ids.forEach((id) => {
    const from = Math.round(at / whole * FRAMES) / FPS;
    at += SHARE[id];
    const to = Math.round(at / whole * FRAMES) / FPS, keys = groups[id] ? groups[id].map((s) => s.key).filter((key) => !/^kit\d/.test(key) || outside.has(key)).concat(id === 'gear' ? extra : []) : [], when = spread(keys.length, to - from);
    scenes.push({ id, from, to, title: words[id][0], line: words[id][1] });
    keys.forEach((key, i) => { if (!parts[key]) parts[key] = { from: from + when.at(i), takes: when.takes }; });
    if (id === 'landing') parts.lander = { from, takes: (to - from) * 0.78 };
    if (id === 'inside') parts.crew = { from: from - 2.6, takes: 2.6 }; // they walk out just before the roof opens
  });
  return { scenes, parts, deck, steps };
}
