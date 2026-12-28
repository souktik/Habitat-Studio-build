// Part of smoke.mjs. The build film: its scenes fill the 40 seconds in the right order, every part of the base gets its turn, and only one title is shown at a time.
import { NAME } from '../js/brand.js';

const ORDER = ['site', 'landing', 'modules', 'joins', 'gear', 'soil', 'inside', 'end'];

export async function film({ E, fail, sample, bases }) {
  const { FRAMES, FPS, SECONDS, filmPlan } = await import('../js/three/film-plan.js'), { buildBase } = await import('../js/three/base.js'), { endWords, paintTitles } = await import('../js/export/film-titles.js');
  const { MeshBasicMaterial } = await import('three');
  const kinds = [{}, { extra: 8, pattern: 'raft', masts: 30, fission: 8 }, { orient: 'standing', shell: 'telescopic', exit: 'airlock', exit2: true, link: 'node', extra: 2 }, { mobile: true }, { exit: 'none', masts: 0, batt: 0, rfc: 0, rtg: 0, fission: 0, area: 0, comms: 'none', crop: 'none', o2isru: false, ice: false, cover: 0 }];
  if (FRAMES !== 1200) fail(`${FRAMES} frames, not 1200`);
  if (filmPlan(sample(...bases[3]), '') !== null) fail('a base without modules has a film');
  for (const [base, kind] of bases.slice(0, 3).flatMap((b) => kinds.map((k) => [b, k]))) {
    const say = (what) => fail(`film, ${base.join(' ')} ${JSON.stringify(kind)}: ${what}`), c = sample(...base);
    Object.assign(c.design, kind);
    const { scenes, parts } = filmPlan(c, ''), places = scenes.map((s) => ORDER.indexOf(s.id)), app = { c, name: '', result: () => E.simulate(c) };
    if (scenes[0].from !== 0 || scenes.at(-1).to !== SECONDS || scenes.some((s, i) => i && s.from !== scenes[i - 1].to)) say('the scenes do not fill the 40 seconds');
    if (places.some((p, i) => p < 0 || (i && p <= places[i - 1]))) say('the scenes are in the wrong order');
    const steps = new Set();
    buildBase(c, true, new MeshBasicMaterial()).group.traverse((x) => { if (x.userData.step) steps.add(x.userData.step); });
    steps.forEach((step) => { if (!parts[step]) say(`"${step}" never goes up`); });
    Object.entries(parts).forEach(([key, { from, takes }]) => { if (!(takes > 0.5) || !scenes.some((s) => from + takes <= s.to + 1e-6 && from >= s.from - 3) || from < 0) say(`"${key}" has no good time (${from}, ${takes})`); });
    const order = E.buildSteps(c).filter((s) => s.key.startsWith('mod')).map((s) => parts[s.key].from);
    if (order.some((t, i) => i && t <= order[i - 1])) say('the modules are not in build order');
    // Draw the words on a canvas that only remembers them.
    const end = endWords(app);
    for (let i = 0; i < FRAMES; i += 5) {
      const said = [], ctx = new Proxy({ canvas: { width: 1920, height: 1080 }, measureText: (text) => ({ width: text.length * 20 }), createLinearGradient: () => ({ addColorStop() {} }), fillText(text) { said.push([text, this.font]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
      paintTitles(ctx, scenes, end, i / FPS);
      const titles = said.filter(([text, font]) => /Michroma/.test(font) && text !== NAME), bad = said.find(([text]) => /undefined|NaN|\[object|Infinity/.test(text));
      if (titles.length !== 1) say(`${titles.length} titles at ${i / FPS} s`);
      if (bad) say('bad text: ' + bad[0]);
    }
  }
}
