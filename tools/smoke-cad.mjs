// Part of tools/smoke.mjs. The CAD tools: hide, delete, measure, snap, shortcuts and the section cut.
const settle = () => new Promise((done) => setTimeout(done, 30));

export async function cadTools({ page, press, app, E, fail, window }) {
  const { cad } = await import('../js/studio/cad.js'), { chosen } = await import('../js/studio/chosen.js');
  const key = async (name, more = {}, target = window.document.body) => { target.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more })); await settle(); };
  const $ = (selector) => page.querySelector(selector), box = () => window.document.querySelector('.popover'), mods = () => E.layout(app.c).mods, now = () => JSON.stringify(app.c), onPlan = app.tab === 'studio-plan';
  Object.assign(chosen, { key: null, tool: 'select' });
  const before = now(), first = mods()[0].id;

  // Hide and show, from the tree and with the keys. None of it may change the design.
  await press(`[data-hide=${first}]`, 0);
  if (!cad.hidden.has(first) || !$('li.off')) fail('a part was not hidden');
  if (onPlan && $(`svg [data-key=${first}]`)) fail('a hidden module is still on the plan');
  await key('H', { shiftKey: true });
  if (cad.hidden.size) fail('Shift+H did not show all parts');
  await press(`[data-leaf=${first}]`, 0);
  await key('h');
  if (!cad.hidden.has(first)) fail('H did not hide the chosen part');
  await key('h');
  if (now() !== before) fail('hiding changed the design');

  // The arrow keys go through the tree.
  const lines = [...page.querySelectorAll('.leaf')];
  lines[0].focus();
  await key('ArrowUp', {}, lines[0]);
  if (!window.document.activeElement.matches('summary')) fail('the arrow keys do not go through the tree');

  // Delete, and Undo.
  await key('Escape');
  if (chosen.key) fail('Escape did not clear the choice');
  await press(`[data-leaf=${first}]`, 0);
  const count = mods().length;
  await key('Delete');
  if (mods().length !== count - 1) fail('Delete did not delete the chosen module');
  await key('z', { ctrlKey: true }, window.document.body);
  if (now() !== before) fail('Undo did not bring the module back');

  // The list of shortcuts, and no shortcuts while it is open.
  await key('?');
  if (!box() || !box().querySelector('.keysheet')) fail('? opens no list of shortcuts'); else { await key('m'); if (chosen.tool !== 'select') fail('a shortcut works under an open box'); }
  await key('Escape');
  if (box()) fail('Escape did not close the list');

  await key('m');
  if (chosen.tool !== 'measure' || !$('[data-does=measure].on')) fail('M did not take the measuring tool');
  if (onPlan) {
    // jsdom has no sizes, so the points are set with the keyboard: the centres of two modules.
    const [a, b] = mods(), part = (id) => $(`svg [tabindex][data-key=${id}]`), far = Math.hypot(a.x - b.x, a.y - b.y).toFixed(2);
    await key('Enter', {}, part(a.id));
    await key('Enter', {}, part(b.id));
    if (!$('.viewnote').textContent.includes(`${far} m apart`) || !$('.ruler text').textContent.startsWith(far)) fail(`the plan does not measure ${far} m`);
    await key('Escape');
    if (cad.marks.plan.length || chosen.tool !== 'measure') fail('Escape should take the points away first');
    await key('Escape');
    // Snap: one arrow key is 0.5 m, or 0.1 m without it.
    const x = () => mods()[0].x, start = x();
    await key('ArrowRight', {}, part(a.id));
    const wide = x() - start;
    await key('s');
    await key('ArrowRight', {}, part(a.id));
    const fine = x() - start - wide;
    await key('s');
    if (Math.abs(wide - 0.5) > 1e-6 || Math.abs(fine - 0.1) > 1e-6) fail(`the steps are ${wide} and ${fine} m`);
    app.undo(); app.undo();
    await settle();
    if (now() !== before) fail('Undo did not take the moves back');
  } else {
    await key('Escape');
    await key('x');
    if (!cad.section || !$('.sectionbar')) fail('X opens no section');
    for (let i = 0; i < 3; i += 1) await press('.sectionbar .choice button', i);
    const slider = $('.sectionbar input');
    slider.value = slider.max;
    slider.dispatchEvent(new window.Event('input'));
    if (cad.section.at !== Number(slider.max)) fail('the slider does not move the cut');
    await key('x');
    if (cad.section || $('.sectionbar')) fail('X does not close the section');
  }
  await key('Escape');
  if (chosen.tool !== 'select') fail('the tool stays in the hand');
}

// The cut itself, on real shapes (stand-in boxes): it must go through the hull, and leave the base as it was when it closes.
export async function sections({ E, fail, sample, bases }) {
  const { buildBase } = await import('../js/three/base.js'), { insides, makeSection } = await import('../js/three/section.js'), { pointAt } = await import('../js/three/ruler.js');
  const { MeshBasicMaterial, PerspectiveCamera, Vector3 } = await import('three');
  for (const base of bases.slice(0, 3)) {
    for (const orient of ['lying', 'standing']) {
      const c = sample(...base);
      c.design.orient = orient;
      const made = buildBase(c, true, new MeshBasicMaterial()), cut = makeSection(() => {}), [mod] = E.layout(c).mods, paints = [];
      made.group.traverse((x) => { if (x.isMesh) paints.push([x, x.material]); });
      const parts = made.group.children.length;
      for (const axis of ['front', 'side', 'top']) {
        cut.show(made, { axis, at: axis === 'front' ? mod.y : axis === 'side' ? mod.x : 2.5, flip: false }, insides(c));
        const lines = made.group.children[made.group.children.length - 1], { count } = lines.geometry.attributes.position;
        if (!count || !Number.isFinite(lines.geometry.attributes.position.getX(0))) fail(`no cut edge: ${base.join(' ')} ${orient} ${axis}`);
        const middle = made.group.localToWorld(new Vector3(mod.x, 0, -mod.y)), gone = middle.clone().add({ front: new Vector3(0, 0, 3), side: new Vector3(3, 0, 0), top: new Vector3(0, 9, 0) }[axis]);
        if (!cut.cutAway(gone) || cut.cutAway(gone.sub(middle).negate().add(middle))) fail(`the wrong half is cut away: ${axis}`);
      }
      cut.show(made, null, null);
      if (made.group.children.length !== parts || paints.some(([x, paint]) => x.material !== paint)) fail('closing the section leaves something behind');
      const eye = new PerspectiveCamera(40, 1, 0.5, 5000);
      eye.position.set(0, 400, 0.01);
      eye.lookAt(0, 0, 0);
      eye.updateMatrixWorld();
      made.group.updateMatrixWorld(true);
      const spot = new Vector3(60, 0, 0).project(eye), got = pointAt(made.group, eye, { width: 800, height: 800 }, [(spot.x + 1) * 400, (1 - spot.y) * 400], () => false);
      if (!got || Math.abs(got.point[0] - (60 - made.group.position.x)) > 0.1) fail('a point on the ground is measured in the wrong place');
    }
  }
}
