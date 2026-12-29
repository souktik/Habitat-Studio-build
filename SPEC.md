# Space Mission and Architecture Simulation (Beta version, created by LASAR LAB): build spec
The name, the maker and the sentence about the app stand once in js/brand.js; every screen and export takes them from there.

## What it is
A browser tool for mission designers and space architects to design a Moon or Mars surface base, test it, plan the flights and take the results away. Think "a small BIM package for space habitats", in plain language. It should feel like a CAD/BIM tool that space architects trust. Laptop first; usable at 420 px wide.

## Screens (top bar, in this order)
0. Landing page, before the steps: a picture made by this app, the name, one sentence, Start designing, Continue my design (if there is one), Open a design file, and the links to follow LASAR LAB. After a download the links are shown once per visit, in a small box that blocks nothing.
1. Site, two views (from orbit: the real image; on the ground: 3D): pick site, crew, stay; what the base must cover.
2. Build, six views:
   - Systems: the 12 functions with their status in a list, the base in 3D, the choices of one function in the inspector, and a short lesson the first time a part is added.
   - Site plan: add, drag, turn, resize and connect pressure shells; make them mobile; move outside items.
   - Interior: the floor plan of one deck beside the same deck in 3D; add, drag and turn items; ladders, stairs and elevators between decks, with their openings; walls, doors in walls and at connectors, windows in the hull; the checks "Can people live in it?"; all decks of a module in 3D; layout score; Arrange all.
   - 3D view: the whole base on its site.
   - Component library: 62 technologies as tiles, search and a menu of kinds; each tile shows its model; the model beside a person 1.8 m tall, sizes, sources and "Add to my base" in the inspector. Modules and airlocks join the base as modules; air, water, tank, food, plant and spacesuit parts stand on a deck; landers are parked on the site; everything else stands outside. Except for modules and airlocks they add only mass (landers not even that), and the inspector says so.
   - Air and water loop: the diagram, with what is lost and what must be resupplied.
3. Simulate, two views (your base, graphs): timeline with Run, events on/off, how it ends, failure test.
4. Share: design review, pictures, build film (MP4), PDF report, design file (save/open).
5. Launch (plan the mission): the player builds their own bat chart (vehicle flights through Earth, orbit and surface), with templates, cargo loading, checks, PNG and PDF export. Never call this step optional.

## Rules
- All sums come from core/engine.js (see ENGINE_API.md). Screens only show and edit.
- Every figure keeps its tag (published, maker claim, reported, estimate, calculated) and a source one tap away.
- No server, no accounts, no analytics, no cookies. Keep the last design in localStorage (inside try/catch); real saving is a JSON file.
- core/engine.js may be edited only to place and save library parts (stage 7) for the audit fixes, and for the interior structure (docs/PLAN-INTERIOR.md), which adds its own estimated mass and nothing else; apart from that no mass, power, dose or capacity figure may change, and each change has a test. Old design files and build codes must still open, and every export must still work.
- No runtime CDNs: libraries live in vendor/ and load through an import map. No build step. Plain ES modules.
- Every file under 300 lines. One job per file. Do not rewrite files you were not asked to change.
- Plain words on screen. Buttons say what happens.

## Contract between files (keep it, so parts built in different chats fit)
- Every screen calls `workspace(root, { tools, left, right, view, over, refit })`. Its line in STEPS in js/app.js gives its views (`tabs`) or a `hint`. Two views may share one module, which then reads app.tab.
- app.undo(), app.redo(): every change made with app.update() or app.open().
- js/state.js exports `app`: app.c (engine context {site,crew,days,design,off,flights}), app.name, app.note, app.screen, app.tab, app.update(mutator) (change, save to localStorage, redraw), app.go(screen, tab), app.result() (cached E.simulate(app.c)), app.on(listener).
- Each screen module exports `render(root, app)` and may return a cleanup function. Screens never import each other.
- js/dom.js exports `h(tag, props, ...children)`, `s(tag, attrs, ...children)` for SVG, and `clear(el)`.
- Only js/three/ imports 'three'. Only js/export/film-export.js imports 'mediabunny'.

## Already in the folder
- vendor/: three 0.188 (with OrbitControls, GLTFLoader, CSS2DRenderer), Mediabunny, Raleway and Michroma (vendor/fonts/fonts.css). index.html has the import map; keep it.
- reference/: how v2 looks and its code (see reference/README.md). Keep the look; rewrite the structure.
- v2/: the current working app, ready to host. Do not change it.

