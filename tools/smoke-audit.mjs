// Part of smoke.mjs. What the audit of the live site asked for: no value changes without a word, and every warning opens its fix.
export async function audit({ page, app, E, fail, settle, window, sample, bases }) {
  const { document } = window, go = async (...to) => { app.go(...to); await settle(); };
  const type = async (label, text) => { const x = page.querySelector(`main input[aria-label^="${label}"]`); x.value = text; x.dispatchEvent(new window.Event('change', { bubbles: true })); await settle(); return [...page.querySelectorAll('main .typed')].map((n) => n.textContent).join(''); };
  const good = () => Object.assign(app.c, sample(...bases[0]));

  // Typed numbers.
  app.update(good);
  await go('site');
  for (const [text, crew, says] of [['50', 8, 'Crew is 2 to 8. Set to 8.'], ['99', 8, 'Crew is 2 to 8. Set to 8.'], ['1', 2, 'Crew is 2 to 8. Set to 2.'], ['4.4', 4, 'Crew is a whole number. Set to 4.'], ['5', 5, '']]) {
    const said = await type('People', text);
    if (app.c.crew !== crew || said !== says) fail(`crew ${text} gives ${app.c.crew} and says “${said}”`);
  }
  await type('People', '50');
  document.dispatchEvent(new window.Event('pointerdown'));
  await go('site');
  if (page.querySelector('main .typed:not(:empty)')) fail('the line under a number box stays after the next press');

  // Opening a design with values that the app cannot keep.
  const file = E.saveData(sample(...bases[0]), 'Clean', '');
  if (!app.open(structuredClone(file)) || (await settle(), document.querySelector('.openedbox'))) fail('a clean file is said to be changed');
  app.open({ ...structuredClone(file), c: 50, d: 77, n: 'x'.repeat(60) });
  await settle();
  const box = document.querySelector('.openedbox');
  if (!box || !/50.*8/s.test(box.textContent) || !box.textContent.includes('77') || !/40 characters/.test(box.textContent)) fail(`opening does not list what was changed: ${box && box.textContent}`);
  app.undo();
  await settle();
  if (document.querySelector('.openedbox')) fail('the list of changes stays after Undo');

  // Name and note.
  await go('share');
  const name = page.querySelector('input[aria-label="Name your base"]'), left = () => name.closest('label').textContent;
  if (!name) return fail('there is no box for the name');
  name.value = 'x'.repeat(39);
  name.dispatchEvent(new window.Event('input'));
  if (!left().includes('1 character left')) fail('the name does not show how much room is left');
}
