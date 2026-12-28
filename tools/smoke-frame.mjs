// Part of tools/smoke.mjs. The frame (site plan and 3D view): add each kind of module, choose everything in the tree, type a size, and undo and redo.
export async function framed({ page, press, app, E, fail, settle, window, look }) {
  const box = () => window.document.querySelector('.popover'), mods = () => E.layout(app.c).mods, now = () => JSON.stringify(app.c);
  const named = (name) => [...page.querySelectorAll('button')].findIndex((x) => x.getAttribute('aria-label') === name || x.textContent === name);
  if (page.querySelectorAll('.gauge').length !== 6) fail('the status bar does not have six parts');
  for (let i = 0; i < 6; i += 1) {
    await press('.gauge', i);
    if (!box()) fail('a part of the status bar opens nothing'); else look(box());
  }
  await press('.gauge', 5);
  if (box()) fail('pressing it again does not close the box');
  if (page.querySelector('[data-menu=add]')) {
    for (let k = 0; k < 4; k += 1) {
      const before = mods().length;
      await press('[data-menu=add]', 0);
      box().querySelectorAll('[data-add]')[k].click();
      await settle();
      if (mods().length !== before + 1 || !page.querySelector('.insphead')) fail('a module was not added and chosen');
    }
    const input = page.querySelector('input[aria-label^=Diameter]'), full = now();
    input.value = '99';
    input.dispatchEvent(new window.Event('change'));
    await settle();
    if (mods()[mods().length - 1].d !== 10) fail('a size above the limit was not brought down to it');
    const changed = now();
    await press('button', named('Undo'));
    if (now() !== full) fail('Undo did not take the size back');
    await press('button', named('Redo'));
    if (now() !== changed) fail('Redo did not bring the size back');
    const joints = E.layout(app.c).links.length;
    await press('[data-leaf=M1]', 0);
    await press('button', named('Connect two modules'));
    await press('[data-leaf=M4]', 0);
    if (E.layout(app.c).links.length !== joints + 1) fail('the Connect tool made no connector');
    if (page.querySelector('.insphead h2').textContent !== 'M4') fail('the joined module is not chosen');
    await press('[data-leaf=M1-M4]', 0);
    await press('button', named('Delete'));
    if (E.layout(app.c).links.length !== joints) fail('Delete did not remove the connector');
  }
  for (let i = 0; i < page.querySelectorAll('[data-leaf]').length; i += 1) {
    await press('[data-leaf]', i);
    if (!page.querySelector('.leaf.on')) fail('a chosen line of the tree is not marked');
    if (page.querySelectorAll('.figures tr').length !== page.querySelectorAll('.figures .tag').length) fail('a figure has no tag');
  }
}
