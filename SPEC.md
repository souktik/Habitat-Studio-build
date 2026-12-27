# LASAR LAB Habitat Studio: build spec

## What it is
A browser tool for mission designers and space architects to design a Moon or Mars surface base, test it, plan the flights and take the results away. Think "a small BIM package for space habitats", in plain language. Laptop first; usable at 420 px wide.

## Screens (top bar, in this order)
1. Site: pick site, crew, stay. Orbital image, what the base must cover.
2. Build, four tabs:
   - Systems: the 12 functions, one choice panel each, a short lesson the first time a part is added, live mass, power, heat, dose and room per person.
   - Design studio: Site plan (add, drag, turn, resize, connect pressure shells; make them mobile; move outside items) · Interior (2D floor plan by module and deck beside a live 3D cutaway; drag systems and rooms; layout score; auto-arrange) · 3D view.
   - Component library: 62 technologies, filters, drawing, editable parameters, sources, "add to my base".
   - Air and water loop diagram.
3. Simulate: day slider, events on/off, failure test, large graphs.
4. Share: design review, pictures, build film (MP4), PDF report, design file (save/open).
5. Launch (plan the mission): the player builds their own bat chart (vehicle flights through Earth, orbit and surface), with templates, cargo loading, checks, PNG and PDF export. Never call this step optional.

## Rules
- All sums come from core/engine.js (see ENGINE_API.md). Screens only show and edit.
- Every figure keeps its tag (published, maker claim, reported, estimate, calculated) and a source one tap away.
- No server, no accounts, no analytics, no cookies. Keep the last design in localStorage (inside try/catch); real saving is a JSON file.
- No runtime CDNs: libraries live in vendor/ and load through an import map. No build step. Plain ES modules.
- Every file under 300 lines. One job per file. Do not rewrite files you were not asked to change.
- Plain words on screen. Buttons say what happens.

## Contract between files (keep it, so parts built in different chats fit)
- js/state.js exports `app`: app.c (engine context {site,crew,days,design,off,flights}), app.name, app.note, app.screen, app.tab, app.update(mutator) (change, save to localStorage, redraw), app.go(screen, tab), app.result() (cached E.simulate(app.c)), app.on(listener).
- Each screen module exports `render(root, app)` and may return a cleanup function. Screens never import each other.
- js/dom.js exports `h(tag, props, ...children)`, `s(tag, attrs, ...children)` for SVG, and `clear(el)`.
- Only js/three/ imports 'three'. Only js/export/film-export.js imports 'mediabunny'.

## Already in the folder
- vendor/: three 0.188 (with OrbitControls, GLTFLoader, CSS2DRenderer), Mediabunny, Raleway and Michroma (vendor/fonts/fonts.css). index.html has the import map; keep it.
- reference/: how v2 looks and its code (see reference/README.md). Keep the look; rewrite the structure.
- v2/: the current working app, ready to host. Do not change it.

## Look
Dark and quiet, lots of space. Background #05080F, panels #0D1322 / #10182A, hairlines rgba(255,255,255,.12), text #F6F6F6, muted #C9D3D6, green #A9D18E (main action, OK), blue #D0E3FF (selected), orange #FFB86B (warning), pink #FF6B8A (missing). Headings and logo "LASAR LAB" in Michroma, body in Raleway (self-host both in vendor/fonts). Rounded panels 14 px, pill buttons, 44 px touch targets.

## File map
index.html · css/theme.css · js/app.js (tabs, routing) · js/state.js (one state object, save/open, localStorage) · js/dom.js (small element helper)
js/screens/: site.js, systems.js, library.js, loop.js, simulate.js, share.js, mission.js, studio-plan.js, studio-interior.js, studio-view.js
js/three/: viewer.js (renderer, camera, lights), world.js (terrain and sky per site), base.js (build a base from E.layout), models.js (load GLB), film.js
js/charts/: graphs.js, batchart.js, loopchart.js · js/export/: files.js (download), report.js, film-export.js
core/engine.js (never open) · img/ · models/*.glb · models/src/*.sculta · vendor/ · reference/ · v2/ · tools/ (checks) · STATE.md

## 3D models (made with Sculta, committed as files)
- Sculta runs only while building: `npm i sculta-3d` then `npx sculta eval --scene --strict --out models/x.glb --render /tmp/x.png models/src/x.sculta`. Look at the PNG before accepting. Sculta code is not shipped in the app (it is GPL-3.0-or-later).
- Units metres. Sculta is Z-up; the GLB comes out Y-up. Prefix helper meshes with `_` so they are not exported.
- Shell kits (models/shell_rigid.glb, shell_inflatable.glb, shell_telescopic.glb, airlock.glb): parts named body, cap_fore, cap_aft, ring, hatch, window, leg, pad. Model at diameter 1 m and body length 1 m, axis along X, centred on the origin. The app scales body by (len, d, d), scales caps by d, and places rings, hatches, windows and legs.
- Interior fittings: one GLB each, models/int_<id>.glb for every id in E.INTERIOR, footprint exactly w × h metres, origin at the floor centre, at most 2.1 m tall.
- Outside items: models/out_<kind>.glb for every kind in ENGINE_API.md, real size, origin on the ground.
- Keep each GLB under 300 KB and the whole models folder under 8 MB. If a model is missing, draw a simple box of the right size.

## Done means
`node --check` passes on changed files · `node core/engine.test.mjs` still passes · no console errors (if a browser is available, look; if not, say what to click) · STATE.md updated.

## How each work session ends
Reply in under 150 words. Do not print file contents in the chat. Give one zip holding only new and changed files in their folders, then STATE.md: files and what each does, what works, what is next, known problems (60 lines at most).
