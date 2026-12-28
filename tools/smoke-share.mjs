// Part of smoke.mjs. Share: the design file and the build code must give the same base back; wrong ones must change nothing.
export async function share({ page, press, app, E, fail, settle, window, sample, bases }) {
  const { localStorage } = window;
  const find = (name) => [...page.querySelectorAll('main button')].findIndex((x) => x.textContent === name), named = (name) => (find(name) < 0 ? fail(`no button "${name}"`) : press('main button', find(name)));
  const field = (name) => page.querySelector(`[aria-label="${name}"]`), type = (name, text) => { field(name).value = text; field(name).dispatchEvent(new window.Event('input')); };
  const base = () => JSON.stringify(E.openData(app.save())) /* as the engine reads it */, link = () => page.querySelector('main a[download]'), other = () => app.update((c) => Object.assign(c, sample(...bases[2])));
  let file = null, clicked = '';
  URL.createObjectURL = (blob) => { file = blob; return 'blob:test'; };
  URL.revokeObjectURL = () => {};
  window.HTMLAnchorElement.prototype.click = function click() { clicked = this.download; };
  type('Name your base', 'Base Ä 🚀 7');
  type('Design note', 'Ünder 30 cm of soil “at the rim” 🌕');
  if (JSON.parse(localStorage.getItem('lasar-habitat-studio')).file.n !== app.name) fail('the name is not kept in this browser');
  if (page.querySelectorAll('.review').length !== E.review(app.c, app.result()).length) fail('the design review is not complete');
  await named('Start test');
  if (page.querySelectorAll('.testrow').length !== E.failureTest(app.c).rows.length) fail('the failure test shows no results');
  await named('Copy code');
  const want = base(), code = field('Build code').value;
  await named('Save design file');
  if (clicked !== 'Base   7 design.json' || !link() || link().download !== clicked) fail(`the design file was not saved or has no link (${clicked})`);
  const text = await file.text();
  for (const [what, act] of [
    ['build code', async () => { field('Paste a build code').value = code.replace(/.{60}/g, '$&\n '); await press('[aria-label="Open the code"]', 0); }],
    ['design file', async () => { Object.defineProperty(field('Open file'), 'files', { value: [{ name: 'a.json', size: text.length, text: async () => text }] }); field('Open file').dispatchEvent(new window.Event('change')); await settle(); }]
  ]) {
    other();
    await settle();
    const before = base();
    await act();
    if (base() !== want) fail(`the ${what} gives another base back`);
    await named('Bring back my last base');
    if (base() !== before) fail(`the base from before the ${what} did not come back`);
  }
  const before = base();
  for (const wrong of ['', 'hello', '!!', code.slice(0, 80), btoa('{"v":2,"s":"venus"}'), btoa('null')]) {
    field('Paste a build code').value = wrong;
    await press('[aria-label="Open the code"]', 0);
    if (base() !== before) fail(`the wrong code "${wrong.slice(0, 20)}" changed the base`);
  }
  await named('Make the picture'); // no WebGL here: it must say so
  if (!/cannot make the picture/.test(page.querySelector('main').textContent)) fail('nothing is said when the picture cannot be made');
  await named('Play the preview');
  for (let i = 0; i < 100 && /Getting the film ready/.test(page.textContent); i += 1) await settle();
  if (!/cannot make the film/.test(page.querySelector('main').textContent)) fail('nothing is said when the film cannot be shown');
  app.update((c) => Object.assign(c, sample(...bases[0])));
  await settle();
}
