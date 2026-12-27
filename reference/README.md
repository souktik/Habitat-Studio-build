# Reference: the working v2 (never load these files at run time)
screens/ shows the look and layout to keep, at 1280 × 800.
v2-src/ is the v2 code: methods of one big class plus template.html. To reuse drawing or export logic, copy it with a script (do not retype it), then adapt it.

| Need | Look in |
|---|---|
| Large graphs | ui_charts.js |
| Bat chart drawing and PNG, flights editing | bat.js (batShapes, batSvg, raster) |
| Site plan and interior floor plan, drag and drop | ui_studio.js |
| PDF report and mission report pictures | ui_report.js |
| 3D scenes, lighting, camera, build film | gl.js, scene3d.js |
| Component library drawings | lib.js |
| Isometric cutaway | scene.js |
| Text, lessons, layout of every screen | template.html, logic.js, view.js |
| Air and water loop, failure test | arch.js |
