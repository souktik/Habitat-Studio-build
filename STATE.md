# STATE (keep under 60 lines; rewrite it at the end of every chat)

## Files
- index.html: the page. Import map, fonts, theme, js/app.js.
- css/theme.css: the whole look. v2's class names (panel, opt, seg, pm, tag, fig, cta, ghost, grid, side, plan, chart...) in SPEC colours, so markup copied from v2 fits.
- js/dom.js: h, s, clear.
- js/state.js: `app`, as in SPEC, plus app.save() (object for a design file) and app.open(object) (true or false).
- js/source.js: sourceTag(kind, sourceId, figureName) makes the tag button that opens the source. kind: published, maker claim, reported, estimate, calculated. Not in the SPEC file map; every screen can use it.
- js/app.js: five-step top bar, Build tabs, "Coming next", bottom bar, page address (#build/library).
- js/screens/site.js: step 1.
- tools/smoke.mjs: draws every screen in js/screens/ with sample bases, then opens every step and tab.

## How to add a screen
1. Write js/screens/name.js with `render(root, app)`; it may return a cleanup function.
2. In js/app.js, add `load: () => import('./screens/name.js')` to its line in STEPS.
3. Tab ids equal file names: systems, studio-plan, studio-interior, studio-view, library, loop. The launch step uses mission.js.
- Change data only inside `app.update((c, app) => { ... })`. The screen is then drawn again from nothing; focus and .side scroll are kept.
- The frame draws the title, tabs, and Back and Next buttons. A step's `hint` is the text between them.
- three.js screens must cope with no WebGL (canvas.getContext returns null in the smoke test).

## Checks (run in every task)
- `node --check` on changed files, then `node core/engine.test.mjs`
- `npm install --no-save jsdom` once, then `node tools/smoke.mjs`. Do not ship node_modules.

## Works
- Frame and Site screen. The last design is kept in localStorage; an opened file is checked by the engine.
- The needs on the Site screen come from the engine: it simulates a base that carries everything and recycles nothing.
- On Mars the stay is one of the engine's three flight paths. Moving between Moon and Mars sets that site's usual stay.

## Next
- Build > Systems, then the other screens.

## Known problems
- Not carried over from v2: the small flight path sketch on the Mars Site screen.
- Flights planned for the Moon stay in app.c.flights after switching to Mars; the Launch screen must handle that.
- The Build hint (v2: "Still missing: ...") waits for the Systems screen.
