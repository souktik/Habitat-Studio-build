// What an opened design file or build code said, compared with what the app made of it. The engine tidies every design it opens; this file only names the differences.
import * as E from '../core/engine.js';
import { sizeOf } from './studio/sizes.js';

export const MOST = { name: 40, note: 140 }; // characters, as in the engine
const LIMIT = { mods: 30, links: 80, items: 500, structure: 200, kit: 80, flights: 80, stops: 12 }; // as in the engine
const SETTINGS = { orient: 'Position of new modules', dia: 'Diameter of new modules', len: 'Length of new modules', extra: 'Spare modules', pattern: 'Pattern of the modules', link: 'Connectors', exit2: 'Second way out', mobile: 'Whole base on wheels', capture: 'CO₂ capture', reduce: 'CO₂ reactor', rfc: 'Regenerative fuel cells', rtg: 'Radioisotope generators', cooling: 'Cooling', shell: 'Type of shell', hv: 'Room per person', atm: 'Air inside', shelter: 'Storm shelter', cover: 'Soil on the roof', area: 'Radiator area', mli: 'Insulation blankets', masts: 'Solar masts', batt: 'Battery units', fission: 'Fission units',
  air: 'Air supply', airDays: 'Oxygen reserve', rec: 'Water recycling', waterT: 'Water stored', crop: 'Crops', foodDays: 'Packaged food', exit: 'Way outside', fire: 'Fire protection', med: 'Medical care', comms: 'Link to Earth', o2isru: 'Oxygen plant', ice: 'Ice plant' };
const UNITS = { dia: ' m', len: ' m', hv: ' m³', cover: ' cm', area: ' m²', airDays: ' days', waterT: ' t', foodDays: ' days' };
const WORDS = { orient: { lying: 'lying down' }, pattern: { line: 'line' }, link: { tunnel: 'soft tunnel' }, capture: { sieve: 'molecular sieve' }, reduce: { sabatier: 'Sabatier' }, cooling: { pumped: 'pumped fluid loop' }, atm: { low: '57 kPa, 34% oxygen' } };
const FIELDS = { type: 'shell', o: 'position', d: 'diameter', len: 'length', x: 'east', y: 'north', a: 'angle', mob: 'wheels', hatch: 'hatch', part: 'library part', d0: 'library diameter', len0: 'library length', mass0: 'library mass', vol0: 'library volume' };

const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const cut = (text) => (text.length > 160 ? text.slice(0, 160) + '…' : text);
const say = (v, unit = '') => (v === undefined || v === null || v === '' ? 'nothing' : v === true ? 'on' : v === false ? 'off' : isNumber(v) ? +v.toFixed(3) + unit : typeof v === 'string' ? `“${cut(v)}”` : cut(JSON.stringify(v)));
const same = (a, b) => a === b || (isNumber(a) && isNumber(b) && Math.abs(a - b) < 1e-9);
const list = (v) => (Array.isArray(v) ? v : []);
const range = (raw, now) => (!isNumber(raw) ? 'It was not a number.' : `The ${raw > now ? 'most' : 'least'} it can be is ${say(now)}.`);

// Pairs each entry of a list in the file with the one the engine kept, which are in the same order. each(raw, now or null, place)
function pairs(raw, kept, alike, each) {
  let next = 0;
  raw.forEach((x, i) => { const hit = next < kept.length && x && alike(x, kept[next]); each(x, hit ? kept[next] : null, i); if (hit) next += 1; });
}

function settings(b, design, add) {
  const usual = E.emptyDesign();
  Object.keys(b).forEach((key) => {
    if (key === 'design' || key === 'rooms') return; // the layout has its own list below; rooms is not in use
    const raw = b[key], now = design[key], unit = UNITS[key];
    if (!Object.hasOwn(usual, key)) { add(`Setting “${cut(key)}”`, say(raw), 'left out', 'This app has no such setting.'); return; }
    if (raw === undefined || same(raw, now)) return;
    const choice = !isNumber(usual[key]) || key === 'cover', word = (WORDS[key] || {})[now] || (isNumber(now) || typeof now === 'boolean' ? say(now, unit) : now);
    add(SETTINGS[key] || key, say(raw, unit), word, typeof usual[key] === 'boolean' ? 'It can only be on or off.' : choice ? 'That is not one of the choices.' : range(raw, now));
  });
}

