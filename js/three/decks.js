// All decks of one module, one above the other at their real height, so that the ways between them can be followed.
import * as E from '../../core/engine.js';
import { Box3, Group, Vector3 } from 'three';
import { DECK_FRAME, buildDeck } from './interior.js';
import { rectOf } from '../studio/sizes.js';
import { isWall, wallZone } from '../studio/walls.js';
import { isWindow } from '../studio/windows.js';
import { openingOf, reaches } from '../studio/ways.js';
import { builtNodes, dropNodes } from './walls.js';

const HEAD = 2.1, FAINT = 0.16; // metres shown above the highest floor; how strong the things are that stand in front of a way

// Seen from the side on which most of the ways stand.
export function stackFrame({ floor, ways }) {
  const x = ways.reduce((sum, p) => sum + p.x, 0), y = ways.reduce((sum, p) => sum + p.y, 0);
  return { ...DECK_FRAME, up: 14, rise: 0.02, around: !ways.length ? -90 : floor.round ? (Math.hypot(x, y) < 0.3 ? -90 : Math.atan2(y, x) * 180 / Math.PI) : y > 0 ? 90 : -90, least: 7 };
}

// Which things hide a way, seen from there: they stand nearer, and side by side with it.
function inFront(items, ways, around) {
  const a = around * Math.PI / 180, near = ({ x, y }) => x * Math.cos(a) + y * Math.sin(a), beside = ({ x, y }) => y * Math.cos(a) - x * Math.sin(a), half = ({ w, h }) => (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * h) / 2;
  return items.filter((i) => { const q = rectOf(i); return ways.some((p) => { const o = openingOf(p); return near(q) > near(o) && Math.abs(beside(q) - beside(o)) < half(q) + half(o); }); }).map((i) => i.id);
}
function fade(node, copies) {
  const faint = (m) => { if (!copies.has(m)) { const copy = m.clone(); Object.assign(copy, { transparent: true, opacity: m.opacity * FAINT, depthWrite: false, userData: {} }); copies.set(m, copy); } return copies.get(m); };
  node.traverse((x) => { if (x.isMesh) { x.material = Array.isArray(x.material) ? x.material.map(faint) : faint(x.material); x.castShadow = false; } });
}

// deck: { mod, floor, items, ways, gates, built, open }: everything in the module. Returns the same as buildDeck.
export function buildStack({ mod, floor, items, ways, gates = [], built = [], open }, light) {
  const step = E.deckStep(mod), group = new Group(), labels = [], tall = step * (floor.decks - 1) + HEAD, { around } = stackFrame({ floor, ways }), copies = new Map(), a = around * Math.PI / 180;
  const partsOf = (dk, list) => { const mine = gates.filter((g) => g.dk === dk); return { mod, open, gates: mine, built: list.filter((p) => (p.link ? mine.some((g) => g.link === p.link) : p.dk === dk)) }; };
  // Walls that hide a way are faint too, with the doors in them.
  const raise = (nodes, dk, list) => {
    const here = ways.filter((p) => reaches(p, dk, floor.decks)), hiding = inFront(list.filter((p) => isWall(p) && p.dk === dk).map((p) => ({ ...wallZone(p), id: p.id })), here, around);
    nodes.forEach((x) => { const { key } = x.userData, part = list.find((p) => p.id === key); x.position.y += dk * step; if (hiding.includes(key) || (part && hiding.includes(part.on))) fade(x, copies); group.add(x); });
    return nodes;
  };
  const wallsOf = (list) => Array.from({ length: floor.decks }, (_, dk) => raise(builtNodes(partsOf(dk, list)), dk, list)).flat();
  const decks = Array.from({ length: floor.decks }, (_, dk) => {
    const here = ways.filter((p) => reaches(p, dk, floor.decks)), hiding = inFront(items.filter((i) => i.dk === dk), here, around), one = buildDeck({ mod, dk, floor, items: items.filter((i) => i.dk === dk), ways: here, gates: gates.filter((g) => g.dk === dk), built: built.filter((p) => p.link || (isWindow(p) && p.dk === dk)), stacked: true, rider: true }, light);
    dropNodes(one.group.children.filter((x) => x.userData.built)); // they come below, all together
    [...one.group.children].forEach((x) => { x.position.y += dk * step; if (hiding.includes(x.userData.key)) fade(x, copies); group.add(x); }); // straight into the picture, so that each thing can be pressed and marked
    return one;
  });
  let walls = wallsOf(built);
  // Only the decks have names here: the names of all items would cover the ways.
  const left = [Math.sin(a) * floor.L / 2, floor.round ? -Math.cos(a) * floor.L / 2 : Math.sin(a) * floor.W / 2]; // the left edge of the picture
  decks.forEach((_, dk) => labels.push({ at: new Vector3(left[0], dk * step + 0.3, -left[1]), text: `Deck ${dk + 1}`, main: true }));
  return {
    group, labels, solids: [], crowded: true, reach: Math.hypot(floor.L, floor.W, tall) / 2,
    extent: new Box3(new Vector3(-floor.L / 2, 0, -floor.W / 2), new Vector3(floor.L / 2, tall, floor.W / 2)),
    move: () => false,
    rebuild(structure) { const now = new Map(structure.map((p) => [p.id, p])); dropNodes(walls); walls = wallsOf(built.map((p) => now.get(p.id) || p)); }
  };
}
