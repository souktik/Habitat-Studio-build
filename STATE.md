# STATE (keep under 60 lines; rewrite it at the end of every chat)

## Files
- index.html: the page. Import map, fonts, theme, js/app.js.
- css/theme.css: the whole look. v2's class names (panel, opt, seg, pm, tag, fig, cta, ghost, grid, side, plan, chart...) in SPEC colours, so markup copied from v2 fits.
- js/dom.js: h, s, clear.
- js/state.js: `app`, as in SPEC, plus app.save() (object for a design file) and app.open(object) (true or false).
- js/source.js: sourceTag(kind, sourceId, figureName) makes the tag button that opens the source. kind: published, maker claim, reported, estimate, calculated. Not in the SPEC file map; every screen can use it.
- js/app.js: five-step top bar, Build tabs, "Coming next", bottom bar, page address (#build/library).
- js/screens/site.js: step 1.
- js/screens/systems.js: Build > Systems. List of 12 functions, totals, choice panel, lesson.
- js/systems/choices.js: the choices and figures of each function (v2 panel() texts). Every figure has [kind, source id].
- js/systems/lessons.js: the two lesson lines of each function (v2 lesson() texts).
- js/systems/sums.js: asks the engine questions such as "how much water is enough" by trying designs on it.
- js/totals.js: the strip of live totals (moved out of systems.js), for every Build screen.
- js/screens/studio-plan.js: Build > Design studio > Site plan. Buttons, checks, card of the chosen module.
- js/studio/edit.js: every hand edit of the layout, and Undo. Interior should use its `edit(app, fn)` too.
- js/studio/plan-svg.js: draws the plan; mouse, touch and arrow keys. js/studio/shapes.js: sizes, colours, overlaps, view (from v2).
- js/studio/checks.js: warnings from E.exits, E.moduleSpec and the drawing.
- tools/smoke.mjs: draws every screen in js/screens/ with sample bases, then opens every step, tab and function panel and adds modules on the site plan.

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
- Systems: "Needs ... or more" is the smallest amount that passes in the engine, so it can differ a little from v2's rounded rule.
- Systems: the lesson opens when the first part of a function is added, once per function until Start empty or a reload. "How it works" opens it again.
- Systems: after Start empty or Load a sample, "Bring back my last base" undoes it until the next change.
- The hint at the bottom of Build lists what is still missing.
- Site plan: the first edit copies the automatic layout into design.design; "Back to automatic layout" removes it. Undo goes back up to 40 edits until something else changes the design.
- Mobile base puts every module on wheels and sets design.mobile; the engine then ignores soil cover. Wheels can also be set per module.
- A base holds 30 modules at most, because a design file keeps no more.

## Next
- The other screens.
- Task 7: put the 3D picture of the base in the box #base-3d (js/screens/systems.js). Tapping a part there should choose its function.

## Known problems
- E.editableLayout returns connectors as [place, place, kind], but design.design needs {a, b, t} with module ids, or they vanish. edit.js converts them.
- E.exits names modules by place in the list, so checks.js swaps in the real ids.
- Save and Open file buttons, shown in reference picture 03, are left for the Share screen.
- Not carried over from v2: the small flight path sketch on the Mars Site screen.
- Flights planned for the Moon stay in app.c.flights after switching to Mars; the Launch screen must handle that.
- Not carried over from v2's lessons: the numbered steps on the 3D model and the quick check question.
- Sources that v2 did not have: radioisotope generator figures and the telescoping shell mass are tagged as estimates.
- The short summaries in the function list (such as 60 kW) have no tag of their own; the same settings are tagged in the panel or the totals.
- Room per person changes nothing once modules are placed by hand (design.design); the panel says so.