// Ways between decks, walls, doors and windows.
const PARTS = { way: 'Way between decks', wall: 'Wall', door: 'Door', window: 'Window' }, WHERE = { up: 'height above the floor', x: 'place along', y: 'place across', x2: 'end along', y2: 'end across', at: 'place on its wall', r: 'quarter turns', dk: 'deck', to: 'highest deck' }, WHOLE = ['r', 'dk', 'to'];
function structure(raw, got, add) {
  const walls = new Set(raw.filter((p) => p && Math.hypot(p.x2 - p.x, p.y2 - p.y) >= 0.3 && got.mods.some((m) => m.id === p.m)).map((p) => p.id)); // a door without its wall was left out
  pairs(raw, got.structure || [], (p, now) => p.t === now.t && (now.on ? p.link === undefined && walls.has(p.on) : p.m === now.m && p.link === now.link), (p, now, i) => {
    const kind = p && Object.hasOwn(E.STRUCTURE, p.t) ? E.STRUCTURE[p.t] : null, is = kind ? kind.is : 'way', name = `${PARTS[is]} ${i + 1}${kind ? `, ${kind.name.toLowerCase()}${p.m ? ` in ${cut(String(p.m))}` : ''}` : ''}`;
    if (!now) { add(name, kind ? 'in the file' : say(p && p.t), 'left out', i >= LIMIT.structure ? `A base holds ${LIMIT.structure} ways, walls, doors and windows at most.` : !kind ? 'This app has no such part.' : is === 'door' ? 'Its wall or connector is not in the base, or has a door already.' : is === 'wall' ? 'Its module is not in the base, or it is shorter than 0.3 m.' : 'Its module is not in the base.'); return; }
    Object.entries(WHERE).forEach(([key, words]) => {
      const n = (v) => ((key === 'dk' || key === 'to') && isNumber(v) ? v + 1 : v);
      if (now[key] === undefined || (key === 'dk' && now.on) || same(p[key], now[key])) return;
      add(`${name}, ${words}`, say(n(p[key])), say(n(now[key])), isNumber(p[key]) && WHOLE.includes(key) && !Number.isInteger(p[key]) ? 'It has to be a whole number.' : range(n(p[key]), n(now[key])));
    });
    [['w', is === 'door' || is === 'window' ? 'width' : 'length of the opening'], ['h', is === 'door' || is === 'window' ? 'height' : 'width of the opening']].forEach(([key, words]) => { if (now[key] !== undefined && !same(p[key], now[key])) add(`${name}, ${words}`, say(p[key], ' m'), say(now[key], ' m'), key === 'h' && p.t === 'spiral' ? 'The opening of a spiral stair is round.' : key === 'h' && p.t === 'round' ? 'A round window is as high as it is wide.' : range(p[key], now[key])); });
  });
}

function layout(raw, got, add) {
  if (!raw) return;
  if (!got) { add('Site plan', 'a layout of its own', 'the automatic layout', 'It could not be read.'); return; }
  const kept = new Map(got.mods.map((m) => [m.id, m])), done = new Set();
  list(raw.mods).forEach((m, i) => {
    const now = m && !done.has(m.id) && i < LIMIT.mods && kept.get(m.id);
    if (!now) { add(`Module ${m && m.id ? cut(String(m.id)) : i + 1}`, 'in the file', 'left out', i >= LIMIT.mods ? `A base holds ${LIMIT.mods} modules at most.` : m && done.has(m.id) ? 'Another module has the same name.' : 'Its name is not M and a number.'); return; }
    done.add(m.id);
    Object.entries(FIELDS).forEach(([key, name]) => {
      const optional = !['type', 'o', 'd', 'len', 'x', 'y', 'a'].includes(key);
      if (same(m[key], now[key]) || (optional && (m[key] === undefined || (m[key] === false && !now[key])))) return;
      const ofPart = now[key] === undefined;
      add(`${m.id}, ${name}`, say(m[key]), ofPart ? 'left out' : isNumber(now[key]) || typeof now[key] === 'boolean' ? say(now[key]) : now[key], ofPart ? 'This app has no such library part.' : isNumber(now[key]) ? range(m[key], now[key]) : 'That is not one of the choices.');
    });
  });
  if (raw.sync !== undefined && raw.sync !== 'none' && raw.sync !== got.sync) add('Shell of the site plan', say(raw.sync), got.sync, 'That is not one of the choices.');
  pairs(list(raw.links), got.links, (l, now) => l.a === now.a && l.b === now.b, (l, now, i) => {
    const name = l ? `Connector ${cut(String(l.a))} to ${cut(String(l.b))}` : `Connector ${i + 1}`;
    if (!now) add(name, 'in the file', 'left out', i >= LIMIT.links ? `A base holds ${LIMIT.links} connectors at most.` : l && l.a === l.b ? 'It joins a module to itself.' : 'One of its modules is not in the base.');
    else if (l.t !== now.t) add(name, say(l.t), E.CONNECTORS[now.t][0].toLowerCase(), 'That is not one of the choices.');
  });
  pairs(list(raw.items), got.items, (x, now) => x.t === now.t && x.m === now.m, (x, now, i) => {
    const known = x && Object.hasOwn(E.INTERIOR, x.t), name = `Item ${i + 1}${known ? `, ${E.INTERIOR[x.t].name.toLowerCase()} in ${cut(String(x.m))}` : ''}`;
    if (!now) { add(name, known ? 'in the file' : say(x && x.t), 'left out', i >= LIMIT.items ? `A base holds ${LIMIT.items} items at most.` : known ? 'Its module is not in the base.' : 'This app has no such item.'); return; }
    [['x', 'place along'], ['y', 'place across'], ['dk', 'deck']].forEach(([key, words]) => { if (!same(x[key], now[key])) add(`${name}, ${words}`, say(key === 'dk' && isNumber(x.dk) ? x.dk + 1 : x[key]), say(key === 'dk' ? now.dk + 1 : now[key]), key === 'dk' && isNumber(x.dk) && !Number.isInteger(x.dk) ? 'A deck is a whole number.' : range(x[key], now[key])); });
    if ((x.w !== undefined || x.h !== undefined) && !(same(x.w, now.w) && same(x.h, now.h))) { const { w, h } = sizeOf(now); add(`${name}, size`, `${say(x.w)} × ${say(x.h)}`, `${w} × ${h} m`, 'It has to be from 0.4 to 18 m each way, so this is the usual size.'); }
  });
  structure(list(raw.structure), got, add);
  pairs(list(raw.kit), got.kit, (k, now) => k.id === now.id, (k, now, i) => {
    const part = now && E.LIBRARY.tech.find((t) => t.id === k.id), name = part ? part.name : `Library part ${i + 1}`;
    if (!now) { add(name, say(k && k.id), 'left out', i >= LIMIT.kit ? `A base holds ${LIMIT.kit} kinds of library part at most.` : 'This app has no such part.'); return; }
    if (!same(k.n, now.n)) add(`${name}, how many`, say(k.n), say(now.n), isNumber(k.n) && !Number.isInteger(k.n) ? 'It has to be a whole number from 1 to 40.' : range(k.n, now.n));
    list(k.at).forEach((at, j) => {
      const mine = (now.at || [])[j];
      if (!at || (mine && Object.keys(mine).every((key) => (key === 'r' ? !!at.r === !!mine.r : same(at[key], mine[key]) || (key === '2' && at[key] === undefined))))) return;
      add(`${name} ${j + 1}, place`, say(at), mine ? say(mine) : 'no place', mine ? 'It was too far away, or not a number.' : 'Its place could not be read, or its module is not in the base.');
    });
  });
  Object.entries(raw.pos && typeof raw.pos === 'object' ? raw.pos : {}).forEach(([key, at]) => {
    const now = got.pos[key];
    if (!now) add(`Place of “${cut(key)}”`, say(at), 'left out', 'It could not be read, or there are too many.');
    else if (!same(at[0], now[0]) || !same(at[1], now[1])) add(`Place of “${key}”`, say(at), say(now), 'Nothing stands farther than 300 m out.');
  });
}

