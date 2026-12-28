// Build > 3D view: the whole base on its site. Turn it, zoom, lift the soil off, choose a part, and save a picture.
import { workspace } from '../frame/workspace.js';
import { baseView } from '../studio/base-view.js';
import { chosen, choose, current, model } from '../studio/chosen.js';
import { inspector } from '../studio/inspector.js';
import { emptyBase } from '../studio/start.js';
import { modelTree } from '../studio/tree.js';

export function render(root, app) {
  chosen.tool = 'select'; // connecting is done on the plan
  const all = model(app), { mods } = all, base = baseView(app, mods, 'Drag to turn, scroll to zoom, press a part to choose it.');
  current(all);
  const space = workspace(root, { tools: base.tools, left: { name: 'Model', body: modelTree(app, all) }, right: inspector(app, all), view: base.slot, over: mods.length ? base.said : emptyBase(app), refit: base.refit });
  space.fit();
  base.start({ inset: space.inset, chosen: chosen.key, onPick: (key) => choose(app, key) });
  return () => { space.stop(); base.stop(); };
}