## Frame (js/frame/, css/frame.css)
- From 1280 x 620 up, no screen scrolls the page. Lists scroll inside their panel. Below 1280 px wide the side panels are drawers, one at a time, and the view is narrower while one is open; at 860 px and less it is one scrolling column.
- Top bar 44 px: name and Beta, the five steps, undo, redo, Follow, Back, Next. Under it, on Build, a row of 36 px with the views, the mission, and a button for each side panel.
- Left: tool rail 40 px, then the model tree 230 px (or the screen's own list). Middle: the view, which also runs on under the panels. Right: inspector 300 px. Bottom: status bar 30 px.
- No value changes without a word: a number box says when it changed what was typed, and opening a file lists every change. Every warning is a button that opens its fix.
- Status bar: mass, power, heat, radiation, room, warnings. Every gauge has its limit at the same place on the upper edge of the bar; a press opens the source. This is the one distinctive element; everything else stays quiet.
- CAD tools (hide, measure, section, views, snap) change only the picture, never the design. Every shortcut stands in js/frame/keys.js and so on the "?" sheet; a shortcut never works while someone types.
- A tool that does nothing yet is not shown. A screen without tools or without a list of its own leaves out the rail or the left panel.

## Look: light ice (css/tokens.css has every value)
- Background #EAF0F5. Panels over the view are frosted: white at 90% (never under 82%) with 16 px blur; tables, fields and numbers on solid white. Text #12202E, secondary #4A5D70. Main action #A9D18E with dark text. Selection #D0E3FF with border #1F5FBF. Focus and links #1F5FBF. Warning #8A5200. Missing #B3263E. Contrast 4.5:1 or better, also over the black lunar sky.
- IBM Plex Sans (vendor/fonts), tabular figures, sizes 12, 13, 15, 20. Michroma only for the app name.
- Controls 28 to 32 px with 6 px corners (44 px on touch), panels 10 px. No pill buttons, no all-caps labels, no strings joined with middle dots.
- One icon set, Lucide (vendor/lucide, made by tools/icons.mjs). Every icon button has a name and a tooltip.
- Hover, focus, pressed, empty, loading and error states for everything. Panels move in 150 to 200 ms; reduced motion is respected.

## File map
index.html · css/base.css, tokens.css, frame.css, controls.css, view.css, build.css, mission.css, start.css (landing page) · js/app.js (steps, routing) · js/frame/ (top bar, workspace, status bar, controls, small boxes) · js/icon.js · js/brand.js (the name) · js/library/ (parts, their models and places) · js/studio/ (plans, tree, inspectors, edits) · js/state.js (one state object, save/open, localStorage) · js/dom.js (small element helper)
js/screens/: start.js (landing page), site.js, systems.js, library.js, loop.js, simulate.js, share.js, mission.js, studio-plan.js, studio-interior.js, studio-view.js
js/three/: viewer.js (renderer, camera, lights), world.js (terrain and sky per site), base.js (build a base from E.layout), models.js (load GLB), fetch.js and files.js (download, progress, versioned cache), finish.js (textures), ao.js (shade in corners), budget.js (triangle limit), cover.js (sacks of soil), film.js · js/detail.js (the "Detail" switch)
js/charts/: graphs.js, launchchart.js (screen), batchart.js (picture and PDF), loopchart.js · js/export/: files.js (download), report.js, film-export.js
core/engine.js (never open) · img/ (img/library/: pictures of the library models) · img/textures/ (written by tools/textures.mjs) · models/*.glb (detailed scene models) · models/light/ (the simple set of the same 34) · models/library/ (62 library models) · models/src/*.sculta · vendor/ · reference/ · v2/ · tools/ (checks) · docs/review/ (pictures of each stage) · PLAN.md · STATE.md

## 3D models (made with Sculta, committed as files)
- Sculta runs only while building: `npm install --prefix <folder> sculta-3d@0.5.1`, then `SCULTA=<folder>/node_modules/.bin/sculta node tools/build-scene.mjs [name] [--render=folder]`, then `node tools/files.mjs` (sizes and versions; also after any change in models/library/ or img/textures/). models/src/_kit.sculta holds the shared materials and pieces; the name of a material chooses its texture in js/three/finish.js. Look at the PNG before accepting. Sculta code is not shipped in the app (it is GPL-3.0-or-later).
- Units metres. Sculta is Z-up; the GLB comes out Y-up. Prefix helper meshes with `_` so they are not exported.
- Shell kits (models/shell_rigid.glb, shell_inflatable.glb, shell_telescopic.glb, airlock.glb): parts named body (or bay: half a diameter long, repeated along the hull), cap_fore, cap_aft, ring, hatch, window, leg, pad. Model at diameter 1 m and body length 1 m, axis along X, centred on the origin. The app scales body by (len, d, d), scales caps by d, and places rings, hatches, windows and legs.
- Interior fittings: one GLB each, models/int_<id>.glb for every id in E.INTERIOR, footprint exactly w × h metres, origin at the floor centre, at most 2.1 m tall.
- Outside items: models/out_<kind>.glb for every kind in ENGINE_API.md, real size, origin on the ground.
- Library models: models/library/<id>.glb for all 62 ids in E.LIBRARY, 500 to 4,000 triangles, real size in metres, standing on y = 0 with the middle at 0, 0; a lying module has its length along X, the front of everything is GLB +Z. js/library/model-table.js holds family, size, tag and source; the shapes are in models/src/library/, with shared pieces in _kit.sculta. Build with tools/build-library.mjs (it checks size and triangles), then tools/library-pictures.mjs, then look at the pictures. A size that nobody has published is tagged "estimate" and says what it is based on.
- Library parts: 500 to 4,000 triangles each. The scene models have 5 to 8 times the triangles of the simple set, and texture coordinates in metres. At most 1.2 million triangles on screen: above that the modules, then everything, use the simple set. The whole download is about 25 to 40 MB, never above 100 MB, and the interface works after under 5 MB. If a model is missing, draw a simple box of the right size.

## Done means
`node --check` passes on changed files · `node core/engine.test.mjs`, `node tools/smoke.mjs` and `node tools/fit-check.mjs` pass · no console errors (if a browser is available, look; if not, say what to click) · STATE.md updated.

## How each work session ends
See "Every stage" in PLAN.md: a pull request with pictures, STATE.md rewritten (files, what works, what is next, known problems; 60 lines at most), and a reply in under 150 words. No zip. Do not print file contents in the chat.
