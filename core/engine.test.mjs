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
check(E.makePdf([{ t: 'title', s: 'Test' }, { t: 'text', s: 'Hello' }]).startsWith('%PDF'), 'pdf');
check(E.openData({ v: 2, s: '__proto__', b: {} }) === null, 'bad file rejected');
console.log(bad ? `${bad} problems` : 'engine: all checks passed');
process.exit(bad ? 1 : 0);
