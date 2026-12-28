// Build > 3D view: the whole base on its site. Turn it, look from a set side, cut it open, measure, hide or choose a part, and save a picture.
import { h } from '../dom.js';
import { listen } from '../frame/keys.js';
import { workspace } from '../frame/workspace.js';
import { baseView, tool } from '../studio/base-view.js';
import { ON_SITE, addMark, cad, isHidden, measured } from '../studio/cad.js';
import { chosen, choose, current, flipHidden, letGo, model, redraw, removeChosen, showAll, take } from '../studio/chosen.js';
import { inspector } from '../studio/inspector.js';
import { newSection, sectionBar } from '../studio/section-bar.js';
import { emptyBase } from '../studio/start.js';
import { modelTree } from '../studio/tree.js';

const LOW = 96; // pixels at the foot of the view that the section bar and the note take

export function render(root, app) {
  if (chosen.tool === 'connect') chosen.tool = 'select'; // connecting is done on the plan
  const all = model(app), { mods, layout } = all, cutting = cad.section && mods.length > 0;
  current(all);
  const measuring = chosen.tool === 'measure', words = measuring ? measured(cad.marks.view, ON_SITE) : cutting && !layout.items.length ? 'The fittings inside are a suggested layout. Place your own under Interior.' : 'Drag to turn, scroll to zoom, press a part to choose it.';
  const base = baseView(app, mods, words), cut = () => { cad.section = cad.section ? null : newSection(mods); redraw(app); };
  const tools = [tool('ruler', 'Measure', () => take(app, 'measure'), { on: measuring, disabled: !mods.length, 'data-does': 'measure' }), tool('slice', 'Section cut', cut, { on: !!cutting, disabled: !mods.length, 'data-does': 'section' })];
  const bar = cutting && sectionBar(mods, { show: () => base.ask((v) => v.setSection({ ...cad.section })), again: () => redraw(app), look: (name) => base.ask((v) => v.look(name, true)), close: cut });
  const space = workspace(root, { tools: [...base.moves, null, ...tools, null, ...base.rest], left: modelTree(app, all), right: inspector(app, all), view: base.slot, over: mods.length ? h('div', { class: 'dock' }, base.said, bar) : emptyBase(app), refit: base.refit });
  space.fit();
  base.start({ inset: () => ({ ...space.inset(), bottom: bar && window.innerWidth > 860 ? LOW : 0 }), chosen: chosen.key, hidden: isHidden, section: cutting ? { ...cad.section } : null, ruler: 'view',
    ...(measuring ? { onPoint: (point) => { addMark('view', point); base.said.textContent = measured(cad.marks.view, ON_SITE); } } : { onPick: (key) => choose(app, key) }) });
  const stop = listen({ remove: () => removeChosen(app), hide: () => flipHidden(app, chosen.key), showAll: () => showAll(app), ...(mods.length ? { measure: () => take(app, 'measure'), section: cut } : {}), escape: () => letGo(app, 'view') });
  return () => { stop(); space.stop(); base.stop(); };
}
