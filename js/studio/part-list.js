// The list of doors and windows, and of walls and ways between decks, for the room schedule and the PDF report. No drawing here.
import * as E from '../../core/engine.js';
import { problems } from './rooms.js';
import { deckOf, isDoor, isWall, lengthOf, partKind } from './walls.js';
import { OPENING, isPublished, isWay } from './ways.js';
import { DESTINY, isDestiny, isWindow } from './windows.js';

// Where the size of a part comes from: [kind, source].
const sizeOf = (p) => (p.t === 'hatch' && p.w === 1.02 && p.h === 1.52) || (isWay(p) && isPublished(p)) ? ['published', OPENING] : isWindow(p) && isDestiny(p) ? ['reported', DESTINY] : ['estimate', 'est'];

// Returns { doors (doors and windows), walls (walls and ways) }, each a list of { id, t, name, m, deck (as people count, or null), where, w, h, holds, kg, tag, check }, in the order of the modules.
export function partList(c) {
  const layout = E.layout(c), { mods, structure } = layout, wrong = problems(c), at = (p) => mods.findIndex((m) => m.id === p.m);
  const rows = structure.map((p) => {
    const mod = mods[at(p)], dk = deckOf(layout, p), wall = isWall(p), where = isWindow(p) ? `outer hull, ${p.up} m above the floor` : p.link ? `connector to ${p.link}` : isDoor(p) ? `wall ${p.on}` : isWay(p) ? `up to deck ${(p.t === 'lift' ? Math.max(p.to || 0, p.dk + 1) : p.dk + 1) + 1}` : '';
    return { id: p.id, t: p.t, name: partKind(p).name, m: p.m, deck: dk === null ? null : dk + 1, where, w: wall ? +lengthOf(p).toFixed(2) : p.w, h: wall ? +E.wallHeight(mod).toFixed(2) : p.h, holds: isWindow(p) || !!partKind(p).seals, kg: Math.round(E.structureMass(p, mod, structure) * 1000), tag: sizeOf(p), check: wrong.get(p.id) || 'ok', open: isDoor(p) || isWindow(p), place: at(p) };
  }).sort((a, b) => a.place - b.place || a.deck - b.deck || a.name.localeCompare(b.name));
  return { doors: rows.filter((r) => r.open), walls: rows.filter((r) => !r.open) };
}
