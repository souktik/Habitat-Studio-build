// Every hand edit of the layout. Undo is app.undo(). The modules live in app.c.design.design, which starts as E.editableLayout.
import * as E from '../../core/engine.js';
import { corners, crosses, footLength, snap } from './shapes.js';

export const MOST = 30; // a design file keeps 30 modules
export const LIMITS = { d: [2.5, 10], len: [3, 18] };
const PART = ['part', 'mass0', 'vol0', 'd0', 'len0', 'name']; // set on modules that came from the component library
const FAR = 300; // metres; a design file keeps nothing farther out
const near = (v) => Math.max(-FAR, Math.min(FAR, v));

const replace = (app, design) => app.update((c) => { c.design = design; });

// E.editableLayout gives connectors as [place, place, kind], but design.design only accepts { a, b, t } with module ids.
function ownLayout(c) {
  const layout = structuredClone(E.editableLayout(c)), { mods } = layout;
  layout.links = layout.links.map((l) => (Array.isArray(l) ? { a: mods[l[0]].id, b: mods[l[1]].id, t: l[2] } : l));
  return layout;
}

// fn changes a copy of the layout in force. It may return other settings to change with it.
// Every hand edit of the layout goes through here, from any screen, so connectors keep working.
export function edit(app, fn) { replace(app, edited(app.c, fn)); }

// The same without changing the base: the design as it would be.
function edited(c, fn) {
  const layout = ownLayout(c), more = fn(layout) || {};
  const design = { ...c.design, ...more };
  const joined = (a, b) => layout.links.some((l) => joins(l, a, b));
  layout.structure = layout.structure.filter((p) => !p.link || joined(p.m, p.link)); // a door at a connector goes with it
  layout.sync = design.shell; // the engine gives modules a new type when the shell type no longer matches this
  return { ...design, design: layout };
}

const find = (layout, id) => layout.mods.find((m) => m.id === id);
const joins = (l, a, b) => (l.a === a && l.b === b) || (l.a === b && l.b === a);

// Puts a new module beside `from`, on the first side with free ground. Search order from v2.
function place(mods, from, mod, joint) {
  const gap = joint === 'tunnel' ? 2.5 : 3.5, side = footLength(mod) / 2 + gap;
  const tries = [[0, footLength(from) / 2 + side, 0], [180, footLength(from) / 2 + side, 0], [90, from.d / 2 + side, 90], [270, from.d / 2 + side, 90]];
  for (let ring = 0; ring < 6; ring += 1) {
    for (const [way, first, turn] of tries) {
      const r = (from.a + way) * Math.PI / 180, far = first + ring * (footLength(mod) + gap);
      const put = { ...mod, x: near(snap(from.x + Math.cos(r) * far, 0.5)), y: near(snap(from.y + Math.sin(r) * far, 0.5)), a: (from.a + turn + 360) % 360 };
      if (!mods.some((o) => crosses(corners(put, -0.6), corners(o)))) return put;
    }
  }
  return { ...mod, x: from.x, y: near(from.y + 14) };
}

// Adds a module joined to `beside` (or to the last one). `like` is a module to copy. With `times`, adds a row of them. Returns the last new id.
export function addModule(app, { type, like, beside, joint, times = 1 }) {
  const { shell, orient, dia, len, mobile, exit } = app.c.design, air = type === 'airlock';
  let id = null;
  edit(app, (layout) => {
    for (let i = 0; i < times; i += 1) {
      const from = find(layout, id || beside) || layout.mods[layout.mods.length - 1];
      id = 'M' + (1 + layout.mods.reduce((top, m) => Math.max(top, +m.id.slice(1) || 0), 0));
      const plain = { type, o: air ? 'lying' : orient, d: air ? 4 : dia, len: air ? 5.5 : len, mob: mobile };
      let mod = { ...plain, ...like, id, x: 0, y: 0, a: 0, hatch: false };
      if (from) {
        mod = place(layout.mods, from, mod, joint);
        layout.links.push({ a: from.id, b: id, t: joint });
      } else mod.hatch = !air && exit !== 'none';
      layout.mods.push(mod);
    }
    return shell === 'none' ? { shell: air ? 'rigid' : type } : {};
  });
  return id;
}

export function removeModule(app, id) {
  edit(app, (layout) => {
    layout.mods = layout.mods.filter((m) => m.id !== id);
    layout.links = layout.links.filter((l) => l.a !== id && l.b !== id);
    layout.items = layout.items.filter((i) => i.m !== id);
    layout.structure = layout.structure.filter((p) => p.m !== id);
    layout.kit.forEach((k) => { if (k.at) k.at = k.at.map((at) => (at && at.m === id ? null : at)); }); // library parts on its decks stay in the base, without a place
    return layout.mods.length ? {} : { shell: 'none' };
  });
}

export function changeModule(app, id, patch) {
  edit(app, (layout) => {
    const m = find(layout, id);
    Object.assign(m, patch);
    if (patch.type) PART.forEach((key) => { delete m[key]; }); // no longer that library part
  });
}

export const turnModule = (app, m, by) => changeModule(app, m.id, { a: (m.a + by + 360) % 360 });

// A hatch needs a kind of exit, so the first one also chooses an airlock under Systems.
export const withHatch = (c, id, on) => edited(c, (layout) => {
  const first = on && c.design.exit === 'none';
  if (first) layout.mods.forEach((m) => { m.hatch = false; });
  find(layout, id).hatch = on;
  return first ? { exit: 'airlock' } : {};
});

export function setHatch(app, id, on) { replace(app, withHatch(app.c, id, on)); }

// What the hatch of this module is: { on, first (the way out that is chosen under Systems), nth (its number among the hatches, from 1), mass (tonnes it adds), chooses (it would choose an airlock too), next (the module with the second one) }.
export function hatchOf(c, id) {
  const { mods } = E.layout(c), none = c.design.exit === 'none', on = !none && find({ mods }, id).hatch === true, held = none ? [] : mods.filter((m) => m.hatch).map((m) => m.id);
  const total = (design) => E.mass({ ...c, design }).total, nth = on ? held.indexOf(id) + 1 : held.length + 1;
  return { on, first: nth === 1, nth, mass: Math.abs(total(withHatch(c, id, !on)) - total(c.design)), chooses: none, next: held[1] };
}

export function join(app, a, b, t) {
  edit(app, (layout) => { layout.links = [...layout.links.filter((l) => !joins(l, a, b)), { a, b, t }]; });
}

export function unjoin(app, a, b) {
  edit(app, (layout) => { layout.links = layout.links.filter((l) => !joins(l, a, b)); });
}

// The whole base on wheels, or all of it on legs.
export function setMobile(app, on) {
  edit(app, (layout) => {
    layout.mods.forEach((m) => { m.mob = on; });
    return { mobile: on };
  });
}

// key is a module id or the key of an outside item.
export function moveTo(app, key, x, y) {
  edit(app, (layout) => {
    const m = find(layout, key);
    if (m) { m.x = near(x); m.y = near(y); } else layout.pos[key] = [near(x), near(y)];
  });
}

export function backToAutomatic(app) { replace(app, { ...app.c.design, design: null }); }
