# Space Mission and Architecture Simulation
Beta version, created by LASAR LAB.
Design a Moon or Mars surface base in your browser, test it, plan the flights and take the results away.
**Start:** run `python3 -m http.server` in this folder and open http://localhost:8000. Opening index.html as a file does not work.
**Host:** put the whole folder on any static web host, such as GitHub Pages. There is no build step, server, account or tracking.
**Steps:** a landing page, then 1 Site, 2 Build (systems, site plan, interior, 3D view, component library, air and water loop), 3 Simulate, 4 Share, 5 Launch.
**Save:** your last design stays in this browser. To keep or send one, use Share > Save design file.
**Needs:** a current browser. The 3D views, the picture to post and the build film need WebGL 2; the film also needs H.264 video encoding.
**Code:** `js/` screens, `core/engine.js` all the sums, `models/` 3D parts, `vendor/` libraries, `v2/` the older app, `reference/` its code.
**Check:** `node core/engine.test.mjs`, then `npm install --no-save jsdom` once and `node tools/smoke.mjs`; with Playwright, `node tools/fit-check.mjs`.
**Rules and state:** PLAN.md (the redesign in stages), SPEC.md (what to build), ENGINE_API.md (the engine), STATE.md (files, what works, known problems).
