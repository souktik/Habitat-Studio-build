# STATE (keep under 60 lines; rewrite it at the end of every chat)
## Files
- index.html: the page. Import map, fonts, theme, js/app.js. css/theme.css: the whole look. v2's class names (panel, opt, seg, pm, tag, fig, cta, ghost, grid, side, plan, chart...) in SPEC colours, so markup copied from v2 fits.
- js/dom.js: h, s, clear. js/state.js: `app`, as in SPEC, plus app.save() (object for a design file) and app.open(object) (true or false).
- js/totals.js: live totals strip for every Build screen. js/source.js: sourceTag(kind, sourceId, figureName) makes the tag button that opens the source. Instead of an id it takes { title, says, url }. kind: published, maker claim, reported, estimate, calculated, game value. Not in the SPEC file map; every screen can use it.
- js/app.js: five-step top bar, Build tabs, "Coming next", bottom bar, page address (#build/library).
- js/screens/site.js: step 1. js/screens/systems.js: Build > Systems. List of 12 functions, totals, choice panel, lesson.
- js/systems/choices.js: choices and figures of each function (v2 panel() texts); every figure has [kind, source id]. lessons.js: its two lesson lines. js/systems/sums.js: asks the engine questions such as "how much water is enough" by trying designs on it.
- js/screens/studio-plan.js: Build > Design studio > Site plan. Buttons, checks, card of the chosen module. js/studio/checks.js: warnings from E.exits, E.moduleSpec and the drawing.
- js/studio/edit.js: every hand edit of the layout, and Undo. Every screen that edits the layout uses its `edit(app, fn)`.
- js/studio/plan-svg.js: draws the site plan; mouse, touch, arrow keys. shapes.js: sizes, colours, overlaps, view (from v2).
- js/screens/studio-interior.js: Build > Design studio > Interior. Deck picker, items to add, Arrange all, score, schedule, and the deck in 3D (#deck-3d). js/studio/schedule.js: CSV text. js/export/files.js: fileName and download, for every export.
- js/studio/floor-svg.js: draws one deck; mouse, touch and keys. js/studio/rooms.js: finds room, edits items, says what is wrong with them. js/screens/studio-view.js: Build > Design studio > 3D view. Soil cover, Names, Save picture.
- js/screens/simulate.js: step 3. Day slider, Run, events on and off, result, 3D picture or graphs, failure test. js/charts/graphs.js: `graphs({ c, result })` gives the six graphs with their sentences; largeGraph and smallGraph draw one and return { el, setDay, stop }.
- js/screens/library.js: Build > Component library. Filters, cards, sizes, figures, Add, and what is in the base. js/library/parts.js: chosen sizes, addPart (from v2), Remove, limits, and what the source box says.
- js/screens/loop.js: Build > Air and water loop. js/systems/loop.js: its boxes, arrows, two lines per box, lost and resupply lists, from E.lifeSupportLoop. js/charts/loopchart.js: draws them as SVG.
- js/three/interior.js: one deck with its roof off: floor, low walls, int_ models, one name per kind ("Crew quarters × 4"), a person for scale. `stage` shows it when options.deck is given; viewer.move(id, x, y) moves one item during a drag.
- js/three/stage.js: `stage(slot, app, options)` puts the 3D picture and its round buttons in any box; a screen loads it with import() and calls stop() on leaving. viewer.js: the one renderer and camera, moved from screen to screen; draws only after wake(). `set(picture)` takes basePicture (base.js) or deckPicture (interior.js). labels.js: names, on screen and in the saved picture. base.js: the base from E.layout and E.outsideItems. shell.js: one module from its kit. cover.js: soil heaps. parts.js: connectors, wheels, steps, suits. models.js: loads GLB files. world.js: WORLD (Sun, light, sky, Earth of each site). ground.js: craters, dunes, rocks and the ground material.
- tools/smoke.mjs: draws every screen in js/screens/ with sample bases, puts 16 bases and the decks of 6 bases together in 3D without models, then opens every step, tab and function panel, adds modules on the site plan, fits out the interior, adds and removes every library part, taps every box of the loop with 54 kinds of base, and runs the mission.
- models/: shell kits (shell_rigid, shell_inflatable, shell_telescopic, airlock), out_<kind> for all 11 outside kinds and int_<id> for all 19 ids in E.INTERIOR; sources in models/src/*.sculta. Rebuild one with the command in SPEC, then look at it.
## Using the models (GLB: Y up; Sculta's +Y is the GLB's -Z)
- A part can hold several materials, so three.js loads it as a Group with the part's name. Shell parts sit at the origin; measure cap depth from its box (each kit differs).
- One unit each, repeat e.n times: battery every 1.5 m, 4 a row; rfc 1.7 m, rows 2 m apart; rtg 1.1 m; radiator 3.6 m along X. crop is a 6 m section: use e.n / 6.
- Facing +X: mast cells, comms dish, rover front, lander ladder. isru takes soil in at -X. The mast is 11 m (Moon); scale by 0.48 on Mars.
- shell_telescopic is narrower beyond x = 0.18 (radius 0.44) and x = -0.18 (0.47): put windows on the middle section.
- int_<id>: footprint w x h of E.INTERIOR, origin at the floor centre, front is GLB +Z, back is -Z. Put the back to the nearest wall (half a turn on the other side of the walkway); item.r adds a quarter turn. The item's colour is the material "main". int_shelter has no floor and see-through water walls (material "water"); int_sleep fits inside it. int_ward has no back.
## How to add a screen
1. Write js/screens/name.js with `render(root, app)`; it may return a cleanup function.
2. In js/app.js, add `load: () => import('./screens/name.js')` to its line in STEPS.
3. Tab ids equal file names: systems, studio-plan, studio-interior, studio-view, library, loop. The launch step uses mission.js.
- Change data only inside `app.update((c, app) => { ... })`. The screen is then drawn again from nothing; focus and .side scroll are kept. The frame draws the title, tabs, and Back and Next buttons. A step's `hint` is the text between them.
- To open Systems at one function: `app.fn = 'power'; app.go('build', 'systems')`.
- three.js screens must cope with no WebGL (canvas.getContext returns null in the smoke test); stage() does. In 3D the engine's y is -Z.
## Checks (run in every task)
- `node --check` on changed files, then `node core/engine.test.mjs`
- `npm install --no-save jsdom` once, then `node tools/smoke.mjs`. Do not ship node_modules.
## Works
- Frame and Site screen. The last design is kept in localStorage; an opened file is checked by the engine. The needs on the Site screen come from the engine: it simulates a base that carries everything and recycles nothing. On Mars the stay is one of the engine's three flight paths. Moving between Moon and Mars sets that site's usual stay.
- Systems: "Needs ... or more" is the smallest amount that passes in the engine, so it can differ a little from v2's rounded rule.
- Systems: "Bring back my last base" undoes Start empty or Load a sample. The lesson opens when the first part of a function is added, once per function until Start empty or a reload. "How it works" opens it again.
- Site plan: the first edit copies the automatic layout into design.design; "Back to automatic layout" removes it. Undo goes back up to 40 edits until something else changes the design. 30 modules at most (the design file's limit). Mobile base puts every module on wheels and sets design.mobile; the engine then ignores soil cover. Wheels can also be set per module.
- Interior: red outline = does not fit, overlaps, or is in the walkway (E.layoutScore and E.inWalkway). Arrange all replaces every item; Undo brings them back. The 3D deck follows an item while it is dragged; turned items put their back to the nearer end wall. In one column it comes straight after the floor plan.
- Library: core modules, inflatables and airlocks become modules, one for each of "How many". Everything else goes on layout.kit and adds only mass: the engine's simulation ignores it, and the panel says so and links to the function under Systems. Chosen sizes stay until a reload and are not in the design file. Landers cannot be added; they belong to the Launch screen.
- 3D: a new picture is drawn only when the base, the size, a switch or the camera changes; shadows only when the base changes. A missing model becomes a box. The soil switch hides the soil in the picture only. The way out is on a side with no connector. A name is left out when it has no room or its item is behind a module. Tapping a part on Systems chooses its function (soil: Radiation shield).
- Simulate: Run stops on the day the crew is lost. Switching an event while an ending is on screen shows the new ending at once; a changed design starts again at day 0. The two dark spells at the pole share one switch (one id in the engine). Graph sentences count only days the crew lived; a failed system shows the engine's own reason. Large graphs are drawn at their real size, so words stay readable at 420 px.
- Loop: the engine gives six boxes; losses, resupply and water lost are added below them. The engine's loop leaves out oxygen from crops and the oxygen plant, but Simulate counts it, so an orange note says so. "Over the stay" is from Simulate without breakdowns.
## Next: the screens still marked "Coming next"
- Save and Open file buttons (reference picture 03) belong to the Share screen.
- js/three/film.js (build film) and v2's "Watch it being built" button are not made yet.
- Simulate leaves out v2's cutaway drawing (the 3D picture is there instead) and its two bar charts, landed mass by system and power made and used (barCharts in ui_charts.js).
## Known problems
- Library equipment: the engine keeps only an id and a number, so sizes such as battery hours or litres do not reach the base (the panel says so). Parts without "How many" or a count can be added once. In 3D, water, food and plant parts are plain boxes, and a rover or mast from the library uses the general model.
- 3D deck: with about 15 or more kinds on one deck some names have no room and are left out; zoom in or turn to see them. The walls are straight and 1.2 m high, not the curved hull. Tapping an item in 3D does not choose it.
- 3D light is set for looks: the pole Sun is 13 degrees up (really about 1.5) and the Earth is drawn about three times too large. Air, water, fire and medical parts are inside, so they cannot be tapped in 3D.
- E.editableLayout returns connectors as [place, place, kind], but design.design needs {a, b, t} with module ids, or they vanish. edit.js converts them.
- Placing an item copies the automatic layout into design.design, so "Back to automatic layout" on the site plan also removes the items. On a round floor the engine keeps only the middle 0.8 m clear. E.exits names modules by place in the list, so checks.js swaps in the real ids.
- Not carried over from v2: the flight path sketch on the Mars Site screen, and in the lessons the numbered steps on the 3D model and the quick check question.
- Flights planned for the Moon stay in app.c.flights after switching to Mars; the Launch screen must handle that.
- Sources that v2 did not have: radioisotope generator figures and the telescoping shell mass are tagged as estimates. Summaries in the function list (such as 60 kW) have no tag; the panel or the totals tag them.
- Room per person changes nothing once modules are placed by hand; the panel says so.
