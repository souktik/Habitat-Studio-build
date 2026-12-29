// What the CAD tools remember while the page is open. Nothing here belongs to the design, so nothing here is saved or undone.

// snap: moving goes in whole steps. hidden: keys of parts that the site plan and the 3D view leave out. section: the cut through the 3D view, or null.
// open: ids of the doors that stand open in the 3D picture of a deck.
// plan: the part of the site plan on show, { x, y (its middle), u (metres in one pixel) }, or null for the whole base. marks: the points of the last measurement of each picture.
export const cad = { snap: true, hidden: new Set(), section: null, plan: null, open: new Set(), marks: { plan: [], view: [], floor: [], deck: [] } };

export const SNAP = 0.5, FINE = 0.1; // metres
export const stepNow = () => (cad.snap ? SNAP : FINE);

// Is this part left out? A connector goes with either of its modules.
export const isHidden = (key) => !!key && (cad.hidden.has(key) || /^M\d+-M\d+$/.test(key) && key.split('-').some((id) => cad.hidden.has(id)));
export const hide = (key, on = true) => { if (on) cad.hidden.add(key); else cad.hidden.delete(key); };

// Adds a point to a measurement; a third one starts a new measurement.
export function addMark(name, point) { const list = cad.marks[name]; cad.marks[name] = list.length > 1 ? [point] : [...list, point]; }
export const clearMarks = () => Object.keys(cad.marks).forEach((name) => { cad.marks[name] = []; });

const far = (v) => v.toFixed(2) + ' m';
export const lengthOf = ([a, b]) => Math.hypot(...a.map((v, i) => b[i] - v));

// The measurement in words. names: what each direction is called, as [towards more, towards less].
export function measured(marks, names) {
  if (!marks.length) return 'Press the first point. Corners, edges and centres attract the pointer.';
  if (marks.length < 2) return 'Press the second point.';
  const [a, b] = marks, parts = names.map(([more, less], i) => [b[i] - a[i], more, less]).filter(([v]) => Math.abs(v) >= 0.005).map(([v, more, less]) => `${far(Math.abs(v))} ${v > 0 ? more : less}`);
  return `${far(lengthOf(marks))} apart${parts.length > 1 ? `: ${parts.join(', ')}` : ''}`;
}
export const ON_SITE = [['east', 'west'], ['north', 'south'], ['up', 'down']], ON_DECK = [['along', 'along'], ['across', 'across'], ['up', 'down']];
