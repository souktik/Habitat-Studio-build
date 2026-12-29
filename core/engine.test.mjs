// Run with: node core/engine.test.mjs
import * as E from './engine.js';
let bad = 0;
const check = (ok, what) => { if (!ok && bad++ < 30) console.log('FAIL', what); };
for (const site of ['pole', 'equator', 'mars']) for (const crew of [2, 4, 8]) for (const days of [30, 180, 500]) {
  const P = E.presets(site, crew, days);
  for (const [name, design] of Object.entries(P)) {
    const c = { site, crew, days, design };
    const r = E.simulate(c);
    check(name === 'good' ? !r.fail : !!r.fail, `${name} ${site} ${crew} ${days}`);
    check(Object.values(r.series).every((s) => s.length === days + 1 && s.every(Number.isFinite)), `series ${name} ${site} ${crew} ${days}`);
    if (name !== 'good') continue;
    check(E.mass(c).total > 0, 'mass');
    check(E.review(c, r).length >= 8, 'review');
    check(E.failureTest(c).rows.length > 0, 'failure test');
    check(E.FUNCTIONS.every((f) => E.status(f.id, c, r).label), 'status');
    const own = E.editableLayout(c);
    own.items = E.autoArrange(c).items || E.autoArrange(c);
    const c2 = { ...c, design: { ...design, design: own } };
    check(E.layout(c2).mods.length > 0, 'layout');
    check(E.layoutScore(c2).score >= 60, `layout score ${site} ${crew} ${days}: ${E.layoutScore(c2).score}`);
    check(E.buildSteps(c2).length > 3, 'build steps');
    check(!E.simulate(c2).fail, `edited layout survives ${site} ${crew} ${days}`);
    const back = E.openData(JSON.parse(JSON.stringify(E.saveData(c2, 'Test base'))));
    check(back && back.name === 'Test base' && E.layout(back).items.length === E.layout(c2).items.length, 'save and open');
  }
}
for (const site of ['pole', 'mars']) {
  const c = { site, crew: 4, days: E.SITES[site].days, design: E.presets(site, 4, E.SITES[site].days).good };
  for (const kind of site === 'mars' ? ['artemis'] : ['artemis', 'commercial', 'mixed']) {
    const flights = E.missionTemplate(c, kind);
    const res = E.missionChecks({ ...c, flights }, flights);
    console.log(site.padEnd(5), kind.padEnd(11), `${res.passed}/${res.rows.length} checks, ${res.launches} launches, ${res.landed.toFixed(1)} of ${res.total.toFixed(1)} t`);
  }
}
// Plans give every module a lander that can carry it, before the crew flies.
const hull = (id, type, d, len, x, hatch = false) => ({ id, type, o: 'lying', d, len, x, y: 0, a: 0, mob: false, hatch });
const withModules = (mods, site = 'pole', days = 180) => ({ site, crew: 4, days, off: {}, flights: [], design: { ...E.presets(site, 4, days).good, shell: 'rigid', design: { v: 1, sync: 'rigid', mods, links: mods.slice(1).map((m, i) => ({ a: mods[i].id, b: m.id, t: 'tunnel' })), items: [], kit: [], pos: {}, seq: 100 } } });
const heavy = withModules([hull('M1', 'rigid', 6, 10, 0, true), hull('M2', 'telescopic', 6, 10, 13)]);
for (const [name, c] of [['heavy', heavy], ['with one removed', withModules([hull('M2', 'rigid', 6, 10, 0, true), hull('M3', 'rigid', 4, 6, 13)])], ['wide', withModules([hull('M1', 'rigid', 7, 5, 0, true)])]]) for (const kind of ['artemis', 'commercial', 'mixed']) {
  const flights = E.missionTemplate(c, kind), { rows, landed, total } = E.missionChecks(c, flights);
  check(rows.every((r) => r.ok) && Math.abs(landed - total) < 1e-6, `${name}, ${kind}: ${rows.filter((r) => !r.ok).map((r) => r.detail)}`);
  check(E.stranded(c).length === 0, `${name}: nothing is stranded`);
}
check(E.missionTemplate(heavy, 'artemis').filter((f) => f.v === 'bm2').length === 2, 'Artemis uses Blue Moon Mk2 for the heavy modules');
check(E.missionTemplate(withModules([hull('M1', 'rigid', 5, 8, 0, true)]), 'artemis').every((f) => f.v !== 'bm2' && f.v !== 'gtank'), 'Artemis without heavy modules needs no Blue Moon');
{
  const c = withModules([hull('M2', 'rigid', 8, 12, 0, true), hull('M3', 'rigid', 4, 6, 13)]), row = E.missionChecks(c, E.missionTemplate(c, 'artemis')).rows[0], lost = E.stranded(c);
  check(lost.length === 1 && lost[0].id === 'M2' && /30 t at most/.test(lost[0].why) && !row.ok && row.detail.includes(lost[0].why), 'a module that fits no lander is named, with the reason');
  check(E.stranded(withModules([hull('M1', 'rigid', 8, 12, 0, true)], 'mars', 500)).length === 0, 'on Mars Starship lands it');
}
// A new cargo lander has no crew, whatever flies before it.
for (const site of ['pole', 'mars']) for (const first of ['sls', 'china', 'starship']) for (const v of ['starship', 'bm2']) {
  const c = { ...heavy, site }, flights = E.addFlight(c, E.addFlight(c, [], first), v), f = flights[1];
  check(f.crew === 0 && f.route.join() === E.usualRoute(v, false, site).join(), `a new ${v} after ${first} on ${site} takes ${f.crew} crew`);
  check(first === 'starship' || flights[0].crew === (first === 'sls' ? 4 : 2), `${first} keeps its crew`);
}
check(E.missionTemplate(heavy, 'artemis').reduce((sum, f) => sum + (f.v === 'sls' ? 0 : f.crew), 0) === 4, 'the crew lander of a plan keeps its crew');
check(['starship', 'bm2', 'sls'].map((v) => E.tankersNeeded(v, 'pole')).join() === '10,3,0' && E.tankersNeeded('starship', 'mars') === 12, 'tankers needed');
// The exits say what is wrong and where, by the names on the plan.
{
  const row = (n, ways, first = 1) => withModules(Array.from({ length: n }, (_, i) => hull(`M${i + first}`, 'rigid', 5, 8, i * 12, ways.includes(i))));
  const none = E.exits(row(2, [])), one = E.exits(row(2, [0])), cut = E.exits(row(4, [0, 1], 3));
  check(none.kind === 'none' && one.kind === 'one' && !none.ok && !one.ok, 'no way out, or one');
  check(cut.kind === 'cut' && cut.sealed === 'M4' && cut.cut.join() === 'M5,M6' && cut.why.startsWith('Sealing M4 '), `cut off: ${JSON.stringify(cut)}`);
  check(E.exits(row(4, [0, 3])).ok && E.exits(row(4, [0, 3])).kind === undefined, 'a way out at each end is enough');
}
// Heat without insulation blankets is only partly covered, and nothing else changes.
for (const site of ['pole', 'equator', 'mars']) {
  const at = (patch) => { const c = { site, crew: 4, days: 180, design: { ...E.presets(site, 4, 180).good, ...patch } }; return E.status('heat', c, E.simulate(c)); };
  check(at({ area: 800 }).k === 'ok' && at({ area: 10 }).k === 'short' && at({ area: 0, mli: false }).k === 'miss' && at({ area: 10, mli: false }).k === 'short', `heat status on ${site}`);
  const bare = at({ area: 800, mli: false });
  check(bare.k === 'part' && bare.why === 'no insulation blankets', `heat without blankets on ${site}: ${bare.k}`);
}
{
  const { m, ...old } = E.saveData({ ...heavy, flights: E.missionTemplate(heavy, 'artemis') }, 'Old');
  check(E.openData({ ...old, mission: m }).flights.length === m.flights.length, 'the flights of a file from the first version');
}
// Interior structure: it is stored, kept inside its limits, and adds mass only.
{
  const tower = { ...hull('M1', 'rigid', 6, 10, 0, true), o: 'standing' }, bare = withModules([tower, hull('M2', 'rigid', 6, 10, 13)]);
  const ways = [{ id: 'S1', t: 'ladder', m: 'M1', dk: 1, x: 1, y: 0.5, r: 1, w: 1.52, h: 1.02 }, { id: 'S2', t: 'stair', m: 'M2', dk: 0, x: 1, y: -0.9, r: 0, w: 2.4, h: 1.02 }, { id: 'S3', t: 'spiral', m: 'M1', dk: 0, x: 0, y: 0, r: 3, w: 1.8, h: 1.8 }, { id: 'S4', t: 'lift', m: 'M1', dk: 0, x: -1, y: 0, r: 2, w: 1.52, h: 1.02, to: 2 }];
  const put = (structure) => ({ ...bare, design: { ...bare.design, design: { ...bare.design.design, structure } } }), c = put(ways), reopen = (x) => E.openData(JSON.parse(JSON.stringify(E.saveData(x)))), text = JSON.stringify;
  check(text(E.layout(c).structure) === text(ways) && text(E.editableLayout(c).structure) === text(ways), 'layout and editableLayout keep the structure');
  check(text(reopen(c).design.design.structure) === text(ways), `the design file keeps the structure: ${text(reopen(c).design.design.structure)}`);
  const extra = ways.reduce((sum, p) => sum + E.structureMass(p, E.layout(c).mods.find((m) => m.id === p.m)), 0), group = E.cargo(c).by['Interior structure'];
  check(extra > 0.3 && Math.abs(E.mass(c).total - E.mass(bare).total - extra) < 1e-9 && Math.abs(group.t - extra) < 1e-9 && group.bulk, `the structure adds ${extra} t of cargo`);
  check(!E.cargo(bare).by['Interior structure'], 'no structure, no cargo');
  const many = E.cargo(put(Array.from({ length: 20 }, () => ways[3]))).by['Interior structure'];
  check(many.units.length > 5 && many.units.every((t) => t <= 0.5), 'the structure can be split between flights');
  const { max, ...a } = E.simulate(c), { max: _, ...b } = E.simulate(bare);
  check(text([a, max]) === text([b, _]) && text(E.layoutScore(c)) === text(E.layoutScore(bare)) && text(E.lifeSupportLoop(c, E.simulate(c))) === text(E.lifeSupportLoop(bare, E.simulate(bare))), 'the structure changes no simulation, dose or score');
  const wild = reopen(put([{ t: 'ladder', m: 'M1', dk: 99, x: 1e9, y: NaN, r: 9, w: 50, h: -1 }, { t: 'spiral', m: 'M1', w: 2, h: 1.5 }, { t: 'lift', m: 'M1', dk: 1, to: 0 }, { t: 'slide', m: 'M1' }, { t: 'ladder', m: 'M9' }, { t: '__proto__', m: 'M1' }, null, 7])).design.design.structure;
  check(text(wild) === text([{ id: 'S1', t: 'ladder', m: 'M1', dk: 6, x: 20, y: 0, r: 3, w: 2.4, h: 0.8 }, { id: 'S2', t: 'spiral', m: 'M1', dk: 0, x: 0, y: 0, r: 0, w: 2, h: 2 }, { id: 'S3', t: 'lift', m: 'M1', dk: 1, x: 0, y: 0, r: 0, w: 1.52, h: 1.02, to: 2 }]), `limits of the structure: ${text(wild)}`);
  check(reopen(put(Array.from({ length: 300 }, () => ways[0]))).design.design.structure.length === 200, 'at most 200 parts');
  for (const none of [undefined, null, 'x', {}]) check(text(reopen(put(none)).design.design.structure) === '[]', 'a design without structure opens');
  check(E.deckStep(tower) === 2.7 && Math.abs(E.deckStep(hull('M2', 'rigid', 6, 10, 0)) - 2.4) < 1e-9, 'height between decks');
  check(E.layout({ ...c, design: { ...c.design, shell: 'none' } }).structure.length === 0 && E.layout({ ...c, design: E.emptyDesign() }).structure.length === 0, 'no modules, no structure');
}
// Walls and doors: a door follows its wall or its connector through the design file, and only their own mass is added.
{
  const mods = [hull('M1', 'rigid', 6, 10, 0, true), hull('M2', 'rigid', 6, 10, 13)], bare = withModules(mods), text = JSON.stringify, reopen = (x) => E.openData(JSON.parse(text(E.saveData(x))));
  const put = (structure) => ({ ...bare, design: { ...bare.design, design: { ...bare.design.design, structure } } });
  const parts = [{ id: 'S1', t: 'hinged', m: 'M1', dk: 1, on: 'S2', at: 2, w: 0.9, h: 2, r: 3 }, { id: 'S2', t: 'panel', m: 'M1', dk: 1, x: 1, y: -2, x2: 1, y2: 2 }, { id: 'S3', t: 'waterwall', m: 'M2', dk: 0, x: 0, y: 0, x2: 2, y2: 1 }, { id: 'S4', t: 'hatch', m: 'M1', link: 'M2', w: 1.02, h: 1.52, r: 0 }], c = put(parts), kept = (x) => reopen(put(x)).design.design.structure;
  check(bare.design.design.links.length === 1, 'the two modules are joined');
  check(text(E.layout(c).structure) === text(parts) && text(E.editableLayout(c).structure) === text(parts) && text(kept(parts)) === text(parts), `walls and doors are kept: ${text(kept(parts))}`);
  const extra = parts.reduce((sum, p) => sum + E.structureMass(p, mods.find((m) => m.id === p.m), parts), 0);
  check(extra > 0.4 && Math.abs(E.mass(c).total - E.mass(bare).total - extra) < 1e-9 && Math.abs(E.cargo(c).by['Interior structure'].t - extra) < 1e-9, `walls and doors add ${extra} t of cargo`);
  check(Math.abs(E.structureMass(parts[1], mods[0], []) - E.structureMass(parts[1], mods[0], parts) - 9 * 0.9 * 2 / 1000) < 1e-9, 'a wall is lighter by its door');
  const { max, ...a } = E.simulate(c), { max: _, ...b } = E.simulate(bare);
  check(text([a, max]) === text([b, _]) && text(E.layoutScore(c)) === text(E.layoutScore(bare)), 'walls and doors change no simulation, dose or score');
  const gone = kept([{ id: 'S7', t: 'panel', m: 'M9', x: 0, y: 0, x2: 3, y2: 0 }, { id: 'S8', t: 'zip', on: 'S7', at: 1 }, { id: 'S9', t: 'fabric', m: 'M1', x: 0, y: 0, x2: 0.1, y2: 0 }, { t: 'curtain', on: 'S9' }, { t: 'curtain' }, { ...parts[3], link: 'M1' }, { ...parts[3], link: 'M7' }, { t: 'panel', m: 'M1', x: NaN }]);
  check(text(gone) === '[]', `walls that are too short, and doors without a wall or connector, go: ${text(gone)}`);
  const wild = kept([{ id: 'x', t: 'panel', m: 'M1', dk: 99, x: -1e9, y: 0, x2: 1e9, y2: 0 }, { id: 'x', t: 'panel', m: 'M2', dk: 0, x: 0, y: 0, x2: 1, y2: 0 }, { t: 'zip', m: 'M2', dk: 3, on: 'x', at: 99, w: 9, h: 0, r: 8 }, parts[3], parts[3]]);
  check(text(wild) === text([{ id: 'S1', t: 'panel', m: 'M1', dk: 7, x: -20, y: 0, x2: 20, y2: 0 }, { id: 'S2', t: 'zip', m: 'M1', dk: 7, on: 'S1', at: 39.3, w: 1.4, h: 1.2, r: 3 }, { ...parts[3], id: 'S3' }]), `limits of walls and doors: ${text(wild)}`);
  const apart = { ...c, design: { ...c.design, design: { ...c.design.design, links: [] } } };
  check(!E.layout(apart).structure.some((p) => p.link) && !reopen(apart).design.design.structure.some((p) => p.link), 'the door at a connector goes with it');
  check(E.wallHeight(mods[0]) === 2.25 && E.wallHeight({ ...mods[0], o: 'standing' }) === 2.55 && E.wallHeight({ ...mods[0], d: 2.5 }) === 1.95, 'height of a wall');
}
// Windows: kept through the design file, inside their limits, and only their mass is added.
{
  const mods = [hull('M1', 'rigid', 6, 10, 0, true), { ...hull('M2', 'rigid', 6, 10, 13), o: 'standing' }], bare = withModules(mods), text = JSON.stringify, reopen = (x) => E.openData(JSON.parse(text(E.saveData(x))));
  const put = (structure) => ({ ...bare, design: { ...bare.design, design: { ...bare.design.design, structure } } }), kept = (x) => reopen(put(x)).design.design.structure;
  const parts = [{ id: 'S1', t: 'round', m: 'M1', dk: 1, x: 2, y: 2.58, up: 1.4, w: 0.51, h: 0.51 }, { id: 'S2', t: 'pane', m: 'M2', dk: 2, x: 0, y: -2.8, up: 1.5, w: 0.9, h: 0.6 }], c = put(parts);
  check(text(E.layout(c).structure) === text(parts) && text(E.editableLayout(c).structure) === text(parts) && text(kept(parts)) === text(parts), `windows are kept: ${text(kept(parts))}`);
  const extra = 110 * (0.51 ** 2 * Math.PI / 4 + 0.54) / 1000;
  check(Math.abs(E.mass(c).total - E.mass(bare).total - extra) < 1e-9 && Math.abs(E.cargo(c).by['Interior structure'].t - extra) < 1e-9, `windows add ${extra} t of cargo`);
  const { max, ...a } = E.simulate(c), { max: _, ...b } = E.simulate(bare);
  check(text([a, max]) === text([b, _]) && text(E.layoutScore(c)) === text(E.layoutScore(bare)) && text(E.review(c, E.simulate(c)).map((r) => r.ok)) === text(E.review(bare, E.simulate(bare)).map((r) => r.ok)), 'windows change no simulation, dose or score');
  const wild = kept([{ t: 'round', m: 'M1', dk: 99, x: 1e9, y: NaN, up: 9, w: 50, h: 0.3 }, { t: 'pane', m: 'M2', up: -1, w: 0, h: 9 }, { t: 'pane', m: 'M9' }]);
  check(text(wild) === text([{ id: 'S1', t: 'round', m: 'M1', dk: 7, x: 20, y: 0, up: 2.4, w: 1.2, h: 1.2 }, { id: 'S2', t: 'pane', m: 'M2', dk: 0, x: 0, y: 0, up: 0.3, w: 0.3, h: 1.4 }]), `limits of windows: ${text(wild)}`);
}
check(E.makePdf([{ t: 'title', s: 'Test' }, { t: 'text', s: 'Hello' }]).startsWith('%PDF'), 'pdf');
check(E.openData({ v: 2, s: '__proto__', b: {} }) === null, 'bad file rejected');
console.log(bad ? `${bad} problems` : 'engine: all checks passed');
process.exit(bad ? 1 : 0);
