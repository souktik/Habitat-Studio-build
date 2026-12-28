# PLAN: from prototype to beta
"Space Mission and Architecture Simulation", Beta version, created by LASAR LAB. One stage for each session. SPEC.md holds the rules, STATE.md what exists.

## Stages
- [x] 1. PLAN.md, SPEC.md update, design tokens and the frame, on Site plan and 3D view only. **LARG approves the look before stage 2 starts.**
- [x] 2. Systems, Interior, Component library, Air and water loop in the frame.
- [x] 3. Site, Simulate, Share, Launch in the frame.
- [x] 4. Landing page, the new name everywhere, follow invites.
- [x] 5. CAD tools.
- [x] 6. Library models, thumbnails and contact sheet.
- [x] 7. Placing library parts in the base and saving them.
- [x] 8. Better scene models, textures, lighting, soil cover, loading.
- [x] 9. Final check of every screen, size and export. List what is still untested.

## Every stage
1. Stop if an earlier stage's pull request is still open. Open only the files the stage needs. Never print file contents in the chat.
2. Checks: `node --check` on changed files, `node core/engine.test.mjs`, `node tools/smoke.mjs`, `node tools/fit-check.mjs` (add each finished screen to its list), no console errors.
3. Look at your own screenshots with the frontend-design skill and improve them. Save them in docs/review/stage-N/.
4. Tick the stage here, rewrite STATE.md (60 lines at most), commit, push, open a pull request that links the pictures and says what could not be tested. Reply in under 150 words.

## Stage 2: Build screens
- Systems: the 12 functions with status in the tree, choices in the inspector, base in the view. Interior: floor plan and 3D side by side, both fully visible; "Arrange all" on an empty deck.
- Library: compact tiles (picture, name, maker, status, mass, volume, power); search and a category menu instead of the 18 filter buttons; details in the inspector. Loop: the diagram fits the view.
- Done. The tiles got pictures of the models in stage 6.
## Stage 3: Site, Simulate, Share, Launch
- Each in the frame without scrolling. Launch: the whole bat chart fits; repeated tanker launches share one column. css/theme.css and css/launch.css are gone.
- Done. Site also has a view on the ground, Simulate has a timeline with a band for every event, Share opens each thing to take away in the inspector, Launch draws the chart to the size of the view.
## Stage 4: landing page and name
- One screen: name, one sentence, Start designing, Continue my design, Open a design file; picture is a still from this app. Title, description, favicon, PDF reports, picture to post, build film, file names, README. Follow links on the landing page (they are already in the top bar) and once per visit after a download.
- Done. The picture is made by tools/start-picture.mjs, with size lines drawn over it; run it again after stage 8. The name stands once, in js/brand.js.
## Stage 5: CAD tools
- Already there from stage 1: undo and redo of every design change (buttons and Ctrl/Cmd+Z, on every screen), model tree to select and delete, one choice shared by tree, plan, 3D and inspector, typed sizes and places, dimension lines, scale bar, 0.5 m snap.
- Done: hide and delete in the tree, arrow keys in it; zoom and pan on the plan; measuring on both plans and in 3D; section cut with a slider, with the decks and fittings inside; top, front, side and isometric views, perspective or parallel; snap switch; shortcuts and the "?" sheet (js/frame/keys.js).
## Stage 6 and 7: library parts
- 62 models of 500 to 4,000 triangles from one data table and a build script, sizes from E.LIBRARY or a real source, else tagged "estimate". Contact sheet beside a 1.8 m person.
- Modules and airlocks as now; air, water, tank, food, plant and spacesuit parts on a deck; landers parked; all others outside. Positions kept in the design file. core/engine.js may change only to place and save parts; no sum may change.
- Stage 6 is done: js/library/model-table.js is the one table, tools/build-library.mjs builds, tools/library-pictures.mjs draws tiles, inspector pictures and the contact sheet (docs/review/stage-6/contact-sheet.jpg).
- Stage 7 is done: every library part has a place of its own (`at` in design.design.kit), shows its model on the plan, on the deck, in 3D, in the section and in the build film, and can be chosen, moved, turned, hidden and deleted. Landers are parked one each and add no mass.
## Stage 8: scene
- 34 models at 5 to 8 times the detail, UVs, scripted textures, reflections, soft shadows, ambient occlusion, soil as a berm that follows the hull. At most 1.2 million triangles; download 25 to 40 MB, interface after under 5 MB; progress bar, versioned cache, "Detail: high / light".
- Done. The detailed set is models/*.glb (about 540,000 triangles, 7.8 times the old set), the old set is kept in models/light/ for "Detail: light" and for very large bases. Soil is laid as sacks in courses. All 3D files together are 30 MB.
## Stage 9: final check
- Everything on every screen, once more, before the public beta.
- Done. Every screen fits at six window sizes with three bases; Firefox and WebKit show them all too. Mended: the left panel could not be reached on a phone, middle dots in the PDFs, bat chart and film, small touch targets of the source tags. What is still untested stands in STATE.md, "Still untested".