function mission(raw, flights, add) {
  if (!raw) return;
  if (!Array.isArray(raw.flights)) { add('Flights', 'in the file', 'left out', 'They could not be read.'); return; }
  pairs(raw.flights, flights, (f, now) => f.v === now.v, (f, now, i) => {
    const name = `Flight ${i + 1}`;
    if (!now) { add(name, say(f && f.v), 'left out', i >= LIMIT.flights ? `A mission holds ${LIMIT.flights} flights at most.` : 'This app has no such vehicle.'); return; }
    if (f.crew !== undefined && !same(f.crew, now.crew)) add(`${name}, crew`, say(f.crew), say(now.crew), 'It has to be a whole number from 0 to 8.');
    if (f.n !== undefined && !same(f.n, now.n)) add(`${name}, launches`, say(f.n), say(now.n), 'It has to be a whole number from 1 to 30.');
    const stops = list(f.route), lost = stops.length - now.route.length;
    if (lost > 0) add(`${name}, stops`, String(stops.length), String(now.route.length), stops.length > LIMIT.stops ? `A flight holds ${LIMIT.stops} stops at most, and only known ones.` : 'This app does not know every stop.');
    Object.entries(f.cargo && typeof f.cargo === 'object' ? f.cargo : {}).forEach(([what, n]) => { if (!same(n, now.cargo[what])) add(`${name}, ${cut(what)}`, say(n), now.cargo[what] === undefined ? 'left out' : say(now.cargo[what]), 'It has to be a whole number from 0 to 500.'); });
  });
}

// file: the object that was opened. got: { crew, days, design, name, note, flights, site } as it is in the app. Returns [{ what, was, now, why }].
export function changesIn(file, got) {
  const all = [], add = (what, was, now, why) => all.push({ what, was, now, why });
  if (Number(file.c) !== got.crew || file.c === null) add('Crew', say(file.c), say(got.crew), isNumber(Number(file.c)) && file.c > 2 && file.c < 8 ? 'Crew is a whole number.' : 'Crew is 2 to 8.');
  if (file.d !== null && file.d !== got.days) add('Stay', say(file.d, ' days'), `${got.days} days`, `The stay is 30, 90, 180, 365 or 500 days. This is the usual one for ${E.SITES[got.site].name}.`);
  [['n', 'name', 'Name'], ['t', 'note', 'Note']].forEach(([key, to, title]) => { const text = file[key] ? String(file[key]) : ''; if (text && text !== got[to]) add(title, `“${text.slice(0, 600)}”`, `“${got[to]}”`, `A ${to} holds ${MOST[to]} characters. This one had ${text.length}.`); });
  settings(file.b, got.design, add);
  layout(file.b.design, got.design.design, add);
  mission(file.m || file.mission, got.flights, add);
  return all;
}
